/**
 * API offers — offres d'investissement (fiche projet, dashboards, live).
 * RLS : visibles uniquement par l'investisseur auteur et le porteur du pitch.
 */

import type { OfferStatus } from '../../content/projectDetails'
import { getSupabase } from '../supabase'

import { mapPitchRow } from './pitches'
import {
  timeAgoLabel,
  type OfferRow,
  type PitchOffer,
  type PitchProject,
  type PitchRow,
} from './types'

function mapOfferRow(row: OfferRow): PitchOffer {
  return {
    id: row.id,
    pitchId: row.pitch_id,
    investorId: row.investor_id,
    investorName: row.investor_name,
    investorRole: row.investor_role,
    investorCountry: row.investor_country,
    amountLabel: row.amount_label,
    amountUsdEquivalent: Number(row.amount_usd_equivalent),
    equityRequestedPct: Number(row.equity_requested_pct),
    conditions: row.conditions ?? [],
    status: row.status,
    submittedAgoLabel: timeAgoLabel(row.created_at),
    reputation: row.reputation ?? undefined,
  }
}

/** Offres visibles pour un pitch (le porteur voit tout, l'investisseur les siennes). */
export async function listOffersForPitch(pitchId: string): Promise<PitchOffer[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('pitch_id', pitchId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as OfferRow[]).map(mapOfferRow)
}

/** Offres émises par l'investisseur connecté (dashboard investisseur). */
export async function listMyOffers(investorId: string): Promise<PitchOffer[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('investor_id', investorId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as OfferRow[]).map(mapOfferRow)
}

/** Offre enrichie du pitch associé (dashboard entrepreneur). */
export interface OwnerOfferWithPitch extends PitchOffer {
  project: PitchProject
}

/** Toutes les offres reçues sur les pitchs du porteur connecté. */
export async function listOffersForOwner(ownerId: string): Promise<OwnerOfferWithPitch[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('offers')
    .select('*, pitches!inner(*)')
    .eq('pitches.owner_id', ownerId)
    .order('created_at', { ascending: false })
  if (error) throw error

  return (data as Array<OfferRow & { pitches: PitchRow }>).map((row) => ({
    ...mapOfferRow(row),
    project: mapPitchRow(row.pitches),
  }))
}

export interface CreateOfferInput {
  pitchId: string
  investorId: string
  investorName: string
  investorRole?: string
  investorCountry?: string
  amountLabel: string
  amountUsdEquivalent: number
  equityRequestedPct: number
  conditions: string[]
  liveSessionId?: string
}

/** Dépôt d'une offre (fiche projet ou live). */
export async function createOffer(input: CreateOfferInput): Promise<PitchOffer> {
  const supabase = getSupabase()
  if (!supabase) {
    throw new Error('Dépôt d’offre indisponible en mode maquette.')
  }

  const { data, error } = await supabase
    .from('offers')
    .insert({
      pitch_id: input.pitchId,
      investor_id: input.investorId,
      live_session_id: input.liveSessionId ?? null,
      investor_name: input.investorName,
      investor_role: input.investorRole ?? '',
      investor_country: input.investorCountry ?? '',
      amount_label: input.amountLabel,
      amount_usd_equivalent: input.amountUsdEquivalent,
      equity_requested_pct: input.equityRequestedPct,
      conditions: input.conditions,
    })
    .select('*')
    .single()
  if (error) throw error
  return mapOfferRow(data as OfferRow)
}

/** Réponse du porteur : accepter / contre-proposer / refuser. */
export async function respondToOffer(
  offerId: string,
  status: OfferStatus,
  counter?: { amountLabel?: string; equityPct?: number; message?: string },
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return

  const { error } = await supabase
    .from('offers')
    .update({
      status,
      counter_amount_label: counter?.amountLabel ?? null,
      counter_equity_pct: counter?.equityPct ?? null,
      counter_message: counter?.message ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', offerId)
  if (error) throw error
}
