/**
 * Traductions complètes de l'onboarding 4 étapes — 5 langues (fr / en / sw / ha / pt).
 *
 * Les identifiants stables (secteurs canoniques, buckets, codes pays) restent dans
 * `mockProjects.ts` / `onboarding.ts` ; seuls les libellés affichés sont
 * localisés ici. Les placeholders `{value}` sont remplacés par `interpolate()`.
 */

import type { LandingLang } from './landingCopy'

export interface OnboardingCopy {
  topbar: {
    badge: string
    closeAria: string
  }
  stepper: {
    identity: string
    phone: string
    profile: string
    preferences: string
    /** Pastille au-dessus du contexte (« Étape X sur Y »). */
    overline: string
  }
  context: {
    identity: { title: string; body: string }
    phone: { title: string; body: string }
    email: { title: string; body: string }
    /** Profil porteur. */
    profilePorteur: { title: string; body: string }
    /** Profil investisseur. */
    profileInvestor: { title: string; body: string }
    preferences: { title: string; body: string }
  }
  identity: {
    title: string
    subtitle: string
    rolePorteurTitle: string
    rolePorteurSubtitle: string
    roleInvestorTitle: string
    roleInvestorSubtitle: string
    fullNameLabel: string
    fullNameHint: string
    fullNamePorteurPlaceholder: string
    fullNameInvestorPlaceholder: string
    countryLabel: string
    countryHint: string
  }
  phone: {
    title: string
    subtitle: string
    phoneLabel: string
    phoneHint: string
    phonePlaceholder: string
    otpBlockTitle: string
    otpBlockBody: string
    sendCode: string
    sending: string
    resendCode: string
    otpLabel: string
    otpHintSent: string
    otpHintEmpty: string
    otpAria: string
    dialAria: string
    emailTitle: string
    emailSubtitle: string
    emailLabel: string
    emailHint: string
    emailOtpBlockTitle: string
    emailOtpBlockBody: string
    emailOtpHintSent: string
    channelSms: string
    channelEmail: string
    badgeSms: string
    badgeEmail: string
    badgeMock: string
    verifiedTitle: string
    verifiedBody: string
  }
  porteurProfile: {
    title: string
    subtitle: string
    sectorLabel: string
    amountLabel: string
    campaignLabel: string
    weeksSuffix: string
    bioLabel: string
    bioHint: string
    bioPlaceholder: string
  }
  investorProfile: {
    title: string
    subtitle: string
    ticketLabel: string
    sectorsLabel: string
    sectorsHint: string
    countriesLabel: string
    countriesHint: string
    bioLabel: string
    bioHint: string
    bioPlaceholder: string
  }
  preferences: {
    title: string
    subtitle: string
    languageLabel: string
    notifTitle: string
    notifBody: string
    smsLabel: string
    smsDescription: string
    emailLabel: string
    emailDescription: string
    pushLabel: string
    pushDescription: string
    tosTitle: string
    tosBody: string
    bonusBadge: string
    bonusBody: string
  }
  nav: {
    back: string
    continue: string
    createPorteur: string
    createInvestor: string
    /** Microcopie sous la barre de navigation. */
    indicator: string
  }
  errors: {
    nameTooShort: string
    phoneTooShort: string
    emailInvalid: string
    otpMissing: string
    bioPorteurTooShort: string
    sectorsEmpty: string
    countriesEmpty: string
    bioInvestorTooShort: string
    tosNotAccepted: string
  }
  /** Tranches de ticket investisseur (id bucket → libellé + hint). */
  ticketBuckets: Record<'micro' | 'mid' | 'macro' | 'fund', { label: string; hint: string }>
  /** Tranches de montant porteur (id bucket → libellé + hint). */
  amountBuckets: Record<'small' | 'medium' | 'large', { label: string; hint: string }>
  /** Affichage localisé des secteurs (clé = id canonique FR). */
  sectorLabels: Record<string, string>
  /** Suffixe contextualisé pour `formatCount(usd) USD`. */
  usdSuffix: string
}

/** Remplace les jetons `{key}` dans une copy. */
export function interpolate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  FR — référence
 * ──────────────────────────────────────────────────────────────────────────── */

const FR: OnboardingCopy = {
  topbar: {
    badge: 'Inscription guidée · 4 étapes · données mockées',
    closeAria: 'Quitter l’inscription',
  },
  stepper: {
    identity: 'Identité',
    phone: 'Confirmation',
    profile: 'Profil métier',
    preferences: 'Préférences',
    overline: 'Étape {step} sur {total}',
  },
  context: {
    identity: {
      title: 'Démarrage rapide',
      body: '2 minutes pour préparer un compte prêt à pitcher ou à investir.',
    },
    phone: {
      title: 'OTP SMS sécurisé',
      body: 'Aucun mot de passe : votre numéro suffit, comme sur MoMo ou M-Pesa.',
    },
    email: {
      title: 'OTP e-mail sécurisé',
      body: 'Aucun mot de passe : un code reçu dans votre boîte mail suffit pour confirmer le compte.',
    },
    profilePorteur: {
      title: 'Profil porteur de projet',
      body: 'Secteur, montant recherché et bio : c’est ce que les investisseurs verront en priorité.',
    },
    profileInvestor: {
      title: 'Profil investisseur',
      body: 'Ticket, secteurs et pays cibles : on personnalise votre feed dès le premier login.',
    },
    preferences: {
      title: 'Préférences',
      body: 'Langue, notifications et conditions — vous pourrez tout modifier plus tard.',
    },
  },
  identity: {
    title: 'Présentez-vous en 1 minute',
    subtitle: 'On commence par votre rôle et votre pays — pas d’email requis.',
    rolePorteurTitle: 'Porteur de projet',
    rolePorteurSubtitle: 'Je veux pitcher une idée et lever des fonds en mobile money.',
    roleInvestorTitle: 'Investisseur',
    roleInvestorSubtitle: 'Je veux découvrir des deals et investir par ticket.',
    fullNameLabel: 'Nom complet',
    fullNameHint: 'Affiché publiquement sur vos pitchs et offres.',
    fullNamePorteurPlaceholder: 'Aminata Traoré',
    fullNameInvestorPlaceholder: 'Adèle Kouamé',
    countryLabel: 'Pays principal',
    countryHint: 'Sert à personnaliser les moyens de paiement et les jurys live.',
  },
  phone: {
    title: 'Confirmez votre numéro',
    subtitle: 'On vous enverra un code par SMS pour valider le compte.',
    phoneLabel: 'Numéro de téléphone',
    phoneHint: 'Mobile money compatible.',
    phonePlaceholder: '07 12 34 56',
    otpBlockTitle: 'Code OTP par SMS',
    otpBlockBody: 'Le code arrive par SMS. Saisissez-le ci-dessous pour continuer.',
    sendCode: 'Envoyer le code',
    sending: 'Envoi…',
    resendCode: 'Renvoyer le code',
    otpLabel: 'Code de confirmation',
    otpHintSent: 'Code envoyé au {dial} {phone}',
    otpHintEmpty: 'Cliquez sur « Envoyer le code » au-dessus.',
    otpAria: 'Code OTP',
    dialAria: 'Indicatif pays',
    emailTitle: 'Confirmez votre e-mail',
    emailSubtitle: 'On vous enverra un code par e-mail pour valider le compte.',
    emailLabel: 'Adresse e-mail',
    emailHint: 'Le code arrive dans votre boîte de réception, pas via un lien.',
    emailOtpBlockTitle: 'Code OTP par e-mail',
    emailOtpBlockBody: 'Ouvrez le message PitchInvest et recopiez le code. Vérifiez aussi les indésirables.',
    emailOtpHintSent: 'Code envoyé à {email}',
    channelSms: 'SMS',
    channelEmail: 'E-mail',
    badgeSms: 'Supabase Auth (SMS)',
    badgeEmail: 'Supabase Auth (e-mail)',
    badgeMock: 'Mode maquette (mock)',
    verifiedTitle: 'Compte déjà confirmé',
    verifiedBody: 'Votre session est active. Vous pouvez continuer l’inscription.',
  },
  porteurProfile: {
    title: 'Votre projet en quelques choix',
    subtitle: 'Ces infos alimentent vos cartes vidéo dans le feed des investisseurs.',
    sectorLabel: 'Secteur principal',
    amountLabel: 'Montant recherché',
    campaignLabel: 'Durée de campagne',
    weeksSuffix: '{n} sem.',
    bioLabel: 'Bio courte',
    bioHint: '{count}/280 caractères · minimum 20.',
    bioPlaceholder: 'Une phrase sur votre projet, votre marché et l’impact recherché.',
  },
  investorProfile: {
    title: 'Votre stratégie d’investissement',
    subtitle: 'On personnalise votre feed et les invitations jury en fonction de ces choix.',
    ticketLabel: 'Ticket habituel',
    sectorsLabel: 'Secteurs d’intérêt',
    sectorsHint: 'Multi-sélection — 1 minimum.',
    countriesLabel: 'Pays cibles',
    countriesHint: 'Pour filtrer les pitchs reçus.',
    bioLabel: 'Bio publique',
    bioHint: '{count}/280 caractères · minimum 20.',
    bioPlaceholder:
      'Un mot sur votre thèse d’investissement et la valeur que vous apportez au-delà du chèque.',
  },
  preferences: {
    title: 'Vos préférences finales',
    subtitle: 'Tout est modifiable plus tard depuis votre dashboard.',
    languageLabel: 'Langue d’interface',
    notifTitle: 'Notifications',
    notifBody: 'Les SMS restent gratuits pour les alertes critiques (offre, OTP, jalon).',
    smsLabel: 'SMS',
    smsDescription: 'Alerte offre reçue, OTP, rappel pitch live.',
    emailLabel: 'Email',
    emailDescription: 'Récap hebdo, contrats signés, reçus paiement.',
    pushLabel: 'Push',
    pushDescription: 'App PWA installée · notifications navigateur.',
    tosTitle: 'J’accepte les conditions PitchInvest',
    tosBody:
      'Charte de pitch, gestion des données et règles de l’escrow (templates mock pour la démo). Vous pouvez les consulter dans le footer.',
    bonusBadge: 'Bonus',
    bonusBody:
      'Score crédibilité +5 dès que vous tournez votre première vidéo pitch ou rejoignez votre premier live en tant que jury.',
  },
  nav: {
    back: 'Précédent',
    continue: 'Continuer',
    createPorteur: 'Créer mon compte porteur',
    createInvestor: 'Créer mon compte investisseur',
    indicator: 'Étape {step} sur {total} · vous pouvez revenir à tout moment.',
  },
  errors: {
    nameTooShort: 'Renseignez au moins votre prénom (2 caractères).',
    phoneTooShort: 'Numéro de téléphone trop court.',
    emailInvalid: 'Renseignez une adresse e-mail valide.',
    otpMissing: 'Saisissez le code reçu (6 à 8 chiffres).',
    bioPorteurTooShort: 'Décrivez votre projet en 20 caractères minimum.',
    sectorsEmpty: 'Choisissez au moins un secteur d’intérêt.',
    countriesEmpty: 'Choisissez au moins un pays cible.',
    bioInvestorTooShort: 'Présentez-vous en 20 caractères minimum.',
    tosNotAccepted: 'Acceptez les conditions PitchInvest pour finaliser votre compte.',
  },
  ticketBuckets: {
    micro: {
      label: '500 – 5 000 USD',
      hint: 'Premier ticket · diaspora ou angel solo.',
    },
    mid: {
      label: '5 000 – 25 000 USD',
      hint: 'Angel actif · ticket récurrent par trimestre.',
    },
    macro: {
      label: '25 000 – 100 000 USD',
      hint: 'Family office ou fonds early-stage.',
    },
    fund: {
      label: '> 100 000 USD',
      hint: 'Fonds d’investissement / syndication.',
    },
  },
  amountBuckets: {
    small: {
      label: '< 5 000 USD',
      hint: 'Amorçage / kit de démarrage.',
    },
    medium: {
      label: '5 000 – 50 000 USD',
      hint: 'Première levée structurée.',
    },
    large: {
      label: '> 50 000 USD',
      hint: 'Scale & déploiement régional.',
    },
  },
  sectorLabels: {
    'Agri-food': 'Agri-food',
    Tech: 'Tech',
    Santé: 'Santé',
    Éducation: 'Éducation',
    Logistique: 'Logistique',
    Énergie: 'Énergie',
  },
  usdSuffix: '≈ {amount} USD',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  EN — anglais
 * ──────────────────────────────────────────────────────────────────────────── */

const EN: OnboardingCopy = {
  topbar: {
    badge: 'Guided signup · 4 steps · mock data',
    closeAria: 'Leave signup',
  },
  stepper: {
    identity: 'Identity',
    phone: 'Confirmation',
    profile: 'Profile',
    preferences: 'Preferences',
    overline: 'Step {step} of {total}',
  },
  context: {
    identity: {
      title: 'Quick start',
      body: '2 minutes to spin up an account ready to pitch or invest.',
    },
    phone: {
      title: 'Secure SMS OTP',
      body: 'No password — your phone number is enough, just like MoMo or M-Pesa.',
    },
    email: {
      title: 'Secure email OTP',
      body: 'No password — a code sent to your inbox is enough to confirm the account.',
    },
    profilePorteur: {
      title: 'Founder profile',
      body: 'Sector, target amount and bio — that’s what investors will see first.',
    },
    profileInvestor: {
      title: 'Investor profile',
      body: 'Ticket, sectors and target countries — we tailor your feed from day one.',
    },
    preferences: {
      title: 'Preferences',
      body: 'Language, notifications and terms — everything stays editable later.',
    },
  },
  identity: {
    title: 'Introduce yourself in 1 minute',
    subtitle: 'Start with your role and country — no email required.',
    rolePorteurTitle: 'Founder',
    rolePorteurSubtitle: 'I want to pitch an idea and raise funds via mobile money.',
    roleInvestorTitle: 'Investor',
    roleInvestorSubtitle: 'I want to discover deals and back them with a ticket.',
    fullNameLabel: 'Full name',
    fullNameHint: 'Shown publicly on your pitches and offers.',
    fullNamePorteurPlaceholder: 'Aminata Traoré',
    fullNameInvestorPlaceholder: 'Adèle Kouamé',
    countryLabel: 'Primary country',
    countryHint: 'Used to tailor payment methods and live juries.',
  },
  phone: {
    title: 'Confirm your phone number',
    subtitle: 'We’ll send a code by SMS to confirm the account.',
    phoneLabel: 'Phone number',
    phoneHint: 'Mobile money compatible.',
    phonePlaceholder: '07 12 34 56',
    otpBlockTitle: 'SMS OTP code',
    otpBlockBody: 'The code arrives by SMS. Enter it below to continue.',
    sendCode: 'Send code',
    sending: 'Sending…',
    resendCode: 'Resend code',
    otpLabel: 'Confirmation code',
    otpHintSent: 'Code sent to {dial} {phone}',
    otpHintEmpty: 'Tap “Send code” above first.',
    otpAria: 'OTP code',
    dialAria: 'Dialing code',
    emailTitle: 'Confirm your email',
    emailSubtitle: 'We’ll send a code by email to confirm the account.',
    emailLabel: 'Email address',
    emailHint: 'The code arrives in your inbox, not as a sign-in link.',
    emailOtpBlockTitle: 'Email OTP code',
    emailOtpBlockBody: 'Open the PitchInvest message and copy the code. Check spam if needed.',
    emailOtpHintSent: 'Code sent to {email}',
    channelSms: 'SMS',
    channelEmail: 'Email',
    badgeSms: 'Supabase Auth (SMS)',
    badgeEmail: 'Supabase Auth (email)',
    badgeMock: 'Demo mock mode',
    verifiedTitle: 'Account already confirmed',
    verifiedBody: 'Your session is active. You can continue signup.',
  },
  porteurProfile: {
    title: 'Your project in a few choices',
    subtitle: 'These details power your video cards in the investor feed.',
    sectorLabel: 'Main sector',
    amountLabel: 'Target amount',
    campaignLabel: 'Campaign length',
    weeksSuffix: '{n} wks',
    bioLabel: 'Short bio',
    bioHint: '{count}/280 characters · minimum 20.',
    bioPlaceholder: 'One sentence on your project, market and the impact you’re after.',
  },
  investorProfile: {
    title: 'Your investment strategy',
    subtitle: 'We use these choices to personalize your feed and jury invites.',
    ticketLabel: 'Typical ticket',
    sectorsLabel: 'Sectors of interest',
    sectorsHint: 'Multi-select — at least 1.',
    countriesLabel: 'Target countries',
    countriesHint: 'Filters the pitches you receive.',
    bioLabel: 'Public bio',
    bioHint: '{count}/280 characters · minimum 20.',
    bioPlaceholder:
      'A line on your thesis and the value you bring beyond the cheque.',
  },
  preferences: {
    title: 'Final preferences',
    subtitle: 'Everything can be changed later from your dashboard.',
    languageLabel: 'Interface language',
    notifTitle: 'Notifications',
    notifBody: 'SMS stays free for critical alerts (offer, OTP, milestone).',
    smsLabel: 'SMS',
    smsDescription: 'Offer received, OTP and live pitch reminders.',
    emailLabel: 'Email',
    emailDescription: 'Weekly recap, signed contracts, payment receipts.',
    pushLabel: 'Push',
    pushDescription: 'PWA installed · browser notifications.',
    tosTitle: 'I accept the PitchInvest terms',
    tosBody:
      'Pitch charter, data handling and escrow rules (mock templates for the demo). You can review them in the footer.',
    bonusBadge: 'Bonus',
    bonusBody:
      'Credibility score +5 the moment you record your first pitch video or join your first live as a juror.',
  },
  nav: {
    back: 'Back',
    continue: 'Continue',
    createPorteur: 'Create my founder account',
    createInvestor: 'Create my investor account',
    indicator: 'Step {step} of {total} · you can go back at any time.',
  },
  errors: {
    nameTooShort: 'Enter at least your first name (2 characters).',
    phoneTooShort: 'Phone number is too short.',
    emailInvalid: 'Enter a valid email address.',
    otpMissing: 'Enter the code you received (6 to 8 digits).',
    bioPorteurTooShort: 'Describe your project in at least 20 characters.',
    sectorsEmpty: 'Pick at least one sector of interest.',
    countriesEmpty: 'Pick at least one target country.',
    bioInvestorTooShort: 'Introduce yourself in at least 20 characters.',
    tosNotAccepted: 'Accept the PitchInvest terms to finalize your account.',
  },
  ticketBuckets: {
    micro: { label: '500 – 5,000 USD', hint: 'First ticket · diaspora or solo angel.' },
    mid: { label: '5,000 – 25,000 USD', hint: 'Active angel · recurring quarterly ticket.' },
    macro: { label: '25,000 – 100,000 USD', hint: 'Family office or early-stage fund.' },
    fund: { label: '> 100,000 USD', hint: 'Investment fund / syndicate.' },
  },
  amountBuckets: {
    small: { label: '< 5,000 USD', hint: 'Seed / starter kit.' },
    medium: { label: '5,000 – 50,000 USD', hint: 'First structured raise.' },
    large: { label: '> 50,000 USD', hint: 'Scale & regional rollout.' },
  },
  sectorLabels: {
    'Agri-food': 'Agri-food',
    Tech: 'Tech',
    Santé: 'Health',
    Éducation: 'Education',
    Logistique: 'Logistics',
    Énergie: 'Energy',
  },
  usdSuffix: '≈ {amount} USD',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  SW — swahili
 * ──────────────────────────────────────────────────────────────────────────── */

const SW: OnboardingCopy = {
  topbar: {
    badge: 'Usajili wa hatua 4 · data ya kuonyesha',
    closeAria: 'Toka kwenye usajili',
  },
  stepper: {
    identity: 'Utambulisho',
    phone: 'Uthibitisho',
    profile: 'Wasifu',
    preferences: 'Mapendeleo',
    overline: 'Hatua {step} kati ya {total}',
  },
  context: {
    identity: {
      title: 'Anza haraka',
      body: 'Dakika 2 kuandaa akaunti tayari kupitch au kuwekeza.',
    },
    phone: {
      title: 'OTP salama kupitia SMS',
      body: 'Bila nenosiri — namba yako ya simu inatosha, kama kwenye MoMo au M-Pesa.',
    },
    email: {
      title: 'OTP salama kupitia barua pepe',
      body: 'Bila nenosiri — msimbo unaotumwa kwenye kikasha chako unatosha kuthibitisha akaunti.',
    },
    profilePorteur: {
      title: 'Wasifu wa mwasisi',
      body: 'Sekta, kiasi unachotafuta na bio — ndizo wawekezaji wanaviona kwanza.',
    },
    profileInvestor: {
      title: 'Wasifu wa mwekezaji',
      body: 'Tiketi, sekta na nchi lengwa — tunabinafsisha mlisho wako tangu siku ya kwanza.',
    },
    preferences: {
      title: 'Mapendeleo',
      body: 'Lugha, arifa na masharti — kila kitu kinaweza kubadilishwa baadaye.',
    },
  },
  identity: {
    title: 'Jitambulishe kwa dakika 1',
    subtitle: 'Tunaanza na jukumu lako na nchi — barua pepe haihitajiki.',
    rolePorteurTitle: 'Mwasisi',
    rolePorteurSubtitle:
      'Ninataka kupitch wazo na kuchangisha fedha kupitia mobile money.',
    roleInvestorTitle: 'Mwekezaji',
    roleInvestorSubtitle:
      'Ninataka kugundua mikataba na kuwekeza kwa tiketi.',
    fullNameLabel: 'Jina kamili',
    fullNameHint: 'Linaonyeshwa hadharani kwenye pitchi na ofa zako.',
    fullNamePorteurPlaceholder: 'Aminata Traoré',
    fullNameInvestorPlaceholder: 'Adèle Kouamé',
    countryLabel: 'Nchi kuu',
    countryHint:
      'Husaidia kubinafsisha njia za malipo na majaji wa pitchi za moja kwa moja.',
  },
  phone: {
    title: 'Thibitisha namba yako',
    subtitle: 'Tutakutumia msimbo kupitia SMS ili kuthibitisha akaunti.',
    phoneLabel: 'Namba ya simu',
    phoneHint: 'Inafaa kwa mobile money.',
    phonePlaceholder: '07 12 34 56',
    otpBlockTitle: 'Msimbo wa OTP kwa SMS',
    otpBlockBody: 'Msimbo unafika kwa SMS. Uandike hapa chini ili kuendelea.',
    sendCode: 'Tuma msimbo',
    sending: 'Inatuma…',
    resendCode: 'Tuma tena',
    otpLabel: 'Msimbo wa uthibitisho',
    otpHintSent: 'Msimbo umetumwa kwa {dial} {phone}',
    otpHintEmpty: 'Bofya “Tuma msimbo” hapo juu kwanza.',
    otpAria: 'Msimbo wa OTP',
    dialAria: 'Msimbo wa nchi',
    emailTitle: 'Thibitisha barua pepe yako',
    emailSubtitle: 'Tutakutumia msimbo kupitia barua pepe ili kuthibitisha akaunti.',
    emailLabel: 'Anwani ya barua pepe',
    emailHint: 'Msimbo unafika kwenye kikasha, si kiungo cha kuingia.',
    emailOtpBlockTitle: 'Msimbo wa OTP kwa barua pepe',
    emailOtpBlockBody: 'Fungua ujumbe wa PitchInvest na unakili msimbo. Angalia pia spam.',
    emailOtpHintSent: 'Msimbo umetumwa kwa {email}',
    channelSms: 'SMS',
    channelEmail: 'Barua pepe',
    badgeSms: 'Supabase Auth (SMS)',
    badgeEmail: 'Supabase Auth (barua pepe)',
    badgeMock: 'Hali ya majaribio',
    verifiedTitle: 'Akaunti tayari imethibitishwa',
    verifiedBody: 'Kipindi chako kiko hai. Unaweza kuendelea na usajili.',
  },
  porteurProfile: {
    title: 'Mradi wako kwa machaguo machache',
    subtitle: 'Taarifa hizi huwezesha kadi zako za video kwenye mlisho wa wawekezaji.',
    sectorLabel: 'Sekta kuu',
    amountLabel: 'Kiasi unachotafuta',
    campaignLabel: 'Muda wa kampeni',
    weeksSuffix: 'wiki {n}',
    bioLabel: 'Bio fupi',
    bioHint: 'Herufi {count}/280 · kima cha chini 20.',
    bioPlaceholder:
      'Sentensi moja kuhusu mradi wako, soko lako na athari unayotafuta.',
  },
  investorProfile: {
    title: 'Mkakati wako wa uwekezaji',
    subtitle:
      'Tunatumia chaguo hizi kubinafsisha mlisho wako na mialiko ya majaji.',
    ticketLabel: 'Tiketi ya kawaida',
    sectorsLabel: 'Sekta unazopendelea',
    sectorsHint: 'Chagua nyingi — angalau 1.',
    countriesLabel: 'Nchi lengwa',
    countriesHint: 'Huchuja pitchi unazopokea.',
    bioLabel: 'Bio ya umma',
    bioHint: 'Herufi {count}/280 · kima cha chini 20.',
    bioPlaceholder:
      'Sentensi kuhusu nadharia yako ya uwekezaji na thamani unayoongeza zaidi ya pesa.',
  },
  preferences: {
    title: 'Mapendeleo ya mwisho',
    subtitle: 'Kila kitu kinaweza kubadilishwa baadaye kutoka kwenye dashibodi yako.',
    languageLabel: 'Lugha ya kiolesura',
    notifTitle: 'Arifa',
    notifBody:
      'SMS zinabaki bure kwa tahadhari muhimu (ofa, OTP, hatua muhimu).',
    smsLabel: 'SMS',
    smsDescription: 'Tahadhari za ofa mpya, OTP na ukumbusho wa pitchi za moja kwa moja.',
    emailLabel: 'Barua pepe',
    emailDescription: 'Muhtasari wa kila wiki, mikataba iliyosainiwa, risiti.',
    pushLabel: 'Push',
    pushDescription: 'PWA iliyosakinishwa · arifa za kivinjari.',
    tosTitle: 'Ninakubali masharti ya PitchInvest',
    tosBody:
      'Hati ya pitchi, usimamizi wa data na sheria za escrow (vipuli vya onyesho). Unaweza kusoma zaidi kwenye footer.',
    bonusBadge: 'Bonasi',
    bonusBody:
      'Alama ya uaminifu +5 mara tu unapotengeneza video yako ya kwanza ya pitchi au kujiunga na live yako ya kwanza kama jaji.',
  },
  nav: {
    back: 'Nyuma',
    continue: 'Endelea',
    createPorteur: 'Fungua akaunti yangu ya mwasisi',
    createInvestor: 'Fungua akaunti yangu ya mwekezaji',
    indicator: 'Hatua {step} kati ya {total} · unaweza kurudi wakati wowote.',
  },
  errors: {
    nameTooShort: 'Andika angalau jina lako la kwanza (herufi 2).',
    phoneTooShort: 'Namba ya simu ni fupi mno.',
    emailInvalid: 'Weka anwani sahihi ya barua pepe.',
    otpMissing: 'Weka msimbo uliopokea (tarakimu 6 hadi 8).',
    bioPorteurTooShort: 'Eleza mradi wako kwa angalau herufi 20.',
    sectorsEmpty: 'Chagua angalau sekta moja.',
    countriesEmpty: 'Chagua angalau nchi moja lengwa.',
    bioInvestorTooShort: 'Jitambulishe kwa angalau herufi 20.',
    tosNotAccepted: 'Kubali masharti ya PitchInvest ili kumalizia akaunti yako.',
  },
  ticketBuckets: {
    micro: { label: '500 – 5,000 USD', hint: 'Tiketi ya kwanza · diaspora au angel mmoja.' },
    mid: { label: '5,000 – 25,000 USD', hint: 'Angel anayefanya kazi · tiketi ya kila robo mwaka.' },
    macro: { label: '25,000 – 100,000 USD', hint: 'Family office au mfuko wa hatua za awali.' },
    fund: { label: '> 100,000 USD', hint: 'Mfuko wa uwekezaji / sindikati.' },
  },
  amountBuckets: {
    small: { label: '< 5,000 USD', hint: 'Mwanzo / kifurushi cha kuanza.' },
    medium: { label: '5,000 – 50,000 USD', hint: 'Kuchangisha kwa muundo mara ya kwanza.' },
    large: { label: '> 50,000 USD', hint: 'Kupanua na kueneza kikanda.' },
  },
  sectorLabels: {
    'Agri-food': 'Kilimo-chakula',
    Tech: 'Teknolojia',
    Santé: 'Afya',
    Éducation: 'Elimu',
    Logistique: 'Usafirishaji',
    Énergie: 'Nishati',
  },
  usdSuffix: '≈ {amount} USD',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  HA — hausa
 * ──────────────────────────────────────────────────────────────────────────── */

const HA: OnboardingCopy = {
  topbar: {
    badge: 'Yin rajista cikin matakai 4 · bayanan gwaji',
    closeAria: 'Fita daga rajista',
  },
  stepper: {
    identity: 'Bayani',
    phone: 'Tabbatarwa',
    profile: 'Bayanin sana’a',
    preferences: 'Zaɓuɓɓuka',
    overline: 'Mataki {step} cikin {total}',
  },
  context: {
    identity: {
      title: 'Fara cikin sauri',
      body: 'Mintuna 2 don shirya asusu kake shirye don gabatarwa ko zuba jari.',
    },
    phone: {
      title: 'OTP mai aminci ta SMS',
      body: 'Babu kalmar sirri — lambar wayarka ce kawai, kamar MoMo ko M-Pesa.',
    },
    email: {
      title: 'OTP mai aminci ta imel',
      body: 'Babu kalmar sirri — lambar da aka aika zuwa akwatin imel ɗinka ta isa ta tabbatar da asusu.',
    },
    profilePorteur: {
      title: 'Bayanin mai aikin',
      body: 'Bangare, adadi da bio — su ne masu zuba jari za su gani da farko.',
    },
    profileInvestor: {
      title: 'Bayanin mai zuba jari',
      body: 'Tikiti, bangarori da ƙasashen burin — muna keɓance feed ɗinka tun ranar farko.',
    },
    preferences: {
      title: 'Zaɓuɓɓuka',
      body: 'Harshe, sanarwa da sharuɗɗa — komai zai iya canzawa daga baya.',
    },
  },
  identity: {
    title: 'Gabatar da kanka cikin minti 1',
    subtitle: 'Mun fara da rawar da ƙasarka — ba a buƙatar imel.',
    rolePorteurTitle: 'Mai aikin sa-kai',
    rolePorteurSubtitle: 'Ina son in gabatar da ra’ayi in tara kuɗi ta mobile money.',
    roleInvestorTitle: 'Mai zuba jari',
    roleInvestorSubtitle: 'Ina son gano yarjejeniyoyi in zuba jari ta tikiti.',
    fullNameLabel: 'Suna cikakke',
    fullNameHint: 'A bayyane akan pitchinka da tayinka.',
    fullNamePorteurPlaceholder: 'Aminata Traoré',
    fullNameInvestorPlaceholder: 'Adèle Kouamé',
    countryLabel: 'Ƙasa ta farko',
    countryHint: 'Yana taimakawa wajen keɓance hanyoyin biya da alkalan pitch kai tsaye.',
  },
  phone: {
    title: 'Tabbatar da lambar wayarka',
    subtitle: 'Za mu aiko da lamba ta SMS don tabbatar da asusu.',
    phoneLabel: 'Lambar waya',
    phoneHint: 'Tana aiki da mobile money.',
    phonePlaceholder: '07 12 34 56',
    otpBlockTitle: 'Lamba ta OTP ta SMS',
    otpBlockBody: 'Lambar tana zuwa ta SMS. Shigar da ita a ƙasa don ci gaba.',
    sendCode: 'Aika lamba',
    sending: 'Ana aikawa…',
    resendCode: 'Sake aika lamba',
    otpLabel: 'Lambar tabbatarwa',
    otpHintSent: 'An aika lamba zuwa {dial} {phone}',
    otpHintEmpty: 'Latsa “Aika lamba” na sama da farko.',
    otpAria: 'Lamba ta OTP',
    dialAria: 'Lambar ƙasa',
    emailTitle: 'Tabbatar da imel ɗinka',
    emailSubtitle: 'Za mu aiko da lamba ta imel don tabbatar da asusu.',
    emailLabel: 'Adireshin imel',
    emailHint: 'Lambar tana zuwa cikin akwatin imel, ba hanyar shiga ba.',
    emailOtpBlockTitle: 'Lamba ta OTP ta imel',
    emailOtpBlockBody: 'Buɗe saƙon PitchInvest ka kwafi lambar. Duba spam idan ya kamata.',
    emailOtpHintSent: 'An aika lamba zuwa {email}',
    channelSms: 'SMS',
    channelEmail: 'Imel',
    badgeSms: 'Supabase Auth (SMS)',
    badgeEmail: 'Supabase Auth (imel)',
    badgeMock: 'Yanayin gwaji',
    verifiedTitle: 'An riga an tabbatar da asusu',
    verifiedBody: 'Zaman ka yana aiki. Za ka iya ci gaba da rajista.',
  },
  porteurProfile: {
    title: 'Aikinka cikin zaɓuɓɓuka kaɗan',
    subtitle: 'Waɗannan bayanan suna ƙarfafa katunan bidiyo a feed ɗin masu zuba jari.',
    sectorLabel: 'Bangare na farko',
    amountLabel: 'Adadi da ake nema',
    campaignLabel: 'Tsawon yaƙin neman',
    weeksSuffix: 'mako {n}',
    bioLabel: 'Bio gajere',
    bioHint: 'Haruffa {count}/280 · mafi karanci 20.',
    bioPlaceholder:
      'Jumla guda game da aikinka, kasuwa da tasirin da ake nema.',
  },
  investorProfile: {
    title: 'Dabarunku na zuba jari',
    subtitle: 'Muna amfani da waɗannan zaɓuɓɓuka don keɓance feed da gayyatar alƙalai.',
    ticketLabel: 'Tikiti na yau da kullum',
    sectorsLabel: 'Bangarorin sha’awa',
    sectorsHint: 'Zaɓen da yawa — aƙalla 1.',
    countriesLabel: 'Ƙasashen burin',
    countriesHint: 'Yana tace pitch ɗin da kake samu.',
    bioLabel: 'Bio na jama’a',
    bioHint: 'Haruffa {count}/280 · mafi karanci 20.',
    bioPlaceholder:
      'Jumla game da tunaninka na zuba jari da darajar da kake bayarwa fiye da biyan kuɗi.',
  },
  preferences: {
    title: 'Zaɓuɓɓuka na ƙarshe',
    subtitle: 'Komai yana iya canzawa daga baya daga dashboard ɗinka.',
    languageLabel: 'Harshen mahaɗin',
    notifTitle: 'Sanarwa',
    notifBody:
      'SMS na kasancewa kyauta don gargaɗin mahimmanci (tayi, OTP, ci gaba).',
    smsLabel: 'SMS',
    smsDescription: 'Tayin da aka karɓa, OTP, tunatarwa ta pitch kai tsaye.',
    emailLabel: 'Imel',
    emailDescription:
      'Taƙaitaccen sati, kwangiloli da aka sa hannu, rasiti na biya.',
    pushLabel: 'Push',
    pushDescription: 'An shigar da PWA · sanarwar mai bincike.',
    tosTitle: 'Na yarda da sharuɗɗan PitchInvest',
    tosBody:
      'Yarjejeniyar pitch, sarrafa bayanai da dokokin escrow (samfuri ne kawai don gwaji). Kuna iya karanta su a footer.',
    bonusBadge: 'Bonus',
    bonusBody:
      'Score amincewa +5 da zarar ka yi bidiyon pitch ɗinka na farko ko ka shiga live na farko a matsayin alƙali.',
  },
  nav: {
    back: 'Baya',
    continue: 'Ci gaba',
    createPorteur: 'Bude asusu na na mai aiki',
    createInvestor: 'Bude asusu na na mai zuba jari',
    indicator: 'Mataki {step} cikin {total} · za ka iya komawa duk lokacin da kake so.',
  },
  errors: {
    nameTooShort: 'Rubuta aƙalla sunan farko (haruffa 2).',
    phoneTooShort: 'Lambar wayarka tana ƙasa da yadda ake buƙata.',
    emailInvalid: 'Shigar da adireshin imel mai inganci.',
    otpMissing: 'Shigar da lambar da ka karɓa (lambobi 6 zuwa 8).',
    bioPorteurTooShort: 'Bayyana aikinka da aƙalla haruffa 20.',
    sectorsEmpty: 'Zaɓi aƙalla bangare ɗaya.',
    countriesEmpty: 'Zaɓi aƙalla ƙasa ɗaya ta burin.',
    bioInvestorTooShort: 'Gabatar da kanka da aƙalla haruffa 20.',
    tosNotAccepted: 'Yarda da sharuɗɗan PitchInvest don kammala asusu.',
  },
  ticketBuckets: {
    micro: { label: '500 – 5,000 USD', hint: 'Tikiti na farko · diaspora ko angel ɗaya.' },
    mid: { label: '5,000 – 25,000 USD', hint: 'Angel mai aiki · tikiti na kowane kwata.' },
    macro: { label: '25,000 – 100,000 USD', hint: 'Family office ko asusu na farko.' },
    fund: { label: '> 100,000 USD', hint: 'Asusun zuba jari / haɗin gwiwa.' },
  },
  amountBuckets: {
    small: { label: '< 5,000 USD', hint: 'Tushe / kit na farawa.' },
    medium: { label: '5,000 – 50,000 USD', hint: 'Tara kuɗi na farko mai tsari.' },
    large: { label: '> 50,000 USD', hint: 'Faɗaɗa & shimfiɗa yanki.' },
  },
  sectorLabels: {
    'Agri-food': 'Noma da abinci',
    Tech: 'Fasaha',
    Santé: 'Lafiya',
    Éducation: 'Ilimi',
    Logistique: 'Sufuri',
    Énergie: 'Makamashi',
  },
  usdSuffix: '≈ {amount} USD',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  PT — portugais
 * ──────────────────────────────────────────────────────────────────────────── */

const PT: OnboardingCopy = {
  topbar: {
    badge: 'Cadastro guiado · 4 etapas · dados simulados',
    closeAria: 'Sair do cadastro',
  },
  stepper: {
    identity: 'Identidade',
    phone: 'Confirmação',
    profile: 'Perfil',
    preferences: 'Preferências',
    overline: 'Etapa {step} de {total}',
  },
  context: {
    identity: {
      title: 'Começo rápido',
      body: '2 minutos para preparar uma conta pronta para pitchar ou investir.',
    },
    phone: {
      title: 'OTP por SMS seguro',
      body: 'Sem senha — o seu número basta, como no MoMo ou M-Pesa.',
    },
    email: {
      title: 'OTP por e-mail seguro',
      body: 'Sem senha — um código enviado para a sua caixa de entrada basta para confirmar a conta.',
    },
    profilePorteur: {
      title: 'Perfil de fundador(a)',
      body:
        'Setor, valor procurado e bio — é o que os investidores vão ver primeiro.',
    },
    profileInvestor: {
      title: 'Perfil de investidor(a)',
      body:
        'Ticket, setores e países alvo — personalizamos o seu feed desde o primeiro login.',
    },
    preferences: {
      title: 'Preferências',
      body: 'Idioma, notificações e termos — tudo pode ser alterado depois.',
    },
  },
  identity: {
    title: 'Apresente-se em 1 minuto',
    subtitle: 'Começamos pelo seu papel e país — sem email.',
    rolePorteurTitle: 'Fundador(a)',
    rolePorteurSubtitle:
      'Quero pitchar uma ideia e levantar fundos por mobile money.',
    roleInvestorTitle: 'Investidor(a)',
    roleInvestorSubtitle: 'Quero descobrir deals e investir por ticket.',
    fullNameLabel: 'Nome completo',
    fullNameHint: 'Exibido publicamente nos seus pitches e ofertas.',
    fullNamePorteurPlaceholder: 'Aminata Traoré',
    fullNameInvestorPlaceholder: 'Adèle Kouamé',
    countryLabel: 'País principal',
    countryHint:
      'Serve para personalizar os meios de pagamento e os júris ao vivo.',
  },
  phone: {
    title: 'Confirme o seu número',
    subtitle: 'Vamos enviar um código por SMS para confirmar a conta.',
    phoneLabel: 'Número de telefone',
    phoneHint: 'Compatível com mobile money.',
    phonePlaceholder: '07 12 34 56',
    otpBlockTitle: 'Código OTP por SMS',
    otpBlockBody: 'O código chega por SMS. Introduza-o abaixo para continuar.',
    sendCode: 'Enviar código',
    sending: 'Enviando…',
    resendCode: 'Reenviar código',
    otpLabel: 'Código de confirmação',
    otpHintSent: 'Código enviado para {dial} {phone}',
    otpHintEmpty: 'Clique em “Enviar código” acima primeiro.',
    otpAria: 'Código OTP',
    dialAria: 'Código do país',
    emailTitle: 'Confirme o seu e-mail',
    emailSubtitle: 'Vamos enviar um código por e-mail para confirmar a conta.',
    emailLabel: 'Endereço de e-mail',
    emailHint: 'O código chega à caixa de entrada, não como ligação de acesso.',
    emailOtpBlockTitle: 'Código OTP por e-mail',
    emailOtpBlockBody: 'Abra a mensagem PitchInvest e copie o código. Verifique também o spam.',
    emailOtpHintSent: 'Código enviado para {email}',
    channelSms: 'SMS',
    channelEmail: 'E-mail',
    badgeSms: 'Supabase Auth (SMS)',
    badgeEmail: 'Supabase Auth (e-mail)',
    badgeMock: 'Modo de demonstração',
    verifiedTitle: 'Conta já confirmada',
    verifiedBody: 'A sua sessão está ativa. Pode continuar o registo.',
  },
  porteurProfile: {
    title: 'O seu projeto em poucas escolhas',
    subtitle:
      'Estas informações alimentam os seus cartões de vídeo no feed dos investidores.',
    sectorLabel: 'Setor principal',
    amountLabel: 'Valor procurado',
    campaignLabel: 'Duração da campanha',
    weeksSuffix: '{n} sem.',
    bioLabel: 'Bio curta',
    bioHint: '{count}/280 caracteres · mínimo 20.',
    bioPlaceholder:
      'Uma frase sobre o seu projeto, o seu mercado e o impacto desejado.',
  },
  investorProfile: {
    title: 'A sua estratégia de investimento',
    subtitle:
      'Usamos estas escolhas para personalizar o seu feed e os convites de júri.',
    ticketLabel: 'Ticket habitual',
    sectorsLabel: 'Setores de interesse',
    sectorsHint: 'Seleção múltipla — pelo menos 1.',
    countriesLabel: 'Países alvo',
    countriesHint: 'Filtra os pitches que recebe.',
    bioLabel: 'Bio pública',
    bioHint: '{count}/280 caracteres · mínimo 20.',
    bioPlaceholder:
      'Uma linha sobre a sua tese e o valor que traz além do cheque.',
  },
  preferences: {
    title: 'Preferências finais',
    subtitle: 'Tudo pode ser alterado mais tarde no seu dashboard.',
    languageLabel: 'Idioma da interface',
    notifTitle: 'Notificações',
    notifBody:
      'O SMS permanece gratuito para alertas críticos (oferta, OTP, marco).',
    smsLabel: 'SMS',
    smsDescription:
      'Alertas de oferta recebida, OTP, lembrete de pitch ao vivo.',
    emailLabel: 'Email',
    emailDescription:
      'Resumo semanal, contratos assinados, recibos de pagamento.',
    pushLabel: 'Push',
    pushDescription: 'PWA instalada · notificações do navegador.',
    tosTitle: 'Aceito os termos da PitchInvest',
    tosBody:
      'Carta de pitch, gestão de dados e regras de escrow (modelos simulados para a demo). Pode consultá-los no rodapé.',
    bonusBadge: 'Bónus',
    bonusBody:
      'Pontuação de credibilidade +5 assim que gravar o seu primeiro vídeo pitch ou participar do seu primeiro ao vivo como júri.',
  },
  nav: {
    back: 'Anterior',
    continue: 'Continuar',
    createPorteur: 'Criar a minha conta de fundador(a)',
    createInvestor: 'Criar a minha conta de investidor(a)',
    indicator: 'Etapa {step} de {total} · pode voltar a qualquer momento.',
  },
  errors: {
    nameTooShort: 'Indique pelo menos o seu primeiro nome (2 caracteres).',
    phoneTooShort: 'Número de telefone muito curto.',
    emailInvalid: 'Indique um endereço de e-mail válido.',
    otpMissing: 'Introduza o código recebido (6 a 8 dígitos).',
    bioPorteurTooShort: 'Descreva o seu projeto em pelo menos 20 caracteres.',
    sectorsEmpty: 'Escolha pelo menos um setor de interesse.',
    countriesEmpty: 'Escolha pelo menos um país alvo.',
    bioInvestorTooShort: 'Apresente-se em pelo menos 20 caracteres.',
    tosNotAccepted: 'Aceite os termos da PitchInvest para finalizar a conta.',
  },
  ticketBuckets: {
    micro: { label: '500 – 5 000 USD', hint: 'Primeiro ticket · diáspora ou angel a solo.' },
    mid: { label: '5 000 – 25 000 USD', hint: 'Angel ativo · ticket trimestral.' },
    macro: { label: '25 000 – 100 000 USD', hint: 'Family office ou fundo early-stage.' },
    fund: { label: '> 100 000 USD', hint: 'Fundo de investimento / sindicato.' },
  },
  amountBuckets: {
    small: { label: '< 5 000 USD', hint: 'Arranque / kit inicial.' },
    medium: { label: '5 000 – 50 000 USD', hint: 'Primeira ronda estruturada.' },
    large: { label: '> 50 000 USD', hint: 'Escala e expansão regional.' },
  },
  sectorLabels: {
    'Agri-food': 'Agroalimentar',
    Tech: 'Tech',
    Santé: 'Saúde',
    Éducation: 'Educação',
    Logistique: 'Logística',
    Énergie: 'Energia',
  },
  usdSuffix: '≈ {amount} USD',
}

export const ONBOARDING_COPY: Record<LandingLang, OnboardingCopy> = {
  fr: FR,
  en: EN,
  sw: SW,
  ha: HA,
  pt: PT,
}
