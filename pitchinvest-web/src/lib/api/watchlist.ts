/**
 * API watchlist — pitchs sauvegardés par un investisseur.
 */

import { getSupabase } from '../supabase'

export interface WatchlistEntry {
  pitchId: string
  note: string
  savedAt: string
}

export async function listWatchlist(investorId: string): Promise<WatchlistEntry[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('watchlist')
    .select('pitch_id, note, created_at')
    .eq('investor_id', investorId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as Array<{ pitch_id: string; note: string; created_at: string }>).map(
    (row) => ({ pitchId: row.pitch_id, note: row.note, savedAt: row.created_at }),
  )
}

/** Ajoute ou retire un pitch de la watchlist. Retourne l'état final (sauvegardé ?). */
export async function toggleWatchlist(
  investorId: string,
  pitchId: string,
  note = '',
): Promise<boolean> {
  const supabase = getSupabase()
  if (!supabase) return false

  const { data, error } = await supabase
    .from('watchlist')
    .select('pitch_id')
    .eq('investor_id', investorId)
    .eq('pitch_id', pitchId)
    .maybeSingle()
  if (error) throw error

  if (data) {
    const { error: delError } = await supabase
      .from('watchlist')
      .delete()
      .eq('investor_id', investorId)
      .eq('pitch_id', pitchId)
    if (delError) throw delError
    return false
  }

  const { error: insError } = await supabase
    .from('watchlist')
    .insert({ investor_id: investorId, pitch_id: pitchId, note })
  if (insError) throw insError
  return true
}
