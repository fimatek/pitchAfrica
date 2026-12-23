/**
 * Edge Function `stream-webhook` — notifications Cloudflare Stream.
 *
 * Configurer dans Cloudflare : Stream → Webhooks → URL de cette fonction.
 * Cloudflare signe chaque requête avec `Webhook-Signature` (HMAC SHA-256).
 *
 * À la fin du transcodage (`state: ready`), on marque le pitch comme lisible
 * et on enregistre durée + miniature.
 *
 * Secrets : CF_WEBHOOK_SECRET (fourni par l'API Cloudflare à la création du webhook)
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CF_WEBHOOK_SECRET = Deno.env.get('CF_WEBHOOK_SECRET') ?? ''

async function verifySignature(req: Request, rawBody: string): Promise<boolean> {
  if (!CF_WEBHOOK_SECRET) return true // dev : pas de secret configuré
  const header = req.headers.get('Webhook-Signature') ?? ''
  const parts = Object.fromEntries(
    header.split(',').map((part) => part.split('=') as [string, string]),
  )
  const time = parts['time']
  const signature = parts['sig1']
  if (!time || !signature) return false

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(CF_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${time}.${rawBody}`))
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return expected === signature
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const rawBody = await req.text()
  if (!(await verifySignature(req, rawBody))) {
    return new Response('Invalid signature', { status: 401 })
  }

  const payload = JSON.parse(rawBody)
  const videoId: string | undefined = payload?.uid
  const state: string | undefined = payload?.status?.state
  if (!videoId) return new Response('Missing uid', { status: 400 })

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  if (state === 'ready') {
    await admin
      .from('pitches')
      .update({
        video_status: 'ready',
        video_duration_s: Math.round(Number(payload?.duration ?? 0)) || null,
        thumbnail_url: payload?.thumbnail ?? null,
      })
      .eq('stream_video_id', videoId)
  } else if (state === 'error') {
    await admin
      .from('pitches')
      .update({ video_status: 'error' })
      .eq('stream_video_id', videoId)
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
