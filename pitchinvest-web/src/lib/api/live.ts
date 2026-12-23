/**
 * API live — sessions `live_sessions`, chat Realtime `live_chat_messages`,
 * jeton LiveKit via l'Edge Function `livekit-token`.
 */

import type { RealtimeChannel } from '@supabase/supabase-js'

import type { LiveChatMessage } from '../../content/liveSession'
import { getSupabase } from '../supabase'

export interface LiveSessionRecord {
  id: string
  pitchId: string
  title: string
  status: 'scheduled' | 'live' | 'ended'
  phase: 'pitch' | 'qa' | 'deliberation' | 'offers'
  livekitRoom: string | null
  isInvitationOnly: boolean
}

interface LiveSessionRow {
  id: string
  pitch_id: string
  title: string
  status: 'scheduled' | 'live' | 'ended'
  phase: 'pitch' | 'qa' | 'deliberation' | 'offers'
  livekit_room: string | null
  is_invitation_only: boolean
}

function mapSessionRow(row: LiveSessionRow): LiveSessionRecord {
  return {
    id: row.id,
    pitchId: row.pitch_id,
    title: row.title,
    status: row.status,
    phase: row.phase,
    livekitRoom: row.livekit_room,
    isInvitationOnly: row.is_invitation_only,
  }
}

/** Sessions live d'une liste de pitchs (dashboard porteur / invitations). */
export async function listLiveSessionsForPitches(
  pitchIds: string[],
): Promise<LiveSessionRecord[]> {
  const supabase = getSupabase()
  if (!supabase || pitchIds.length === 0) return []

  const { data, error } = await supabase
    .from('live_sessions')
    .select('*')
    .in('pitch_id', pitchIds)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as LiveSessionRow[]).map(mapSessionRow)
}

/** Session la plus récente d'un pitch (créée à la volée si porteur). */
export async function getLiveSessionForPitch(
  pitchId: string,
): Promise<LiveSessionRecord | null> {
  const supabase = getSupabase()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('live_sessions')
    .select('*')
    .eq('pitch_id', pitchId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data ? mapSessionRow(data as LiveSessionRow) : null
}

/** Crée une session live (porteur uniquement — RLS). */
export async function createLiveSession(
  pitchId: string,
  title: string,
): Promise<LiveSessionRecord> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Live indisponible en mode maquette.')

  const { data, error } = await supabase
    .from('live_sessions')
    .insert({
      pitch_id: pitchId,
      title,
      status: 'live',
      livekit_room: `pitch-${pitchId}-${Date.now().toString(36)}`,
    })
    .select('*')
    .single()
  if (error) throw error
  return mapSessionRow(data as LiveSessionRow)
}

/** Change la phase (porteur uniquement — RLS). */
export async function updateSessionPhase(
  sessionId: string,
  phase: LiveSessionRecord['phase'],
  status?: LiveSessionRecord['status'],
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const patch: Record<string, string> = { phase }
  if (status) patch.status = status
  const { error } = await supabase.from('live_sessions').update(patch).eq('id', sessionId)
  if (error) throw error
}

export interface LiveTokenGrant {
  token: string
  url: string
  room: string
  role: 'porter' | 'jury' | 'spectator'
}

/** Récupère un jeton LiveKit pour rejoindre la room. */
export async function fetchLiveToken(
  sessionId: string,
  role: 'porter' | 'jury' | 'spectator',
): Promise<LiveTokenGrant> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Live indisponible en mode maquette.')

  const { data, error } = await supabase.functions.invoke('livekit-token', {
    body: { sessionId, role },
  })
  if (error) throw error
  if (!data?.token) throw new Error(data?.error ?? 'Jeton LiveKit indisponible.')
  return data as LiveTokenGrant
}

/** Démarre / arrête l'enregistrement du live (porteur uniquement). */
export async function toggleLiveRecording(
  sessionId: string,
  action: 'start' | 'stop',
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const { data, error } = await supabase.functions.invoke('livekit-egress', {
    body: { sessionId, action },
  })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
}

/* ── Chat Realtime ─────────────────────────────────────────────────────────── */

interface ChatRow {
  id: string
  session_id: string
  author_id: string | null
  author_name: string
  avatar: string
  text: string
  tone: LiveChatMessage['tone']
  created_at: string
}

function mapChatRow(row: ChatRow): LiveChatMessage {
  return {
    id: row.id,
    from: row.author_name,
    avatar: row.avatar || row.author_name.slice(0, 2).toUpperCase(),
    text: row.text,
    tone: row.tone,
  }
}

/** Historique du chat d'une session. */
export async function listChatMessages(sessionId: string): Promise<LiveChatMessage[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('live_chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(200)
  if (error) throw error
  return (data as ChatRow[]).map(mapChatRow)
}

/** Envoie un message (persisté + diffusé via Realtime). */
export async function sendChatMessage(input: {
  sessionId: string
  authorId: string
  authorName: string
  avatar?: string
  text: string
  tone?: LiveChatMessage['tone']
}): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const { error } = await supabase.from('live_chat_messages').insert({
    session_id: input.sessionId,
    author_id: input.authorId,
    author_name: input.authorName,
    avatar: input.avatar ?? input.authorName.slice(0, 2).toUpperCase(),
    text: input.text,
    tone: input.tone ?? 'support',
  })
  if (error) throw error
}

/** S'abonne aux nouveaux messages du chat. Retourne la fonction de désinscription. */
export function subscribeToChat(
  sessionId: string,
  onMessage: (message: LiveChatMessage) => void,
): () => void {
  const supabase = getSupabase()
  if (!supabase) return () => {}

  const channel: RealtimeChannel = supabase
    .channel(`live-chat-${sessionId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'live_chat_messages',
        filter: `session_id=eq.${sessionId}`,
      },
      (payload) => onMessage(mapChatRow(payload.new as ChatRow)),
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}

/** S'abonne aux nouvelles offres déposées sur un pitch (annonce en direct). */
export function subscribeToOffers(
  pitchId: string,
  onOffer: (offer: { id: string; amountLabel: string; equityPct: number }) => void,
): () => void {
  const supabase = getSupabase()
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`live-offers-${pitchId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'offers',
        filter: `pitch_id=eq.${pitchId}`,
      },
      (payload) => {
        const row = payload.new as {
          id: string
          amount_label: string
          equity_requested_pct: number
        }
        onOffer({
          id: row.id,
          amountLabel: row.amount_label,
          equityPct: Number(row.equity_requested_pct),
        })
      },
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
