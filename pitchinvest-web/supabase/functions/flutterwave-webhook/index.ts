/**
 * Edge Function `flutterwave-webhook` — source de vérité des paiements.
 *
 * Configurer dans le dashboard Flutterwave : Settings → Webhooks → URL de
 * cette fonction + « secret hash ». Chaque requête est authentifiée par
 * l'en-tête `verif-hash` (comparaison avec FLW_VERIF_HASH).
 *
 * Idempotent : une transaction déjà `confirmed` n'est jamais retraitée.
 *
 * Secrets : FLW_SECRET_HASH, FLW_SECRET_KEY
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

import { sendSms } from '../_shared/africastalking.ts'

const FLW_SECRET_HASH = Deno.env.get('FLW_SECRET_HASH') ?? ''
const FLW_SECRET_KEY = Deno.env.get('FLW_SECRET_KEY') ?? ''

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  // Authentification du webhook (verif-hash défini dans le dashboard Flutterwave).
  const signature = req.headers.get('verif-hash')
  if (!FLW_SECRET_HASH || signature !== FLW_SECRET_HASH) {
    return new Response('Invalid signature', { status: 401 })
  }

  const payload = await req.json()
  const event: string = payload?.event ?? ''
  const tx = payload?.data
  if (!event.startsWith('charge.') || !tx?.tx_ref) {
    return new Response(JSON.stringify({ ignored: true }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  const { data: escrow } = await admin
    .from('escrow_transactions')
    .select('*')
    .eq('flw_tx_ref', tx.tx_ref)
    .maybeSingle()
  if (!escrow) return new Response(JSON.stringify({ ignored: true }), { status: 200 })

  // Idempotence : ne jamais rétrograder une transaction déjà confirmée/libérée.
  if (['confirmed', 'released'].includes(escrow.status)) {
    return new Response(JSON.stringify({ ok: true, already: escrow.status }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Re-vérification côté API (recommandé même sur webhook signé).
  let verifiedStatus: 'confirmed' | 'failed' =
    tx.status === 'successful' ? 'confirmed' : 'failed'
  if (FLW_SECRET_KEY && tx.id) {
    try {
      const check = await fetch(
        `https://api.flutterwave.com/v3/transactions/${tx.id}/verify`,
        { headers: { Authorization: `Bearer ${FLW_SECRET_KEY}` } },
      )
      const result = await check.json()
      verifiedStatus =
        result?.status === 'success' &&
        result?.data?.status === 'successful' &&
        result?.data?.tx_ref === tx.tx_ref
          ? 'confirmed'
          : 'failed'
    } catch {
      /* on garde le statut du payload en dernier recours */
    }
  }

  await admin
    .from('escrow_transactions')
    .update({
      status: verifiedStatus,
      flw_transaction_id: tx.id ?? null,
      verified_at: new Date().toISOString(),
    })
    .eq('id', escrow.id)

  if (verifiedStatus === 'confirmed') {
    const { data: pitch } = await admin
      .from('pitches')
      .select('id, title, owner_id')
      .eq('id', escrow.project_id)
      .maybeSingle()

    if (pitch?.owner_id) {
      await admin.from('notifications').insert({
        user_id: pitch.owner_id,
        type: 'payment_confirmed',
        title: 'Fonds sécurisés en escrow',
        body: `${Number(escrow.amount_usd).toLocaleString('fr-FR')} USD déposés pour « ${pitch.title} ».`,
        link: `/projet/${pitch.id}`,
      })

      const { data: ownerProfile } = await admin
        .from('profiles')
        .select('phone')
        .eq('id', pitch.owner_id)
        .maybeSingle()
      if (ownerProfile?.phone) {
        try {
          await sendSms(
            ownerProfile.phone,
            `PitchInvest : ${Number(escrow.amount_usd).toLocaleString('fr-FR')} USD viennent d'être sécurisés en escrow pour « ${pitch.title} ».`,
          )
        } catch (error) {
          console.error('[flutterwave-webhook] SMS non envoyé :', error)
        }
      }
    }
  } else if (escrow.investor_id) {
    await admin.from('notifications').insert({
      user_id: escrow.investor_id,
      type: 'payment_failed',
      title: 'Paiement non confirmé',
      body: `La transaction ${tx.tx_ref} n'a pas pu être vérifiée. Aucun fonds n'a été déplacé.`,
      link: '/paiement',
    })
  }

  return new Response(JSON.stringify({ ok: true, status: verifiedStatus }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
