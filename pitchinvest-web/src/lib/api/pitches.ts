/**
 * API pitches — lecture/écriture de la table `pitches` + `pitch_details`.
 * En mode mock (Supabase non configuré), on retombe sur `src/content/*`.
 */

import { MOCK_PITCH_PROJECTS } from '../../content/mockProjects'
import { getPitchMedia } from '../../content/pitchMedia'
import {
  getProjectDetail,
  type ProjectDetailExtra,
} from '../../content/projectDetails'
import { getSupabase } from '../supabase'

import type { PitchProject, PitchRow } from './types'

export function mapPitchRow(row: PitchRow): PitchProject {
  return {
    id: row.id,
    title: row.title,
    sector: row.sector,
    country: row.country,
    currencyLabel: row.currency_label,
    amountLabel: row.amount_label,
    amountUsdEquivalent: Number(row.amount_usd_equivalent),
    equityOfferedPct: Number(row.equity_offered_pct),
    views: row.views,
    offersCount: row.offers_count,
    likes: row.likes,
    comments: row.comments,
    status: row.status,
    liveSessionLabel: row.live_session_label,
    pitchDurationMin: row.pitch_duration_min,
    tailorFit: row.tailor_fit,
    synopsis: row.synopsis,
    ownerId: row.owner_id,
    streamVideoId: row.stream_video_id,
    videoStatus: row.video_status,
    thumbnailUrl: row.thumbnail_url ?? getPitchMedia(row.id)?.thumbnailUrl ?? null,
    previewUrl: row.preview_url ?? getPitchMedia(row.id)?.previewUrl ?? null,
  }
}

/** Liste des pitchs publiés (feed). */
export async function listPitches(): Promise<PitchProject[]> {
  const supabase = getSupabase()
  if (!supabase) return MOCK_PITCH_PROJECTS

  const { data, error } = await supabase
    .from('pitches')
    .select('*')
    .order('views', { ascending: false })
  if (error) throw error
  return (data as PitchRow[]).map(mapPitchRow)
}

/** Un pitch par id (fiche projet, live, paiement). */
export async function getPitch(id: string): Promise<PitchProject | null> {
  const supabase = getSupabase()
  if (!supabase) return MOCK_PITCH_PROJECTS.find((p) => p.id === id) ?? null

  const { data, error } = await supabase
    .from('pitches')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data ? mapPitchRow(data as PitchRow) : null
}

/** Pitchs catalogue encore sans porteur (prise en charge). */
export async function listUnownedPitches(): Promise<PitchProject[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('pitches')
    .select('*')
    .is('owner_id', null)
    .eq('published', true)
    .order('views', { ascending: false })
  if (error) throw error
  return (data as PitchRow[]).map(mapPitchRow)
}

/** Un porteur prend en charge un pitch catalogue sans owner. */
export async function claimUnownedPitch(pitchId: string): Promise<PitchProject> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Prise en charge indisponible en mode maquette.')

  const { data, error } = await supabase.rpc('claim_unowned_pitch', {
    p_pitch_id: pitchId,
  })
  if (error) throw error
  return mapPitchRow(data as PitchRow)
}

/** Pourcentages de financement issus de `pitch_details`. */
export async function listFundedPercentages(
  pitchIds: string[],
): Promise<Record<string, number>> {
  const supabase = getSupabase()
  if (!supabase || pitchIds.length === 0) return {}

  const { data, error } = await supabase
    .from('pitch_details')
    .select('pitch_id, funded_percentage')
    .in('pitch_id', pitchIds)
  if (error) throw error

  const map: Record<string, number> = {}
  for (const row of data ?? []) {
    map[row.pitch_id as string] = Number(row.funded_percentage)
  }
  return map
}

/** Pitchs appartenant à l'utilisateur connecté (dashboard entrepreneur). */
export async function listOwnedPitches(ownerId: string): Promise<PitchProject[]> {
  const supabase = getSupabase()
  if (!supabase) return MOCK_PITCH_PROJECTS.slice(0, 2)

  const { data, error } = await supabase
    .from('pitches')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as PitchRow[]).map(mapPitchRow)
}

interface PitchDetailRow {
  pitch_id: string
  long_description: string
  highlights: string[]
  team: ProjectDetailExtra['team']
  financials: ProjectDetailExtra['financials']
  tags: string[]
  funded_percentage: number
  campaign_window: string
  next_live_label: string
}

/**
 * Fiche détaillée. En mode réel : `pitch_details` + offres depuis `offers`
 * (chargées séparément par `listOffersForPitch`). En l'absence de ligne
 * curatée, on synthétise comme en mode mock pour rester naviguable.
 */
export async function getPitchDetail(project: PitchProject): Promise<ProjectDetailExtra> {
  const supabase = getSupabase()
  if (!supabase) return getProjectDetail(project)

  const { data, error } = await supabase
    .from('pitch_details')
    .select('*')
    .eq('pitch_id', project.id)
    .maybeSingle()
  if (error) throw error
  if (!data) return { ...getProjectDetail(project), offers: [] }

  const row = data as PitchDetailRow
  return {
    longDescription: row.long_description,
    highlights: row.highlights ?? [],
    team: row.team ?? [],
    financials: row.financials ?? [],
    offers: [], // chargées via listOffersForPitch (RLS : réservé aux parties)
    tags: row.tags ?? [],
    fundedPercentage: Number(row.funded_percentage),
    campaignWindow: row.campaign_window,
    nextLiveLabel: row.next_live_label,
  }
}

export interface CreatePitchInput {
  ownerId: string
  title: string
  sector: string
  country: string
  currencyLabel: string
  amountLabel: string
  amountUsdEquivalent: number
  equityOfferedPct: number
  synopsis: string
  pitchDurationMin?: number
}

/** Création d'un pitch (dashboard entrepreneur). */
export async function createPitch(input: CreatePitchInput): Promise<PitchProject> {
  const supabase = getSupabase()
  if (!supabase) {
    throw new Error('Création de pitch indisponible en mode maquette.')
  }

  const { data, error } = await supabase
    .from('pitches')
    .insert({
      owner_id: input.ownerId,
      title: input.title,
      sector: input.sector,
      country: input.country,
      currency_label: input.currencyLabel,
      amount_label: input.amountLabel,
      amount_usd_equivalent: input.amountUsdEquivalent,
      equity_offered_pct: input.equityOfferedPct,
      synopsis: input.synopsis,
      pitch_duration_min: input.pitchDurationMin ?? 2,
    })
    .select('*')
    .single()
  if (error) throw error
  const pitch = mapPitchRow(data as PitchRow)

  await supabase.from('pitch_details').insert({
    pitch_id: pitch.id,
    long_description: input.synopsis,
    highlights: [input.sector, input.country],
    tags: [input.sector, input.country],
    funded_percentage: 0,
    campaign_window: 'Campagne ouverte',
    next_live_label: 'À planifier',
  })

  return pitch
}

/** Rattache une vidéo Cloudflare Stream à un pitch (après upload). */
export async function attachPitchVideo(
  pitchId: string,
  streamVideoId: string,
  status: 'processing' | 'ready' = 'processing',
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const { error } = await supabase
    .from('pitches')
    .update({ stream_video_id: streamVideoId, video_status: status })
    .eq('id', pitchId)
  if (error) throw error
}

/** Rattache une vidéo MP4 hébergée (repli Storage) et la rend lisible tout de suite. */
export async function attachPitchPreview(
  pitchId: string,
  previewUrl: string,
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const { error } = await supabase
    .from('pitches')
    .update({ preview_url: previewUrl, video_status: 'ready' })
    .eq('id', pitchId)
  if (error) throw error
}

/** Incrémente le compteur de vues (RPC security definer). */
export async function incrementPitchViews(pitchId: string): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  await supabase.rpc('increment_pitch_views', { p_pitch_id: pitchId })
}
