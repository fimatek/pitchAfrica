/**
 * Helpers Flutterwave — uniquement la partie front (Standard inline).
 *
 * Architecture :
 *  - On expose une fonction pure `buildFlutterwaveConfig()` qui construit l'objet
 *    `FlutterwaveConfig` à passer à `useFlutterwave()` (hook officiel du SDK).
 *  - La vérification "officielle" du paiement (`/v3/transactions/:id/verify`) doit
 *    se faire côté serveur avec la SECRET key — jamais ici. En attendant ce
 *    back-end, le front se contente du statut renvoyé par le widget (`successful`),
 *    et la transaction est ensuite enregistrée dans Supabase via `escrow_transactions`.
 *
 * Recommandé : héberger une Edge Function Supabase `verify-flutterwave` qui :
 *   1. Reçoit `transaction_id`, le vérifie côté Flutterwave,
 *   2. Met à jour `escrow_transactions.status` à `confirmed` ou `failed`,
 *   3. Déclenche l'envoi SMS au porteur (Twilio).
 */

import type { FlutterWaveTypes } from 'flutterwave-react-v3'

import { env } from './env'

export interface BuildFlutterwaveConfigInput {
  projectId: string
  amountLocal: number
  currency: string
  customerEmail: string
  customerPhone: string
  customerName: string
  /** Référence unique générée localement (sera persistée dans `escrow_transactions`). */
  txRef: string
  /** Limite les modes de paiement affichés. Cf. doc Flutterwave. */
  paymentOptions?: string
}

export type FlutterwaveConfig = FlutterWaveTypes.FlutterwaveConfig
export type FlutterwaveResponse = FlutterWaveTypes.FlutterWaveResponse

/** Construit l'objet config à passer à `useFlutterwave`. */
export function buildFlutterwaveConfig(
  input: BuildFlutterwaveConfigInput,
): FlutterwaveConfig {
  return {
    public_key: env.flutterwave.publicKey,
    tx_ref: input.txRef,
    amount: Math.max(1, Math.round(input.amountLocal)),
    currency: input.currency,
    payment_options:
      input.paymentOptions ?? 'card, mobilemoneyghana, mobilemoneyfranco, mobilemoneyuganda, ussd',
    redirect_url:
      env.flutterwave.redirectUrl && !env.flutterwave.redirectUrl.includes('localhost')
        ? env.flutterwave.redirectUrl
        : `${window.location.origin}/investisseur`,
    customer: {
      email: input.customerEmail || 'demo@pitchinvest.com',
      phone_number: input.customerPhone || '00000000',
      name: input.customerName || 'PitchInvest Investor',
    },
    customizations: {
      title: 'PitchInvest · Escrow',
      description: `Première tranche du deal ${input.projectId}`,
      logo: window.location.origin + '/pitchinvest-favicon.svg',
    },
    meta: {
      project_id: input.projectId,
      source: 'pitchinvest-web',
    },
  }
}

/** Génère une référence unique pour `tx_ref`. */
export function generateTxRef(projectId: string): string {
  const stamp = Date.now().toString(36).toUpperCase()
  const noise = Math.random().toString(36).slice(2, 6).toUpperCase()
  const slug = projectId.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()
  return `PA-${slug || 'DEAL'}-${stamp}-${noise}`
}
