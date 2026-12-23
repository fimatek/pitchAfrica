/**
 * Edge Function `livekit-token` — délivre un jeton d'accès LiveKit.
 *
 * Rôles :
 *  - `porter`     : porteur du pitch → peut publier caméra/micro/écran
 *  - `jury`       : investisseur invité → peut publier caméra/micro
 *  - `spectator`  : tout utilisateur connecté → subscribe uniquement + chat data
 *
 * Entrée (POST, JWT requis) : { sessionId: string, role?: 'porter'|'jury'|'spectator' }
 * Sortie : { token: string, url: string, room: string, role: string }
 *
 * Secrets : LIVEKIT_API_KEY, LIVEKIT_API_SECRET, LIVEKIT_URL
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { AccessToken } from 'https://esm.sh/livekit-server-sdk@2'

import { handleOptions, jsonResponse } from '../_shared/cors.ts'

const LIVEKIT_API_KEY = Deno.env.get('LIVEKIT_API_KEY') ?? ''
const LIVEKIT_API_SECRET = Deno.env.get('LIVEKIT_API_SECRET') ?? ''
const LIVEKIT_URL = Deno.env.get('LIVEKIT_URL') ?? ''

Deno.serve(async (req) => {
  const options = handleOptions(req)
  if (options) return options
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return jsonResponse({ error: 'LiveKit non configuré côté serveur.' }, 503)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } },
  )
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return jsonResponse({ error: 'Non authentifié.' }, 401)

  const { sessionId, role: requestedRole = 'spectator' } = await req.json()
  if (!sessionId) return jsonResponse({ error: 'sessionId manquant.' }, 400)

  // Vérifie la session et le propriétaire du pitch associé.
  const { data: session } = await supabase
    .from('live_sessions')
    .select('id, livekit_room, status, pitch_id, pitches(owner_id)')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session) return jsonResponse({ error: 'Session live introuvable.' }, 404)

  const ownerId = (session as { pitches?: { owner_id?: string } }).pitches?.owner_id
  const isOwner = ownerId === user.id

  // Le rôle `porter` n'est accordé qu'au vrai propriétaire du pitch.
  const role = requestedRole === 'porter' && isOwner ? 'porter' : requestedRole === 'jury' ? 'jury' : 'spectator'
  const canPublish = role === 'porter' || role === 'jury'

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle()

  const room = session.livekit_room ?? `pitch-${session.pitch_id}`
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: user.id,
    name: profile?.full_name ?? 'Participant PitchInvest',
    metadata: JSON.stringify({ role }),
    ttl: '2h',
  })
  token.addGrant({
    room,
    roomJoin: true,
    canPublish,
    canPublishData: true, // réactions/chat data channel pour tous
    canSubscribe: true,
    roomAdmin: role === 'porter',
  })

  return jsonResponse({
    token: await token.toJwt(),
    url: LIVEKIT_URL,
    room,
    role,
  })
})
