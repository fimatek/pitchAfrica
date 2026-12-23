/**
 * Jeu de données vidéos pitch — aucune API, sert aussi les filtres / recommandations.
 */

import { getPitchMedia } from './pitchMedia'

export type ProjectStatusMock = 'recherche' | 'deal_encours' | 'finance'

export interface PitchProjectMock {
  id: string
  title: string
  /** Secteur affiché (libellé court). */
  sector: string
  country: string
  currencyLabel: string
  /** Montant affiché côté UI (sans calcul backend). */
  amountLabel: string
  /** Montant normalisé en USD pour filtres buckets. */
  amountUsdEquivalent: number
  /** Pourcentage de parts mis en avant. */
  equityOfferedPct: number
  views: number
  offersCount: number
  likes: number
  comments: number
  status: ProjectStatusMock
  liveSessionLabel: string
  /** Minute approximative de pitch vidéo. */
  pitchDurationMin: number
  /** Pertinence simulée type « recommandé pour votre profil investisseur ». */
  tailorFit: boolean
  /** Petit résumé projet pour la future fiche détaillée. */
  synopsis: string
  /** Miniature 16/9 (Unsplash en démo, Cloudflare Stream en prod). */
  thumbnailUrl?: string | null
  /** Clip MP4 de lecture / prévisualisation au survol. */
  previewUrl?: string | null
}

export const SECTOR_FILTERS = [
  'Tous',
  'Agri-food',
  'Tech',
  'Santé',
  'Éducation',
  'Logistique',
  'Énergie',
] as const

export type SectorFilter = (typeof SECTOR_FILTERS)[number]

export const COUNTRY_FILTERS = [
  'Tous pays',
  'Sénégal',
  "Côte d'Ivoire",
  'Kenya',
  'Nigeria',
  'Rwanda',
  'Ghana',
  'Madagascar',
  'Tunisie',
  'Mali',
] as const

export type CountryFilter = (typeof COUNTRY_FILTERS)[number]

/** Statuts filtres UX (sans jargon). */
export const STATUS_META: Record<
  ProjectStatusMock,
  {
    badge: string
    hint: string
  }
> = {
  recherche: {
    badge: 'En recherche',
    hint: 'Levée encore ouverte',
  },
  deal_encours: {
    badge: 'Deal en discussion',
    hint: 'Offres en cours',
  },
  finance: {
    badge: 'Déjà financé (part.)',
    hint: 'Suit les jalons',
  },
}

export const AMOUNT_BUCKETS_META = [
  { id: 'all' as const, label: 'Toutes enveloppes', match: () => true },
  {
    id: 'lt_5k' as const,
    label: '< 5k USD équivalent',
    match: (amount: number) => amount < 5000,
  },
  {
    id: 'between' as const,
    label: '5–50k USD équivalent',
    match: (amount: number) => amount >= 5000 && amount <= 50000,
  },
  {
    id: 'gt_50k' as const,
    label: '> 50k USD équivalent',
    match: (amount: number) => amount > 50000,
  },
]

export type AmountBucketId = (typeof AMOUNT_BUCKETS_META)[number]['id']

const MOCK_PITCH_PROJECTS_BASE: PitchProjectMock[] = [
  {
    id: 'pa-nova',
    title: 'AgriTwin · irrigation solaire précise',
    sector: 'Agri-food',
    country: 'Mali',
    currencyLabel: 'CFA',
    amountLabel: '42 000 000 CFA',
    amountUsdEquivalent: 68000,
    equityOfferedPct: 17,
    views: 12840,
    offersCount: 18,
    likes: 640,
    comments: 58,
    status: 'deal_encours',
    liveSessionLabel: 'Mercredi · 17h30 UTC · public',
    pitchDurationMin: 2,
    tailorFit: true,
    synopsis: 'Capteurs + paiement fermier pour 520 parcelles hors réseau électrique.',
  },
  {
    id: 'cf-sante',
    title: 'LumaCare · téléconsult prépayée',
    sector: 'Santé',
    country: 'Sénégal',
    currencyLabel: 'XOF',
    amountLabel: '25 000 000 XOF',
    amountUsdEquivalent: 40000,
    equityOfferedPct: 21,
    views: 9400,
    offersCount: 11,
    likes: 512,
    comments: 33,
    status: 'recherche',
    liveSessionLabel: 'Samedi · 09h45 UTC · sur invitation',
    pitchDurationMin: 2,
    tailorFit: true,
    synopsis: 'Cliniques + pharmacie urbaine reliées avec USSD quand LTE est lent.',
  },
  {
    id: 'ed-rw',
    title: 'KinaScholar · classes hybrides rurales',
    sector: 'Éducation',
    country: 'Rwanda',
    currencyLabel: 'USD',
    amountLabel: '48 000 USD',
    amountUsdEquivalent: 48000,
    equityOfferedPct: 15,
    views: 7200,
    offersCount: 9,
    likes: 401,
    comments: 24,
    status: 'recherche',
    liveSessionLabel: 'À planifier',
    pitchDurationMin: 3,
    tailorFit: false,
    synopsis: 'Contenus courts sur carte SD relayés par mini serveurs offline.',
  },
  {
    id: 'log-gha',
    title: 'KasiGo Cold · dernier kilomètre refroidi',
    sector: 'Logistique',
    country: 'Ghana',
    currencyLabel: 'GHS',
    amountLabel: '650 000 GHS',
    amountUsdEquivalent: 52000,
    equityOfferedPct: 22,
    views: 5100,
    offersCount: 7,
    likes: 230,
    comments: 19,
    status: 'deal_encours',
    liveSessionLabel: 'Jeudi · 14h30 UTC · public',
    pitchDurationMin: 2,
    tailorFit: true,
    synopsis: 'Micro-hub solaire reliant marchés de quartier avec alertes WhatsApp.',
  },
  {
    id: 'tech-ng',
    title: 'MojaPay · portefeuilles coopératives',
    sector: 'Tech',
    country: 'Nigeria',
    currencyLabel: 'NGN',
    amountLabel: '75 000 000 NGN',
    amountUsdEquivalent: 47500,
    equityOfferedPct: 13,
    views: 18900,
    offersCount: 27,
    likes: 1102,
    comments: 86,
    status: 'finance',
    liveSessionLabel: 'Replay publié',
    pitchDurationMin: 2,
    tailorFit: true,
    synopsis: 'Escrow automatique reliant mobile money coopératives + banques régionales.',
  },
  {
    id: 'agri-ke',
    title: 'MaziwaPlus · hubs lait periurbains',
    sector: 'Agri-food',
    country: 'Kenya',
    currencyLabel: 'KES',
    amountLabel: '4 900 000 KES',
    amountUsdEquivalent: 35000,
    equityOfferedPct: 26,
    views: 6400,
    offersCount: 6,
    likes: 210,
    comments: 12,
    status: 'recherche',
    liveSessionLabel: 'Lundi · 16h30 EAT · public',
    pitchDurationMin: 2,
    tailorFit: false,
    synopsis: 'Chaîne du froid + paiement coopérative après contrôle SMS simple.',
  },
  {
    id: 'edu-ci',
    title: 'Déclic Primaire · tablettes reconditionnées',
    sector: 'Éducation',
    country: "Côte d'Ivoire",
    currencyLabel: 'XOF',
    amountLabel: '12 000 000 XOF',
    amountUsdEquivalent: 19500,
    equityOfferedPct: 33,
    views: 3200,
    offersCount: 4,
    likes: 150,
    comments: 14,
    status: 'recherche',
    liveSessionLabel: 'Session privée sur invitation',
    pitchDurationMin: 1,
    tailorFit: false,
    synopsis: 'Contenus ministère téléchargés hors-ligne la nuit pour profs peu de data.',
  },
  {
    id: 'sante-ke',
    title: 'MamaPulse · suivi communautaire',
    sector: 'Santé',
    country: 'Kenya',
    currencyLabel: 'USD',
    amountLabel: '3 900 USD',
    amountUsdEquivalent: 3900,
    equityOfferedPct: 10,
    views: 2100,
    offersCount: 3,
    likes: 95,
    comments: 6,
    status: 'recherche',
    liveSessionLabel: 'Samedi · Nairobi hub',
    pitchDurationMin: 1,
    tailorFit: true,
    synopsis: 'Capteurs abordables + hotline nationale low-data avec accords sages-femmes.',
  },
  {
    id: 'energy-tn',
    title: 'DesertGlow · kits solaires pay-as-you-go',
    sector: 'Énergie',
    country: 'Tunisie',
    currencyLabel: 'TND',
    amountLabel: '220 000 TND',
    amountUsdEquivalent: 68000,
    equityOfferedPct: 28,
    views: 4500,
    offersCount: 5,
    likes: 180,
    comments: 9,
    status: 'deal_encours',
    liveSessionLabel: 'Replay sous 72h',
    pitchDurationMin: 3,
    tailorFit: false,
    synopsis: 'Abonnement progressif + coupure automatique si deux paiements retardés.',
  },
  {
    id: 'food-sn',
    title: 'Téranga Snack · farines enrichies locales',
    sector: 'Agri-food',
    country: 'Sénégal',
    currencyLabel: 'XOF',
    amountLabel: '8 000 000 XOF',
    amountUsdEquivalent: 13000,
    equityOfferedPct: 19,
    views: 2800,
    offersCount: 2,
    likes: 88,
    comments: 4,
    status: 'recherche',
    liveSessionLabel: 'Mercredi invite-only',
    pitchDurationMin: 2,
    tailorFit: false,
    synopsis: 'Coopérative femmes + trois saveurs enrichies micronutrition pour marchés.',
  },
  {
    id: 'edu-ng',
    title: 'LeapSTEM · immersion arabe-anglais',
    sector: 'Éducation',
    country: 'Nigeria',
    currencyLabel: 'USD',
    amountLabel: '120 000 USD',
    amountUsdEquivalent: 120000,
    equityOfferedPct: 22,
    views: 15000,
    offersCount: 14,
    likes: 900,
    comments: 40,
    status: 'deal_encours',
    liveSessionLabel: 'Casting jury · 6 sièges encore libres',
    pitchDurationMin: 3,
    tailorFit: true,
    synopsis: 'Programme hybride + kits relais téléphone entrée de gamme offline.',
  },
]

export const MOCK_PITCH_PROJECTS: PitchProjectMock[] = MOCK_PITCH_PROJECTS_BASE.map(
  (project) => ({
    ...project,
    ...getPitchMedia(project.id),
  }),
)
