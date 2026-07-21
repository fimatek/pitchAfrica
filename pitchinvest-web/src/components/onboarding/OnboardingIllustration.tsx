/**
 * Illustrations SVG inline pour le wizard d'inscription.
 *
 * Restent en accord avec la palette : orange brand `#FF5500`, teal accent `#023246`,
 * surfaces neutres. Aucun asset externe : tout est dessiné en SVG pour rester
 * léger en 3G.
 */

import type { ReactNode } from 'react'

export type IllustrationKind =
  | 'identity'
  | 'phone'
  | 'porteur'
  | 'investor'
  | 'preferences'

interface OnboardingIllustrationProps {
  kind: IllustrationKind
  className?: string
}

export function OnboardingIllustration({
  kind,
  className,
}: OnboardingIllustrationProps) {
  return (
    <div
      className={[
        'relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent-soft via-white to-brand-soft p-6',
        className ?? '',
      ].join(' ')}
    >
      <SoftBackdrop />
      <div className="relative">{renderArtwork(kind)}</div>
    </div>
  )
}

function SoftBackdrop() {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-10 h-40 w-40 rounded-full bg-brand/15 blur-2xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-accent/15 blur-2xl"
      />
    </>
  )
}

function renderArtwork(kind: IllustrationKind): ReactNode {
  switch (kind) {
    case 'identity':
      return <IdentityArt />
    case 'phone':
      return <PhoneArt />
    case 'porteur':
      return <PorteurArt />
    case 'investor':
      return <InvestorArt />
    case 'preferences':
    default:
      return <PreferencesArt />
  }
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Identity — carte « Je suis… »
 * ──────────────────────────────────────────────────────────────────────────── */

function IdentityArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="Carte d'identité PitchInvest"
      className="w-full"
    >
      <defs>
        <linearGradient id="idCard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF5500" />
          <stop offset="100%" stopColor="#023246" />
        </linearGradient>
      </defs>
      <rect x="30" y="40" width="240" height="140" rx="20" fill="url(#idCard)" />
      <rect x="46" y="58" width="120" height="14" rx="7" fill="#ffffff" opacity="0.92" />
      <rect x="46" y="80" width="80" height="10" rx="5" fill="#ffffff" opacity="0.7" />
      <rect x="46" y="100" width="160" height="10" rx="5" fill="#ffffff" opacity="0.55" />
      <circle cx="232" cy="92" r="28" fill="#ffffff" />
      <text
        x="232"
        y="100"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="20"
        fill="#023246"
      >
        AT
      </text>
      <rect x="46" y="132" width="200" height="10" rx="5" fill="#ffffff" opacity="0.55" />
      <rect x="46" y="148" width="120" height="10" rx="5" fill="#ffffff" opacity="0.4" />
      <g transform="translate(190,150)">
        <rect width="60" height="22" rx="11" fill="#ffffff" />
        <text
          x="30"
          y="15"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#FF5500"
        >
          PORTEUR
        </text>
      </g>
    </svg>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Phone — OTP SMS
 * ──────────────────────────────────────────────────────────────────────────── */

function PhoneArt() {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Téléphone affichant un code OTP"
      className="w-full"
    >
      <rect x="100" y="22" width="120" height="200" rx="22" fill="#023246" />
      <rect x="108" y="32" width="104" height="180" rx="14" fill="#ffffff" />
      <rect x="120" y="58" width="80" height="14" rx="7" fill="#FF5500" />
      <rect x="120" y="80" width="80" height="6" rx="3" fill="#023246" opacity="0.4" />
      <g transform="translate(120,108)">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <g key={index} transform={`translate(${index * 14},0)`}>
            <rect width="10" height="18" rx="4" fill="#fff1ea" />
            <text
              x="5"
              y="14"
              textAnchor="middle"
              fontFamily="'Roboto', sans-serif"
              fontWeight="700"
              fontSize="12"
              fill="#FF5500"
            >
              {index < 4 ? '•' : ''}
            </text>
          </g>
        ))}
      </g>
      <rect x="120" y="146" width="80" height="6" rx="3" fill="#023246" opacity="0.35" />
      <rect x="120" y="158" width="60" height="6" rx="3" fill="#023246" opacity="0.2" />
      <rect x="138" y="186" width="44" height="18" rx="9" fill="#FF5500" />
      <text
        x="160"
        y="199"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="10"
        fill="#ffffff"
      >
        VALIDER
      </text>
      <g transform="translate(40,30)" opacity="0.85">
        <rect width="60" height="30" rx="10" fill="#ffffff" />
        <text
          x="30"
          y="20"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="12"
          fill="#FF5500"
        >
          SMS
        </text>
      </g>
      <g transform="translate(230,42)" opacity="0.85">
        <rect width="64" height="22" rx="11" fill="#ffffff" />
        <text
          x="32"
          y="15"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#023246"
        >
          +225 · CI
        </text>
      </g>
    </svg>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Porteur — vidéo + courbe
 * ──────────────────────────────────────────────────────────────────────────── */

function PorteurArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="Vidéo de pitch d'un porteur de projet"
      className="w-full"
    >
      <defs>
        <linearGradient id="porteurVideo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF7A33" />
          <stop offset="100%" stopColor="#023246" />
        </linearGradient>
      </defs>
      <rect x="24" y="30" width="180" height="120" rx="16" fill="url(#porteurVideo)" />
      <circle cx="114" cy="90" r="22" fill="#ffffff" opacity="0.95" />
      <polygon points="108,80 126,90 108,100" fill="#FF5500" />
      <rect x="40" y="120" width="60" height="8" rx="4" fill="#ffffff" opacity="0.7" />
      <rect x="40" y="132" width="40" height="6" rx="3" fill="#ffffff" opacity="0.55" />
      <rect x="160" y="36" width="38" height="14" rx="7" fill="#FF5500" />
      <text
        x="179"
        y="46"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="9"
        fill="#ffffff"
      >
        2:18
      </text>

      <rect x="220" y="48" width="80" height="120" rx="14" fill="#ffffff" />
      <text
        x="232"
        y="68"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="10"
        fill="#023246"
      >
        Levée
      </text>
      <path
        d="M232 140 L246 124 L258 132 L272 108 L286 96"
        fill="none"
        stroke="#FF5500"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="286" cy="96" r="5" fill="#FF5500" />
      <rect x="232" y="148" width="56" height="6" rx="3" fill="#023246" opacity="0.3" />

      <rect x="24" y="166" width="276" height="36" rx="14" fill="#ffffff" />
      <circle cx="46" cy="184" r="12" fill="#FF5500" />
      <text
        x="46"
        y="188"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="10"
        fill="#ffffff"
      >
        AT
      </text>
      <text
        x="68"
        y="180"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        AgriTwin · Mali
      </text>
      <text
        x="68"
        y="194"
        fontFamily="'Roboto', sans-serif"
        fontSize="10"
        fill="#606060"
      >
        12 840 vues · 18 offres
      </text>
    </svg>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Investor — handshake + portefeuille
 * ──────────────────────────────────────────────────────────────────────────── */

function InvestorArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="Portefeuille d'investissement et secteurs cibles"
      className="w-full"
    >
      <defs>
        <linearGradient id="investorBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#023246" />
          <stop offset="100%" stopColor="#FF5500" />
        </linearGradient>
      </defs>
      <rect x="22" y="28" width="180" height="130" rx="18" fill="url(#investorBg)" />
      <text
        x="42"
        y="58"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="12"
        fill="#ffffff"
      >
        Portefeuille
      </text>
      <text
        x="42"
        y="88"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="24"
        fill="#ffffff"
      >
        48,5k USD
      </text>
      <text
        x="42"
        y="104"
        fontFamily="'Roboto', sans-serif"
        fontSize="10"
        fill="#ffffff"
        opacity="0.7"
      >
        4 deals actifs · 3 jalons libérés
      </text>
      <g transform="translate(42,118)">
        <rect width="60" height="22" rx="11" fill="#ffffff" />
        <text
          x="30"
          y="15"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#FF5500"
        >
          +18 %
        </text>
      </g>
      <g transform="translate(112,118)">
        <rect width="78" height="22" rx="11" fill="#ffffff" opacity="0.2" />
        <text
          x="39"
          y="15"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#ffffff"
        >
          ★ 4,7 · 12 avis
        </text>
      </g>

      <rect x="216" y="40" width="86" height="34" rx="12" fill="#ffffff" />
      <text
        x="259"
        y="55"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#FF5500"
      >
        Agri-food
      </text>
      <text
        x="259"
        y="68"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontSize="9"
        fill="#023246"
      >
        Mali · Sénégal
      </text>

      <rect x="216" y="86" width="86" height="34" rx="12" fill="#ffffff" />
      <text
        x="259"
        y="101"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        Logistique
      </text>
      <text
        x="259"
        y="114"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontSize="9"
        fill="#606060"
      >
        Ghana
      </text>

      <rect x="216" y="132" width="86" height="34" rx="12" fill="#ffffff" />
      <text
        x="259"
        y="147"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        Énergie
      </text>
      <text
        x="259"
        y="160"
        textAnchor="middle"
        fontFamily="'Roboto', sans-serif"
        fontSize="9"
        fill="#606060"
      >
        Tunisie
      </text>

      <rect x="22" y="170" width="280" height="36" rx="14" fill="#ffffff" />
      <text
        x="40"
        y="184"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        Ticket cible
      </text>
      <text
        x="40"
        y="198"
        fontFamily="'Roboto', sans-serif"
        fontSize="10"
        fill="#606060"
      >
        5 – 25 000 USD · escrow PitchInvest
      </text>
      <g transform="translate(228,178)">
        <rect width="60" height="20" rx="10" fill="#FF5500" />
        <text
          x="30"
          y="14"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#ffffff"
        >
          ANGEL
        </text>
      </g>
    </svg>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Preferences — langue + notifications + check final
 * ──────────────────────────────────────────────────────────────────────────── */

function PreferencesArt() {
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="Préférences PitchInvest et confirmation"
      className="w-full"
    >
      <defs>
        <linearGradient id="prefCheck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF5500" />
          <stop offset="100%" stopColor="#023246" />
        </linearGradient>
      </defs>

      <rect x="24" y="32" width="160" height="50" rx="14" fill="#ffffff" />
      <text
        x="40"
        y="52"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        Langue
      </text>
      <g transform="translate(36,60)">
        {['FR', 'EN', 'SW', 'HA'].map((label, index) => (
          <g key={label} transform={`translate(${index * 32},0)`}>
            <rect width="28" height="16" rx="8" fill={index === 0 ? '#FF5500' : '#fff1ea'} />
            <text
              x="14"
              y="12"
              textAnchor="middle"
              fontFamily="'Roboto', sans-serif"
              fontWeight="700"
              fontSize="9"
              fill={index === 0 ? '#ffffff' : '#FF5500'}
            >
              {label}
            </text>
          </g>
        ))}
      </g>

      <rect x="24" y="94" width="160" height="60" rx="14" fill="#ffffff" />
      <text
        x="40"
        y="114"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#023246"
      >
        Notifications
      </text>
      <g transform="translate(40,122)">
        <rect width="50" height="20" rx="10" fill="#fff1ea" />
        <text
          x="25"
          y="14"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#FF5500"
        >
          SMS ✓
        </text>
      </g>
      <g transform="translate(96,122)">
        <rect width="56" height="20" rx="10" fill="#fff1ea" />
        <text
          x="28"
          y="14"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#FF5500"
        >
          Email ✓
        </text>
      </g>

      <rect x="24" y="166" width="160" height="36" rx="14" fill="#023246" />
      <text
        x="40"
        y="184"
        fontFamily="'Roboto', sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="#ffffff"
      >
        Conditions
      </text>
      <text
        x="40"
        y="196"
        fontFamily="'Roboto', sans-serif"
        fontSize="9"
        fill="#ffffff"
        opacity="0.7"
      >
        Acceptées
      </text>
      <g transform="translate(150,170)">
        <circle r="14" cx="14" cy="14" fill="#FF5500" />
        <path
          d="M8 14 l4 4 l8 -8"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <g transform="translate(204,32)">
        <rect width="100" height="170" rx="16" fill="url(#prefCheck)" />
        <text
          x="50"
          y="34"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="10"
          fill="#ffffff"
          opacity="0.85"
        >
          PitchInvest
        </text>
        <circle cx="50" cy="80" r="32" fill="#ffffff" />
        <path
          d="M34 80 l12 12 l24 -24"
          fill="none"
          stroke="#FF5500"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="50"
          y="138"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontWeight="700"
          fontSize="11"
          fill="#ffffff"
        >
          Compte prêt
        </text>
        <text
          x="50"
          y="154"
          textAnchor="middle"
          fontFamily="'Roboto', sans-serif"
          fontSize="9"
          fill="#ffffff"
          opacity="0.75"
        >
          Bienvenue à bord
        </text>
      </g>
    </svg>
  )
}
