/**
 * Données mock pour l'interface pitch live PitchInvest.
 * Inspiré de « Qui veut être mon associé ? » : 5 jurés en plateau, public en chat,
 * scénario découpé en 4 phases minutées.
 */

export type LiveInvestorStatus = 'speaking' | 'live' | 'muted' | 'cam-off'

export interface LiveInvestor {
  id: string
  name: string
  role: string
  countryFlag: string
  country: string
  status: LiveInvestorStatus
  /** Score de réputation simulé (1-5). */
  reputation: number
  /** Couleur d'accent du tile. */
  accentHue: number
}

export interface LivePhase {
  id: 'pitch' | 'qa' | 'deliberation' | 'offers'
  label: string
  shortLabel: string
  seconds: number
  helper: string
}

export interface LiveChatMessage {
  id: string
  from: string
  avatar: string
  text: string
  tone: 'support' | 'question' | 'reaction' | 'mod'
  fromInvestorId?: string
}

export type LiveOfferStatus = 'pending' | 'accepted' | 'declined' | 'countered'

export interface LiveOffer {
  id: string
  investorId: string
  amountLabel: string
  amountUsdEquivalent: number
  equityPct: number
  conditions: string[]
  status: LiveOfferStatus
  announcedAt: number
}

export const LIVE_PHASES: LivePhase[] = [
  {
    id: 'pitch',
    label: 'Présentation',
    shortLabel: 'Pitch',
    seconds: 180,
    helper: 'Le porteur de projet déroule sa présentation (clip + vivo).',
  },
  {
    id: 'qa',
    label: 'Questions du jury',
    shortLabel: 'Q & R',
    seconds: 300,
    helper: '5 investisseurs creusent business model, équipe, traction.',
  },
  {
    id: 'deliberation',
    label: 'Délibération publique',
    shortLabel: 'Débat',
    seconds: 180,
    helper: 'Le jury discute à voix haute — caméras ouvertes.',
  },
  {
    id: 'offers',
    label: 'Annonce & décisions',
    shortLabel: 'Offres',
    seconds: 240,
    helper: 'Offres en direct · le porteur accepte, refuse ou contre-propose.',
  },
]

export const LIVE_INVESTORS: LiveInvestor[] = [
  {
    id: 'inv-anw',
    name: 'Amina Niang',
    role: 'Sahel Impact Fund',
    country: 'Sénégal',
    countryFlag: '🇸🇳',
    status: 'speaking',
    reputation: 4.7,
    accentHue: 14,
  },
  {
    id: 'inv-bol',
    name: 'Brian Olumide',
    role: 'Renew Capital',
    country: 'Nigeria',
    countryFlag: '🇳🇬',
    status: 'live',
    reputation: 4.5,
    accentHue: 198,
  },
  {
    id: 'inv-lwj',
    name: 'Linda Wanjiku',
    role: 'Family Office Nairobi',
    country: 'Kenya',
    countryFlag: '🇰🇪',
    status: 'live',
    reputation: 4.4,
    accentHue: 32,
  },
  {
    id: 'inv-sb',
    name: 'Salim Bensalem',
    role: 'Diaspora · Paris',
    country: 'France',
    countryFlag: '🇫🇷',
    status: 'muted',
    reputation: 4.2,
    accentHue: 232,
  },
  {
    id: 'inv-ka',
    name: 'Kemi Adesanya',
    role: 'AgriTech Angel Network',
    country: 'Ghana',
    countryFlag: '🇬🇭',
    status: 'live',
    reputation: 4.8,
    accentHue: 142,
  },
]

export const LIVE_CHAT_SEED: LiveChatMessage[] = [
  {
    id: 'msg-1',
    from: 'Mariam · Bamako',
    avatar: 'MB',
    text: 'Très belle intro, le projet est limpide 👏',
    tone: 'support',
  },
  {
    id: 'msg-2',
    from: 'Yves · Abidjan',
    avatar: 'YA',
    text: 'Comment vous gérez la maintenance des capteurs en saison des pluies ?',
    tone: 'question',
  },
  {
    id: 'msg-3',
    from: 'PitchInvest · Modération',
    avatar: 'PA',
    text: 'Bienvenue ! Restez bienveillants : insultes = ban immédiat.',
    tone: 'mod',
  },
  {
    id: 'msg-4',
    from: 'Aisha · Dakar',
    avatar: 'AD',
    text: 'Le prix par coopérative est très clair, bravo.',
    tone: 'support',
  },
  {
    id: 'msg-5',
    from: 'Tomi · Lagos',
    avatar: 'TL',
    text: 'Vous avez un benchmark vs irrigation goutte-à-goutte classique ?',
    tone: 'question',
  },
  {
    id: 'msg-6',
    from: 'Ousmane · Niamey',
    avatar: 'ON',
    text: 'Le récap SMS hebdo c\'est une excellente idée 🔥',
    tone: 'reaction',
  },
  {
    id: 'msg-7',
    from: 'Esther · Kigali',
    avatar: 'EK',
    text: 'Une coopérative voisine pourrait reprendre le modèle, vous y avez pensé ?',
    tone: 'question',
  },
]

/** Pool de messages ambiance live (auto-injection toutes les ~7 secondes). */
export const LIVE_CHAT_AMBIENT_POOL: LiveChatMessage[] = [
  { id: 'amb-1', from: 'Diallo · Conakry', avatar: 'DC', text: 'Coup de cœur sur la traction terrain.', tone: 'support' },
  { id: 'amb-2', from: 'Khadija · Cotonou', avatar: 'KC', text: 'Quelle est la commission sur chaque paiement coopératif ?', tone: 'question' },
  { id: 'amb-3', from: 'Eric · Kinshasa', avatar: 'EK', text: 'Bravo, on attend la suite avec impatience 🇨🇩', tone: 'support' },
  { id: 'amb-4', from: 'Marième · Saint-Louis', avatar: 'MS', text: 'On peut acheter une part en MoMo si pas d\'offre VC ?', tone: 'question' },
  { id: 'amb-5', from: 'Fatu · Freetown', avatar: 'FF', text: 'Quels indicateurs santé du sol ? 🌱', tone: 'question' },
  { id: 'amb-6', from: 'Selma · Tunis', avatar: 'ST', text: 'Le pitch est rythmé et lisible, top format.', tone: 'reaction' },
  { id: 'amb-7', from: 'Bertrand · Yaoundé', avatar: 'BY', text: 'J\'ai sauvegardé le pitch pour mon comité.', tone: 'reaction' },
  { id: 'amb-8', from: 'Awa · Lomé', avatar: 'AL', text: 'C\'est ce genre de deal qui m\'a poussé à m\'inscrire 🔥', tone: 'reaction' },
  { id: 'amb-9', from: 'Karim · Nouakchott', avatar: 'KN', text: 'Hâte de voir la délibération du jury 👀', tone: 'support' },
]

export interface LiveSessionMock {
  /** Identifiant projet associé. */
  projectId: string
  title: string
  /** Spectateurs en ligne (mocké). */
  initialViewers: number
  /** Offres déjà annoncées lors des sessions précédentes du même projet. */
  seedOffers: LiveOffer[]
}

/**
 * Sessions pré-câblées. On en livre une seule détaillée (AgriTwin) : les autres projets
 * tomberont sur une session synthétisée à la volée pour rester naviguables.
 */
const SESSIONS: Record<string, LiveSessionMock> = {
  'pa-nova': {
    projectId: 'pa-nova',
    title: 'Live Session · AgriTwin',
    initialViewers: 1247,
    seedOffers: [
      {
        id: 'live-off-1',
        investorId: 'inv-anw',
        amountLabel: '15 000 000 CFA',
        amountUsdEquivalent: 24000,
        equityPct: 8,
        conditions: ['Siège observateur board', 'Reporting SMS hebdo'],
        status: 'pending',
        announcedAt: 0,
      },
      {
        id: 'live-off-2',
        investorId: 'inv-lwj',
        amountLabel: '12 000 000 CFA',
        amountUsdEquivalent: 19500,
        equityPct: 6,
        conditions: ['Royalties 3 % sur 24 mois'],
        status: 'pending',
        announcedAt: 1,
      },
    ],
  },
}

export function getLiveSession(projectId: string): LiveSessionMock {
  if (SESSIONS[projectId]) return SESSIONS[projectId]
  return {
    projectId,
    title: 'Live Session PitchInvest',
    initialViewers: 412,
    seedOffers: [],
  }
}
