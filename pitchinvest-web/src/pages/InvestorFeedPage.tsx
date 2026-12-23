/**
 * Feed investisseur · grille vidéos style YouTube avec chips + sidebar.
 * Données servies par la couche API (Supabase si configuré, sinon mock).
 */

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { PitchButton } from '../components/PitchButton'
import { PitchVideoPreview } from '../components/project/PitchVideoPreview'
import { AppShell } from '../components/yt/AppShell'
import { FilterChips } from '../components/yt/FilterChips'
import { VideoCard } from '../components/yt/VideoCard'
import {
  AMOUNT_BUCKETS_META,
  COUNTRY_FILTERS,
  SECTOR_FILTERS,
  type AmountBucketId,
  type ProjectStatusMock,
} from '../content/mockProjects'
import type { LandingLang } from '../content/landingCopy'
import { useAuth } from '../context/AuthContext'
import { usePitches, useWatchlist, type PitchProject } from '../lib/api'
import { isSupabaseConfigured } from '../lib/env'

const SECTOR_CHIPS = SECTOR_FILTERS.map((label) => ({
  id: label,
  label: label === 'Tous' ? 'Tout' : label,
}))

const STATUS_OPTIONS: Array<{ id: 'all' | ProjectStatusMock; label: string }> = [
  { id: 'all', label: 'Tous statuts' },
  { id: 'recherche', label: 'En recherche' },
  { id: 'deal_encours', label: 'Deal en discussion' },
  { id: 'finance', label: 'Déjà financé (partiel)' },
]

export function InvestorFeedPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [lang, setLang] = useState<LandingLang>('fr')
  const { data: pitches = [], isLoading } = usePitches()
  const { user } = useAuth()
  const { data: watchlist = [] } = useWatchlist(user?.id)
  const savedOnly = searchParams.get('saved') === 'true'

  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [sector, setSector] = useState<(typeof SECTOR_FILTERS)[number]>(
    (searchParams.get('sector') as (typeof SECTOR_FILTERS)[number]) || 'Tous',
  )
  const [country, setCountry] = useState<(typeof COUNTRY_FILTERS)[number]>('Tous pays')
  const [amountBucket, setAmountBucket] = useState<AmountBucketId>('all')
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]['id']>(
    (searchParams.get('status') as (typeof STATUS_OPTIONS)[number]['id']) || 'all',
  )
  const [prioritizeMatches, setPrioritizeMatches] = useState(true)
  const [highlighted, setHighlighted] = useState<PitchProject | null>(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  // Réagir aux changements d’URL provenant de la sidebar
  useEffect(() => {
    const urlSector = searchParams.get('sector')
    const urlStatus = searchParams.get('status') as (typeof STATUS_OPTIONS)[number]['id'] | null
    const urlQuery = searchParams.get('q')

    if (urlSector && SECTOR_FILTERS.includes(urlSector as (typeof SECTOR_FILTERS)[number])) {
      setSector(urlSector as (typeof SECTOR_FILTERS)[number])
    }
    if (urlStatus && STATUS_OPTIONS.find((option) => option.id === urlStatus)) {
      setStatus(urlStatus)
    }
    if (urlQuery !== null) setQuery(urlQuery)
  }, [searchParams])

  // Permet à la modale de switcher de vidéo via custom event
  useEffect(() => {
    const handler = (event: Event) => {
      const id = (event as CustomEvent<string>).detail
      const next = pitches.find((project) => project.id === id)
      if (next) setHighlighted(next)
    }
    window.addEventListener('pitch:open-project', handler)
    return () => window.removeEventListener('pitch:open-project', handler)
  }, [pitches])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const bucketPredicate =
      AMOUNT_BUCKETS_META.find((meta) => meta.id === amountBucket)?.match ?? (() => true)

    const base = pitches.filter((project) => {
      const matchesText =
        !normalized ||
        project.title.toLowerCase().includes(normalized) ||
        project.synopsis.toLowerCase().includes(normalized) ||
        project.country.toLowerCase().includes(normalized) ||
        project.sector.toLowerCase().includes(normalized)
      const matchesSector = sector === 'Tous' || project.sector === sector
      const matchesCountry = country === 'Tous pays' || project.country === country
      const matchesAmount = bucketPredicate(project.amountUsdEquivalent)
      const matchesStatus = status === 'all' || project.status === status
      const matchesSaved =
        !savedOnly ||
        (isSupabaseConfigured && watchlist.some((entry) => entry.pitchId === project.id))
      return (
        matchesText &&
        matchesSector &&
        matchesCountry &&
        matchesAmount &&
        matchesStatus &&
        matchesSaved
      )
    })

    return [...base].sort((a, b) => {
      if (prioritizeMatches && a.tailorFit !== b.tailorFit) {
        return a.tailorFit ? -1 : 1
      }
      return b.views - a.views
    })
  }, [amountBucket, country, pitches, prioritizeMatches, query, savedOnly, sector, status, watchlist])

  const resetFilters = () => {
    setSector('Tous')
    setCountry('Tous pays')
    setAmountBucket('all')
    setStatus('all')
    setQuery('')
    setSearchParams({})
  }

  return (
    <AppShell
      lang={lang}
      onChangeLang={setLang}
      searchValue={query}
      onSearchChange={(next) => setQuery(next)}
      onSearchSubmit={(next) => {
        const params = new URLSearchParams(searchParams)
        if (next) params.set('q', next)
        else params.delete('q')
        setSearchParams(params)
      }}
    >
      <div className="mx-auto w-full max-w-[1400px] px-3 pb-12 sm:px-6">
        {/* Chips secteur (sticky sous TopBar) */}
        <div className="sticky top-[60px] z-20 -mx-3 border-b border-border bg-surface/95 px-3 py-2 backdrop-blur sm:-mx-6 sm:px-6 md:top-14">
          <FilterChips
            ariaLabel="Filtres par secteur"
            items={SECTOR_CHIPS}
            value={sector}
            onChange={(next) => setSector(next as (typeof SECTOR_FILTERS)[number])}
          />
        </div>

        {/* Bandeau filtres avancés (pliable, lisible mobile) */}
        <section className="mt-4">
          <button
            type="button"
            onClick={() => setAdvancedOpen((open) => !open)}
            aria-expanded={advancedOpen}
            className="flex items-center gap-2 text-[13px] font-medium text-ink hover:text-brand"
          >
            <span className="rounded-full bg-surface-strong px-3 py-1.5">
              {advancedOpen ? 'Masquer' : 'Plus de filtres'}
            </span>
            <span className="text-ink-muted">
              · {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
            </span>
          </button>

          {advancedOpen && (
            <div className="mt-3 grid gap-3 rounded-2xl border border-border bg-surface-dim p-4 md:grid-cols-4">
              <label className="flex flex-col gap-1 text-[13px] text-ink">
                <span className="font-medium text-ink-muted">Pays</span>
                <select
                  className="rounded-lg border border-border bg-white px-3 py-2 focus:border-accent focus:outline-none"
                  value={country}
                  onChange={(event) =>
                    setCountry(event.target.value as (typeof COUNTRY_FILTERS)[number])
                  }
                >
                  {COUNTRY_FILTERS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[13px] text-ink">
                <span className="font-medium text-ink-muted">Enveloppe (équiv. USD)</span>
                <select
                  className="rounded-lg border border-border bg-white px-3 py-2 focus:border-accent focus:outline-none"
                  value={amountBucket}
                  onChange={(event) => setAmountBucket(event.target.value as AmountBucketId)}
                >
                  {AMOUNT_BUCKETS_META.map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[13px] text-ink">
                <span className="font-medium text-ink-muted">Statut du deal</span>
                <select
                  className="rounded-lg border border-border bg-white px-3 py-2 focus:border-accent focus:outline-none"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as (typeof STATUS_OPTIONS)[number]['id'])
                  }
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 self-end rounded-lg bg-white px-3 py-2 text-[13px] text-ink">
                <input
                  type="checkbox"
                  checked={prioritizeMatches}
                  onChange={(event) => setPrioritizeMatches(event.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                Trier d’abord « Pour vous »
              </label>
            </div>
          )}
        </section>

        {/* Grille feed */}
        <section aria-live="polite" className="mt-6">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="animate-pulse space-y-3">
                  <div className="aspect-video w-full rounded-xl bg-surface-strong" />
                  <div className="h-4 w-3/4 rounded bg-surface-strong" />
                  <div className="h-3 w-1/2 rounded bg-surface-strong" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface-dim p-10 text-center">
              <p className="text-[18px] font-semibold text-ink">Aucun pitch ne correspond.</p>
              <p className="mt-2 text-[14px] text-ink-muted">
                Essayez un autre secteur, élargissez l’enveloppe ou remettez « Tout » en sélection.
              </p>
              <PitchButton className="mt-5" variant="subtle" onClick={resetFilters}>
                Réinitialiser les filtres
              </PitchButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((project) => (
                <VideoCard
                  key={project.id}
                  project={project}
                  onOpen={() => setHighlighted(project)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <PitchVideoPreview project={highlighted} onClose={() => setHighlighted(null)} />
    </AppShell>
  )
}
