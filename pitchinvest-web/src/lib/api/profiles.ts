import type { AuthUserProfile } from '../../context/AuthContext'
import { getSupabase } from '../supabase'

export interface ProfileCard {
  id: string
  role: 'porteur' | 'investisseur'
  fullName: string
  country: string | null
  bio: string | null
}

export async function getMyProfile(userId: string): Promise<AuthUserProfile | null> {
  const supabase = getSupabase()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  return {
    role: data.role,
    full_name: data.full_name,
    country: data.country ?? undefined,
    phone: data.phone ?? undefined,
    preferred_lang: data.preferred_lang ?? 'fr',
    sectors: Array.isArray(data.sectors) ? data.sectors : [],
    countries: Array.isArray(data.countries) ? data.countries : [],
    ticket_bucket: data.ticket_bucket ?? undefined,
    amount_bucket: data.amount_bucket ?? undefined,
    bio: data.bio ?? undefined,
    accept_tos: Boolean(data.accept_tos),
  }
}

export async function getProfileCard(userId: string): Promise<ProfileCard | null> {
  const supabase = getSupabase()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profile_cards')
    .select('id, role, full_name, country, bio')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    id: data.id,
    role: data.role,
    fullName: data.full_name,
    country: data.country,
    bio: data.bio,
  }
}
