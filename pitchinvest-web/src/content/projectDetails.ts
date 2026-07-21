/**
 * Enrichissement « fiche projet » des items du feed.
 * Données 100 % fictives : description longue, équipe, financials clés et
 * offres reçues. Les projets non décrits ici reçoivent un template synthétisé
 * automatiquement pour rester naviguables.
 */

import type { PitchProjectMock } from './mockProjects'

export interface TeamMember {
  name: string
  role: string
  country: string
  bio: string
  /** Initiales calculées si absentes. */
  initials?: string
  /** Lien LinkedIn fictif, juste pour l’UI. */
  link?: string
}

export interface FinancialKPI {
  label: string
  value: string
  hint?: string
  trend?: 'up' | 'down' | 'flat'
}

export type OfferStatus = 'pending' | 'countered' | 'accepted' | 'declined'

export interface ProjectOffer {
  id: string
  investorName: string
  investorRole: string
  investorCountry: string
  amountLabel: string
  amountUsdEquivalent: number
  equityRequestedPct: number
  conditions: string[]
  status: OfferStatus
  submittedAgoLabel: string
  /** Notation rapide laissée par d’autres porteurs (réputation simulée). */
  reputation?: number
}

export interface ProjectDetailExtra {
  longDescription: string
  highlights: string[]
  team: TeamMember[]
  financials: FinancialKPI[]
  offers: ProjectOffer[]
  /** Tags secondaires pour les chips. */
  tags: string[]
  /** Pourcentage de levée déjà engagée publiquement. */
  fundedPercentage: number
  /** Fenêtre annoncée publiquement. */
  campaignWindow: string
  /** Date estimée de prochaine session. */
  nextLiveLabel: string
}

export const OFFER_STATUS_META: Record<
  OfferStatus,
  { label: string; tone: 'pending' | 'positive' | 'warning' | 'negative' }
> = {
  pending: { label: 'En attente', tone: 'pending' },
  countered: { label: 'Contre-proposée', tone: 'warning' },
  accepted: { label: 'Acceptée', tone: 'positive' },
  declined: { label: 'Refusée', tone: 'negative' },
}

const DETAILS: Record<string, ProjectDetailExtra> = {
  'pa-nova': {
    longDescription:
      "AgriTwin transforme l'irrigation des petites parcelles maraîchères : nos capteurs solaires mesurent l'humidité du sol toutes les 15 minutes et déclenchent la pompe seulement quand c'est nécessaire. Les fermiers paient par mobile money (MTN, Orange) à la goutte d'eau réellement consommée, et reçoivent un récap SMS chaque dimanche. En 14 mois, nous couvrons 520 exploitations au Mali et au Burkina Faso.",
    highlights: [
      'Réduction d’eau mesurée : −37 % vs irrigation traditionnelle',
      'Paiement à la consommation déjà testé avec MTN MoMo',
      'Partenariat actif avec 3 coopératives faîtières',
      'Brevet en cours · capteur solaire low-cost ~12 USD',
    ],
    team: [
      {
        name: 'Aminata Traoré',
        role: 'Co-fondatrice · CEO',
        country: 'Mali',
        bio: 'Ingénieure agronome (IPR Katibougou), 7 ans chez SOS Sahel sur l’irrigation goutte-à-goutte.',
      },
      {
        name: 'Kwame Mensah',
        role: 'Co-fondateur · CTO',
        country: 'Ghana',
        bio: 'Ex-Andela, IoT embarqué bas consommation. A déjà conçu trois capteurs solaires open hardware.',
      },
      {
        name: 'Fatou Diallo',
        role: 'Responsable terrain',
        country: 'Burkina Faso',
        bio: 'Coordonne les coopératives, formatrice MoMo, parle bambara, mooré et dioula.',
      },
    ],
    financials: [
      { label: 'Revenus 12 derniers mois', value: '38 200 USD', trend: 'up', hint: '×3,2 vs N-1' },
      { label: 'Exploitations actives', value: '520', trend: 'up', hint: '+82 ce trimestre' },
      { label: 'Coût d’acquisition', value: '14 USD', trend: 'down', hint: 'via coopératives' },
      { label: 'Trésorerie restante', value: '5 mois', trend: 'flat', hint: 'avec runway prudent' },
    ],
    offers: [
      {
        id: 'off-001',
        investorName: 'Sahel Impact Fund',
        investorRole: 'Fonds early-stage',
        investorCountry: 'Sénégal',
        amountLabel: '15 000 000 CFA',
        amountUsdEquivalent: 24000,
        equityRequestedPct: 8,
        conditions: ['Siège observateur au board', 'Rapport trimestriel SMS + email'],
        status: 'pending',
        submittedAgoLabel: 'il y a 6 h',
        reputation: 4.7,
      },
      {
        id: 'off-002',
        investorName: 'Diallo Family Office',
        investorRole: 'Diaspora · Paris',
        investorCountry: 'France',
        amountLabel: '12 000 000 CFA',
        amountUsdEquivalent: 19500,
        equityRequestedPct: 6,
        conditions: ['Royalties 3 % sur 24 mois', 'Pas de siège demandé'],
        status: 'countered',
        submittedAgoLabel: 'il y a 1 j',
        reputation: 4.3,
      },
      {
        id: 'off-003',
        investorName: 'GroFin AgroTech',
        investorRole: 'Dette mezzanine',
        investorCountry: 'Kenya',
        amountLabel: '8 000 000 CFA',
        amountUsdEquivalent: 13000,
        equityRequestedPct: 4,
        conditions: ['Conversion possible · 12 mois', 'Clause de remboursement si <80 % jalons'],
        status: 'pending',
        submittedAgoLabel: 'il y a 2 j',
        reputation: 4.1,
      },
      {
        id: 'off-004',
        investorName: 'Boubacar Sy',
        investorRole: 'Business angel',
        investorCountry: 'Mali',
        amountLabel: '4 500 000 CFA',
        amountUsdEquivalent: 7300,
        equityRequestedPct: 3,
        conditions: ['Mentorat 4 h / mois', 'Pas de pacte d’actionnaires'],
        status: 'accepted',
        submittedAgoLabel: 'il y a 4 j',
        reputation: 4.9,
      },
    ],
    tags: ['Irrigation', 'IoT solaire', 'MTN MoMo', 'Coopératives'],
    fundedPercentage: 38,
    campaignWindow: 'Levée ouverte jusqu’au 20 juin · maquette',
    nextLiveLabel: 'Pitch live mercredi 17h30 UTC',
  },
  'cf-sante': {
    longDescription:
      "LumaCare connecte 14 cliniques et 9 pharmacies de Dakar autour d'un parcours de téléconsultation prépayée par USSD. Un patient paye 1 500 FCFA via Orange Money, reçoit un code, et accède immédiatement à un médecin certifié dans les 10 minutes. Si une ordonnance est délivrée, la pharmacie partenaire la prépare avant l'arrivée.",
    highlights: [
      'Temps moyen avant prise en charge : 7 min',
      'USSD compatible feature-phones',
      'Partenariat exclusif avec OPSM Sénégal',
      'Protocole NDA + santé conforme cadre DGSL',
    ],
    team: [
      {
        name: 'Awa Mbaye',
        role: 'CEO · ex-Roche',
        country: 'Sénégal',
        bio: 'Pharma, 9 ans dans la distribution Roche Afrique de l’Ouest.',
      },
      {
        name: 'Dr. Cheikh Sarr',
        role: 'Direction médicale',
        country: 'Sénégal',
        bio: 'Médecin généraliste · 12 ans hôpital Le Dantec. Pilote protocoles télémédecine.',
      },
      {
        name: 'Élise Kabongo',
        role: 'Lead produit',
        country: 'RDC',
        bio: 'UX low-bandwidth, ex-Yoco. A déjà déployé deux services USSD bancaires.',
      },
    ],
    financials: [
      { label: 'Consultations / mois', value: '2 800', trend: 'up', hint: '+22 % MoM' },
      { label: 'Marge brute', value: '41 %', trend: 'up' },
      { label: 'CAC moyen', value: '3,9 USD', trend: 'down', hint: 'via radios locales' },
      { label: 'Runway', value: '7 mois', trend: 'flat' },
    ],
    offers: [
      {
        id: 'off-005',
        investorName: 'Janngo Capital',
        investorRole: 'Fonds santé',
        investorCountry: 'France',
        amountLabel: '18 000 USD',
        amountUsdEquivalent: 18000,
        equityRequestedPct: 9,
        conditions: ['Siège conseil', 'Reporting mensuel KPI'],
        status: 'pending',
        submittedAgoLabel: 'il y a 9 h',
        reputation: 4.5,
      },
      {
        id: 'off-006',
        investorName: 'Diaspora Lyon',
        investorRole: 'Syndication informelle',
        investorCountry: 'France',
        amountLabel: '6 500 USD',
        amountUsdEquivalent: 6500,
        equityRequestedPct: 4,
        conditions: ['Pas de pacte', 'Royalties 2 %'],
        status: 'pending',
        submittedAgoLabel: 'il y a 1 j',
        reputation: 4.1,
      },
    ],
    tags: ['Téléconsult', 'USSD', 'Orange Money', 'Cliniques'],
    fundedPercentage: 22,
    campaignWindow: 'Levée ouverte jusqu’au 30 juin · maquette',
    nextLiveLabel: 'Pitch live samedi 09h45 UTC · sur invitation',
  },
  'tech-ng': {
    longDescription:
      "MojaPay aide les coopératives nigérianes à se payer entre elles sans passer par un agent informel. Le wallet groupé règle automatiquement les commissions, garde la trace des contributions hebdomadaires et libère les sommes vers les fournisseurs validés. Disponible sur Android low-spec et USSD.",
    highlights: [
      '37 coopératives onboardées',
      'Volume traité : 4 200 000 NGN / mois',
      'Compatible naturellement Paystack et Flutterwave',
      'Cellule conformité dédiée NDIC',
    ],
    team: [
      {
        name: 'Ifeanyi Obi',
        role: 'CEO · ex-Paystack',
        country: 'Nigeria',
        bio: '6 ans Paystack, focus produit petits marchands.',
      },
      {
        name: 'Halima Suleiman',
        role: 'COO',
        country: 'Nigeria',
        bio: 'Opérations terrain dans 3 États, lien actif avec NDIC.',
      },
      {
        name: 'Tomi Adesanya',
        role: 'CTO',
        country: 'Nigeria',
        bio: 'Backend distribué, contributeur principal d’un SDK USSD open source.',
      },
    ],
    financials: [
      { label: 'Volume / mois', value: '4,2 M NGN', trend: 'up' },
      { label: 'Marge nette', value: '14 %', trend: 'up' },
      { label: 'Coopératives actives', value: '37', trend: 'up' },
      { label: 'Runway', value: '11 mois', trend: 'flat' },
    ],
    offers: [
      {
        id: 'off-007',
        investorName: 'LoftyInc Capital',
        investorRole: 'VC stage early',
        investorCountry: 'Nigeria',
        amountLabel: '40 000 000 NGN',
        amountUsdEquivalent: 26000,
        equityRequestedPct: 8,
        conditions: ['Pacte d’actionnaires standard', 'Audit annuel certifié'],
        status: 'accepted',
        submittedAgoLabel: 'il y a 3 j',
        reputation: 4.8,
      },
      {
        id: 'off-008',
        investorName: 'Renew Capital',
        investorRole: 'Impact fintech',
        investorCountry: 'Ouganda',
        amountLabel: '20 000 000 NGN',
        amountUsdEquivalent: 13000,
        equityRequestedPct: 4,
        conditions: ['Co-investissement avec LoftyInc'],
        status: 'pending',
        submittedAgoLabel: 'il y a 2 j',
        reputation: 4.2,
      },
    ],
    tags: ['Coopératives', 'Wallet groupé', 'USSD', 'Conformité NDIC'],
    fundedPercentage: 64,
    campaignWindow: 'Tour clôturé à 64 % · réservations dernière tranche',
    nextLiveLabel: 'Replay disponible · nouveau live à planifier',
  },
  'log-gha': {
    longDescription:
      "KasiGo Cold relie les marchés de Accra avec des mini-entrepôts solaires sur le toit des taxis-frigo. WhatsApp Business prédit la rupture de stock par quartier et envoie un push aux conducteurs disponibles pour la livraison express en 90 minutes.",
    highlights: [
      'Tournées optimisées par WhatsApp prédictif',
      'Refroidissement solaire 24 h sans réseau',
      '38 conducteurs actifs · 4 quartiers couverts',
      'Loi ghanéenne « last mile food » validée',
    ],
    team: [
      {
        name: 'Akosua Mensah',
        role: 'CEO',
        country: 'Ghana',
        bio: 'Logistique 10 ans (Bolt Food, Twiga Foods).',
      },
      {
        name: 'Yaw Boateng',
        role: 'Lead opérations',
        country: 'Ghana',
        bio: 'A déjà géré la flotte d’ANTrack durant Africa Pre-Series A 2024.',
      },
    ],
    financials: [
      { label: 'Tournées / jour', value: '92', trend: 'up' },
      { label: 'Pertes alimentaires', value: '−61 %', trend: 'down', hint: 'vs marchés témoins' },
      { label: 'Marge brute', value: '23 %', trend: 'up' },
      { label: 'Trésorerie restante', value: '4 mois', trend: 'flat' },
    ],
    offers: [
      {
        id: 'off-009',
        investorName: 'Future Africa',
        investorRole: 'Syndicate',
        investorCountry: 'Nigeria',
        amountLabel: '180 000 GHS',
        amountUsdEquivalent: 14500,
        equityRequestedPct: 5,
        conditions: ['Co-investissement avec Norrsken'],
        status: 'pending',
        submittedAgoLabel: 'il y a 4 h',
        reputation: 4.4,
      },
    ],
    tags: ['Last mile', 'Solar cold chain', 'WhatsApp', 'Ghana'],
    fundedPercentage: 18,
    campaignWindow: 'Levée ouverte cette saison · maquette',
    nextLiveLabel: 'Pitch live jeudi 14h30 UTC',
  },
}

/** Génère un volet « fiche projet » par défaut quand le projet n’a pas de bloc curaté. */
function synthesizeDetail(project: PitchProjectMock): ProjectDetailExtra {
  return {
    longDescription:
      `${project.synopsis} Cette fiche est synthétisée automatiquement pour la maquette : ` +
      `dans l’app finale, le porteur de projet décrirait ici son marché, sa traction et ses prochaines étapes.`,
    highlights: [
      `Cible secteur ${project.sector.toLowerCase()} avec ancrage ${project.country}`,
      `Communauté de soutien déjà constituée (${project.likes} likes maquette)`,
      'Possibilité de syndication multi-investisseurs',
      'Lecteur vidéo prêt pour transcodage Mux/Cloudinary',
    ],
    team: [
      {
        name: 'Équipe fondatrice',
        role: 'CEO + 2 co-fondateurs',
        country: project.country,
        bio: 'Profil détaillé à compléter par le porteur lors de l’onboarding réel.',
      },
      {
        name: 'Mentor projet',
        role: 'Accompagnement secteur',
        country: project.country,
        bio: 'Sera mis en avant après vérification KYC légère.',
      },
    ],
    financials: [
      { label: 'Vues vidéo cumulées', value: project.views.toLocaleString('fr-FR'), trend: 'up' },
      { label: 'Offres reçues', value: String(project.offersCount), trend: 'up' },
      { label: 'Parts proposées', value: `${project.equityOfferedPct} %`, trend: 'flat' },
      { label: 'Statut deal', value: project.status, trend: 'flat' },
    ],
    offers: [
      {
        id: `off-${project.id}-a`,
        investorName: 'Investisseur intéressé',
        investorRole: 'Profil maquette',
        investorCountry: project.country,
        amountLabel: project.amountLabel,
        amountUsdEquivalent: project.amountUsdEquivalent,
        equityRequestedPct: project.equityOfferedPct,
        conditions: ['Conditions ajustables', 'Pas de pacte standard'],
        status: 'pending',
        submittedAgoLabel: 'il y a 1 j',
        reputation: 4.0,
      },
      {
        id: `off-${project.id}-b`,
        investorName: 'Syndicat diaspora',
        investorRole: 'Co-investissement',
        investorCountry: 'France',
        amountLabel: project.amountLabel,
        amountUsdEquivalent: Math.round(project.amountUsdEquivalent * 0.4),
        equityRequestedPct: Math.max(2, Math.round(project.equityOfferedPct * 0.4)),
        conditions: ['Royalties trimestrielles', 'Rapport vidéo mensuel'],
        status: 'countered',
        submittedAgoLabel: 'il y a 3 j',
        reputation: 4.2,
      },
    ],
    tags: [project.sector, project.country, 'Maquette PitchInvest'],
    fundedPercentage: Math.min(85, Math.round((project.offersCount / 20) * 100)),
    campaignWindow: 'Levée ouverte · contenu fictif',
    nextLiveLabel: project.liveSessionLabel,
  }
}

/** Retourne la fiche enrichie, en synthétisant si nécessaire. */
export function getProjectDetail(project: PitchProjectMock): ProjectDetailExtra {
  return DETAILS[project.id] ?? synthesizeDetail(project)
}
