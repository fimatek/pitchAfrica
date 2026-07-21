/**
 * Mock du dashboard investisseur — incarné par Adèle Kouamé (angel · Sahel Impact Fund).
 * Sert aussi de source d'inspiration pour l'écran 7 (escrow & paiements), via les jalons.
 */

import { MOCK_PITCH_PROJECTS, type PitchProjectMock } from './mockProjects'

export type DealStatus = 'on_track' | 'awaiting_milestone' | 'late' | 'closed'
export type MilestoneStatus =
  | 'released'
  | 'pending_validation'
  | 'locked'
  | 'disputed'
export type PaymentChannel =
  | 'mtn'
  | 'orange'
  | 'wave'
  | 'mpesa'
  | 'stripe'
  | 'flutterwave'
export type OpenOfferStatus = 'pending' | 'countered' | 'declined'

export interface InvestorProfile {
  name: string
  role: string
  country: string
  countryFlag: string
  joinedLabel: string
  /** Fourchette ticket : min / max en USD. */
  ticketMinUsd: number
  ticketMaxUsd: number
  /** Secteurs préférés (libellés du feed). */
  sectorsOfInterest: string[]
  /** Réputation 0–5, calculée via les avis post-deal. */
  reputation: number
  reviewsCount: number
  initials: string
  bio: string
  /** Profil public ou privé sur le feed. */
  publicProfile: boolean
}

export interface DealMilestone {
  id: string
  label: string
  /** Pourcentage de l'engagement total. */
  percentage: number
  amountUsd: number
  status: MilestoneStatus
  /** Date due ou réalisée (label). */
  dueLabel: string
  /** Micro explication terrain. */
  hint?: string
}

export interface PortfolioDeal {
  id: string
  /** Doit exister dans MOCK_PITCH_PROJECTS. */
  projectId: string
  signedAtLabel: string
  amountUsd: number
  amountLabel: string
  equityPct: number
  status: DealStatus
  paymentChannel: PaymentChannel
  milestones: DealMilestone[]
  /** Indicateur synthétique de performance (CA / KPIs). */
  performanceLabel: string
  performanceTrend: 'up' | 'down' | 'flat'
  /** Prochaine action attendue côté investisseur (mock). */
  nextAction?: string
}

export interface OpenOffer {
  id: string
  projectId: string
  amountUsd: number
  amountLabel: string
  equityPct: number
  submittedAgoLabel: string
  status: OpenOfferStatus
  /** Si contre-proposée, détails du retour porteur. */
  counterAmountLabel?: string
  counterEquityPct?: number
  counterMessage?: string
}

export interface SavedProject {
  projectId: string
  savedAtLabel: string
  note: string
}

export interface JuryInvite {
  liveId: string
  projectId: string
  whenLabel: string
  hostName: string
  jurySignedUp: number
  jurySpotsTotal: number
}

export interface InvestorReview {
  id: string
  authorName: string
  authorRole: string
  rating: number
  message: string
  agoLabel: string
}

export interface CapitalDeployedPoint {
  monthLabel: string
  deployedUsd: number
}

export interface InvestorDashboardMock {
  profile: InvestorProfile
  portfolio: PortfolioDeal[]
  openOffers: OpenOffer[]
  savedProjects: SavedProject[]
  juryInvites: JuryInvite[]
  reviews: InvestorReview[]
  capitalDeployedSeries: CapitalDeployedPoint[]
}

export const PAYMENT_CHANNEL_META: Record<
  PaymentChannel,
  { label: string; subtitle: string }
> = {
  mtn: { label: 'MTN MoMo', subtitle: 'Mobile money' },
  orange: { label: 'Orange Money', subtitle: 'Mobile money' },
  wave: { label: 'Wave', subtitle: 'Mobile money' },
  mpesa: { label: 'M-Pesa', subtitle: 'Mobile money' },
  stripe: { label: 'Stripe', subtitle: 'Carte internationale' },
  flutterwave: { label: 'Flutterwave', subtitle: 'Multi-rails Afrique' },
}

export const DEAL_STATUS_META: Record<
  DealStatus,
  { label: string; tone: 'positive' | 'pending' | 'warning' | 'neutral' }
> = {
  on_track: { label: 'Dans les temps', tone: 'positive' },
  awaiting_milestone: { label: 'Jalon en validation', tone: 'pending' },
  late: { label: 'En retard', tone: 'warning' },
  closed: { label: 'Clôturé', tone: 'neutral' },
}

export const MILESTONE_STATUS_META: Record<
  MilestoneStatus,
  { label: string; dot: string; tone: 'positive' | 'pending' | 'neutral' | 'warning' }
> = {
  released: {
    label: 'Fonds libérés',
    dot: 'bg-emerald-500 border-emerald-500',
    tone: 'positive',
  },
  pending_validation: {
    label: 'En validation',
    dot: 'bg-brand border-brand',
    tone: 'pending',
  },
  locked: {
    label: 'Bloqué (escrow)',
    dot: 'bg-white border-border-strong',
    tone: 'neutral',
  },
  disputed: {
    label: 'Litige ouvert',
    dot: 'bg-red-500 border-red-500',
    tone: 'warning',
  },
}

export const INVESTOR_DASHBOARD: InvestorDashboardMock = {
  profile: {
    name: 'Adèle Kouamé',
    role: 'Angel · Sahel Impact Fund',
    country: "Côte d'Ivoire",
    countryFlag: '🇨🇮',
    joinedLabel: 'Sur PitchInvest depuis septembre 2025',
    ticketMinUsd: 10000,
    ticketMaxUsd: 80000,
    sectorsOfInterest: ['Agri-food', 'Logistique', 'Énergie'],
    reputation: 4.7,
    reviewsCount: 12,
    initials: 'AK',
    bio: 'J’investis aux côtés de fondatrices et fondateurs qui résolvent des problèmes terrain dans l’agro et la logistique africaine.',
    publicProfile: true,
  },
  portfolio: [
    {
      id: 'deal-agritwin',
      projectId: 'pa-nova',
      signedAtLabel: 'Signé mars 2026',
      amountUsd: 24000,
      amountLabel: '24 000 USD',
      equityPct: 8,
      status: 'awaiting_milestone',
      paymentChannel: 'mtn',
      performanceLabel: '+32 % CA M+3',
      performanceTrend: 'up',
      nextAction: 'Valider la livraison des 200 capteurs',
      milestones: [
        {
          id: 'm1',
          label: 'Signature & escrow',
          percentage: 30,
          amountUsd: 7200,
          status: 'released',
          dueLabel: '12 mars 2026',
          hint: 'Libéré dès la signature digitale.',
        },
        {
          id: 'm2',
          label: 'Déploiement 200 capteurs',
          percentage: 40,
          amountUsd: 9600,
          status: 'pending_validation',
          dueLabel: 'Échéance 30 mai 2026',
          hint: 'Preuve photo + log usage MTN MoMo à valider.',
        },
        {
          id: 'm3',
          label: 'Cap 500 fermes actives',
          percentage: 30,
          amountUsd: 7200,
          status: 'locked',
          dueLabel: 'Prévu T3 2026',
        },
      ],
    },
    {
      id: 'deal-loggha',
      projectId: 'log-gha',
      signedAtLabel: 'Signé février 2026',
      amountUsd: 12000,
      amountLabel: '12 000 USD',
      equityPct: 6,
      status: 'on_track',
      paymentChannel: 'flutterwave',
      performanceLabel: '+18 % livraisons/sem',
      performanceTrend: 'up',
      nextAction: 'Aucune · prochain reporting le 15 juin',
      milestones: [
        {
          id: 'm1',
          label: 'Signature & escrow',
          percentage: 25,
          amountUsd: 3000,
          status: 'released',
          dueLabel: '5 février 2026',
        },
        {
          id: 'm2',
          label: 'Recrutement 30 livreurs',
          percentage: 25,
          amountUsd: 3000,
          status: 'released',
          dueLabel: '20 mars 2026',
        },
        {
          id: 'm3',
          label: '50k livraisons mensuelles',
          percentage: 30,
          amountUsd: 3600,
          status: 'locked',
          dueLabel: 'Prévu juin 2026',
        },
        {
          id: 'm4',
          label: 'Break-even Accra',
          percentage: 20,
          amountUsd: 2400,
          status: 'locked',
          dueLabel: 'Prévu octobre 2026',
        },
      ],
    },
    {
      id: 'deal-energy',
      projectId: 'energy-tn',
      signedAtLabel: 'Signé décembre 2025',
      amountUsd: 8000,
      amountLabel: '8 000 USD',
      equityPct: 5,
      status: 'on_track',
      paymentChannel: 'stripe',
      performanceLabel: '+9 % MWh/mois',
      performanceTrend: 'up',
      nextAction: 'Préparer la revue semestrielle',
      milestones: [
        {
          id: 'm1',
          label: 'Signature & escrow',
          percentage: 40,
          amountUsd: 3200,
          status: 'released',
          dueLabel: '18 décembre 2025',
        },
        {
          id: 'm2',
          label: 'Installation 5 micro-grids',
          percentage: 40,
          amountUsd: 3200,
          status: 'released',
          dueLabel: '2 mars 2026',
        },
        {
          id: 'm3',
          label: 'Audit RSE indépendant',
          percentage: 20,
          amountUsd: 1600,
          status: 'locked',
          dueLabel: 'Prévu juillet 2026',
        },
      ],
    },
    {
      id: 'deal-teranga',
      projectId: 'food-sn',
      signedAtLabel: 'Signé septembre 2025',
      amountUsd: 4500,
      amountLabel: '4 500 USD',
      equityPct: 4,
      status: 'closed',
      paymentChannel: 'wave',
      performanceLabel: 'Multiple 1,3x · sortie partielle',
      performanceTrend: 'flat',
      nextAction: 'Laisser un avis post-deal',
      milestones: [
        {
          id: 'm1',
          label: 'Signature & escrow',
          percentage: 50,
          amountUsd: 2250,
          status: 'released',
          dueLabel: '20 septembre 2025',
        },
        {
          id: 'm2',
          label: 'Lancement gamme bio',
          percentage: 30,
          amountUsd: 1350,
          status: 'released',
          dueLabel: '5 janvier 2026',
        },
        {
          id: 'm3',
          label: 'Sortie partielle T1 2026',
          percentage: 20,
          amountUsd: 900,
          status: 'released',
          dueLabel: '12 mars 2026',
        },
      ],
    },
  ],
  openOffers: [
    {
      id: 'off-ke',
      projectId: 'agri-ke',
      amountUsd: 18000,
      amountLabel: '18 000 USD',
      equityPct: 9,
      submittedAgoLabel: 'il y a 2 jours',
      status: 'countered',
      counterAmountLabel: '15 000 USD',
      counterEquityPct: 7,
      counterMessage:
        'Nous préférons garder 7 % et rallonger la durée d’accompagnement à 18 mois.',
    },
    {
      id: 'off-ci',
      projectId: 'edu-ci',
      amountUsd: 9000,
      amountLabel: '9 000 USD',
      equityPct: 6,
      submittedAgoLabel: 'il y a 5 h',
      status: 'pending',
    },
    {
      id: 'off-tech',
      projectId: 'tech-ng',
      amountUsd: 30000,
      amountLabel: '30 000 USD',
      equityPct: 10,
      submittedAgoLabel: 'il y a 12 j',
      status: 'declined',
    },
  ],
  savedProjects: [
    {
      projectId: 'ed-rw',
      savedAtLabel: 'Ajouté il y a 4 jours',
      note: 'Attente du pitch live + clarifier la trésorerie M+6.',
    },
    {
      projectId: 'sante-ke',
      savedAtLabel: 'Ajouté il y a 1 sem',
      note: 'À recroiser avec l’équipe due diligence santé.',
    },
    {
      projectId: 'cf-sante',
      savedAtLabel: 'Ajouté hier',
      note: 'Modèle KIRAYA intéressant pour ticket diaspora.',
    },
    {
      projectId: 'tech-ng',
      savedAtLabel: 'Ajouté il y a 2 sem',
      note: 'Surveiller la prochaine itération produit.',
    },
  ],
  juryInvites: [
    {
      liveId: 'live-pa-nova',
      projectId: 'pa-nova',
      whenLabel: 'Mercredi 17h30 UTC',
      hostName: 'Aminata Traoré',
      jurySignedUp: 3,
      jurySpotsTotal: 5,
    },
    {
      liveId: 'live-agri-ke',
      projectId: 'agri-ke',
      whenLabel: 'Vendredi 15h00 UTC',
      hostName: 'James Otieno',
      jurySignedUp: 4,
      jurySpotsTotal: 5,
    },
  ],
  reviews: [
    {
      id: 'r1',
      authorName: 'Mawuli Adjavon',
      authorRole: 'CEO · DjéliPay',
      rating: 5,
      message:
        'Adèle a tenu chaque jalon et nous a connectés à 2 distributeurs régionaux. Investisseuse engagée, pas seulement chéquière.',
      agoLabel: 'il y a 3 mois',
    },
    {
      id: 'r2',
      authorName: 'Aminata Traoré',
      authorRole: 'CEO · AgriTwin',
      rating: 5,
      message:
        'Communication sans fioriture, validation des jalons en < 48 h. On recommande à toute l’équipe.',
      agoLabel: 'il y a 6 sem',
    },
    {
      id: 'r3',
      authorName: 'Kojo Mensah',
      authorRole: 'CEO · NanoLogistics',
      rating: 4,
      message:
        'Bons retours sur le pricing, on aurait juste aimé un peu plus de réactivité sur la phase RH.',
      agoLabel: 'il y a 2 mois',
    },
  ],
  capitalDeployedSeries: [
    { monthLabel: 'Sep', deployedUsd: 4500 },
    { monthLabel: 'Oct', deployedUsd: 4500 },
    { monthLabel: 'Nov', deployedUsd: 4500 },
    { monthLabel: 'Déc', deployedUsd: 12500 },
    { monthLabel: 'Jan', deployedUsd: 12500 },
    { monthLabel: 'Fév', deployedUsd: 24500 },
    { monthLabel: 'Mar', deployedUsd: 48500 },
    { monthLabel: 'Avr', deployedUsd: 48500 },
    { monthLabel: 'Mai', deployedUsd: 48500 },
    { monthLabel: 'Juin', deployedUsd: 48500 },
    { monthLabel: 'Juil', deployedUsd: 48500 },
    { monthLabel: 'Août', deployedUsd: 48500 },
  ],
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Helpers
 * ──────────────────────────────────────────────────────────────────────────── */

const PROJECTS_BY_ID = new Map(
  MOCK_PITCH_PROJECTS.map((project) => [project.id, project] as const),
)

export function getProjectById(id: string): PitchProjectMock | undefined {
  return PROJECTS_BY_ID.get(id)
}

export interface MilestoneAggregate {
  releasedUsd: number
  pendingUsd: number
  lockedUsd: number
  disputedUsd: number
}

export function aggregateMilestones(deals: PortfolioDeal[]): MilestoneAggregate {
  return deals.reduce<MilestoneAggregate>(
    (acc, deal) => {
      for (const milestone of deal.milestones) {
        if (milestone.status === 'released') acc.releasedUsd += milestone.amountUsd
        else if (milestone.status === 'pending_validation')
          acc.pendingUsd += milestone.amountUsd
        else if (milestone.status === 'locked') acc.lockedUsd += milestone.amountUsd
        else if (milestone.status === 'disputed') acc.disputedUsd += milestone.amountUsd
      }
      return acc
    },
    { releasedUsd: 0, pendingUsd: 0, lockedUsd: 0, disputedUsd: 0 },
  )
}
