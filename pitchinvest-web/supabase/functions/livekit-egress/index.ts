/**
 * Edge Function `livekit-egress` — enregistrement du live pour le replay.
 *
 * Démarre un Room Composite Egress LiveKit diffusé en RTMPS vers un
 * Live Input Cloudflare Stream (mode enregistrement automatique). La vidéo
 * enregistrée devient un asset Stream classique, réutilisé dans le feed.
 *
 * Entrée (POST, JWT requis, porteur uniquement) :
 *   { sessionId: string, action: 'start' | 'stop' }
 * Sortie : { egressId?: string, liveInputId?: string }
 *
 * Secrets : LIVEKIT_API_KEY, LIVEKIT_API_SECRET, LIVEKIT_URL,
 *           CF_ACCOUNT_ID, CF_STREAM_TOKEN
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { EgressClient, StreamProtocol } from 'https://esm.sh/livekit-server-sdk@2'

import {
  cloudflareErrorMessage,
  resolveCloudflareAccountId,
} from '../_shared/cloudflare.ts'
import { handleOptions, jsonResponse } from '../_shared/cors.ts'

const LIVEKIT_URL = Deno.env.get('LIVEKIT_URL') ?? ''
const LIVEKIT_API_KEY = Deno.env.get('LIVEKIT_API_KEY') ?? ''
const LIVEKIT_API_SECRET = Deno.env.get('LIVEKIT_API_SECRET') ?? ''
const CF_ACCOUNT_ID = Deno.env.get('CF_ACCOUNT_ID') ?? ''
const CF_STREAM_TOKEN = Deno.env.get('CF_STREAM_TOKEN') ?? ''

Deno.serve(async (req) => {
  const options = handleOptions(req)
  if (options) return options
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  if (!LIVEKIT_API_KEY || !CF_STREAM_TOKEN) {
    return jsonResponse({ error: 'Egress non configuré côté serveur.' }, 503)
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

  const { sessionId, action } = await req.json()
  if (!sessionId || !['start', 'stop'].includes(action)) {
    return jsonResponse({ error: 'sessionId et action (start|stop) requis.' }, 400)
  }

  const { data: session } = await supabase
    .from('live_sessions')
    .select('id, livekit_room, replay_stream_video_id, pitch_id, pitches(owner_id)')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session) return jsonResponse({ error: 'Session introuvable.' }, 404)
  const ownerId = (session as { pitches?: { owner_id?: string } }).pitches?.owner_id
  if (ownerId !== user.id) {
    return jsonResponse({ error: 'Seul le porteur peut gérer l’enregistrement.' }, 403)
  }

  const egress = new EgressClient(
    LIVEKIT_URL.replace('wss://', 'https://'),
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
  )
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  if (action === 'stop') {
    const active = await egress.listEgress({ roomName: session.livekit_room ?? '', active: true })
    for (const item of active) {
      await egress.stopEgress(item.egressId)
    }
    await admin.from('live_sessions').update({ status: 'ended' }).eq('id', sessionId)
    return jsonResponse({ stopped: active.length })
  }

  // 1) Live Input Cloudflare Stream avec enregistrement automatique.
  const account = await resolveCloudflareAccountId(CF_STREAM_TOKEN, CF_ACCOUNT_ID)
  if (!account.id) {
    return jsonResponse({ error: account.error }, 503)
  }

  const cfResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account.id}/stream/live_inputs`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CF_STREAM_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        meta: { name: `live-${sessionId}` },
        recording: { mode: 'automatic', timeoutSeconds: 30 },
      }),
    },
  )
  const cfResult = await cfResponse.json()
  if (!cfResponse.ok || !cfResult?.success) {
    const detail = cloudflareErrorMessage(cfResult)
    console.error('[livekit-egress] échec live input :', JSON.stringify(cfResult))
    return jsonResponse(
      { error: `Échec de création du Live Input Cloudflare. ${detail}` },
      502,
    )
  }
  const rtmps = cfResult.result.rtmps // { url, streamKey }

  // 2) Room Composite Egress → RTMPS Cloudflare.
  const info = await egress.startRoomCompositeEgress(
    session.livekit_room ?? '',
    {
      stream: {
        protocol: StreamProtocol.RTMP,
        urls: [`${rtmps.url}${rtmps.streamKey}`],
      },
    },
    { layout: 'speaker' },
  )

  // 3) Référence du replay sur la session (l'asset enregistré est rattaché au live input).
  await admin
    .from('live_sessions')
    .update({ replay_stream_video_id: cfResult.result.uid })
    .eq('id', sessionId)

  return jsonResponse({ egressId: info.egressId, liveInputId: cfResult.result.uid })
})
