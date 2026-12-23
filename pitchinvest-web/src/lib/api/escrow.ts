/**
 * API escrow — transactions Flutterwave persistées dans `escrow_transactions`,
 * projetées vers le format `PortfolioDeal` du dashboard investisseur.
 */

import type {
  DealMilestone,
  DealStatus,
  PaymentChannel,
  PortfolioDeal,
} from '../../content/dashboardInvestor'
import { getSupabase } from '../supabase'

import { timeAgoLabel } from './types'

export interface EscrowRow {
  id: string
  project_id: string
  investor_id: string | null
  amount_usd: number
  equity_pct: number
  currency: string
  channel: string
  flw_tx_ref: string
  flw_transaction_id: number | null
  status: 'pending' | 'confirmed' | 'failed' | 'released' | 'disputed'
  created_at: string
}

const CHANNELS: PaymentChannel[] = ['mtn', 'orange', 'wave', 'mpesa', 'stripe', 'flutterwave']

function milestoneFor(row: EscrowRow): DealMilestone {
  const status =
    row.status === 'released'
      ? 'released'
      : row.status === 'disputed'
        ? 'disputed'
        : row.status === 'confirmed'
          ? 'pending_validation'
          : 'locked'
  return {
    id: row.id,
    label: 'Première tranche (escrow)',
    percentage: 100,
    amountUsd: Number(row.amount_usd),
    status,
    dueLabel: timeAgoLabel(row.created_at),
    hint:
      row.status === 'pending'
        ? 'Paiement en attente de vérification Flutterwave.'
        : undefined,
  }
}

function dealStatusFor(row: EscrowRow): DealStatus {
  if (row.status === 'released') return 'on_track'
  if (row.status === 'disputed') return 'late'
  return 'awaiting_milestone'
}

export function mapEscrowRowToDeal(row: EscrowRow): PortfolioDeal {
  const channel = (CHANNELS.includes(row.channel as PaymentChannel)
    ? row.channel
    : 'flutterwave') as PaymentChannel
  return {
    id: row.id,
    projectId: row.project_id,
    signedAtLabel: timeAgoLabel(row.created_at),
    amountUsd: Number(row.amount_usd),
    amountLabel: `${Number(row.amount_usd).toLocaleString('fr-FR')} USD`,
    equityPct: Number(row.equity_pct),
    status: dealStatusFor(row),
    paymentChannel: channel,
    milestones: [milestoneFor(row)],
    performanceLabel: 'Suivi en cours',
    performanceTrend: 'flat',
    nextAction:
      row.status === 'confirmed'
        ? 'Valider la libération de la première tranche'
        : undefined,
  }
}

/** Portefeuille réel de l'investisseur (transactions non échouées). */
export async function listPortfolio(investorId: string): Promise<PortfolioDeal[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('escrow_transactions')
    .select('*')
    .eq('investor_id', investorId)
    .neq('status', 'failed')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as EscrowRow[]).map(mapEscrowRowToDeal)
}

/**
 * Vérification serveur du paiement (Edge Function `verify-flutterwave`) :
 * la SECRET key Flutterwave n'existe que côté serveur.
 */
export async function verifyFlutterwavePayment(
  transactionId: number | string,
  txRef: string,
): Promise<'confirmed' | 'failed'> {
  const supabase = getSupabase()
  if (!supabase) return 'failed'
  const { data, error } = await supabase.functions.invoke('verify-flutterwave', {
    body: { transactionId, txRef },
  })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return data?.status === 'confirmed' ? 'confirmed' : 'failed'
}

/** Libère ou conteste un jalon (transaction confirmée uniquement — RLS). */
export async function updateEscrowMilestone(
  escrowId: string,
  action: 'release' | 'dispute',
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return
  const { error } = await supabase
    .from('escrow_transactions')
    .update({ status: action === 'release' ? 'released' : 'disputed' })
    .eq('id', escrowId)
  if (error) throw error
}
