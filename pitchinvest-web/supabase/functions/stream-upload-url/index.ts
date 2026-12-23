/**
 * Edge Function `stream-upload-url` — Direct Creator Upload Cloudflare Stream.
 *
 * Le navigateur demande ici une URL d'upload one-shot, puis envoie la vidéo
 * directement chez Cloudflare (aucun octet ne transite par Supabase). La clé
 * API Cloudflare reste côté serveur.
 *
 * Entrée  (POST, JWT requis) : { pitchId: string, maxDurationSeconds?: number }
 * Sortie  : { uploadUrl: string, videoId: string }
 *
 * Secrets : CF_ACCOUNT_ID, CF_STREAM_TOKEN (token API avec permission Stream:Edit)
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

import { handleOptions, jsonResponse } from '../_shared/cors.ts'

const CF_ACCOUNT_ID = Deno.env.get('CF_ACCOUNT_ID') ?? ''
const CF_STREAM_TOKEN = Deno.env.get('CF_STREAM_TOKEN') ?? ''

Deno.serve(async (req) => {
  const options = handleOptions(req)
  if (options) return options
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  if (!CF_ACCOUNT_ID || !CF_STREAM_TOKEN) {
    return jsonResponse({ error: 'Cloudflare Stream non configuré côté serveur.' }, 503)
  }

  // Authentification : l'appelant doit être le propriétaire du pitch.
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

  const { pitchId, maxDurationSeconds = 240 } = await req.json()
  if (!pitchId) return jsonResponse({ error: 'pitchId manquant.' }, 400)

  const { data: pitch } = await supabase
    .from('pitches')
    .select('id, owner_id')
    .eq('id', pitchId)
    .maybeSingle()
  if (!pitch || pitch.owner_id !== user.id) {
    return jsonResponse({ error: 'Pitch introuvable ou non autorisé.' }, 403)
  }

  // Direct Creator Upload : https://developers.cloudflare.com/stream/uploading-videos/direct-creator-uploads/
  const cfResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/stream/direct_upload`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CF_STREAM_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maxDurationSeconds,
        creator: user.id,
        meta: { pitchId, source: 'pitchinvest-web' },
      }),
    },
  )

  const cfResult = await cfResponse.json()
  if (!cfResponse.ok || !cfResult?.success) {
    console.error('[stream-upload-url] échec Cloudflare :', JSON.stringify(cfResult))
    return jsonResponse({ error: 'Échec de création de l’upload Cloudflare.' }, 502)
  }

  // Marque le pitch en cours d'upload (service role pour ignorer la RLS UPDATE).
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )
  await admin
    .from('pitches')
    .update({ stream_video_id: cfResult.result.uid, video_status: 'uploading' })
    .eq('id', pitchId)

  return jsonResponse({
    uploadUrl: cfResult.result.uploadURL,
    videoId: cfResult.result.uid,
  })
})
