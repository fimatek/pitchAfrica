-- ═════════════════════════════════════════════════════════════════════════════
-- PitchInvest — schéma initial
-- Tables : profiles, pitches, pitch_details, offers, live_sessions,
--          live_chat_messages, escrow_transactions, notifications, watchlist
-- ═════════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. profiles — profil applicatif lié à auth.users (rempli à l'onboarding)
-- ─────────────────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('porteur', 'investisseur')),
  full_name text not null,
  country text,
  phone text,
  preferred_lang text not null default 'fr',
  sectors jsonb default '[]'::jsonb,
  countries jsonb default '[]'::jsonb,
  ticket_bucket text,
  amount_bucket text,
  bio text,
  accept_tos boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profil_self_select" on public.profiles
  for select using (auth.uid() = id);
create policy "profil_self_insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profil_self_update" on public.profiles
  for update using (auth.uid() = id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. pitches — un projet / une vidéo de pitch (calqué sur PitchProjectMock)
--    `id` est un slug texte pour rester compatible avec les routes /projet/:id
-- ─────────────────────────────────────────────────────────────────────────────
create table public.pitches (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  owner_id uuid references auth.users on delete set null,
  title text not null,
  sector text not null,
  country text not null,
  currency_label text not null default 'USD',
  amount_label text not null,
  amount_usd_equivalent numeric not null default 0,
  equity_offered_pct numeric not null default 0,
  views integer not null default 0,
  offers_count integer not null default 0,
  likes integer not null default 0,
  comments integer not null default 0,
  status text not null default 'recherche'
    check (status in ('recherche', 'deal_encours', 'finance')),
  live_session_label text not null default 'À planifier',
  pitch_duration_min integer not null default 2,
  tailor_fit boolean not null default false,
  synopsis text not null default '',
  -- Vidéo (Cloudflare Stream)
  stream_video_id text,
  video_status text not null default 'none'
    check (video_status in ('none', 'uploading', 'processing', 'ready', 'error')),
  video_duration_s integer,
  thumbnail_url text,
  -- Publication
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pitches_owner_idx on public.pitches (owner_id);
create index pitches_sector_idx on public.pitches (sector);
create index pitches_country_idx on public.pitches (country);
create index pitches_status_idx on public.pitches (status);

alter table public.pitches enable row level security;

create policy "pitches_public_read" on public.pitches
  for select using (published = true or auth.uid() = owner_id);
create policy "pitches_owner_insert" on public.pitches
  for insert with check (auth.uid() = owner_id);
create policy "pitches_owner_update" on public.pitches
  for update using (auth.uid() = owner_id);
create policy "pitches_owner_delete" on public.pitches
  for delete using (auth.uid() = owner_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. pitch_details — enrichissement fiche projet (calqué sur ProjectDetailExtra)
--    team / financials / highlights en jsonb : structures 1:1 avec le front
-- ─────────────────────────────────────────────────────────────────────────────
create table public.pitch_details (
  pitch_id text primary key references public.pitches on delete cascade,
  long_description text not null default '',
  highlights jsonb not null default '[]'::jsonb,
  team jsonb not null default '[]'::jsonb,
  financials jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  funded_percentage numeric not null default 0,
  campaign_window text not null default '',
  next_live_label text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.pitch_details enable row level security;

create policy "pitch_details_public_read" on public.pitch_details
  for select using (
    exists (
      select 1 from public.pitches p
      where p.id = pitch_id and (p.published = true or p.owner_id = auth.uid())
    )
  );
create policy "pitch_details_owner_write" on public.pitch_details
  for insert with check (
    exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );
create policy "pitch_details_owner_update" on public.pitch_details
  for update using (
    exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. live_sessions — sessions live (planifiées, en cours, terminées)
-- ─────────────────────────────────────────────────────────────────────────────
create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  pitch_id text not null references public.pitches on delete cascade,
  title text not null,
  scheduled_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'ended')),
  phase text not null default 'pitch'
    check (phase in ('pitch', 'qa', 'deliberation', 'offers')),
  is_invitation_only boolean not null default false,
  livekit_room text unique,
  replay_stream_video_id text,
  viewers_peak integer not null default 0,
  created_at timestamptz not null default now()
);

create index live_sessions_pitch_idx on public.live_sessions (pitch_id);

alter table public.live_sessions enable row level security;

create policy "live_sessions_public_read" on public.live_sessions
  for select using (true);
create policy "live_sessions_owner_write" on public.live_sessions
  for insert with check (
    exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );
create policy "live_sessions_owner_update" on public.live_sessions
  for update using (
    exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );

-- Notification « live qui commence » aux investisseurs qui suivent le pitch
create or replace function public.notify_watchers_live_starting()
returns trigger
language plpgsql
security definer
as $$
declare
  v_title text;
begin
  if new.status = 'live' and (tg_op = 'INSERT' or old.status is distinct from 'live') then
    select title into v_title from public.pitches where id = new.pitch_id;
    insert into public.notifications (user_id, type, title, body, link)
    select w.user_id, 'live_starting', 'Un live commence',
           '« ' || v_title || ' » passe en direct maintenant.',
           '/live/' || new.pitch_id
    from public.watchlist w
    where w.pitch_id = new.pitch_id;
  end if;
  return new;
end;
$$;

create trigger live_sessions_notify_trigger
  after insert or update of status on public.live_sessions
  for each row execute function public.notify_watchers_live_starting();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. offers — offres d'investissement (fiche projet, dashboards, live)
-- ─────────────────────────────────────────────────────────────────────────────
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  pitch_id text not null references public.pitches on delete cascade,
  investor_id uuid references auth.users on delete set null,
  live_session_id uuid references public.live_sessions on delete set null,
  investor_name text not null,
  investor_role text not null default '',
  investor_country text not null default '',
  amount_label text not null,
  amount_usd_equivalent numeric not null default 0,
  equity_requested_pct numeric not null default 0,
  conditions jsonb not null default '[]'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'countered', 'accepted', 'declined')),
  reputation numeric,
  counter_amount_label text,
  counter_equity_pct numeric,
  counter_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index offers_pitch_idx on public.offers (pitch_id);
create index offers_investor_idx on public.offers (investor_id);

alter table public.offers enable row level security;

-- Visible par l'investisseur auteur ET le porteur du pitch.
create policy "offers_parties_read" on public.offers
  for select using (
    auth.uid() = investor_id
    or exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );
create policy "offers_investor_insert" on public.offers
  for insert with check (auth.uid() = investor_id);
-- L'investisseur peut retirer/modifier son offre ; le porteur répond (statut).
create policy "offers_parties_update" on public.offers
  for update using (
    auth.uid() = investor_id
    or exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );

-- Compteur dénormalisé `pitches.offers_count`
create or replace function public.bump_offers_count()
returns trigger
language plpgsql
security definer
as $$
begin
  if tg_op = 'INSERT' then
    update public.pitches set offers_count = offers_count + 1 where id = new.pitch_id;
  elsif tg_op = 'DELETE' then
    update public.pitches set offers_count = greatest(0, offers_count - 1) where id = old.pitch_id;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger offers_count_trigger
  after insert or delete on public.offers
  for each row execute function public.bump_offers_count();

-- Notification in-app du porteur à chaque nouvelle offre (poussée via Realtime)
create or replace function public.notify_owner_new_offer()
returns trigger
language plpgsql
security definer
as $$
declare
  v_owner uuid;
  v_title text;
begin
  select owner_id, title into v_owner, v_title from public.pitches where id = new.pitch_id;
  if v_owner is not null and v_owner <> new.investor_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      v_owner,
      'offer_received',
      'Nouvelle offre reçue',
      new.investor_name || ' propose ' || new.amount_label || ' pour ' || new.equity_requested_pct || ' % sur « ' || v_title || ' ».',
      '/projet/' || new.pitch_id
    );
  end if;
  return new;
end;
$$;

create trigger offers_notify_owner_trigger
  after insert on public.offers
  for each row execute function public.notify_owner_new_offer();

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. live_chat_messages — chat des sessions live (diffusé via Realtime)
-- ─────────────────────────────────────────────────────────────────────────────
create table public.live_chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions on delete cascade,
  author_id uuid references auth.users on delete set null,
  author_name text not null,
  avatar text not null default '',
  text text not null,
  tone text not null default 'support'
    check (tone in ('support', 'question', 'reaction', 'mod')),
  created_at timestamptz not null default now()
);

create index live_chat_session_idx on public.live_chat_messages (session_id, created_at);

alter table public.live_chat_messages enable row level security;

create policy "live_chat_public_read" on public.live_chat_messages
  for select using (true);
create policy "live_chat_auth_insert" on public.live_chat_messages
  for insert with check (auth.uid() = author_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. escrow_transactions — paiements Flutterwave (1ʳᵉ tranche puis jalons)
-- ─────────────────────────────────────────────────────────────────────────────
create table public.escrow_transactions (
  id uuid primary key default gen_random_uuid(),
  project_id text not null,
  investor_id uuid references auth.users on delete set null,
  amount_usd numeric not null,
  equity_pct numeric not null,
  currency text not null,
  channel text not null,
  flw_tx_ref text not null unique,
  flw_transaction_id bigint,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'failed', 'released', 'disputed')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index escrow_investor_idx on public.escrow_transactions (investor_id);
create index escrow_project_idx on public.escrow_transactions (project_id);

alter table public.escrow_transactions enable row level security;

create policy "escrow_self_read" on public.escrow_transactions
  for select using (
    auth.uid() = investor_id
    or exists (select 1 from public.pitches p where p.id = project_id and p.owner_id = auth.uid())
  );
create policy "escrow_self_insert" on public.escrow_transactions
  for insert with check (auth.uid() = investor_id);
-- La confirmation de paiement est réservée au serveur (service role).
-- L'investisseur ne peut que libérer ou contester un jalon déjà confirmé.
create policy "escrow_investor_milestone" on public.escrow_transactions
  for update using (auth.uid() = investor_id and status in ('confirmed', 'disputed'))
  with check (status in ('released', 'disputed'));

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. notifications — in-app, poussées via Realtime
--    Insérées uniquement par les Edge Functions (service role) — pas de policy
--    INSERT côté client.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null
    check (type in ('offer_received', 'offer_answered', 'live_starting', 'payment_confirmed', 'payment_failed', 'generic')),
  title text not null,
  body text not null default '',
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications_self_read" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications_self_update" on public.notifications
  for update using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. watchlist — pitchs sauvegardés par un investisseur
-- ─────────────────────────────────────────────────────────────────────────────
create table public.watchlist (
  investor_id uuid not null references auth.users on delete cascade,
  pitch_id text not null references public.pitches on delete cascade,
  note text not null default '',
  created_at timestamptz not null default now(),
  primary key (investor_id, pitch_id)
);

alter table public.watchlist enable row level security;

create policy "watchlist_self_all" on public.watchlist
  for all using (auth.uid() = investor_id) with check (auth.uid() = investor_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. Realtime — publier les tables consommées en direct par le front
-- ─────────────────────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.live_chat_messages;
alter publication supabase_realtime add table public.offers;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.live_sessions;

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. RPC utilitaires
-- ─────────────────────────────────────────────────────────────────────────────

-- Incrément de vues sans droit UPDATE direct sur pitches.
create or replace function public.increment_pitch_views(p_pitch_id text)
returns void
language sql
security definer
as $$
  update public.pitches set views = views + 1 where id = p_pitch_id;
$$;

grant execute on function public.increment_pitch_views(text) to anon, authenticated;
