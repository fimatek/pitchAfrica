/**
 * Données de l'onboarding 4 étapes — partagé entre porteur et investisseur.
 *
 * Le formulaire reste 100 % côté front : OTP, KYC light et préférences sont
 * simulés. Les listes secteur / pays sont dérivées des filtres déjà utilisés
 * dans le feed pour rester cohérentes.
 */

import {
  COUNTRY_FILTERS,
  SECTOR_FILTERS,
} from './mockProjects'

export type OnboardingRole = 'porteur' | 'investisseur'

export interface DialCode {
  code: string
  country: string
  flag: string
}

/** Indicatifs téléphoniques affichés en priorité dans le wizard. */
export const DIAL_CODES: DialCode[] = [
  { code: '+221', country: 'Sénégal', flag: '🇸🇳' },
  { code: '+223', country: 'Mali', flag: '🇲🇱' },
  { code: '+225', country: "Côte d'Ivoire", flag: '🇨🇮' },
  { code: '+226', country: 'Burkina Faso', flag: '🇧🇫' },
  { code: '+233', country: 'Ghana', flag: '🇬🇭' },
  { code: '+234', country: 'Nigeria', flag: '🇳🇬' },
  { code: '+250', country: 'Rwanda', flag: '🇷🇼' },
  { code: '+254', country: 'Kenya', flag: '🇰🇪' },
  { code: '+261', country: 'Madagascar', flag: '🇲🇬' },
  { code: '+216', country: 'Tunisie', flag: '🇹🇳' },
  { code: '+33', country: 'France (diaspora)', flag: '🇫🇷' },
]

export interface CountryOption {
  label: string
  flag: string
  /** Indicatif suggéré par défaut. */
  defaultDial: string
}

/** Pays disponibles côté onboarding (alignés avec le feed, sans "Tous"). */
export const COUNTRY_OPTIONS: CountryOption[] = [
  { label: 'Sénégal', flag: '🇸🇳', defaultDial: '+221' },
  { label: 'Mali', flag: '🇲🇱', defaultDial: '+223' },
  { label: "Côte d'Ivoire", flag: '🇨🇮', defaultDial: '+225' },
  { label: 'Burkina Faso', flag: '🇧🇫', defaultDial: '+226' },
  { label: 'Ghana', flag: '🇬🇭', defaultDial: '+233' },
  { label: 'Nigeria', flag: '🇳🇬', defaultDial: '+234' },
  { label: 'Rwanda', flag: '🇷🇼', defaultDial: '+250' },
  { label: 'Kenya', flag: '🇰🇪', defaultDial: '+254' },
  { label: 'Madagascar', flag: '🇲🇬', defaultDial: '+261' },
  { label: 'Tunisie', flag: '🇹🇳', defaultDial: '+216' },
  { label: 'Autre / diaspora', flag: '🌍', defaultDial: '+33' },
]

void COUNTRY_FILTERS

/** Secteurs sans le pseudo-filtre "Tous". */
export const ONBOARDING_SECTORS = SECTOR_FILTERS.filter(
  (sector) => sector !== 'Tous',
) as readonly string[]

/** Tranches de ticket investisseur (USD) — radio à 1 choix. */
export interface TicketBucket {
  id: 'micro' | 'mid' | 'macro' | 'fund'
  label: string
  hint: string
  minUsd: number
  maxUsd: number
}

export const TICKET_BUCKETS: TicketBucket[] = [
  {
    id: 'micro',
    label: '500 – 5 000 USD',
    hint: 'Premier ticket · diaspora ou angel solo.',
    minUsd: 500,
    maxUsd: 5000,
  },
  {
    id: 'mid',
    label: '5 000 – 25 000 USD',
    hint: 'Angel actif · ticket récurrent par trimestre.',
    minUsd: 5000,
    maxUsd: 25000,
  },
  {
    id: 'macro',
    label: '25 000 – 100 000 USD',
    hint: 'Family office ou fonds early-stage.',
    minUsd: 25000,
    maxUsd: 100000,
  },
  {
    id: 'fund',
    label: '> 100 000 USD',
    hint: 'Fonds d’investissement / syndication.',
    minUsd: 100000,
    maxUsd: 500000,
  },
]

/** Montants cibles recommandés au porteur (USD). */
export interface AmountBucketPorteur {
  id: 'small' | 'medium' | 'large'
  label: string
  hint: string
  defaultUsd: number
}

export const AMOUNT_BUCKETS_PORTEUR: AmountBucketPorteur[] = [
  {
    id: 'small',
    label: '< 5 000 USD',
    hint: 'Amorçage / kit de démarrage.',
    defaultUsd: 3500,
  },
  {
    id: 'medium',
    label: '5 000 – 50 000 USD',
    hint: 'Première levée structurée.',
    defaultUsd: 18000,
  },
  {
    id: 'large',
    label: '> 50 000 USD',
    hint: 'Scale & déploiement régional.',
    defaultUsd: 80000,
  },
]

/** Durée annoncée de la campagne par défaut. */
export const CAMPAIGN_WEEKS_OPTIONS = [4, 6, 8, 12] as const
export type CampaignWeeks = (typeof CAMPAIGN_WEEKS_OPTIONS)[number]

export interface OnboardingForm {
  role: OnboardingRole
  fullName: string
  country: string
  countryFlag: string
  // Tel + OTP
  dialCode: string
  phone: string
  email: string
  otp: string
  authChannel: 'phone' | 'email'
  // Porteur
  sector: string
  amountBucket: AmountBucketPorteur['id']
  campaignWeeks: CampaignWeeks
  bioPorteur: string
  // Investisseur
  ticketBucket: TicketBucket['id']
  sectorsOfInterest: string[]
  countriesOfInterest: string[]
  bioInvestor: string
  // Préférences
  preferredLang: 'fr' | 'en' | 'sw' | 'ha' | 'pt'
  notifSms: boolean
  notifEmail: boolean
  notifPush: boolean
  acceptTos: boolean
}

export const EMPTY_FORM: OnboardingForm = {
  role: 'porteur',
  fullName: '',
  country: 'Sénégal',
  countryFlag: '🇸🇳',
  dialCode: '+221',
  phone: '',
  email: '',
  otp: '',
  authChannel: 'phone',
  sector: 'Agri-food',
  amountBucket: 'medium',
  campaignWeeks: 6,
  bioPorteur: '',
  ticketBucket: 'mid',
  sectorsOfInterest: ['Agri-food'],
  countriesOfInterest: ['Sénégal'],
  bioInvestor: '',
  preferredLang: 'fr',
  notifSms: true,
  notifEmail: true,
  notifPush: false,
  acceptTos: false,
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Validations par étape (UI bloque le bouton "Continuer" si false)
 * ──────────────────────────────────────────────────────────────────────────── */

export function validateStep(step: number, form: OnboardingForm): boolean {
  if (step === 0) {
    return form.fullName.trim().length >= 2 && form.country.length > 0
  }
  if (step === 1) {
    const otpLen = form.otp.replace(/\D/g, '').length
    const otpOk = otpLen >= 6 && otpLen <= 8
    if (form.authChannel === 'email') {
      return form.email.includes('@') && otpOk
    }
    const digits = form.phone.replace(/\D/g, '')
    return digits.length >= 6 && otpOk
  }
  if (step === 2) {
    if (form.role === 'porteur') {
      return form.sector.length > 0 && form.bioPorteur.trim().length >= 20
    }
    return (
      form.sectorsOfInterest.length > 0 &&
      form.countriesOfInterest.length > 0 &&
      form.bioInvestor.trim().length >= 20
    )
  }
  if (step === 3) {
    return form.acceptTos
  }
  return true
}

/** Clé d'erreur résolue côté UI via la copy localisée. */
export type ErrorKey =
  | 'nameTooShort'
  | 'phoneTooShort'
  | 'emailInvalid'
  | 'otpMissing'
  | 'bioPorteurTooShort'
  | 'sectorsEmpty'
  | 'countriesEmpty'
  | 'bioInvestorTooShort'
  | 'tosNotAccepted'

/** Identifie l'erreur active sur une étape, sans dépendre des libellés. */
export function stepErrorKey(step: number, form: OnboardingForm): ErrorKey | null {
  if (step === 0 && form.fullName.trim().length < 2) return 'nameTooShort'
  if (step === 1) {
    if (form.authChannel === 'email') {
      if (!form.email.includes('@')) return 'emailInvalid'
      const emailOtpLen = form.otp.replace(/\D/g, '').length
      if (emailOtpLen < 6 || emailOtpLen > 8) return 'otpMissing'
      return null
    }
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length < 6) return 'phoneTooShort'
    const phoneOtpLen = form.otp.replace(/\D/g, '').length
    if (phoneOtpLen < 6 || phoneOtpLen > 8) return 'otpMissing'
  }
  if (step === 2) {
    if (form.role === 'porteur' && form.bioPorteur.trim().length < 20) {
      return 'bioPorteurTooShort'
    }
    if (form.role === 'investisseur') {
      if (form.sectorsOfInterest.length === 0) return 'sectorsEmpty'
      if (form.countriesOfInterest.length === 0) return 'countriesEmpty'
      if (form.bioInvestor.trim().length < 20) return 'bioInvestorTooShort'
    }
  }
  if (step === 3 && !form.acceptTos) return 'tosNotAccepted'
  return null
}

/** Étapes du wizard (toujours 4). Les libellés sont localisés via la copy. */
export const ONBOARDING_STEPS = [
  { id: 'identity' },
  { id: 'phone' },
  { id: 'profile' },
  { id: 'preferences' },
] as const

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]['id']
