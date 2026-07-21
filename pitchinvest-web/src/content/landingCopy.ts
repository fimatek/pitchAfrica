/**
 * Textes landing — données statiques pour prototype sans backend.
 */

export type LandingLang = 'fr' | 'en' | 'sw' | 'ha' | 'pt'

export interface LandingStrings {
  langLabel: string
  nav: {
    stats: string
    stories: string
    partners: string
    faq: string
  }
  hero: {
    badge: string
    titleLine1: string
    titleLine2: string
    subtitle: string
    ctaPitch: string
    ctaInvest: string
    microcopy: string
    demoAria: string
    demoBadge: string
    demoCaption: string
    demoDisclaimer: string
  }
  stats: {
    title: string
    items: readonly { value: string; caption: string }[]
  }
  pillars: {
    title: string
    items: readonly { title: string; desc: string }[]
  }
  testimonials: {
    title: string
    items: readonly { quote: string; name: string; role: string; country: string }[]
  }
  partners: {
    title: string
    subtitle: string
    logos: readonly string[]
  }
  faq: {
    title: string
    items: readonly { question: string; answer: string }[]
  }
  footer: {
    tagline: string
    ctasLead: string
    legalNote: string
  }
}

const PARTNERS = [
  'Afrilabs',
  'MEST Africa',
  'GroFin',
  'Innovexis',
  'Orange Corners',
  'OCP',
] as const

const FAQ_FR: LandingStrings['faq']['items'] = [
  {
    question: 'Faut-il passer par une banque ?',
    answer:
      'Non. PitchInvest fait dialoguer entrepreneurs et investisseurs directement avec des paiements mobiles ou carte et des fonds gardés jusqu’aux jalons approuvés ensemble (prototype hors argent réel).',
  },
  {
    question: 'Peut-on décider sans jargon ?',
    answer:
      'Chaque fiche montre le montant cherché, la part discutée et des indicateurs lisibles. Les offres précisent board seat, royalties ou remboursement en français clair.',
  },
  {
    question: 'Les vidéos et le réseau 3G suffisants ?',
    answer:
      'Nous compressons à l’envoi et n’injectons les lecteurs réels que lors du tap utilisateur pour ménager la bande passante.',
  },
  {
    question: 'Qui peut pitcher ?',
    answer:
      'Les porteurs de projet vérifiés (selfie léger + pièce d’identité sur le futur backend). Ce dépôt frontend ne stocke rien hors navigateur.',
  },
  {
    question: 'Où vont mes données ?',
    answer:
      'Dans cette maquette : aucun serveur métier ; la version industrielle précisera hébergement, durées de conservation et appels légal/designés.',
  },
]

const FAQ_EN: LandingStrings['faq']['items'] = [
  {
    question: 'Do banks mediate?',
    answer:
      'No. Investors and founders connect peer-to-peer, mobile wallets or cards, milestone escrow on the roadmap—sandbox has zero treasury rails.',
  },
  {
    question: 'Plain-language offers?',
    answer:
      'Structured cards include asks, equity, board seat / royalty toggles articulated like a briefing, not a term sheet labyrinth.',
  },
  {
    question: 'Adaptive media?',
    answer:
      'Transcoded uploads plus lazy thumbnails keep 3G users inside comfortable buffers until they opt-in to higher bitrate.',
  },
  {
    question: 'Pitch eligibility?',
    answer:
      'Light selfie + national ID checkpoints roll out server-side later; prototype remains static JSON.',
  },
  {
    question: 'Compliance posture?',
    answer:
      'This UI cannot persist PII remotely; roadmap includes GDPR + local market counsel before money movement.',
  },
]

const STATS_FR = {
  title: 'Ce que voient les équipes avant d’écouter un live',
  items: [
    { value: '18 900+', caption: 'vues projet simulées' },
    { value: '410', caption: 'intentions « Faire une offre » tracées' },
    { value: '63', caption: 'live pitchs planifiés fictifs' },
    { value: '93 %', caption: 'souhaite reprogrammer un face-à-face' },
  ],
} satisfies LandingStrings['stats']

const PILLARS_FR = {
  title: 'Trois piliers pensés téléphone-first',
  items: [
    {
      title: 'Feed projet',
      desc:
        'Cartes riches : secteur, pays, montant, parts, vues/OFFRES — filtres intuitifs même en déplacement.',
    },
    {
      title: 'Sessions live façon jury',
      desc:
        'Jusqu’à cinq investisseurs webcam, timers visibles pour pitch + Q/R + contre-offres observables par les spectateurs.',
    },
    {
      title: 'Paiements & jalons',
      desc:
        'Mobile money régional ou carte Stripe/Flutterwave, commission plateforme 2‑5 % et déblocage par étapes contractualisées.',
    },
  ],
} satisfies LandingStrings['pillars']

const TESTIMONIALS_FR = {
  title: 'Ils utilisent PitchInvest comme passerelle puis salle à offres.',
  items: [
    {
      quote:
        'Une minute quarante de vidéo a convaincu un fonds diaspora mieux que vingt pages PDF inutiles.',
      name: 'Aïcha Sow',
      role: 'CEO AgriNova',
      country: 'Sénégal',
    },
    {
      quote:
        'Le panneau live m’a forcé à prioriser trois questions critiques : j’ai gagné en crédibilité.',
      name: 'Brian Olumide',
      role: 'Associé série A',
      country: 'Nigeria',
    },
    {
      quote:
        'Après avoir regardé plusieurs clips agri depuis Nairobi, nous avons cofinancé trois micro-deals même sans être sur place.',
      name: 'Thelma Njeri',
      role: 'Family office régional',
      country: 'Kenya',
    },
  ],
} satisfies LandingStrings['testimonials']

const PARTNERS_FR = {
  title: 'Une toile d’acteurs présentée à titre inspirant',
  subtitle: 'Logos indicatifs : aucune obligation contractuelle avec ce prototype statique.',
  logos: [...PARTNERS],
} satisfies LandingStrings['partners']

const FOOTER_FR = {
  tagline:
    'PitchInvest fait circuler vos histoires de croissance aussi vite que vos idées germées.',
  ctasLead: 'Une fois cette landing validée, nous enchaînons avec le feed investisseur fictif.',
  legalNote:
    'Prototype hors production — aucun prospectus ni recommandation d’investissement.',
} satisfies LandingStrings['footer']

const FR: LandingStrings = {
  langLabel: 'Français',
  nav: { stats: 'Chiffres', stories: 'Témoignages', partners: 'Partenaires', faq: 'FAQ' },
  hero: {
    badge: 'Pitch vidéo + LIVE · Pensé continent',
    titleLine1: 'Montrez vos preuves,',
    titleLine2: 'trouvez votre associé.',
    subtitle:
      'Court format mobile, filtres géographiques pertinents, salles LIVE inspirées « Qui veut être mon associé ? », offres suivies jusqu’aux signatures simples.',
    ctaPitch: 'Pitcher mon projet',
    ctaInvest: 'Devenir investisseur',
    microcopy:
      'Connexion OTP SMS sans email forcé · chiffres de cette page = jeu de données factice tant que nous restons hors backend.',
    demoAria:
      'Bloc de démonstration PitchInvest : poster compressée simulant une courte vidéo produit.',
    demoBadge: 'Voir la démo',
    demoCaption: '≈ 2 minutes · ratio vertical conseillé',
    demoDisclaimer:
      'Vidéo simulée : aucun téléchargement lourd automatique avant interaction utilisateur.',
  },
  stats: STATS_FR,
  pillars: PILLARS_FR,
  testimonials: TESTIMONIALS_FR,
  partners: PARTNERS_FR,
  faq: { title: 'Anticiper les questions sans vocabulaire de trading', items: FAQ_FR },
  footer: FOOTER_FR,
}

const EN: LandingStrings = {
  langLabel: 'English',
  nav: {
    stats: 'Metrics',
    stories: 'Stories',
    partners: 'Partners',
    faq: 'FAQ',
  },
  hero: {
    badge: 'Video-first + Dragons’ pacing',
    titleLine1: 'Show traction fast,',
    titleLine2: 'meet serious partners.',
    subtitle:
      'Micro-pitches travellers can skim on 3G, deep filters for diaspora investors, live rooms capped at five on-camera backers — everything plain-language.',
    ctaPitch: 'Pitch my venture',
    ctaInvest: 'Join the investor jury',
    microcopy:
      'SMS OTP auth · illustrative metrics only · offline shell friendly for flaky networks.',
    demoAria:
      'Mock teaser player illustrating compressed poster before opt-in playback.',
    demoBadge: 'Play exploratory demo',
    demoCaption: '≈ 2-minute vertical storyboard',
    demoDisclaimer:
      'No automatic heavy download—tap to mimic conscious streaming UX.',
  },
  stats: {
    title: 'What teams benchmark before hopping on a LIVE',
    items: [
      { value: '18.9k', caption: 'mock replay views logged' },
      { value: '410', caption: 'tracked investor intent taps' },
      { value: '63', caption: 'sandbox live agendas seeded' },
      { value: '93 %', caption: 'replay interest post-event' },
    ],
  },
  pillars: {
    title: 'Three rails for confidence & speed',
    items: [
      {
        title: 'Curated reels',
        desc: 'Poster blur → sharp play, TikTok inertia with diligence breadcrumbs.',
      },
      {
        title: 'Hybrid arena',
        desc: 'Up to five video tiles, phased agenda, spectator chat moderated.',
      },
      {
        title: 'Milestone escrow',
        desc:
          'MTN / Orange Money / Wave / M-PESA plus cards, SaaS-like fee band 2‑5 %, tranche unlocking UI coming next milestones.',
      },
    ],
  },
  testimonials: {
    title: 'From scroll-stopping teaser to annotated syndication chats.',
    items: [
      {
        quote:
          'Ninety seconds of field footage beat an endless data room teaser for diaspora Angels.',
        name: 'Aïcha Sow',
        role: 'Founder · AgriNova',
        country: 'Senegal',
      },
      {
        quote:
          'The live duel forced ruthless prioritization—spectators saw how we deliberate.',
        name: 'Brian Olumide',
        role: 'Series A scout',
        country: 'Nigeria',
      },
      {
        quote:
          'We stacked three Nairobi-friendly mobile tickets after binge-watching Kenyan agri reels.',
        name: 'Thelma Njeri',
        role: 'Regional family office',
        country: 'Kenya',
      },
    ],
  },
  partners: {
    title: 'Ecosystem tapestry rendered for narrative context',
    subtitle: 'Imagery illustrative — no contractual relationship implied here.',
    logos: [...PARTNERS],
  },
  faq: { title: 'Five conversational guardrails surfaced early', items: FAQ_EN },
  footer: {
    tagline:
      'PitchInvest aligns continent-scale ambition with humane investor choreography.',
    ctasLead: 'After thumbs-up here: mocked investor reel + escrow journey screens.',
    legalNote:
      'Sandbox UI—not an offer document nor tailored financial advice jurisdiction-by-jurisdiction.',
  },
}

const SW: LandingStrings = {
  ...FR,
  langLabel: 'Kiswahili',
  nav: { stats: 'Takwimu', stories: 'Hadithi', partners: 'Washirika', faq: 'Maswali' },
  hero: {
    ...FR.hero,
    badge: 'Video + LIVE · Afrika kwa simu',
    titleLine1: 'Onyesha uthibitisho,',
    titleLine2: 'pata mwenzako.',
    subtitle:
      'Pitches fupi, chuja kwa nchi/sekta/kiasi cha mtaji kisha kutana kwa LIVE na hadi wenye wavuti wa jaj.',
    demoBadge: 'Tazama demo',
    demoCaption: '~Dakika 2 · ulinganifu laini kwa laini wa simu',
    demoDisclaimer: 'Hapa ni maquette ya kiolesura pekee.',
  },
  faq: { title: 'Maswali yanayoweza kusogezwa papo hapo', items: FAQ_EN },
}

const HA: LandingStrings = {
  ...FR,
  langLabel: 'Hausa',
  nav: FR.nav,
  hero: {
    ...FR.hero,
    badge: 'Bidiyo + kai tsaye domin Afirka ta waya ta hannunku',
    titleLine1: 'Nuna shahada, ',
    titleLine2: 'nemo bangaskiya.',
    subtitle:
      'Gajeren bidiyo akan wayar hannunku zai kai ku zuwa zaman daidaituwar tsaron ku kafin zaman koli na ainihi.',
    microcopy:
      'Shiga OTP SMS babu buƙatar imel ɗayan · duk bayanan ana nuna shi ne kriya ne kawai.',
    demoBadge: 'Duba demo',
  },
}

const PT: LandingStrings = {
  ...FR,
  langLabel: 'Português',
  hero: {
    ...FR.hero,
    badge: 'Vídeo + sessão AO VIVO',
    titleLine1: 'Mostre tração real, ',
    titleLine2: 'encontre o sócio.',
    subtitle:
      'Formato curto, filtros geo + ticket, sala ao vivo até cinco jurados com chat para espectadores e ofertas escritas para humanos.',
    microcopy:
      'Entrada OTP via SMS • todos os valores desta página são fictícios para o protótipo.',
    demoBadge: 'Ver demonstração',
  },
}

export const LANDING_COPY: Record<LandingLang, LandingStrings> = {
  fr: FR,
  en: EN,
  sw: SW,
  ha: HA,
  pt: PT,
}

export const LANG_ORDER: LandingLang[] = ['fr', 'en', 'sw', 'ha', 'pt']
