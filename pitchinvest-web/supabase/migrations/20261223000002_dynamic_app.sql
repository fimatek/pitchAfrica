-- PitchInvest — rendre l'app dynamique de bout en bout
-- 1. Cartes profil publiques (sans téléphone)
-- 2. Prise en charge des pitchs catalogue sans porteur
-- 3. Fiches détaillées pour tous les pitchs seed
-- 4. Sessions live listables par porteur

-- ─────────────────────────────────────────────────────────────────────────────
-- Cartes profil publiques (lecture seule, pas de téléphone)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace view public.profile_cards
with (security_invoker = false) as
select
  id,
  role,
  full_name,
  country,
  bio,
  sectors,
  countries,
  created_at
from public.profiles;

grant select on public.profile_cards to anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Un porteur authentifié peut prendre en charge un pitch catalogue sans owner
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.claim_unowned_pitch(p_pitch_id text)
returns public.pitches
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_row public.pitches;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;

  select role into v_role from public.profiles where id = auth.uid();
  if v_role is distinct from 'porteur' then
    raise exception 'Seuls les porteurs peuvent prendre en charge un pitch.';
  end if;

  update public.pitches
     set owner_id = auth.uid(),
         updated_at = now()
   where id = p_pitch_id
     and owner_id is null
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Pitch introuvable ou déjà attribué.';
  end if;

  return v_row;
end;
$$;

grant execute on function public.claim_unowned_pitch(text) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Fiches détaillées pour les pitchs seed restants
-- ─────────────────────────────────────────────────────────────────────────────
insert into public.pitch_details
  (pitch_id, long_description, highlights, team, financials, tags,
   funded_percentage, campaign_window, next_live_label)
select
  p.id,
  p.synopsis || ' Cette fiche est synchronisée depuis la base PitchInvest et se met à jour dès qu''un porteur enrichit le projet.',
  jsonb_build_array(
    p.sector || ' · ' || p.country,
    'Objectif : ' || p.amount_label,
    p.equity_offered_pct::text || ' % de parts proposées'
  ),
  '[]'::jsonb,
  jsonb_build_array(
    jsonb_build_object('label', 'Montant recherché', 'value', p.amount_label, 'trend', 'flat'),
    jsonb_build_object('label', 'Vues', 'value', p.views::text, 'trend', 'up'),
    jsonb_build_object('label', 'Offres reçues', 'value', p.offers_count::text, 'trend', 'flat')
  ),
  jsonb_build_array(p.sector, p.country),
  case p.status
    when 'finance' then 100
    when 'deal_encours' then 45
    else 12
  end,
  'Campagne ouverte',
  p.live_session_label
from public.pitches p
where p.id <> 'pa-nova'
on conflict (pitch_id) do nothing;
