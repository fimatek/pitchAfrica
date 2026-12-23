/**
 * Écran 5 — Dashboard porteur de projet (route `/entreprise`).
 *
 * Layout (desktop) :
 *   ┌─────────────────────────────────────────────┐
 *   │ Welcome card (avatar + CTA publish/live)    │
 *   │ KPI row (5 cartes : vues, offres, deals…)   │
 *   ├──────────────────────────────┬──────────────┤
 *   │ Mes pitchs (cartes)          │ Crédibilité  │
 *   │ Engagement 14 j (sparkline)  │ Prochains    │
 *   │ Offres à traiter (filtres)   │   lives      │
 *   │                              │ Étapes / Ressources │
 *   └──────────────────────────────┴──────────────┘
 *
 * 100 % mock : `ENTREPRENEUR_DASHBOARD` + `getOwnedPitches` agrègent les pitchs
 * de Aminata Traoré (AgriTwin + MaziwaPlus + Téranga Snack) et leurs offres.
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { PitchButton } from '../components/PitchButton'
import { PitchLink } from '../components/PitchLink'
import { RequireAuth } from '../components/RequireAuth'
import { PitchUploadModal } from '../components/entrepreneur/PitchUploadModal'
import { AppShell } from '../components/yt/AppShell'
import {
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ChevronIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  StarIcon,
  UploadIcon,
} from '../components/yt/Icon'
import {
  ENTREPRENEUR_DASHBOARD,
  collectOwnerOffers,
  getOwnedPitches,
  type EngagementPoint,
  type EntrepreneurProfile,
  type NextStep,
  type OwnedPitchSummary,
  type OwnerOffer,
  type UpcomingLive,
} from '../content/dashboardEntrepreneur'
import type { LandingLang } from '../content/landingCopy'
import { STATUS_META } from '../content/mockProjects'
import {
  OFFER_STATUS_META,
  getProjectDetail,
  type OfferStatus,
} from '../content/projectDetails'
import { useAuth } from '../context/AuthContext'
import {
  useClaimPitch,
  useFundedPercentages,
  useOwnedPitches,
  useOwnerOffers,
  useRespondToOffer,
  useUnownedPitches,
} from '../lib/api'
import { createLiveSession, listLiveSessionsForPitches } from '../lib/api/live'
import { countryFlag } from '../lib/countryFlags'
import { isSupabaseConfigured } from '../lib/env'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'

const STATUS_TABS: Array<{ id: 'all' | OfferStatus; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'pending', label: 'En attente' },
  { id: 'countered', label: 'Contre-proposées' },
  { id: 'accepted', label: 'Acceptées' },
  { id: 'declined', label: 'Refusées' },
]

const STATUS_TONE: Record<'pending' | 'positive' | 'warning' | 'negative', string> = {
  pending: 'bg-surface-strong text-ink',
  positive: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-brand-soft text-brand',
  negative: 'bg-red-50 text-red-600',
}

const PROJECT_STATUS_TONE: Record<string, string> = {
  recherche: 'bg-brand text-white',
  deal_encours: 'bg-accent text-white',
  finance: 'bg-emerald-600 text-white',
}

export function EntrepreneurDashboardPage() {
  const [lang, setLang] = useState<LandingLang>('fr')
  const navigate = useNavigate()
  const dashboard = ENTREPRENEUR_DASHBOARD
  const { emptyOffersCheer } = dashboard

  const { user, profile: authProfile } = useAuth()
  const { data: remotePitches = [] } = useOwnedPitches(user?.id)
  const { data: remoteOffers = [] } = useOwnerOffers(user?.id)
  const { data: unownedPitches = [] } = useUnownedPitches(
    isSupabaseConfigured && authProfile?.role === 'porteur',
  )
  const ownedIds = remotePitches.map((pitch) => pitch.id)
  const { data: fundedMap = {} } = useFundedPercentages(ownedIds)
  const claimMutation = useClaimPitch(user?.id)
  const respondMutation = useRespondToOffer('owner-dashboard')
  const [remoteLives, setRemoteLives] = useState<UpcomingLive[]>([])

  const profile = useMemo<EntrepreneurProfile>(() => {
    if (!isSupabaseConfigured || !authProfile) return dashboard.profile
    return {
      name: authProfile.full_name,
      role: authProfile.sectors?.[0]
        ? `Porteur · ${authProfile.sectors[0]}`
        : 'Porteur de projet',
      country: authProfile.country ?? 'Afrique',
      countryFlag: countryFlag(authProfile.country),
      joinedLabel: 'Compte PitchInvest actif',
      bio: authProfile.bio ?? '',
      credibilityScore: Math.min(100, 40 + remotePitches.length * 15),
      initials: avatarInitials(authProfile.full_name) || 'PI',
      badges: dashboard.profile.badges.map((badge) => ({
        ...badge,
        earned:
          badge.id === 'identity'
            ? Boolean(authProfile.accept_tos)
            : badge.id === 'pitched'
              ? remotePitches.length > 0
              : badge.id === 'deal'
                ? remoteOffers.some((offer) => offer.status === 'accepted')
                : false,
      })),
    }
  }, [authProfile, dashboard.profile, remoteOffers, remotePitches.length])

  const engagementSeries = useMemo<EngagementPoint[]>(() => {
    if (!isSupabaseConfigured) return dashboard.engagementSeries
    const views = remotePitches.reduce((acc, pitch) => acc + pitch.views, 0)
    return dashboard.engagementSeries.map((point, index) => ({
      ...point,
      views: index === dashboard.engagementSeries.length - 1 ? views : 0,
      offers: index === dashboard.engagementSeries.length - 1 ? remoteOffers.length : 0,
    }))
  }, [dashboard.engagementSeries, remoteOffers.length, remotePitches])

  useEffect(() => {
    if (!isSupabaseConfigured || ownedIds.length === 0) {
      setRemoteLives([])
      return
    }
    let cancelled = false
    void listLiveSessionsForPitches(ownedIds).then((sessions) => {
      if (cancelled) return
      setRemoteLives(
        sessions.map((session) => ({
          id: session.id,
          projectId: session.pitchId,
          whenLabel: session.status === 'live' ? 'En direct' : 'Programmée',
          isInvitationOnly: session.isInvitationOnly,
          jurySignedUp: 0,
          jurySpotsTotal: 5,
        })),
      )
    })
    return () => {
      cancelled = true
    }
  }, [ownedIds.join('|')])

  const upcomingLives = isSupabaseConfigured ? remoteLives : dashboard.upcomingLives

  // Mode réel : pitchs + offres depuis Supabase. Mode maquette : persona Aminata.
  const ownedPitches = useMemo<OwnedPitchSummary[]>(() => {
    if (isSupabaseConfigured) {
      return remotePitches.map((project) => ({
        project,
        fundedPercentage: fundedMap[project.id] ?? getProjectDetail(project).fundedPercentage,
        offers: [],
      }))
    }
    return getOwnedPitches(dashboard.pitchIds)
  }, [dashboard.pitchIds, fundedMap, remotePitches])

  const initialOffers = useMemo<OwnerOffer[]>(() => {
    if (isSupabaseConfigured) {
      return remoteOffers.map((offer) => ({ ...offer, project: offer.project }))
    }
    return collectOwnerOffers(ownedPitches)
  }, [ownedPitches, remoteOffers])

  const [offers, setOffers] = useState<OwnerOffer[]>(initialOffers)
  useEffect(() => {
    setOffers(initialOffers)
  }, [initialOffers])
  const [statusFilter, setStatusFilter] = useState<'all' | OfferStatus>('all')
  const [steps, setSteps] = useState<NextStep[]>(dashboard.nextSteps)
  const [uploadOpen, setUploadOpen] = useState(false)

  const totalViews = ownedPitches.reduce(
    (acc, summary) => acc + summary.project.views,
    0,
  )
  const totalOffers = offers.length
  const pendingOffers = offers.filter((o) => o.status === 'pending').length
  const acceptedOffers = offers.filter((o) => o.status === 'accepted')
  const acceptedAmountUsd = acceptedOffers.reduce(
    (acc, o) => acc + (o.amountUsdEquivalent ?? 0),
    0,
  )
  const avgFundedPct = Math.round(
    ownedPitches.reduce((acc, p) => acc + p.fundedPercentage, 0) /
      Math.max(1, ownedPitches.length),
  )

  const filteredOffers = useMemo(
    () =>
      statusFilter === 'all'
        ? offers
        : offers.filter((offer) => offer.status === statusFilter),
    [offers, statusFilter],
  )

  function changeOfferStatus(offerId: string, next: OfferStatus) {
    setOffers((current) =>
      current.map((o) => (o.id === offerId ? { ...o, status: next } : o)),
    )
    if (isSupabaseConfigured) {
      respondMutation.mutate({ offerId, status: next })
    }
  }

  function toggleStep(id: string) {
    setSteps((current) =>
      current.map((s) => (s.id === id ? { ...s, done: !s.done } : s)),
    )
  }

  function handleNewPitch() {
    if (isSupabaseConfigured && user) {
      setUploadOpen(true)
      return
    }
    window.alert(
      "Maquette : ici s'ouvrira l'uploader vidéo (Cloudflare Stream), 3 min max, compression auto.",
    )
  }

  async function handleNewLive() {
    if (!isSupabaseConfigured) {
      window.alert(
        'Maquette : modale de programmation live (date, public/invité, max 5 jurés).',
      )
      return
    }
    const pitch = remotePitches[0]
    if (!pitch) {
      window.alert('Publiez ou prenez en charge un pitch avant de lancer un live.')
      return
    }
    try {
      await createLiveSession(pitch.id, `Live Session · ${pitch.title}`)
      navigate(`/live/${pitch.id}`)
    } catch (error) {
      window.alert(
        `Live impossible : ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  return (
    <RequireAuth lang={lang} onChangeLang={setLang} roleHint="porteur">
    <AppShell lang={lang} onChangeLang={setLang}>
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
        <WelcomeHero
          profile={profile}
          onPublish={handleNewPitch}
          onSchedule={handleNewLive}
        />

        <KpiRow
          totalViews={totalViews}
          totalOffers={totalOffers}
          pendingOffers={pendingOffers}
          acceptedCount={acceptedOffers.length}
          acceptedAmountUsd={acceptedAmountUsd}
          avgFundedPct={avgFundedPct}
          credibilityScore={profile.credibilityScore}
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <MyPitchesSection
              pitches={ownedPitches}
              offers={offers}
              onNewPitch={handleNewPitch}
            />
            {isSupabaseConfigured && unownedPitches.length > 0 && (
              <section className="rounded-2xl border border-border bg-white p-5">
                <h2 className="text-[18px] font-semibold text-ink">Catalogue à prendre en charge</h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Ces pitchs de démonstration n’ont pas encore de porteur. Prenez-en un pour gérer les offres et le live.
                </p>
                <ul className="mt-4 space-y-2">
                  {unownedPitches.slice(0, 6).map((pitch) => (
                    <li
                      key={pitch.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-dim px-3 py-2"
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{pitch.title}</p>
                        <p className="text-[12px] text-ink-muted">
                          {pitch.sector} · {pitch.country}
                        </p>
                      </div>
                      <PitchButton
                        variant="subtle"
                        className="text-[12px]"
                        onClick={() => claimMutation.mutate(pitch.id)}
                      >
                        Prendre en charge
                      </PitchButton>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <EngagementCard series={engagementSeries} />
            <OffersSection
              offers={filteredOffers}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              onChangeOfferStatus={changeOfferStatus}
              emptyOffersCheer={emptyOffersCheer}
              totalAll={offers.length}
            />
          </div>

          <aside className="space-y-6">
            <CredibilityCard profile={profile} />
            <UpcomingLivesCard lives={upcomingLives} pitches={ownedPitches} />
            <NextStepsCard steps={steps} onToggle={toggleStep} />
            <ResourcesCard />
          </aside>
        </div>
      </div>

      <PitchUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </AppShell>
    </RequireAuth>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Hero / Welcome
 * ──────────────────────────────────────────────────────────────────────────── */

function WelcomeHero({
  profile,
  onPublish,
  onSchedule,
}: {
  profile: EntrepreneurProfile
  onPublish: () => void
  onSchedule: () => void
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent via-accent to-accent-dark p-6 text-white sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4 sm:items-center">
          <span
            aria-hidden
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-[22px] font-bold text-white shadow-lg shadow-brand/30"
          >
            {profile.initials}
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/60">
              Espace porteur de projet
            </p>
            <h1 className="text-[22px] font-bold sm:text-[26px]">
              Bonjour {profile.name.split(' ')[0]} 👋
            </h1>
            <p className="text-[13px] text-white/80 sm:text-[14px]">
              {profile.role} · {profile.countryFlag} {profile.country}
            </p>
            <p className="text-[12px] text-white/60">{profile.joinedLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <PitchButton
            variant="primary"
            icon={<UploadIcon size={16} />}
            onClick={onPublish}
          >
            Publier un pitch
          </PitchButton>
          <PitchButton
            variant="ghost"
            className="border-white/20 bg-white/10 text-white hover:bg-white/20"
            icon={<LiveIcon size={16} />}
            onClick={onSchedule}
          >
            Programmer un live
          </PitchButton>
        </div>
      </div>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  KPI Row
 * ──────────────────────────────────────────────────────────────────────────── */

interface KpiRowProps {
  totalViews: number
  totalOffers: number
  pendingOffers: number
  acceptedCount: number
  acceptedAmountUsd: number
  avgFundedPct: number
  credibilityScore: number
}

function KpiRow({
  totalViews,
  totalOffers,
  pendingOffers,
  acceptedCount,
  acceptedAmountUsd,
  avgFundedPct,
  credibilityScore,
}: KpiRowProps) {
  const items = [
    {
      label: 'Vues totales',
      value: formatCount(totalViews),
      hint: 'Sur l’ensemble de vos pitchs',
      accent: 'text-ink',
    },
    {
      label: 'Offres reçues',
      value: formatCount(totalOffers),
      hint: `${pendingOffers} en attente`,
      accent: 'text-ink',
    },
    {
      label: 'Deals signés',
      value: formatCount(acceptedCount),
      hint: `≈ ${formatCount(acceptedAmountUsd)} USD engagés`,
      accent: 'text-emerald-600',
    },
    {
      label: 'Financement moyen',
      value: `${avgFundedPct} %`,
      hint: 'Pondéré sur vos pitchs ouverts',
      accent: 'text-brand',
    },
    {
      label: 'Score crédibilité',
      value: `${credibilityScore}/100`,
      hint: credibilityScore >= 80 ? 'Top 12 % PitchInvest' : 'En progression',
      accent: 'text-accent',
    },
  ]
  return (
    <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <article
          key={item.label}
          className="rounded-2xl border border-border bg-white p-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {item.label}
          </p>
          <p className={`mt-1 text-[22px] font-bold ${item.accent}`}>
            {item.value}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">{item.hint}</p>
        </article>
      ))}
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Mes pitchs
 * ──────────────────────────────────────────────────────────────────────────── */

function MyPitchesSection({
  pitches,
  offers,
  onNewPitch,
}: {
  pitches: OwnedPitchSummary[]
  offers: OwnerOffer[]
  onNewPitch: () => void
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-ink">Mes pitchs</h2>
          <p className="text-[13px] text-ink-muted">
            {pitches.length} vidéos publiées · agrégat vues + offres mis à jour quotidiennement.
          </p>
        </div>
        <PitchButton
          variant="subtle"
          icon={<UploadIcon size={16} />}
          onClick={onNewPitch}
          className="text-[13px]"
        >
          Nouveau pitch
        </PitchButton>
      </header>

      {pitches.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-surface-dim p-6 text-center text-[13px] text-ink-muted">
          Aucun pitch publié pour l’instant. Publiez une vidéo ou prenez en charge un projet du catalogue.
        </p>
      ) : (
      <ul className="mt-4 grid gap-3">
        {pitches.map((summary) => {
          const pitchOffers = offers.filter((o) => o.project.id === summary.project.id)
          const pitchPending = pitchOffers.filter((o) => o.status === 'pending').length
          return (
            <OwnedPitchRow
              key={summary.project.id}
              summary={summary}
              totalOffers={pitchOffers.length}
              pendingOffers={pitchPending}
            />
          )
        })}
      </ul>
      )}
    </section>
  )
}

function OwnedPitchRow({
  summary,
  totalOffers,
  pendingOffers,
}: {
  summary: OwnedPitchSummary
  totalOffers: number
  pendingOffers: number
}) {
  const { project, fundedPercentage } = summary
  const statusMeta = STATUS_META[project.status]
  const statusToneClass = PROJECT_STATUS_TONE[project.status] ?? 'bg-ink text-white'
  return (
    <li className="rounded-2xl border border-border bg-surface-dim p-3 transition hover:border-border-strong">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          to={`/projet/${project.id}`}
          className="relative block aspect-video w-full overflow-hidden rounded-xl sm:w-56 sm:shrink-0"
          style={{ background: projectPosterGradient(project.id) }}
          aria-label={`Ouvrir ${project.title}`}
        >
          <span className="absolute inset-0 flex items-center justify-center text-white/80">
            <PlayIcon size={32} />
          </span>
          <span
            className={`absolute left-2 top-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusToneClass}`}
          >
            {statusMeta.badge}
          </span>
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {project.pitchDurationMin}:00
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                to={`/projet/${project.id}`}
                className="block truncate text-[15px] font-semibold text-ink hover:text-brand"
              >
                {project.title}
              </Link>
              <p className="text-[12px] text-ink-muted">
                {project.sector} · {project.country} · {project.amountLabel}
              </p>
            </div>
            <span className="text-[11px] font-medium text-ink-muted">
              {statusMeta.hint}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-3 text-[12px]">
            <PitchStatCell label="Vues" value={formatCount(project.views)} />
            <PitchStatCell
              label="Offres"
              value={formatCount(totalOffers)}
              accent={pendingOffers > 0 ? 'text-brand' : undefined}
              hint={
                pendingOffers > 0 ? `${pendingOffers} à traiter` : 'à jour'
              }
            />
            <PitchStatCell
              label="Financement"
              value={`${fundedPercentage} %`}
              hint={fundedPercentage >= 100 ? 'Objectif atteint' : 'En cours'}
            />
          </dl>

          <div className="mt-3 flex flex-wrap gap-2">
            <PitchLink
              to={`/projet/${project.id}`}
              variant="ghost"
              className="text-[12px]"
            >
              Voir la fiche
            </PitchLink>
            <PitchLink
              to={`/live/${project.id}`}
              variant="secondary"
              icon={<LiveIcon size={14} />}
              className="text-[12px]"
            >
              Préparer live
            </PitchLink>
            <PitchLink
              to={`/projet/${project.id}#offers`}
              variant="subtle"
              className="text-[12px]"
            >
              Offres ({totalOffers})
            </PitchLink>
          </div>
        </div>
      </div>
    </li>
  )
}

function PitchStatCell({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: string
  hint?: string
  accent?: string
}) {
  return (
    <div className="rounded-lg bg-white px-3 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className={`mt-0.5 text-[14px] font-semibold ${accent ?? 'text-ink'}`}>
        {value}
      </dd>
      {hint && <p className="text-[10px] text-ink-muted">{hint}</p>}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Engagement (sparkline 14 j)
 * ──────────────────────────────────────────────────────────────────────────── */

function EngagementCard({ series }: { series: EngagementPoint[] }) {
  const maxViews = Math.max(...series.map((point) => point.views), 1)
  const totalViews = series.reduce((acc, p) => acc + p.views, 0)
  const totalOffers = series.reduce((acc, p) => acc + p.offers, 0)
  const lastWeek = series.slice(-7).reduce((acc, p) => acc + p.views, 0)
  const prevWeek = series.slice(0, 7).reduce((acc, p) => acc + p.views, 0)
  const growthPct =
    prevWeek > 0 ? Math.round(((lastWeek - prevWeek) / prevWeek) * 100) : 100

  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-ink">
            Engagement · 14 derniers jours
          </h2>
          <p className="text-[13px] text-ink-muted">
            {formatCount(totalViews)} vues · {formatCount(totalOffers)} offres reçues
            {growthPct >= 0 ? (
              <span className="ml-2 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                +{growthPct} % vs S-1
              </span>
            ) : (
              <span className="ml-2 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                {growthPct} % vs S-1
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand" /> Vues
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Offres
          </span>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5">
        {series.map((point, index) => {
          const viewsHeight = Math.max(6, (point.views / maxViews) * 100)
          const offersHeight = point.offers > 0 ? 8 + point.offers * 4 : 0
          return (
            <div
              key={`${point.dayLabel}-${index}`}
              className="flex flex-col items-center gap-1"
              title={`${formatCount(point.views)} vues · ${point.offers} offres`}
            >
              <div className="relative flex h-28 w-full items-end overflow-hidden rounded-md bg-surface-dim">
                <div
                  className="absolute inset-x-1 bottom-0 rounded-t bg-brand"
                  style={{ height: `${viewsHeight}%` }}
                />
                {offersHeight > 0 && (
                  <div
                    className="absolute inset-x-2 bottom-0 rounded-t bg-accent/85"
                    style={{ height: `${offersHeight}px` }}
                  />
                )}
              </div>
              <span className="text-[10px] text-ink-muted">{point.dayLabel}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Offres reçues
 * ──────────────────────────────────────────────────────────────────────────── */

interface OffersSectionProps {
  offers: OwnerOffer[]
  statusFilter: 'all' | OfferStatus
  onChangeStatusFilter: (next: 'all' | OfferStatus) => void
  onChangeOfferStatus: (offerId: string, next: OfferStatus) => void
  emptyOffersCheer: string
  totalAll: number
}

function OffersSection({
  offers,
  statusFilter,
  onChangeStatusFilter,
  onChangeOfferStatus,
  emptyOffersCheer,
  totalAll,
}: OffersSectionProps) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-ink">Offres à traiter</h2>
          <p className="text-[13px] text-ink-muted">
            {totalAll} offres au total · cross-projets, par investisseur unique.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-semibold text-brand">
          <BellIcon size={14} /> Mise à jour il y a 3 min
        </span>
      </header>

      <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto pa-scroll-x px-1">
        {STATUS_TABS.map((tab) => {
          const active = tab.id === statusFilter
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeStatusFilter(tab.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                active
                  ? 'border-ink bg-ink text-white'
                  : 'border-border bg-white text-ink hover:bg-surface-strong'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {offers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-dim p-6 text-center">
          <p className="text-[14px] font-semibold text-ink">Aucune offre dans ce filtre</p>
          <p className="mt-1 text-[13px] text-ink-muted">{emptyOffersCheer}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {offers.map((offer) => (
            <OwnerOfferRow
              key={offer.id}
              offer={offer}
              onUpdate={(next) => onChangeOfferStatus(offer.id, next)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function OwnerOfferRow({
  offer,
  onUpdate,
}: {
  offer: OwnerOffer
  onUpdate: (next: OfferStatus) => void
}) {
  const meta = OFFER_STATUS_META[offer.status]
  const initials = avatarInitials(offer.investorName)
  return (
    <li className="rounded-xl border border-border bg-surface-dim p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white"
        >
          {initials || 'IN'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-semibold text-ink">{offer.investorName}</p>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${STATUS_TONE[meta.tone]}`}
            >
              {meta.label}
            </span>
            {offer.reputation !== undefined && (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-ink-muted">
                <StarIcon filled size={12} className="text-brand" />
                {offer.reputation.toFixed(1)}
              </span>
            )}
          </div>
          <p className="text-[12px] text-ink-muted">
            {offer.investorRole} · {offer.investorCountry} · {offer.submittedAgoLabel}
          </p>
          <p className="mt-1 text-[14px] font-medium text-ink">
            {offer.amountLabel} pour {offer.equityRequestedPct} %
            <span className="ml-1 text-[12px] text-ink-muted">
              ≈ {formatCount(offer.amountUsdEquivalent)} USD
            </span>
          </p>
          <p className="text-[12px] text-ink-muted">
            Pour{' '}
            <Link
              to={`/projet/${offer.project.id}`}
              className="font-semibold text-accent hover:underline"
            >
              {offer.project.title}
            </Link>
          </p>
          {offer.conditions.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-[12px] text-ink-muted">
              {offer.conditions.map((condition) => (
                <li key={condition}>· {condition}</li>
              ))}
            </ul>
          )}

          {offer.status === 'pending' ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <PitchButton
                variant="primary"
                className="text-[12px]"
                onClick={() => onUpdate('accepted')}
              >
                Accepter
              </PitchButton>
              <PitchButton
                variant="ghost"
                className="text-[12px]"
                onClick={() => onUpdate('countered')}
              >
                Contre-proposer
              </PitchButton>
              <PitchButton
                variant="subtle"
                className="text-[12px]"
                onClick={() => onUpdate('declined')}
              >
                Refuser
              </PitchButton>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-ink-muted">
              <span>Action enregistrée — vous pouvez encore relancer l’investisseur.</span>
              <button
                type="button"
                onClick={() => onUpdate('pending')}
                className="font-semibold text-accent hover:underline"
              >
                Remettre en attente
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Credibility (score + badges)
 * ──────────────────────────────────────────────────────────────────────────── */

function CredibilityCard({ profile }: { profile: EntrepreneurProfile }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - profile.credibilityScore / 100)
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Score de crédibilité</h2>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Visible côté investisseur
        </span>
      </header>

      <div className="mt-3 flex items-center gap-4">
        <div className="relative">
          <svg
            width="84"
            height="84"
            viewBox="0 0 80 80"
            aria-hidden
            className="text-brand"
          >
            <circle cx="40" cy="40" r={radius} fill="none" stroke="#f1f1f1" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform="rotate(-90 40 40)"
            />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[18px] font-bold text-ink">{profile.credibilityScore}</span>
            <span className="text-[10px] text-ink-muted">/ 100</span>
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink">
            {profile.credibilityScore >= 80 ? 'Profil très fiable' : 'En progression'}
          </p>
          <p className="text-[12px] text-ink-muted">
            Score basé sur la complétude, le KYC light, la régularité post-deal et les avis investisseurs.
          </p>
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-2">
        {profile.badges.map((badge) => (
          <li
            key={badge.id}
            className={`rounded-xl border p-2 text-[12px] ${
              badge.earned
                ? 'border-brand/40 bg-brand-soft text-brand'
                : 'border-border bg-surface-dim text-ink-muted'
            }`}
            title={badge.hint}
          >
            <span className="flex items-center gap-1.5 font-semibold">
              {badge.earned ? <CheckIcon size={14} /> : <StarIcon size={14} />}
              {badge.label}
            </span>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
              {badge.hint}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Upcoming lives
 * ──────────────────────────────────────────────────────────────────────────── */

function UpcomingLivesCard({
  lives,
  pitches,
}: {
  lives: UpcomingLive[]
  pitches: OwnedPitchSummary[]
}) {
  const projectsById = new Map(pitches.map((p) => [p.project.id, p.project]))
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Prochaines sessions live</h2>
        <CalendarIcon size={18} className="text-ink-muted" />
      </header>

      <ul className="mt-3 space-y-3">
        {lives.map((live) => {
          const project = projectsById.get(live.projectId)
          if (!project) return null
          const filled = (live.jurySignedUp / live.jurySpotsTotal) * 100
          return (
            <li
              key={live.id}
              className="rounded-xl border border-border bg-surface-dim p-3"
            >
              <p className="text-[13px] font-semibold text-ink">{project.title}</p>
              <p className="text-[12px] text-ink-muted">
                {live.whenLabel} ·{' '}
                {live.isInvitationOnly ? 'Sur invitation' : 'Public'}
              </p>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Jury confirmé</span>
                  <span>
                    {live.jurySignedUp}/{live.jurySpotsTotal}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${filled}%` }}
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <PitchLink
                  to={`/live/${project.id}`}
                  variant="primary"
                  icon={<LiveIcon size={14} />}
                  className="text-[12px]"
                >
                  Préparer la session
                </PitchLink>
                <PitchLink
                  to={`/projet/${project.id}`}
                  variant="ghost"
                  className="text-[12px]"
                >
                  Fiche projet
                </PitchLink>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Next steps checklist
 * ──────────────────────────────────────────────────────────────────────────── */

function NextStepsCard({
  steps,
  onToggle,
}: {
  steps: NextStep[]
  onToggle: (id: string) => void
}) {
  const doneCount = steps.filter((s) => s.done).length
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Prochaines étapes</h2>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          {doneCount}/{steps.length}
        </span>
      </header>
      <ul className="mt-3 space-y-2">
        {steps.map((step) => (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onToggle(step.id)}
              className="flex w-full items-start gap-3 rounded-xl border border-border bg-surface-dim p-3 text-left transition hover:border-border-strong"
            >
              <span
                aria-hidden
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  step.done
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-white text-transparent'
                }`}
              >
                <CheckIcon size={12} />
              </span>
              <span className="min-w-0">
                <span
                  className={`block text-[13px] font-semibold ${
                    step.done ? 'text-ink-muted line-through' : 'text-ink'
                  }`}
                >
                  {step.title}
                </span>
                <span className="block text-[12px] text-ink-muted">{step.hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Resources
 * ──────────────────────────────────────────────────────────────────────────── */

function ResourcesCard() {
  const links = [
    {
      icon: <MoneyIcon size={16} />,
      label: 'Wallets & escrow',
      desc: 'Connecter MTN, Orange, Wave, M-Pesa, Stripe.',
    },
    {
      icon: <PlayIcon size={16} />,
      label: 'Templates pitch',
      desc: 'Storyboard 1 min · 3 min · pitch deck PDF.',
    },
    {
      icon: <StarIcon size={16} />,
      label: 'Programme mentors',
      desc: 'Réservez 60 min avec un mentor sectoriel.',
    },
  ]
  return (
    <section className="rounded-2xl border border-border bg-accent-soft p-5">
      <h2 className="text-[16px] font-semibold text-accent">Ressources rapides</h2>
      <p className="text-[12px] text-ink-muted">
        Outils mockés — l’accès réel sera débloqué après KYC entreprise.
      </p>
      <ul className="mt-3 space-y-2">
        {links.map((link) => (
          <li key={link.label}>
            <button
              type="button"
              onClick={() =>
                window.alert(`Maquette : ouverture future de « ${link.label} ».`)
              }
              className="flex w-full items-center gap-3 rounded-xl border border-white bg-white p-3 text-left transition hover:border-border-strong"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                {link.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">
                  {link.label}
                </span>
                <span className="block text-[12px] text-ink-muted">
                  {link.desc}
                </span>
              </span>
              <ChevronIcon size={16} className="text-ink-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
