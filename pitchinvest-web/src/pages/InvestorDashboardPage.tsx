/**
 * Écran 6 — Dashboard investisseur (route `/investisseur`).
 *
 * Layout (desktop) :
 *   ┌─────────────────────────────────────────────┐
 *   │ Welcome hero (profil + ticket + secteurs)   │
 *   │ KPI row (capital, deals, escrow, watchlist) │
 *   ├──────────────────────────────┬──────────────┤
 *   │ Portefeuille actif + jalons  │ Réputation   │
 *   │ Capital déployé (12 mois)    │ Watchlist    │
 *   │ Mes offres en cours          │ Invitations  │
 *   │                              │ Préférences  │
 *   └──────────────────────────────┴──────────────┘
 *
 * Les jalons sont interactifs (valider un jalon en `pending_validation` →
 * `released`), pour préfigurer l'écran 7 (escrow & paiements).
 */

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { PitchButton } from '../components/PitchButton'
import { PitchLink } from '../components/PitchLink'
import { RequireAuth } from '../components/RequireAuth'
import { AppShell } from '../components/yt/AppShell'
import {
  BellIcon,
  BookmarkIcon,
  CalendarIcon,
  CheckIcon,
  ChevronIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  StarIcon,
} from '../components/yt/Icon'
import {
  DEAL_STATUS_META,
  INVESTOR_DASHBOARD,
  MILESTONE_STATUS_META,
  PAYMENT_CHANNEL_META,
  aggregateMilestones,
  getProjectById,
  type CapitalDeployedPoint,
  type DealMilestone,
  type DealStatus,
  type InvestorProfile,
  type InvestorReview,
  type JuryInvite,
  type MilestoneStatus,
  type OpenOffer,
  type OpenOfferStatus,
  type PortfolioDeal,
  type SavedProject,
} from '../content/dashboardInvestor'
import type { LandingLang } from '../content/landingCopy'
import { useAuth } from '../context/AuthContext'
import {
  useMyOffers,
  usePitches,
  usePortfolio,
  useUpdateEscrowMilestone,
  useWatchlist,
  type PitchProject,
} from '../lib/api'
import { TICKET_BUCKETS } from '../content/onboarding'
import { countryFlag } from '../lib/countryFlags'
import { isSupabaseConfigured } from '../lib/env'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'

const STATUS_TONE: Record<
  'positive' | 'pending' | 'warning' | 'neutral',
  string
> = {
  positive: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-brand-soft text-brand',
  warning: 'bg-red-50 text-red-600',
  neutral: 'bg-surface-strong text-ink',
}

const OFFER_STATUS_LABEL: Record<
  OpenOfferStatus,
  { label: string; tone: 'positive' | 'pending' | 'warning' | 'neutral' }
> = {
  pending: { label: 'En attente porteur', tone: 'pending' },
  countered: { label: 'Contre-proposition reçue', tone: 'pending' },
  declined: { label: 'Refusée', tone: 'warning' },
}

export function InvestorDashboardPage() {
  const [lang, setLang] = useState<LandingLang>('fr')
  const dashboard = INVESTOR_DASHBOARD
  const { user, profile: authProfile } = useAuth()
  const { data: remotePortfolio = [] } = usePortfolio(user?.id)
  const { data: remoteOffers = [] } = useMyOffers(user?.id)
  const { data: remoteWatchlist = [] } = useWatchlist(user?.id)
  const { data: allPitches = [] } = usePitches()
  const milestoneMutation = useUpdateEscrowMilestone(user?.id)

  const ticket = TICKET_BUCKETS.find((bucket) => bucket.id === authProfile?.ticket_bucket)
  const profile = useMemo<InvestorProfile>(() => {
    if (!isSupabaseConfigured || !authProfile) return dashboard.profile
    return {
      name: authProfile.full_name,
      role: 'Investisseur PitchInvest',
      country: authProfile.country ?? 'Afrique',
      countryFlag: countryFlag(authProfile.country),
      joinedLabel: 'Compte PitchInvest actif',
      ticketMinUsd: ticket?.minUsd ?? 0,
      ticketMaxUsd: ticket?.maxUsd ?? 0,
      sectorsOfInterest: authProfile.sectors ?? [],
      reputation: 0,
      reviewsCount: 0,
      initials: avatarInitials(authProfile.full_name) || 'PI',
      bio: authProfile.bio ?? '',
      publicProfile: true,
    }
  }, [authProfile, dashboard.profile, ticket])

  const capitalDeployedSeries = isSupabaseConfigured
    ? []
    : dashboard.capitalDeployedSeries
  const juryInvites = isSupabaseConfigured ? [] : dashboard.juryInvites
  const reviews = isSupabaseConfigured ? [] : dashboard.reviews
  const projectsById = useMemo(() => {
    const map = new Map<string, PitchProject>()
    allPitches.forEach((pitch) => map.set(pitch.id, pitch))
    return map
  }, [allPitches])

  // Mode réel : escrow + offres + watchlist Supabase. Mode maquette : persona Adèle.
  const savedProjects: SavedProject[] = isSupabaseConfigured
    ? remoteWatchlist.map((entry) => ({
        projectId: entry.pitchId,
        savedAtLabel: 'sauvegardé',
        note: entry.note,
      }))
    : dashboard.savedProjects

  const [portfolio, setPortfolio] = useState<PortfolioDeal[]>(
    isSupabaseConfigured ? [] : dashboard.portfolio,
  )
  const [openOffers, setOpenOffers] = useState<OpenOffer[]>(
    isSupabaseConfigured ? [] : dashboard.openOffers,
  )
  useEffect(() => {
    if (!isSupabaseConfigured) return
    setPortfolio(remotePortfolio)
    setOpenOffers(
      remoteOffers
        .filter((offer) => offer.status !== 'accepted')
        .map((offer) => ({
          id: offer.id,
          projectId: offer.pitchId ?? '',
          amountUsd: offer.amountUsdEquivalent,
          amountLabel: offer.amountLabel,
          equityPct: offer.equityRequestedPct,
          submittedAgoLabel: offer.submittedAgoLabel,
          status: offer.status as OpenOfferStatus,
        })),
    )
  }, [remoteOffers, remotePortfolio])
  const [statusFilter, setStatusFilter] = useState<'all' | DealStatus>('all')
  const [publicProfile, setPublicProfile] = useState(profile.publicProfile)

  const activeDeals = portfolio.filter((deal) => deal.status !== 'closed')
  const totalDeployedUsd = portfolio.reduce(
    (acc, deal) => acc + deal.amountUsd,
    0,
  )
  const aggregate = useMemo(() => aggregateMilestones(portfolio), [portfolio])
  const filteredPortfolio = useMemo(
    () =>
      statusFilter === 'all'
        ? portfolio
        : portfolio.filter((deal) => deal.status === statusFilter),
    [portfolio, statusFilter],
  )

  function releaseMilestone(dealId: string, milestoneId: string) {
    setPortfolio((current) =>
      current.map((deal) => {
        if (deal.id !== dealId) return deal
        const updated = deal.milestones.map((milestone) =>
          milestone.id === milestoneId
            ? { ...milestone, status: 'released' as MilestoneStatus }
            : milestone,
        )
        const stillPending = updated.some(
          (m) =>
            m.status === 'pending_validation' || m.status === 'disputed',
        )
        return {
          ...deal,
          milestones: updated,
          status: stillPending ? deal.status : 'on_track',
        }
      }),
    )
    if (isSupabaseConfigured) {
      milestoneMutation.mutate({ escrowId: milestoneId, action: 'release' })
    }
  }

  function disputeMilestone(dealId: string, milestoneId: string) {
    setPortfolio((current) =>
      current.map((deal) => {
        if (deal.id !== dealId) return deal
        return {
          ...deal,
          status: 'late' as DealStatus,
          milestones: deal.milestones.map((m) =>
            m.id === milestoneId
              ? { ...m, status: 'disputed' as MilestoneStatus }
              : m,
          ),
        }
      }),
    )
    if (isSupabaseConfigured) {
      milestoneMutation.mutate({ escrowId: milestoneId, action: 'dispute' })
    }
  }

  function updateOfferStatus(offerId: string, next: OpenOfferStatus) {
    setOpenOffers((current) =>
      current.map((offer) =>
        offer.id === offerId ? { ...offer, status: next } : offer,
      ),
    )
  }

  return (
    <RequireAuth lang={lang} onChangeLang={setLang} roleHint="investisseur">
    <AppShell lang={lang} onChangeLang={setLang}>
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
        <WelcomeHero
          profile={profile}
          publicProfile={publicProfile}
          onTogglePublic={() => setPublicProfile((v) => !v)}
        />

        <KpiRow
          totalDeployedUsd={totalDeployedUsd}
          activeDealsCount={activeDeals.length}
          releasedUsd={aggregate.releasedUsd}
          pendingUsd={aggregate.pendingUsd}
          lockedUsd={aggregate.lockedUsd}
          watchlistCount={savedProjects.length}
          reputation={profile.reputation}
          reviewsCount={profile.reviewsCount}
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <PortfolioSection
              deals={filteredPortfolio}
              projectsById={projectsById}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              totalDeals={portfolio.length}
              onReleaseMilestone={releaseMilestone}
              onDisputeMilestone={disputeMilestone}
            />
            <CapitalDeployedCard series={capitalDeployedSeries} />
            <OpenOffersSection
              offers={openOffers}
              projectsById={projectsById}
              onUpdate={updateOfferStatus}
            />
          </div>

          <aside className="space-y-6">
            <ReputationCard
              reputation={profile.reputation}
              reviewsCount={profile.reviewsCount}
              reviews={reviews}
            />
            <WatchlistCard saved={savedProjects} projectsById={projectsById} />
            <JuryInvitesCard invites={juryInvites} projectsById={projectsById} />
            <PreferencesCard
              profile={profile}
              publicProfile={publicProfile}
              onTogglePublic={() => setPublicProfile((v) => !v)}
            />
          </aside>
        </div>
      </div>
    </AppShell>
    </RequireAuth>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Welcome hero
 * ──────────────────────────────────────────────────────────────────────────── */

function WelcomeHero({
  profile,
  publicProfile,
  onTogglePublic,
}: {
  profile: InvestorProfile
  publicProfile: boolean
  onTogglePublic: () => void
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent via-accent to-accent-dark p-6 text-white sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-[22px] font-bold text-accent"
          >
            {profile.initials}
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/60">
              Espace investisseur
            </p>
            <h1 className="text-[22px] font-bold sm:text-[26px]">
              Bienvenue {profile.name.split(' ')[0]} 👋
            </h1>
            <p className="text-[13px] text-white/80 sm:text-[14px]">
              {profile.role} · {profile.countryFlag} {profile.country}
            </p>
            <p className="text-[12px] text-white/60">{profile.joinedLabel}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:items-end">
          <div className="rounded-2xl bg-white/10 px-4 py-2 text-[12px] text-white">
            <p className="text-white/60">Ticket d’investissement</p>
            <p className="text-[15px] font-semibold">
              {formatCount(profile.ticketMinUsd)} – {formatCount(profile.ticketMaxUsd)} USD
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {profile.sectorsOfInterest.map((sector) => (
              <span
                key={sector}
                className="inline-flex items-center rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                {sector}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onTogglePublic}
            className="inline-flex items-center gap-2 self-start rounded-full border border-white/30 bg-white/5 px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-white/15 lg:self-end"
          >
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${publicProfile ? 'bg-emerald-300' : 'bg-white/40'}`}
            />
            Profil {publicProfile ? 'public' : 'privé'}
          </button>
        </div>
      </div>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  KPI row
 * ──────────────────────────────────────────────────────────────────────────── */

interface KpiRowProps {
  totalDeployedUsd: number
  activeDealsCount: number
  releasedUsd: number
  pendingUsd: number
  lockedUsd: number
  watchlistCount: number
  reputation: number
  reviewsCount: number
}

function KpiRow({
  totalDeployedUsd,
  activeDealsCount,
  releasedUsd,
  pendingUsd,
  lockedUsd,
  watchlistCount,
  reputation,
  reviewsCount,
}: KpiRowProps) {
  const items = [
    {
      label: 'Capital déployé',
      value: `${formatCount(totalDeployedUsd)} USD`,
      hint: `Sur ${activeDealsCount} deals actifs`,
      accent: 'text-ink',
    },
    {
      label: 'Fonds libérés',
      value: `${formatCount(releasedUsd)} USD`,
      hint: 'Tranches escrow libérées',
      accent: 'text-emerald-600',
    },
    {
      label: 'En validation',
      value: `${formatCount(pendingUsd)} USD`,
      hint: 'Jalons à arbitrer',
      accent: 'text-brand',
    },
    {
      label: 'En escrow',
      value: `${formatCount(lockedUsd)} USD`,
      hint: 'Bloqué jusqu’aux prochains jalons',
      accent: 'text-accent',
    },
    {
      label: 'Watchlist · Réputation',
      value: `${watchlistCount} · ${reputation.toFixed(1)}★`,
      hint: `${reviewsCount} avis post-deal`,
      accent: 'text-ink',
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
          <p className={`mt-1 text-[20px] font-bold ${item.accent}`}>
            {item.value}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">{item.hint}</p>
        </article>
      ))}
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Portfolio + milestones
 * ──────────────────────────────────────────────────────────────────────────── */

const STATUS_TABS: Array<{ id: 'all' | DealStatus; label: string }> = [
  { id: 'all', label: 'Tous' },
  { id: 'on_track', label: 'Dans les temps' },
  { id: 'awaiting_milestone', label: 'Jalon à valider' },
  { id: 'late', label: 'En retard' },
  { id: 'closed', label: 'Clôturés' },
]

function PortfolioSection({
  deals,
  projectsById,
  statusFilter,
  onChangeStatusFilter,
  totalDeals,
  onReleaseMilestone,
  onDisputeMilestone,
}: {
  deals: PortfolioDeal[]
  projectsById: Map<string, PitchProject>
  statusFilter: 'all' | DealStatus
  onChangeStatusFilter: (next: 'all' | DealStatus) => void
  totalDeals: number
  onReleaseMilestone: (dealId: string, milestoneId: string) => void
  onDisputeMilestone: (dealId: string, milestoneId: string) => void
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-ink">Portefeuille actif</h2>
          <p className="text-[13px] text-ink-muted">
            {totalDeals} deals signés · jalons escrow visibles en direct.
          </p>
        </div>
        <PitchLink to="/feed" variant="subtle" className="text-[13px]">
          Explorer de nouveaux pitchs
        </PitchLink>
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

      {deals.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-dim p-6 text-center text-[13px] text-ink-muted">
          Aucun deal dans ce filtre. Explorez le feed pour bâtir votre portefeuille.
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {deals.map((deal) => (
            <DealRow
              key={deal.id}
              deal={deal}
              project={projectsById.get(deal.projectId) ?? getProjectById(deal.projectId)}
              onRelease={(milestoneId) =>
                onReleaseMilestone(deal.id, milestoneId)
              }
              onDispute={(milestoneId) =>
                onDisputeMilestone(deal.id, milestoneId)
              }
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function DealRow({
  deal,
  project,
  onRelease,
  onDispute,
}: {
  deal: PortfolioDeal
  project: PitchProject | ReturnType<typeof getProjectById>
  onRelease: (milestoneId: string) => void
  onDispute: (milestoneId: string) => void
}) {
  if (!project) return null
  const statusMeta = DEAL_STATUS_META[deal.status]
  const channel = PAYMENT_CHANNEL_META[deal.paymentChannel]
  const releasedPct = deal.milestones
    .filter((m) => m.status === 'released')
    .reduce((acc, m) => acc + m.percentage, 0)
  const trendBadge =
    deal.performanceTrend === 'up'
      ? 'bg-emerald-50 text-emerald-700'
      : deal.performanceTrend === 'down'
        ? 'bg-red-50 text-red-600'
        : 'bg-surface-strong text-ink'

  return (
    <li className="rounded-2xl border border-border bg-surface-dim p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          to={`/projet/${project.id}`}
          className="relative block aspect-video w-full overflow-hidden rounded-xl sm:w-48 sm:shrink-0"
          style={{ background: projectPosterGradient(project.id) }}
          aria-label={`Ouvrir ${project.title}`}
        >
          <span className="absolute inset-0 flex items-center justify-center text-white/85">
            <PlayIcon size={28} />
          </span>
          <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {project.sector}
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
                {project.country} · {deal.signedAtLabel} ·{' '}
                {channel.label}
              </p>
            </div>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[statusMeta.tone]}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-3 text-[12px]">
            <KpiCell
              label="Engagé"
              value={deal.amountLabel}
              hint={`${deal.equityPct}% des parts`}
            />
            <KpiCell
              label="Libéré"
              value={`${releasedPct}%`}
              hint="Tranches escrow"
              accent="text-emerald-600"
            />
            <KpiCell
              label="Perf"
              value={deal.performanceLabel}
              hintTagClass={trendBadge}
            />
          </dl>

          <MilestoneTracker
            milestones={deal.milestones}
            onRelease={onRelease}
            onDispute={onDispute}
          />

          {deal.nextAction && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-medium text-brand">
              <BellIcon size={14} /> {deal.nextAction}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <PitchLink
              to={`/paiement/${project.id}?amount=${deal.amountUsd}&equity=${deal.equityPct}`}
              variant="primary"
              icon={<MoneyIcon size={14} />}
              className="text-[12px]"
            >
              Voir l’escrow
            </PitchLink>
            <PitchLink
              to={`/projet/${project.id}`}
              variant="ghost"
              className="text-[12px]"
            >
              Fiche projet
            </PitchLink>
            <PitchLink
              to={`/live/${project.id}`}
              variant="subtle"
              icon={<LiveIcon size={14} />}
              className="text-[12px]"
            >
              Replay / Live
            </PitchLink>
          </div>
        </div>
      </div>
    </li>
  )
}

function KpiCell({
  label,
  value,
  hint,
  accent,
  hintTagClass,
}: {
  label: string
  value: string
  hint?: string
  accent?: string
  hintTagClass?: string
}) {
  return (
    <div className="rounded-lg bg-white px-3 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className={`mt-0.5 text-[14px] font-semibold ${accent ?? 'text-ink'}`}>
        {value}
      </dd>
      {hint && (
        <p
          className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] ${
            hintTagClass ?? 'text-ink-muted'
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  )
}

function MilestoneTracker({
  milestones,
  onRelease,
  onDispute,
}: {
  milestones: DealMilestone[]
  onRelease: (milestoneId: string) => void
  onDispute: (milestoneId: string) => void
}) {
  return (
    <div className="mt-4 rounded-xl border border-border bg-white p-3">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
        <span>Jalons escrow</span>
        <span>{milestones.length} tranches</span>
      </div>

      <ol className="mt-3 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
        {milestones.map((milestone, index) => {
          const meta = MILESTONE_STATUS_META[milestone.status]
          return (
            <li
              key={milestone.id}
              className="rounded-xl border border-border bg-surface-dim p-3"
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${meta.dot} text-white`}
                >
                  {milestone.status === 'released' ? (
                    <CheckIcon size={12} />
                  ) : (
                    <span className="text-[11px] font-bold">{index + 1}</span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-ink">
                    {milestone.label}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {milestone.percentage}% · {formatCount(milestone.amountUsd)} USD
                  </p>
                </div>
              </div>
              <p
                className={`mt-2 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold ${STATUS_TONE[meta.tone]}`}
              >
                {meta.label}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {milestone.dueLabel}
              </p>
              {milestone.hint && (
                <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                  {milestone.hint}
                </p>
              )}
              {milestone.status === 'pending_validation' && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRelease(milestone.id)}
                    className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    Libérer
                  </button>
                  <button
                    type="button"
                    onClick={() => onDispute(milestone.id)}
                    className="rounded-full border border-border bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-surface-strong"
                  >
                    Ouvrir litige
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Capital deployed (12 mois)
 * ──────────────────────────────────────────────────────────────────────────── */

function CapitalDeployedCard({ series }: { series: CapitalDeployedPoint[] }) {
  const max = Math.max(...series.map((p) => p.deployedUsd), 1)
  const current = series[series.length - 1]?.deployedUsd ?? 0
  const start = series[0]?.deployedUsd ?? 0
  const growth = current - start
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-ink">Capital déployé · 12 mois</h2>
          <p className="text-[13px] text-ink-muted">
            Cumulatif depuis votre premier deal · {formatCount(current)} USD aujourd’hui.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          + {formatCount(growth)} USD depuis le démarrage
        </span>
      </header>

      <div className="mt-4 grid grid-cols-12 gap-1.5">
        {series.map((point) => {
          const height = Math.max(6, (point.deployedUsd / max) * 100)
          return (
            <div
              key={point.monthLabel + point.deployedUsd}
              className="flex flex-col items-center gap-1"
              title={`${point.monthLabel} : ${formatCount(point.deployedUsd)} USD`}
            >
              <div className="relative flex h-28 w-full items-end overflow-hidden rounded-md bg-surface-dim">
                <div
                  className="absolute inset-x-1 bottom-0 rounded-t bg-accent"
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="text-[10px] text-ink-muted">{point.monthLabel}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Mes offres en cours
 * ──────────────────────────────────────────────────────────────────────────── */

function OpenOffersSection({
  offers,
  projectsById,
  onUpdate,
}: {
  offers: OpenOffer[]
  projectsById: Map<string, PitchProject>
  onUpdate: (offerId: string, next: OpenOfferStatus) => void
}) {
  if (offers.length === 0) return null
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header>
        <h2 className="text-[18px] font-semibold text-ink">Mes offres en cours</h2>
        <p className="text-[13px] text-ink-muted">
          Suivez les réponses des porteurs et ajustez vos contre-propositions.
        </p>
      </header>
      <ul className="mt-3 space-y-3">
        {offers.map((offer) => (
          <OpenOfferRow
            key={offer.id}
            offer={offer}
            project={projectsById.get(offer.projectId) ?? getProjectById(offer.projectId)}
            onUpdate={(next) => onUpdate(offer.id, next)}
          />
        ))}
      </ul>
    </section>
  )
}

function OpenOfferRow({
  offer,
  project,
  onUpdate,
}: {
  offer: OpenOffer
  project: PitchProject | ReturnType<typeof getProjectById>
  onUpdate: (next: OpenOfferStatus) => void
}) {
  if (!project) return null
  const meta = OFFER_STATUS_LABEL[offer.status]
  return (
    <li className="rounded-xl border border-border bg-surface-dim p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
          style={{ background: projectPosterGradient(project.id) }}
        >
          {avatarInitials(project.title)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/projet/${project.id}`}
              className="text-[14px] font-semibold text-ink hover:text-brand"
            >
              {project.title}
            </Link>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${STATUS_TONE[meta.tone]}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="text-[12px] text-ink-muted">
            {project.sector} · {project.country} · Soumise {offer.submittedAgoLabel}
          </p>
          <p className="mt-1 text-[14px] font-medium text-ink">
            {offer.amountLabel} pour {offer.equityPct} %
            <span className="ml-1 text-[12px] text-ink-muted">
              (≈ {formatCount(offer.amountUsd)} USD)
            </span>
          </p>
          {offer.status === 'countered' && (
            <div className="mt-2 rounded-lg border border-brand/30 bg-brand-soft p-2.5 text-[12px] text-ink">
              <p className="font-semibold text-brand">
                Contre-proposition : {offer.counterAmountLabel} pour{' '}
                {offer.counterEquityPct} %
              </p>
              {offer.counterMessage && (
                <p className="mt-0.5 text-ink-muted">{offer.counterMessage}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <PitchButton
                  variant="primary"
                  className="text-[12px]"
                  onClick={() => onUpdate('pending')}
                >
                  Accepter la contre-proposition
                </PitchButton>
                <PitchButton
                  variant="ghost"
                  className="text-[12px]"
                  onClick={() => onUpdate('declined')}
                >
                  Refuser
                </PitchButton>
              </div>
            </div>
          )}
          {offer.status === 'pending' && (
            <p className="mt-2 text-[12px] text-ink-muted">
              En attente de réponse du porteur — vous serez notifié(e).
            </p>
          )}
          {offer.status === 'declined' && (
            <p className="mt-2 text-[12px] text-ink-muted">
              Offre déclinée. Vous pouvez sauvegarder le projet pour un futur tour.
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Réputation
 * ──────────────────────────────────────────────────────────────────────────── */

function ReputationCard({
  reputation,
  reviewsCount,
  reviews,
}: {
  reputation: number
  reviewsCount: number
  reviews: InvestorReview[]
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Réputation</h2>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Vue par les porteurs
        </span>
      </header>
      <div className="mt-3 flex items-center gap-3">
        <div className="text-[28px] font-bold text-ink">
          {reputation.toFixed(1)}
        </div>
        <div>
          <StarsRow rating={reputation} />
          <p className="text-[12px] text-ink-muted">{reviewsCount} avis post-deal</p>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-xl bg-surface-dim p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {review.authorName}
                </p>
                <p className="text-[11px] text-ink-muted">{review.authorRole}</p>
              </div>
              <span className="text-[11px] text-ink-muted">{review.agoLabel}</span>
            </div>
            <div className="mt-1">
              <StarsRow rating={review.rating} small />
            </div>
            <p className="mt-1 text-[12px] leading-snug text-ink">
              « {review.message} »
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function StarsRow({ rating, small }: { rating: number; small?: boolean }) {
  const size = small ? 12 : 14
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          size={size}
          filled={star <= Math.round(rating)}
          className={star <= Math.round(rating) ? 'text-brand' : 'text-border-strong'}
        />
      ))}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Watchlist
 * ──────────────────────────────────────────────────────────────────────────── */

function WatchlistCard({
  saved,
  projectsById,
}: {
  saved: SavedProject[]
  projectsById: Map<string, PitchProject>
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Watchlist</h2>
        <BookmarkIcon size={16} className="text-ink-muted" />
      </header>
      <ul className="mt-3 space-y-3">
        {saved.map((entry) => {
          const project = projectsById.get(entry.projectId) ?? getProjectById(entry.projectId)
          if (!project) return null
          return (
            <li
              key={entry.projectId}
              className="flex gap-3 rounded-xl border border-border bg-surface-dim p-2.5"
            >
              <Link
                to={`/projet/${project.id}`}
                className="relative block aspect-video w-20 shrink-0 overflow-hidden rounded-md"
                style={{ background: projectPosterGradient(project.id) }}
              >
                <span className="absolute inset-0 flex items-center justify-center text-white/85">
                  <PlayIcon size={18} />
                </span>
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/projet/${project.id}`}
                  className="block truncate text-[13px] font-semibold text-ink hover:text-brand"
                >
                  {project.title}
                </Link>
                <p className="text-[11px] text-ink-muted">
                  {project.sector} · {project.country}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">{entry.savedAtLabel}</p>
                <p className="mt-1 text-[12px] leading-snug text-ink">{entry.note}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Jury invites
 * ──────────────────────────────────────────────────────────────────────────── */

function JuryInvitesCard({
  invites,
  projectsById,
}: {
  invites: JuryInvite[]
  projectsById: Map<string, PitchProject>
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <header className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-ink">Invitations jury</h2>
        <CalendarIcon size={16} className="text-ink-muted" />
      </header>
      <ul className="mt-3 space-y-3">
        {invites.map((invite) => {
          const project = projectsById.get(invite.projectId) ?? getProjectById(invite.projectId)
          if (!project) return null
          const filled = (invite.jurySignedUp / invite.jurySpotsTotal) * 100
          return (
            <li
              key={invite.liveId}
              className="rounded-xl border border-border bg-surface-dim p-3"
            >
              <p className="text-[13px] font-semibold text-ink">{project.title}</p>
              <p className="text-[12px] text-ink-muted">
                {invite.whenLabel} · hôte {invite.hostName}
              </p>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Jury confirmé</span>
                  <span>
                    {invite.jurySignedUp}/{invite.jurySpotsTotal}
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
                  Rejoindre le live
                </PitchLink>
                <PitchLink
                  to={`/projet/${project.id}`}
                  variant="ghost"
                  className="text-[12px]"
                >
                  Préparer mes questions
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
 *  Preferences
 * ──────────────────────────────────────────────────────────────────────────── */

function PreferencesCard({
  profile,
  publicProfile,
  onTogglePublic,
}: {
  profile: InvestorProfile
  publicProfile: boolean
  onTogglePublic: () => void
}) {
  return (
    <section className="rounded-2xl border border-border bg-accent-soft p-5">
      <h2 className="text-[16px] font-semibold text-accent">Préférences</h2>
      <p className="text-[12px] text-ink-muted">
        Pilotez votre visibilité et vos critères de recommandation.
      </p>

      <dl className="mt-3 space-y-2 text-[13px]">
        <PreferenceRow
          label="Ticket par défaut"
          value={`${formatCount(profile.ticketMinUsd)} – ${formatCount(profile.ticketMaxUsd)} USD`}
        />
        <PreferenceRow
          label="Secteurs"
          value={profile.sectorsOfInterest.join(' · ')}
        />
        <PreferenceRow label="Pays de résidence" value={`${profile.countryFlag} ${profile.country}`} />
      </dl>

      <div className="mt-3 flex items-center justify-between rounded-xl bg-white p-3">
        <div>
          <p className="text-[13px] font-semibold text-ink">Profil public</p>
          <p className="text-[11px] text-ink-muted">
            Visible par les porteurs lors d’un pitch live.
          </p>
        </div>
        <button
          type="button"
          onClick={onTogglePublic}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
            publicProfile ? 'bg-brand' : 'bg-border-strong'
          }`}
          aria-pressed={publicProfile}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              publicProfile ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={() =>
          window.alert('Maquette : éditeur de préférences à venir (ticket, secteurs, devise).')
        }
        className="mt-3 flex w-full items-center justify-between rounded-xl bg-white px-3 py-2 text-[13px] font-semibold text-ink transition hover:bg-surface-strong"
      >
        <span className="inline-flex items-center gap-2">
          <MoneyIcon size={16} className="text-accent" /> Modifier mes critères
        </span>
        <ChevronIcon size={16} className="text-ink-muted" />
      </button>
    </section>
  )
}

function PreferenceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-white px-3 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className="text-right text-[12px] font-medium text-ink">{value}</dd>
    </div>
  )
}
