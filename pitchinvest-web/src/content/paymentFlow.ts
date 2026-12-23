/**
 * Métadonnées du tunnel paiement & escrow (écran 7).
 *
 * Reste 100 % mock : devises, canaux mobile money / carte, jalons par défaut,
 * commission plateforme. Aucune API tierce (Flutterwave, Stripe, MoMo)
 * branchée — l'objectif est de matérialiser le parcours côté UI.
 */

import {
  type DealMilestone,
  type MilestoneStatus,
  type PaymentChannel,
  PAYMENT_CHANNEL_META,
} from './dashboardInvestor'
import { MOCK_PITCH_PROJECTS, type PitchProjectMock } from './mockProjects'

export type SupportedCurrency = 'USD' | 'EUR' | 'XOF' | 'KES' | 'NGN' | 'GHS'

export interface CurrencyMeta {
  code: SupportedCurrency
  label: string
  /** Taux fictif : 1 USD = `rate` unités de la devise locale. */
  rate: number
  /** Précision d'affichage (0 pour CFA / NGN, 2 pour USD/EUR). */
  decimals: number
  /** Symbole / suffixe pour affichage rapide. */
  symbol: string
}

export const CURRENCIES: Record<SupportedCurrency, CurrencyMeta> = {
  USD: { code: 'USD', label: 'Dollar US', rate: 1, decimals: 2, symbol: 'USD' },
  EUR: { code: 'EUR', label: 'Euro', rate: 0.93, decimals: 2, symbol: '€' },
  XOF: { code: 'XOF', label: 'Franc CFA (UEMOA)', rate: 595, decimals: 0, symbol: 'CFA' },
  KES: { code: 'KES', label: 'Shilling kényan', rate: 130, decimals: 0, symbol: 'KSh' },
  NGN: { code: 'NGN', label: 'Naira nigérian', rate: 1500, decimals: 0, symbol: '₦' },
  GHS: { code: 'GHS', label: 'Cedi ghanéen', rate: 12, decimals: 2, symbol: 'GH₵' },
}

export const CURRENCY_ORDER: SupportedCurrency[] = [
  'USD',
  'EUR',
  'XOF',
  'KES',
  'NGN',
  'GHS',
]

/** Catégorisation des moyens de paiement (UI : 2 colonnes). */
export type PaymentFamily = 'mobile_money' | 'card'

export interface PaymentChannelOption {
  channel: PaymentChannel
  family: PaymentFamily
  /** Indicatifs téléphoniques (UI : sélecteur pays pour mobile money). */
  dialingHints: string[]
  /** Devises locales rapides (juste pour affichage). */
  currencies: SupportedCurrency[]
  /** Délai annoncé de réception. */
  settlementHint: string
}

export const PAYMENT_OPTIONS: PaymentChannelOption[] = [
  {
    channel: 'mtn',
    family: 'mobile_money',
    dialingHints: ['+223 · Mali', '+225 · Côte d’Ivoire', '+226 · Burkina'],
    currencies: ['XOF'],
    settlementHint: 'Réception sous 2 min',
  },
  {
    channel: 'orange',
    family: 'mobile_money',
    dialingHints: ['+221 · Sénégal', '+225 · Côte d’Ivoire'],
    currencies: ['XOF'],
    settlementHint: 'Réception sous 5 min',
  },
  {
    channel: 'wave',
    family: 'mobile_money',
    dialingHints: ['+221 · Sénégal', '+225 · Côte d’Ivoire'],
    currencies: ['XOF'],
    settlementHint: 'Réception instantanée',
  },
  {
    channel: 'mpesa',
    family: 'mobile_money',
    dialingHints: ['+254 · Kenya', '+255 · Tanzanie'],
    currencies: ['KES'],
    settlementHint: 'Réception sous 1 min',
  },
  {
    channel: 'stripe',
    family: 'card',
    dialingHints: [],
    currencies: ['USD', 'EUR'],
    settlementHint: 'Réception J+1 ouvré',
  },
  {
    channel: 'flutterwave',
    family: 'card',
    dialingHints: [],
    currencies: ['USD', 'NGN', 'GHS', 'XOF'],
    settlementHint: 'Réception J+2 ouvré',
  },
]

export function getPaymentOption(channel: PaymentChannel): PaymentChannelOption | undefined {
  return PAYMENT_OPTIONS.find((option) => option.channel === channel)
}

export function getChannelLabel(channel: PaymentChannel): string {
  return PAYMENT_CHANNEL_META[channel].label
}

export function getChannelSubtitle(channel: PaymentChannel): string {
  return PAYMENT_CHANNEL_META[channel].subtitle
}

/** Convertit un montant USD vers la devise demandée (taux fictif). */
export function convertFromUsd(amountUsd: number, code: SupportedCurrency): number {
  return amountUsd * CURRENCIES[code].rate
}

/** Formate un montant dans la devise locale (sans dépendance externe). */
export function formatCurrency(amount: number, code: SupportedCurrency): string {
  const meta = CURRENCIES[code]
  const rounded =
    meta.decimals === 0
      ? Math.round(amount)
      : Math.round(amount * 10 ** meta.decimals) / 10 ** meta.decimals
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: meta.decimals,
    minimumFractionDigits: meta.decimals,
  }).format(rounded)
  return `${formatted} ${meta.symbol}`
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Jalons par défaut + commission
 * ──────────────────────────────────────────────────────────────────────────── */

/** Commission plateforme par défaut (entre 2 % et 5 %). */
export const DEFAULT_COMMISSION_PCT = 3
export const COMMISSION_RANGE = { min: 2, max: 5 } as const

export interface MilestoneTemplate {
  id: string
  label: string
  percentage: number
  hint: string
  /** Statut initial — la signature est libérée tout de suite. */
  initialStatus: MilestoneStatus
  dueLabel: string
}

export const DEFAULT_MILESTONE_TEMPLATE: MilestoneTemplate[] = [
  {
    id: 'signature',
    label: 'Signature & escrow ouvert',
    percentage: 30,
    hint: 'Libéré dès la signature digitale + KYC validé.',
    initialStatus: 'pending_validation',
    dueLabel: 'Aujourd’hui',
  },
  {
    id: 'mid',
    label: 'Mise en production',
    percentage: 40,
    hint: 'Déclenché par preuve terrain (photos, logs paiement).',
    initialStatus: 'locked',
    dueLabel: 'M+3 estimé',
  },
  {
    id: 'closing',
    label: 'Objectif principal atteint',
    percentage: 30,
    hint: 'KPI clé validé par les deux parties.',
    initialStatus: 'locked',
    dueLabel: 'M+9 estimé',
  },
]

/** Convertit le template en jalons « réels » (montants en USD). */
export function buildMilestonesFromTemplate(
  template: MilestoneTemplate[],
  amountUsd: number,
): DealMilestone[] {
  return template.map((step) => ({
    id: step.id,
    label: step.label,
    percentage: step.percentage,
    amountUsd: Math.round((amountUsd * step.percentage) / 100),
    status: step.initialStatus,
    dueLabel: step.dueLabel,
    hint: step.hint,
  }))
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Resolver : à partir d'un projet, propose un deal par défaut
 * ──────────────────────────────────────────────────────────────────────────── */

export interface DealProposal {
  project: PitchProjectMock
  amountUsd: number
  equityPct: number
  conditions: string[]
  investorName: string
  investorCountry: string
  /** Le canal préféré du porteur, suggéré par défaut. */
  suggestedChannel: PaymentChannel
}

/** Propose des valeurs raisonnables si l'URL n'en fournit pas. */
export function buildDealProposal(
  project: PitchProjectMock,
  overrides?: Partial<Pick<DealProposal, 'amountUsd' | 'equityPct' | 'investorName' | 'investorCountry'>>,
): DealProposal {
  const baseAmount = Math.min(
    project.amountUsdEquivalent,
    Math.max(8000, Math.round(project.amountUsdEquivalent * 0.35)),
  )
  const equity = Math.min(
    project.equityOfferedPct,
    Math.max(5, Math.round(project.equityOfferedPct * 0.55)),
  )
  return {
    project,
    amountUsd: overrides?.amountUsd ?? baseAmount,
    equityPct: overrides?.equityPct ?? equity,
    conditions: [
      'Reporting trimestriel (CA, trésorerie, jalons KPI)',
      'Droit de regard sur les décisions > 5 % du capital',
      'Sortie possible au bout de 36 mois si jalons atteints',
    ],
    investorName: overrides?.investorName ?? 'Investisseur PitchInvest',
    investorCountry: overrides?.investorCountry ?? project.country,
    suggestedChannel: defaultChannelForCountry(project.country),
  }
}

function defaultChannelForCountry(country: string): PaymentChannel {
  switch (country) {
    case 'Kenya':
      return 'mpesa'
    case 'Nigeria':
      return 'flutterwave'
    case 'Ghana':
      return 'flutterwave'
    case 'Tunisie':
      return 'stripe'
    case 'Sénégal':
    case "Côte d'Ivoire":
      return 'wave'
    case 'Mali':
    case 'Burkina Faso':
      return 'mtn'
    default:
      return 'flutterwave'
  }
}

export function findProject(projectId: string): PitchProjectMock | undefined {
  return MOCK_PITCH_PROJECTS.find((p) => p.id === projectId)
}
