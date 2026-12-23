/**
 * Landing PitchInvest v2 — direction YouTube :
 * - TopBar + Sidebar partagés via AppShell
 * - Hero « featured » (lecteur + meta) à la place de la home /watch
 * - Section « Tendances » avec carrousel/grille de cartes vidéo
 * - Sections Pillars / Stats / Témoignages / Partenaires / FAQ revisitées
 */

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { PitchVideoPreview } from '../components/project/PitchVideoPreview'
import { PitchLink } from '../components/PitchLink'
import { StatChip } from '../components/StatChip'
import { AppShell } from '../components/yt/AppShell'
import { FilterChips } from '../components/yt/FilterChips'
import {
  BookmarkIcon,
  ChatIcon,
  HeartIcon,
  LiveIcon,
  PlayIcon,
  ShareIcon,
} from '../components/yt/Icon'
import { VideoCard } from '../components/yt/VideoCard'
import type { LandingLang, LandingStrings } from '../content/landingCopy'
import { LANDING_COPY } from '../content/landingCopy'
import {
  SECTOR_FILTERS,
  STATUS_META,
} from '../content/mockProjects'
import { usePitches, type PitchProject } from '../lib/api'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'

const HOME_CHIPS = [
  { id: 'Tout', label: 'Tout' },
  ...SECTOR_FILTERS.filter((value) => value !== 'Tous').map((value) => ({
    id: value,
    label: value,
  })),
  { id: 'Live', label: 'En direct' },
  { id: 'Financés', label: 'Récemment financés' },
]

type ChipId = (typeof HOME_CHIPS)[number]['id']

export function LandingPage() {
  const navigate = useNavigate()
  const [lang, setLang] = useState<LandingLang>('fr')
  const [search, setSearch] = useState('')
  const [chip, setChip] = useState<ChipId>('Tout')
  const [highlighted, setHighlighted] = useState<PitchProject | null>(null)
  const { data: pitches = [], isLoading } = usePitches()

  const copy = useMemo(() => LANDING_COPY[lang], [lang])
  const featured = pitches[0] ?? null
  const otherProjects = pitches.slice(1)

  const filteredHome = useMemo(() => {
    if (chip === 'Tout') return otherProjects
    if (chip === 'Live') return otherProjects.filter((p) => p.status === 'deal_encours')
    if (chip === 'Financés') return otherProjects.filter((p) => p.status === 'finance')
    return otherProjects.filter((p) => p.sector === chip)
  }, [chip, otherProjects])

  // Modale → swap projet (event « pitch:open-project »)
  useEffect(() => {
    const handler = (event: Event) => {
      const id = (event as CustomEvent<string>).detail
      const next = pitches.find((p) => p.id === id)
      if (next) setHighlighted(next)
    }
    window.addEventListener('pitch:open-project', handler)
    return () => window.removeEventListener('pitch:open-project', handler)
  }, [pitches])

  return (
    <AppShell
      lang={lang}
      onChangeLang={setLang}
      searchValue={search}
      onSearchChange={setSearch}
      onSearchSubmit={(next) =>
        navigate(`/feed${next ? `?q=${encodeURIComponent(next)}` : ''}`)
      }
    >
      <div className="mx-auto w-full max-w-[1400px] px-3 pb-16 sm:px-6">
        {/* Chips d’accueil (Catégories rapides) */}
        <div className="sticky top-[60px] z-20 -mx-3 border-b border-border bg-surface/95 px-3 py-2 backdrop-blur sm:-mx-6 sm:px-6 md:top-14">
          <FilterChips
            ariaLabel="Catégories d’accueil"
            items={HOME_CHIPS}
            value={chip}
            onChange={(next) => setChip(next as ChipId)}
          />
        </div>

        {/* Hero featured : on copie la /watch YouTube pour le bandeau d’ouverture */}
        {isLoading || !featured ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr,1fr]">
            <div className="aspect-video animate-pulse rounded-2xl bg-surface-strong" />
            <div className="h-64 animate-pulse rounded-2xl bg-surface-strong" />
          </div>
        ) : (
          <FeaturedHero
            copy={copy}
            project={featured}
            onPlay={() => setHighlighted(featured)}
          />
        )}

        {/* Tendances PitchInvest */}
        <section className="mt-12" aria-labelledby="trending-title">
          <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="trending-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
                Tendances PitchInvest
              </h2>
              <p className="text-[13px] text-ink-muted">
                {filteredHome.length} pitch{filteredHome.length > 1 ? 's' : ''} alignés sur la sélection « {chip} ».
              </p>
            </div>
            <PitchLink to="/feed" variant="subtle">
              Voir tout le feed →
            </PitchLink>
          </header>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="animate-pulse space-y-3">
                  <div className="aspect-video w-full rounded-xl bg-surface-strong" />
                  <div className="h-4 w-3/4 rounded bg-surface-strong" />
                </div>
              ))}
            </div>
          ) : filteredHome.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-surface-dim p-8 text-center text-[14px] text-ink-muted">
              Aucun pitch publié pour cette sélection.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredHome.map((project) => (
                <VideoCard
                  key={project.id}
                  project={project}
                  onOpen={() => setHighlighted(project)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section piliers (3 cartes YouTube-Shorts inspirées) */}
        <section className="mt-16" aria-labelledby="pillars-title">
          <header className="mb-5 flex items-end justify-between">
            <h2 id="pillars-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
              {copy.pillars.title}
            </h2>
          </header>
          <div className="grid gap-4 md:grid-cols-3">
            {copy.pillars.items.map((pillar, index) => (
              <article
                key={pillar.title}
                className="rounded-2xl border border-border bg-white p-5 transition hover:border-border-strong"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-[14px] font-bold text-brand">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-[17px] font-semibold text-accent">{pillar.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
                  {pillar.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* KPIs (statChip) */}
        <section className="mt-16" aria-labelledby="stats-title">
          <header className="mb-5">
            <h2 id="stats-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
              {copy.stats.title}
            </h2>
          </header>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {copy.stats.items.map((item) => (
              <StatChip key={item.caption} {...item} />
            ))}
          </div>
        </section>

        {/* Témoignages — style « cartes commentaire YouTube » */}
        <section className="mt-16" aria-labelledby="stories-title">
          <header className="mb-5">
            <h2 id="stories-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
              {copy.testimonials.title}
            </h2>
          </header>
          <div className="grid gap-4 md:grid-cols-3">
            {copy.testimonials.items.map((item) => (
              <figure
                key={item.name}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white"
                  >
                    {avatarInitials(item.name)}
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-ink">{item.name}</p>
                    <p className="text-[12px] text-ink-muted">
                      {item.role} · {item.country}
                    </p>
                  </div>
                </div>
                <blockquote className="text-[14px] leading-relaxed text-ink">
                  « {item.quote} »
                </blockquote>
                <div className="flex items-center gap-3 text-[12px] text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <HeartIcon size={14} /> 312
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ChatIcon size={14} /> 42
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShareIcon size={14} /> 18
                  </span>
                </div>
              </figure>
            ))}
          </div>
        </section>

        {/* Partenaires — bandeau logos compact */}
        <section className="mt-16" aria-labelledby="partners-title">
          <header className="mb-5">
            <h2 id="partners-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
              {copy.partners.title}
            </h2>
            <p className="text-[13px] text-ink-muted">{copy.partners.subtitle}</p>
          </header>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
            {copy.partners.logos.map((label) => (
              <div
                key={label}
                className="rounded-xl border border-border bg-surface-dim px-3 py-4 text-center text-[12px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {label}
              </div>
            ))}
          </div>
        </section>

        {/* FAQ — accordéons */}
        <section className="mt-16" aria-labelledby="faq-title">
          <header className="mb-5">
            <h2 id="faq-title" className="text-[20px] font-semibold text-ink sm:text-[22px]">
              {copy.faq.title}
            </h2>
          </header>
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            {copy.faq.items.map((faq, index) => (
              <details
                key={faq.question}
                className={[
                  'group px-5 py-4',
                  index === 0 ? '' : 'border-t border-border',
                ].join(' ')}
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-[15px] font-medium text-ink">
                  {faq.question}
                  <span className="text-ink-muted transition group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <footer className="mt-16 rounded-2xl border border-border bg-surface-dim p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[15px] font-medium text-ink">{copy.footer.ctasLead}</p>
              <p className="mt-1 text-[13px] text-ink-muted">{copy.footer.tagline}</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <PitchLink to="/inscription?role=porteur" variant="primary">
                {copy.hero.ctaPitch}
              </PitchLink>
              <PitchLink to="/inscription?role=investisseur" variant="secondary">
                {copy.hero.ctaInvest}
              </PitchLink>
            </div>
          </div>
          <p className="mt-4 text-[12px] text-ink-muted">{copy.footer.legalNote}</p>
        </footer>
      </div>

      <PitchVideoPreview project={highlighted} onClose={() => setHighlighted(null)} />
    </AppShell>
  )
}

/**
 * Bandeau hero : reprend la grammaire « /watch » de YouTube avec lecteur ouvert
 * à gauche et meta + CTA Pitcher / Devenir investisseur à droite.
 */
function FeaturedHero({
  copy,
  project,
  onPlay,
}: {
  copy: LandingStrings
  project: PitchProject
  onPlay: () => void
}) {
  const gradient = projectPosterGradient(project.id)
  const initials = avatarInitials(project.title)
  const status = STATUS_META[project.status]

  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr,1fr]" aria-label="Pitch en avant">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Lire le pitch en avant : ${project.title}`}
          className="group relative block w-full overflow-hidden rounded-2xl bg-surface-invert outline-none ring-accent focus-visible:ring-2"
        >
          <div
            className="relative aspect-video w-full bg-cover bg-center"
            style={project.thumbnailUrl ? undefined : { backgroundImage: gradient }}
          >
            {project.thumbnailUrl && (
              <img
                src={project.thumbnailUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-tr from-black/55 via-black/15 to-transparent" />
            <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              <span className="h-2 w-2 rounded-full bg-brand" /> En avant
            </span>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg">
                <PlayIcon size={30} />
              </span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 p-4 sm:p-6">
              <div className="text-white">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">
                  {project.sector} · {project.country}
                </p>
                <p className="mt-1 text-[20px] font-semibold leading-tight sm:text-[24px]">
                  {project.title}
                </p>
              </div>
              <span className="hidden rounded-md bg-black/80 px-2 py-1 text-[12px] font-medium text-white sm:inline-block">
                ≈ {project.pitchDurationMin} min
              </span>
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white"
          >
            {initials || 'PA'}
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-ink">{project.synopsis}</p>
            <p className="text-[12px] text-ink-muted">
              {formatCount(project.views)} vues · {project.offersCount} offres reçues ·{' '}
              {project.equityOfferedPct}% parts
            </p>
          </div>
          <span className="ml-auto rounded-md bg-accent-soft px-2 py-1 text-[12px] font-medium text-accent">
            {status.badge}
          </span>
        </div>
      </div>

      <aside className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-5">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">
            <LiveIcon size={14} /> {copy.hero.badge}
          </span>
          <h1 className="text-[26px] font-bold leading-tight text-accent sm:text-[28px]">
            {copy.hero.titleLine1} <span className="text-brand">{copy.hero.titleLine2}</span>
          </h1>
          <p className="text-[14px] leading-relaxed text-ink-muted">
            {copy.hero.subtitle}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <PitchLink to="/inscription?role=porteur" variant="primary" stretch>
              {copy.hero.ctaPitch}
            </PitchLink>
            <PitchLink to="/inscription?role=investisseur" variant="secondary" stretch>
              {copy.hero.ctaInvest}
            </PitchLink>
          </div>
          <p className="text-[12px] text-ink-muted">{copy.hero.microcopy}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-3 py-1 text-[12px] text-ink">
              <BookmarkIcon size={14} /> {formatCount(project.likes)} sauvegardes
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-3 py-1 text-[12px] text-ink">
              <ChatIcon size={14} /> {project.comments} commentaires
            </span>
          </div>
        </div>
      </aside>
    </section>
  )
}
