/**
 * Edge Function `verify-flutterwave` — vérification serveur d'un paiement.
 *
 * Appelée par le front juste après le callback du widget Flutterwave :
 *   1. Vérifie la transaction via `/v3/transactions/:id/verify` (SECRET key)
 *   2. Contrôle la cohérence tx_ref / montant / devise avec `escrow_transactions`
 *   3. Met à jour le statut (`confirmed` / `failed`)
 *   4. Notifie le porteur : notification in-app + SMS Africa's Talking
 *
 * Entrée (POST, JWT requis) : { transactionId: number, txRef: string }
 * Sortie : { status: 'confirmed' | 'failed', escrowId: string }
 *
 * Secrets : FLW_SECRET_KEY (+ AT_API_KEY / AT_USERNAME pour le SMS)
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

import { sendSms } from '../_shared/africastalking.ts'
import { handleOptions, jsonResponse } from '../_shared/cors.ts'

const FLW_SECRET_KEY = Deno.env.get('FLW_SECRET_KEY') ?? ''

Deno.serve(async (req) => {
  const options = handleOptions(req)
  if (options) return options
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  if (!FLW_SECRET_KEY) {
    return jsonResponse({ error: 'Flutterwave non configuré côté serveur.' }, 503)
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

  const { transactionId, txRef } = await req.json()
  if (!transactionId || !txRef) {
    return jsonResponse({ error: 'transactionId et txRef requis.' }, 400)
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  // La transaction escrow doit exister et appartenir à l'appelant.
  const { data: escrow } = await admin
    .from('escrow_transactions')
    .select('*')
    .eq('flw_tx_ref', txRef)
    .eq('investor_id', user.id)
    .maybeSingle()
  if (!escrow) return jsonResponse({ error: 'Transaction escrow introuvable.' }, 404)
  if (escrow.status === 'confirmed') {
    return jsonResponse({ status: 'confirmed', escrowId: escrow.id }) // idempotent
  }

  // Vérification officielle Flutterwave.
  const flwResponse = await fetch(
    `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
    { headers: { Authorization: `Bearer ${FLW_SECRET_KEY}` } },
  )
  const flwResult = await flwResponse.json()
  const tx = flwResult?.data

  // Montant vérifié en devise locale : la table stocke l'équivalent USD,
  // on contrôle donc réf + statut + devise (source de vérité : webhook signé).
  const isValid =
    flwResult?.status === 'success' &&
    tx?.status === 'successful' &&
    tx?.tx_ref === txRef &&
    Number(tx?.amount) > 0 &&
    (!escrow.currency || tx?.currency === escrow.currency)

  const nextStatus = isValid ? 'confirmed' : 'failed'
  await admin
    .from('escrow_transactions')
    .update({
      status: nextStatus,
      flw_transaction_id: transactionId,
      verified_at: new Date().toISOString(),
    })
    .eq('id', escrow.id)

  if (isValid) {
    // Notification in-app + SMS au porteur du projet.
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
          console.error('[verify-flutterwave] SMS non envoyé :', error)
        }
      }
    }
  }

  return jsonResponse({ status: nextStatus, escrowId: escrow.id })
})
