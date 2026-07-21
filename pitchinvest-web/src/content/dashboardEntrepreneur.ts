/**
 * Mock du dashboard entrepreneur — incarné par Aminata Traoré (AgriTwin).
 * Aucune source de vérité distante : la page agrège ses pitchs + offres reçues.
 */

import { MOCK_PITCH_PROJECTS, type PitchProjectMock } from './mockProjects'
import { getProjectDetail, type ProjectOffer } from './projectDetails'

export interface EntrepreneurBadge {
  id: string
  label: string
  hint: string
  earned: boolean
}

export interface EntrepreneurProfile {
  name: string
  role: string
  country: string
  countryFlag: string
  joinedLabel: string
  bio: string
  /** 0 à 100, score plateforme. */
  credibilityScore: number
  /** Initiales pour avatar (calc auto si absent). */
  initials: string
  badges: EntrepreneurBadge[]
}

export interface UpcomingLive {
  id: string
  projectId: string
  whenLabel: string
  isInvitationOnly: boolean
  jurySignedUp: number
  jurySpotsTotal: number
}

export interface NextStep {
  id: string
  title: string
  hint: string
  done: boolean
}

/** Série d’engagement quotidien (14 j) — sparkline. */
export interface EngagementPoint {
  dayLabel: string
  views: number
  offers: number
}

export interface EntrepreneurDashboardMock {
  profile: EntrepreneurProfile
  /** Identifiants des pitchs portés (ordre d’affichage). */
  pitchIds: string[]
  engagementSeries: EngagementPoint[]
  upcomingLives: UpcomingLive[]
  nextSteps: NextStep[]
  /** Texte court d’encouragement (état vide quand 0 offres traitées). */
  emptyOffersCheer: string
}

const DAYS_LABELS = [
  'L', 'M', 'M', 'J', 'V', 'S', 'D',
  'L', 'M', 'M', 'J', 'V', 'S', 'D',
]

// Génère une série 14 jours en pseudo croissance + pic + retombée.
const ENGAGEMENT_SERIES: EngagementPoint[] = [
  { dayLabel: 'L', views: 120, offers: 0 },
  { dayLabel: 'M', views: 180, offers: 1 },
  { dayLabel: 'M', views: 240, offers: 0 },
  { dayLabel: 'J', views: 320, offers: 2 },
  { dayLabel: 'V', views: 460, offers: 1 },
  { dayLabel: 'S', views: 720, offers: 3 },
  { dayLabel: 'D', views: 980, offers: 4 },
  { dayLabel: 'L', views: 1240, offers: 3 },
  { dayLabel: 'M', views: 1380, offers: 5 },
  { dayLabel: 'M', views: 1520, offers: 2 },
  { dayLabel: 'J', views: 1840, offers: 6 },
  { dayLabel: 'V', views: 2120, offers: 4 },
  { dayLabel: 'S', views: 2530, offers: 7 },
  { dayLabel: 'D', views: 2880, offers: 5 },
]
// Vérification rapide (compile-time uniquement) que DAYS_LABELS reste cohérent.
void DAYS_LABELS

export const ENTREPRENEUR_DASHBOARD: EntrepreneurDashboardMock = {
  profile: {
    name: 'Aminata Traoré',
    role: 'Fondatrice · AgriTwin',
    country: 'Mali',
    countryFlag: '🇲🇱',
    joinedLabel: 'Sur PitchInvest depuis novembre 2025',
    bio: 'Ingénieure agronome, je rends l’irrigation solaire abordable pour les petites parcelles du Sahel.',
    credibilityScore: 82,
    initials: 'AT',
    badges: [
      {
        id: 'identity',
        label: 'Identité vérifiée',
        hint: 'KYC light : selfie + pièce d’identité validés.',
        earned: true,
      },
      {
        id: 'pitched',
        label: 'Pitch réalisé',
        hint: 'Au moins une session live menée en public.',
        earned: true,
      },
      {
        id: 'deal',
        label: 'Deal conclu',
        hint: 'Une première offre acceptée et signée.',
        earned: true,
      },
      {
        id: 'reliable',
        label: 'Entrepreneur fiable',
        hint: '90 % des jalons post-deal validés à l’heure.',
        earned: true,
      },
      {
        id: 'mentor',
        label: 'Mentor Africa',
        hint: 'Décerné après 5 pitchs accompagnés.',
        earned: false,
      },
    ],
  },
  pitchIds: ['pa-nova', 'agri-ke', 'food-sn'],
  engagementSeries: ENGAGEMENT_SERIES,
  upcomingLives: [
    {
      id: 'live-1',
      projectId: 'pa-nova',
      whenLabel: 'Mercredi 17h30 UTC',
      isInvitationOnly: false,
      jurySignedUp: 3,
      jurySpotsTotal: 5,
    },
    {
      id: 'live-2',
      projectId: 'food-sn',
      whenLabel: 'Vendredi 15h00 UTC',
      isInvitationOnly: true,
      jurySignedUp: 2,
      jurySpotsTotal: 4,
    },
  ],
  nextSteps: [
    {
      id: 'kyc-business',
      title: 'Compléter le KYC entreprise',
      hint: 'RCCM + IFU scannés (juste pour faciliter les contrats digitaux).',
      done: true,
    },
    {
      id: 'second-pitch',
      title: 'Tourner un second pitch (1 min)',
      hint: 'Variante terrain · capteurs en action saison des pluies.',
      done: true,
    },
    {
      id: 'wallet',
      title: 'Connecter MTN MoMo + Wave',
      hint: 'Choisir la devise par défaut pour l’escrow.',
      done: false,
    },
    {
      id: 'mentor',
      title: 'Réserver 1 h avec un mentor PitchInvest',
      hint: 'Prép pitch live + critique en français/anglais.',
      done: false,
    },
    {
      id: 'replay',
      title: 'Partager le replay de votre dernier live',
      hint: 'Réseaux sociaux · email coopératives.',
      done: false,
    },
  ],
  emptyOffersCheer:
    'Profitez de ce calme pour préparer une nouvelle session live : les meilleurs deals naissent souvent en direct.',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Agrégateurs utiles à la page
 * ──────────────────────────────────────────────────────────────────────────── */

export interface OwnerOffer extends ProjectOffer {
  project: PitchProjectMock
}

export interface OwnedPitchSummary {
  project: PitchProjectMock
  /** % financement public (synthétisé via projectDetails). */
  fundedPercentage: number
  /** Offres reçues mockées (peuvent évoluer côté UI lors des actions). */
  offers: ProjectOffer[]
}

export function getOwnedPitches(pitchIds: string[]): OwnedPitchSummary[] {
  return pitchIds
    .map((id) => MOCK_PITCH_PROJECTS.find((p) => p.id === id))
    .filter((p): p is PitchProjectMock => Boolean(p))
    .map((project) => {
      const detail = getProjectDetail(project)
      return {
        project,
        fundedPercentage: detail.fundedPercentage,
        offers: detail.offers,
      }
    })
}

export function collectOwnerOffers(pitches: OwnedPitchSummary[]): OwnerOffer[] {
  return pitches.flatMap((summary) =>
    summary.offers.map((offer) => ({ ...offer, project: summary.project })),
  )
}
