/**
 * Types de la couche API — on étend les types "mock" existants pour que les
 * pages consomment la même forme de données en mode maquette et en mode réel.
 */

import type { PitchProjectMock } from '../../content/mockProjects'
import type { ProjectOffer } from '../../content/projectDetails'

/** Projet tel qu'exposé au front (mock + colonnes backend optionnelles). */
export interface PitchProject extends PitchProjectMock {
  ownerId?: string | null
  streamVideoId?: string | null
  videoStatus?: 'none' | 'uploading' | 'processing' | 'ready' | 'error'
  thumbnailUrl?: string | null
  previewUrl?: string | null
}

/** Offre telle qu'exposée au front (mock + identifiants backend). */
export interface PitchOffer extends ProjectOffer {
  pitchId?: string
  investorId?: string | null
}

/** Ligne brute `pitches` renvoyée par Supabase. */
export interface PitchRow {
  id: string
  owner_id: string | null
  title: string
  sector: string
  country: string
  currency_label: string
  amount_label: string
  amount_usd_equivalent: number
  equity_offered_pct: number
  views: number
  offers_count: number
  likes: number
  comments: number
  status: 'recherche' | 'deal_encours' | 'finance'
  live_session_label: string
  pitch_duration_min: number
  tailor_fit: boolean
  synopsis: string
  stream_video_id: string | null
  video_status: 'none' | 'uploading' | 'processing' | 'ready' | 'error'
  thumbnail_url: string | null
  preview_url: string | null
}

/** Ligne brute `offers`. */
export interface OfferRow {
  id: string
  pitch_id: string
  investor_id: string | null
  investor_name: string
  investor_role: string
  investor_country: string
  amount_label: string
  amount_usd_equivalent: number
  equity_requested_pct: number
  conditions: string[]
  status: 'pending' | 'countered' | 'accepted' | 'declined'
  reputation: number | null
  counter_amount_label: string | null
  counter_equity_pct: number | null
  counter_message: string | null
  created_at: string
}

/** Ligne brute `notifications`. */
export interface NotificationRow {
  id: string
  user_id: string
  type:
    | 'offer_received'
    | 'offer_answered'
    | 'live_starting'
    | 'payment_confirmed'
    | 'payment_failed'
    | 'generic'
  title: string
  body: string
  link: string | null
  read: boolean
  created_at: string
}

/** Libellé relatif court ("il y a 2 h") à partir d'un timestamp ISO. */
export function timeAgoLabel(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  return `il y a ${days} j`
}
