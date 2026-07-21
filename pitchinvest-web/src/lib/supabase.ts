/**
 * Client Supabase singleton — instancié uniquement si l'app est configurée.
 *
 * Schéma SQL attendu côté Supabase (à exécuter une fois dans l'éditeur SQL) :
 *
 *   create table public.profiles (
 *     id uuid primary key references auth.users on delete cascade,
 *     role text not null check (role in ('porteur','investisseur')),
 *     full_name text not null,
 *     country text,
 *     phone text,
 *     preferred_lang text not null default 'fr',
 *     sectors jsonb default '[]'::jsonb,
 *     countries jsonb default '[]'::jsonb,
 *     ticket_bucket text,
 *     amount_bucket text,
 *     bio text,
 *     accept_tos boolean not null default false,
 *     created_at timestamptz not null default now()
 *   );
 *
 *   alter table public.profiles enable row level security;
 *   create policy "profil_self_select" on public.profiles
 *     for select using (auth.uid() = id);
 *   create policy "profil_self_upsert" on public.profiles
 *     for insert with check (auth.uid() = id);
 *   create policy "profil_self_update" on public.profiles
 *     for update using (auth.uid() = id);
 *
 *   create table public.escrow_transactions (
 *     id uuid primary key default gen_random_uuid(),
 *     project_id text not null,
 *     investor_id uuid references auth.users on delete set null,
 *     amount_usd numeric not null,
 *     equity_pct numeric not null,
 *     currency text not null,
 *     channel text not null,
 *     flw_tx_ref text not null unique,
 *     flw_transaction_id bigint,
 *     status text not null default 'pending',
 *     created_at timestamptz not null default now()
 *   );
 *
 *   alter table public.escrow_transactions enable row level security;
 *   create policy "escrow_self_read" on public.escrow_transactions
 *     for select using (auth.uid() = investor_id);
 *   create policy "escrow_self_insert" on public.escrow_transactions
 *     for insert with check (auth.uid() = investor_id);
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { env, isSupabaseConfigured } from './env'

let cached: SupabaseClient | null = null

/** Retourne le client Supabase ou `null` si l'app tourne en mode mock. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null
  if (cached) return cached
  cached = createClient(env.supabase.url, env.supabase.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'pitchinvest.auth',
    },
  })
  return cached
}

/** Type fin et localement disponible (sans dépendre du SDK partout). */
export type AuthUserLike = {
  id: string
  phone?: string | null
  email?: string | null
}
