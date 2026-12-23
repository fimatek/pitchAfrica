/**
 * Edge Function `send-sms` — Hook Auth Supabase « Send SMS ».
 *
 * Supabase Auth appelle cette fonction à chaque `signInWithOtp({ phone })` :
 * elle relaie le code OTP via Africa's Talking (délivrabilité et coût bien
 * meilleurs que Twilio sur les numéros africains).
 *
 * Secrets attendus (supabase secrets set …) :
 *  - AT_API_KEY            clé API Africa's Talking
 *  - AT_USERNAME           username Africa's Talking (`sandbox` en test)
 *  - AT_SENDER_ID          (optionnel) sender ID approuvé
 *  - SEND_SMS_HOOK_SECRET  secret du hook (dashboard Auth → Hooks), format `v1,whsec_…`
 *
 * Doc hook : https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook
 */

import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0'

import { sendSms } from '../_shared/africastalking.ts'

const HOOK_SECRET = (Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '').replace(
  'v1,whsec_',
  '',
)

interface SendSmsHookPayload {
  user: { phone: string }
  sms: { otp: string }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const rawBody = await req.text()

  // Vérification de la signature du hook (obligatoire en production).
  let payload: SendSmsHookPayload
  try {
    if (HOOK_SECRET) {
      const wh = new Webhook(HOOK_SECRET)
      payload = wh.verify(
        rawBody,
        Object.fromEntries(req.headers),
      ) as SendSmsHookPayload
    } else {
      payload = JSON.parse(rawBody) as SendSmsHookPayload
    }
  } catch (err) {
    console.error('[send-sms] signature invalide :', err)
    return new Response(JSON.stringify({ error: 'Invalid signature' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const phone = payload.user?.phone?.startsWith('+')
    ? payload.user.phone
    : `+${payload.user?.phone ?? ''}`
  const otp = payload.sms?.otp

  if (!phone || !otp) {
    return new Response(JSON.stringify({ error: 'Missing phone or otp' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const message = `PitchInvest : votre code de connexion est ${otp}. Il expire dans 5 minutes.`

  const result = await sendSms(phone, message)
  if (!result.ok) {
    console.error('[send-sms] échec Africa\'s Talking :', result.detail)
    return new Response(
      JSON.stringify({
        error: { http_code: 500, message: result.detail ?? 'SMS provider error' },
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )
  }

  // Réponse vide 200 = succès pour le hook Supabase.
  return new Response(JSON.stringify({}), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})
