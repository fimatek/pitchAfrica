/**
 * Page projet détaillée — route `/projet/:id`.
 *
 * Structure (desktop) :
 *  ┌────────────────────────────────────────┬─────────────────────┐
 *  │ Player + titre + actions + funding     │ Faire une offre     │
 *  │ Équipe / financials / description       │ Offres reçues       │
 *  │                                         │ Pitchs recommandés  │
 *  └────────────────────────────────────────┴─────────────────────┘
 */

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { PitchButton } from '../components/PitchButton'
import { PitchLink } from '../components/PitchLink'
import { AppShell } from '../components/yt/AppShell'
import {
  BookmarkIcon,
  ChatIcon,
  HeartIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  ShareIcon,
} from '../components/yt/Icon'
import { VideoCard } from '../components/yt/VideoCard'
import { PitchVideoPreview } from '../components/project/PitchVideoPreview'
import { StreamPlayer, hasPlayableVideo } from '../components/project/StreamPlayer'
import { STATUS_META } from '../content/mockProjects'
import {
  OFFER_STATUS_META,
  type OfferStatus,
  type ProjectOffer,
} from '../content/projectDetails'
import type { LandingLang } from '../content/landingCopy'
import { useAuth } from '../context/AuthContext'
import {
  useCreateOffer,
  usePitch,
  usePitchDetail,
  usePitchOffers,
  usePitches,
  useRespondToOffer,
  useToggleWatchlist,
  useWatchlist,
  type PitchProject,
} from '../lib/api'
import { incrementPitchViews } from '../lib/api/pitches'
import { isSupabaseConfigured } from '../lib/env'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'

interface OfferDraft {
  amount: string
  equity: string
  message: string
  boardSeat: boolean
  royalties: boolean
  reimburse: boolean
}

const EMPTY_DRAFT: OfferDraft = {
  amount: '',
  equity: '',
  message: '',
  boardSeat: false,
  royalties: false,
  reimburse: false,
}

const STATUS_TABS: Array<{ id: 'all' | OfferStatus; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'pending', label: 'En attente' },
  { id: 'countered', label: 'Contre-proposées' },
  { id: 'accepted', label: 'Acceptées' },
  { id: 'declined', label: 'Refusées' },
]

export function ProjectDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams<{ id: string }>()
  const projectId = params.id ?? ''

  const [lang, setLang] = useState<LandingLang>('fr')
  const [liked, setLiked] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [likeBoost, setLikeBoost] = useState(0)
  const [openPreview, setOpenPreview] = useState<PitchProject | null>(null)
  const [offerTab, setOfferTab] = useState<(typeof STATUS_TABS)[number]['id']>('all')
  const [draft, setDraft] = useState<OfferDraft>(EMPTY_DRAFT)

  const { user, profile } = useAuth()
  const { data: watchlist = [] } = useWatchlist(user?.id)
  const toggleWatchlistMutation = useToggleWatchlist(user?.id)
  const { data: allPitches = [] } = usePitches()
  const { data: project = null, isLoading: projectLoading } = usePitch(projectId)
  const { data: detail = null } = usePitchDetail(project)
  const { data: remoteOffers = [] } = usePitchOffers(projectId)
  const createOfferMutation = useCreateOffer()
  const respondMutation = useRespondToOffer(projectId)

  // ESC = retour rapide vers le feed (utile en mode maquette).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !openPreview) navigate('/feed')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, openPreview])

  // Si la navigation porte un hash (#offer / #comments…), on scrolle proprement.
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0 })
      return
    }
    const target = document.getElementById(location.hash.slice(1))
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash, location.pathname])

  useEffect(() => {
    if (!projectId || !isSupabaseConfigured) return
    void incrementPitchViews(projectId)
  }, [projectId])

  // Offres affichées : en mode réel = table `offers` (RLS), en mode mock =
  // celles de la fiche + les offres ajoutées localement via le formulaire.
  const [offers, setOffers] = useState<ProjectOffer[]>(() => detail?.offers ?? [])
  useEffect(() => {
    if (isSupabaseConfigured) {
      setOffers(remoteOffers)
    } else {
      setOffers(detail?.offers ?? [])
    }
  }, [detail, remoteOffers])

  // Chargement (mode réel)
  if (projectLoading) {
    return (
      <AppShell lang={lang} onChangeLang={setLang}>
        <div className="mx-auto w-full max-w-[1400px] px-3 pb-16 sm:px-6">
          <div className="mt-6 animate-pulse space-y-4">
            <div className="aspect-video w-full rounded-2xl bg-surface-strong" />
            <div className="h-6 w-2/3 rounded bg-surface-strong" />
            <div className="h-4 w-1/3 rounded bg-surface-strong" />
          </div>
        </div>
      </AppShell>
    )
  }

  // Cas projet introuvable
  if (!project || !detail) {
    return (
      <AppShell lang={lang} onChangeLang={setLang}>
        <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
          <h1 className="text-[24px] font-bold text-accent">Ce pitch est introuvable</h1>
          <p className="mt-3 text-[14px] text-ink-muted">
            Le lien est peut-être expiré, ou le projet a été retiré (cette démo est figée sur 11
            projets fictifs).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <PitchLink to="/" variant="ghost">
              Revenir à l’accueil
            </PitchLink>
            <PitchLink to="/feed" variant="secondary">
              Explorer le feed
            </PitchLink>
          </div>
        </div>
      </AppShell>
    )
  }

  const gradient = projectPosterGradient(project.id)
  const statusMeta = STATUS_META[project.status]
  const initials = avatarInitials(project.title)

  const visibleOffers = offers.filter((offer) => offerTab === 'all' || offer.status === offerTab)
  const recommended = allPitches.filter((p) => p.id !== project.id).slice(0, 5)

  const handleLike = () => {
    setLiked((prev) => {
      setLikeBoost((boost) => boost + (prev ? -1 : 1))
      return !prev
    })
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/projet/${project.id}`
    const text = `${project.title} · ${project.country} · PitchInvest`
    try {
      if (navigator.share) {
        await navigator.share({ title: project.title, text, url })
        return
      }
    } catch {
      /* ignore */
    }
    try {
      await navigator.clipboard.writeText(url)
      window.alert('Lien du pitch copié dans le presse-papier.')
    } catch {
      window.prompt('Copie manuelle :', text)
    }
  }

  const submitOffer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amountNumber = Number(draft.amount.replace(/[^\d.]/g, ''))
    const equityNumber = Number(draft.equity.replace(',', '.'))
    if (!amountNumber || !equityNumber) {
      window.alert('Merci d’indiquer un montant et un pourcentage de parts.')
      return
    }

    const conditions: string[] = []
    if (draft.boardSeat) conditions.push('Siège observateur au board')
    if (draft.royalties) conditions.push('Royalties trimestrielles')
    if (draft.reimburse) conditions.push('Clause de remboursement post-jalons')
    if (draft.message.trim()) conditions.push(draft.message.trim())

    const amountLabel = `${amountNumber.toLocaleString('fr-FR')} ${project.currencyLabel}`
    const finalConditions =
      conditions.length > 0 ? conditions : ['Sans conditions particulières']

    // Mode réel : insertion dans `offers` (nécessite d'être connecté).
    if (isSupabaseConfigured) {
      if (!user) {
        window.alert('Connectez-vous (inscription OTP) pour faire une offre.')
        navigate('/inscription')
        return
      }
      createOfferMutation.mutate(
        {
          pitchId: project.id,
          investorId: user.id,
          investorName: profile?.full_name ?? user.phone ?? 'Investisseur PitchInvest',
          investorRole: profile?.role === 'investisseur' ? 'Investisseur' : '',
          investorCountry: profile?.country ?? '',
          amountLabel,
          amountUsdEquivalent: amountNumber,
          equityRequestedPct: equityNumber,
          conditions: finalConditions,
        },
        {
          onSuccess: () => {
            setDraft(EMPTY_DRAFT)
            setOfferTab('all')
          },
          onError: (error) => {
            window.alert(`Envoi impossible : ${error.message}`)
          },
        },
      )
      return
    }

    // Mode maquette : offre locale uniquement.
    const newOffer: ProjectOffer = {
      id: `off-local-${Date.now()}`,
      investorName: 'Vous (maquette)',
      investorRole: 'Aperçu investisseur',
      investorCountry: 'PitchInvest',
      amountLabel,
      amountUsdEquivalent: amountNumber,
      equityRequestedPct: equityNumber,
      conditions: finalConditions,
      status: 'pending',
      submittedAgoLabel: 'à l’instant',
      reputation: 5,
    }

    setOffers((prev) => [newOffer, ...prev])
    setDraft(EMPTY_DRAFT)
    setOfferTab('all')
    window.alert(
      'Offre envoyée (côté UI seulement). Dans le produit final : notification SMS au porteur + entrée escrow.',
    )
  }

  const updateOfferStatus = (id: string, next: OfferStatus) => {
    setOffers((prev) => prev.map((offer) => (offer.id === id ? { ...offer, status: next } : offer)))
    if (isSupabaseConfigured) {
      respondMutation.mutate({ offerId: id, status: next })
    }
  }

  return (
    <AppShell lang={lang} onChangeLang={setLang}>
      <div className="mx-auto w-full max-w-[1400px] px-3 pb-16 sm:px-6">
        {/* Fil d’Ariane */}
        <nav aria-label="Fil d’ariane" className="flex flex-wrap items-center gap-1 pt-4 text-[12px] text-ink-muted">
          <Link to="/" className="hover:text-brand">Accueil</Link>
          <span aria-hidden>›</span>
          <Link to="/feed" className="hover:text-brand">Feed projet</Link>
          <span aria-hidden>›</span>
          <span className="font-medium text-ink">{project.title}</span>
        </nav>

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,2fr),minmax(0,1fr)]">
          {/* ====== Colonne principale ====== */}
          <article className="min-w-0 space-y-6">
            {/* Lecteur principal */}
            <div className="overflow-hidden rounded-2xl bg-black">
              {hasPlayableVideo(project) ? (
                <StreamPlayer project={project} />
              ) : (
                <div
                  className="relative aspect-video w-full"
                  style={{ backgroundImage: gradient }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setOpenPreview(project)}
                      aria-label="Ouvrir le lecteur plein écran"
                      className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition hover:scale-105"
                    >
                      <PlayIcon size={32} />
                    </button>
                  </div>
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    <span className="h-2 w-2 rounded-full bg-brand" /> Pitch projet
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/85 px-2 py-1 text-[12px] font-medium text-white">
                    ≈ {project.pitchDurationMin} min · 720p
                  </span>
                </div>
              )}
            </div>

            {/* Titre + meta */}
            <div className="space-y-2">
              <h1 className="text-[22px] font-bold leading-snug text-ink sm:text-[26px]">
                {project.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
                <span>{formatCount(project.views)} vues</span>
                <span aria-hidden>·</span>
                <span>publié il y a 2 jours</span>
                <span className="rounded-md bg-surface-strong px-2 py-0.5 font-medium text-ink">
                  {project.country}
                </span>
                <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">
                  {project.sector}
                </span>
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-medium text-accent">
                  {statusMeta.badge}
                </span>
                {detail.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-surface-strong px-2 py-0.5 text-[12px] font-medium text-ink-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Barre d’actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={liked}
                onClick={handleLike}
                className={[
                  'inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium transition',
                  liked
                    ? 'bg-brand text-white hover:bg-brand-dark'
                    : 'bg-surface-strong text-ink hover:bg-border',
                ].join(' ')}
              >
                <HeartIcon size={18} filled={liked} />
                {formatCount(project.likes + likeBoost)}
              </button>

              <a
                href="#comments"
                className="inline-flex items-center gap-2 rounded-full bg-surface-strong px-3 py-2 text-[13px] font-medium text-ink hover:bg-border"
              >
                <ChatIcon size={18} />
                {formatCount(project.comments)}
              </a>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-full bg-surface-strong px-3 py-2 text-[13px] font-medium text-ink hover:bg-border"
              >
                <ShareIcon size={18} />
                Partager
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isSupabaseConfigured) {
                    if (!user) {
                      navigate('/inscription?role=investisseur')
                      return
                    }
                    toggleWatchlistMutation.mutate({ pitchId: project.id })
                    return
                  }
                  setBookmarked((b) => !b)
                }}
                className={[
                  'inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium transition',
                  (isSupabaseConfigured
                    ? watchlist.some((entry) => entry.pitchId === project.id)
                    : bookmarked)
                    ? 'bg-accent text-white hover:bg-accent-dark'
                    : 'bg-surface-strong text-ink hover:bg-border',
                ].join(' ')}
              >
                <BookmarkIcon size={18} />
                {(isSupabaseConfigured
                  ? watchlist.some((entry) => entry.pitchId === project.id)
                  : bookmarked)
                  ? 'Sauvegardé'
                  : 'Sauvegarder'}
              </button>
            </div>

            {/* Banner financement + CTA pitch live */}
            <section className="rounded-2xl border border-border bg-surface-dim p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Avancement public
                  </p>
                  <p className="text-[14px] font-medium text-ink">
                    Financé à {detail.fundedPercentage}% · {detail.campaignWindow}
                  </p>
                </div>
                <PitchButton
                  variant="secondary"
                  onClick={() => navigate(`/live/${project.id}`)}
                >
                  <LiveIcon size={18} />
                  Rejoindre le pitch live
                </PitchButton>
              </div>
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-strong"
                role="progressbar"
                aria-valuenow={detail.fundedPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${detail.fundedPercentage}%` }}
                />
              </div>
              <p className="mt-2 text-[12px] text-ink-muted">
                {detail.nextLiveLabel} · vous serez notifié(e) 30 min avant.
              </p>
            </section>

            {/* À propos */}
            <section className="rounded-2xl border border-border bg-white p-5">
              <header className="mb-3 flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white"
                >
                  {initials || 'PA'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink">
                    Équipe {project.title.split('·')[0]?.trim() ?? project.title}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {project.country} · {project.sector}
                  </p>
                </div>
                <PitchButton variant="secondary">S’abonner</PitchButton>
              </header>
              <h2 className="text-[16px] font-semibold text-ink">À propos du projet</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink">{detail.longDescription}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {detail.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 rounded-lg bg-surface-dim px-3 py-2 text-[13px] text-ink"
                  >
                    <span aria-hidden className="mt-0.5 text-brand">●</span>
                    {highlight}
                  </li>
                ))}
              </ul>
            </section>

            {/* Équipe */}
            <section className="rounded-2xl border border-border bg-white p-5">
              <h2 className="text-[16px] font-semibold text-ink">Équipe</h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Les profils ci-dessous seront vérifiés par KYC light (selfie + pièce) lors du
                lancement réel.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {detail.team.map((member) => {
                  const memberInitials = member.initials ?? avatarInitials(member.name)
                  return (
                    <article
                      key={member.name}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-surface-dim p-4"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white"
                        >
                          {memberInitials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-ink">{member.name}</p>
                          <p className="text-[12px] text-ink-muted">
                            {member.role} · {member.country}
                          </p>
                        </div>
                      </div>
                      <p className="text-[13px] leading-relaxed text-ink-muted">{member.bio}</p>
                    </article>
                  )
                })}
              </div>
            </section>

            {/* Financials clés */}
            <section className="rounded-2xl border border-border bg-white p-5">
              <h2 className="text-[16px] font-semibold text-ink">Financials clés</h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Chiffres déclaratifs côté porteur — vérifiables ensuite dans la data room signée.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {detail.financials.map((kpi) => (
                  <article
                    key={kpi.label}
                    className="rounded-xl border border-border bg-surface-dim p-4"
                  >
                    <p className="text-[12px] font-medium uppercase tracking-wider text-ink-muted">
                      {kpi.label}
                    </p>
                    <p className="mt-1 flex items-baseline gap-1 text-[20px] font-bold text-accent">
                      {kpi.value}
                      {kpi.trend === 'up' && (
                        <span aria-label="en hausse" className="text-[12px] text-brand">▲</span>
                      )}
                      {kpi.trend === 'down' && (
                        <span aria-label="en baisse" className="text-[12px] text-red-500">▼</span>
                      )}
                    </p>
                    {kpi.hint && <p className="mt-1 text-[12px] text-ink-muted">{kpi.hint}</p>}
                  </article>
                ))}
              </div>
            </section>

            {/* Commentaires (placeholder cohérent avec la modale) */}
            <section
              id="comments"
              className="rounded-2xl border border-border bg-white p-5 text-[14px] text-ink"
            >
              <h2 className="text-[16px] font-semibold text-ink">
                {formatCount(project.comments)} commentaires
              </h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Les commentaires investisseurs et public seront modérés (anti-spam, hors propos
                discriminatoires).
              </p>
              <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-dim p-4 text-[13px] text-ink-muted">
                Ouvrez le lecteur (bouton play) pour poster un commentaire en mode watch : la zone
                est branchée dans la modale et synchronisée avec ce compteur lors du backend final.
              </div>
            </section>
          </article>

          {/* ====== Colonne droite ====== */}
          <aside className="space-y-5">
            {/* Faire une offre */}
            <section id="offer" className="scroll-mt-24 rounded-2xl border border-border bg-white p-5">
              <header className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
                  <MoneyIcon size={18} />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-ink">Faire une offre</p>
                  <p className="text-[12px] text-ink-muted">
                    Pas de jargon. Vous proposez · le porteur décide.
                  </p>
                </div>
              </header>

              <form className="mt-4 space-y-3" onSubmit={submitOffer}>
                <label className="block text-[13px]">
                  <span className="font-medium text-ink-muted">
                    Montant ({project.currencyLabel})
                  </span>
                  <input
                    inputMode="decimal"
                    value={draft.amount}
                    onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
                    placeholder="Ex : 10 000 000"
                    className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] text-ink focus:border-accent focus:outline-none"
                  />
                </label>

                <label className="block text-[13px]">
                  <span className="font-medium text-ink-muted">% parts demandées</span>
                  <input
                    inputMode="decimal"
                    value={draft.equity}
                    onChange={(event) => setDraft({ ...draft, equity: event.target.value })}
                    placeholder="Ex : 7"
                    className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] text-ink focus:border-accent focus:outline-none"
                  />
                </label>

                <fieldset className="space-y-2 rounded-lg bg-surface-dim p-3 text-[13px] text-ink">
                  <legend className="px-1 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Conditions
                  </legend>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.boardSeat}
                      onChange={(event) =>
                        setDraft({ ...draft, boardSeat: event.target.checked })
                      }
                      className="h-4 w-4 accent-brand"
                    />
                    Siège observateur au board
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.royalties}
                      onChange={(event) =>
                        setDraft({ ...draft, royalties: event.target.checked })
                      }
                      className="h-4 w-4 accent-brand"
                    />
                    Royalties trimestrielles
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.reimburse}
                      onChange={(event) =>
                        setDraft({ ...draft, reimburse: event.target.checked })
                      }
                      className="h-4 w-4 accent-brand"
                    />
                    Remboursement si jalons non tenus
                  </label>
                </fieldset>

                <label className="block text-[13px]">
                  <span className="font-medium text-ink-muted">Message au porteur (optionnel)</span>
                  <textarea
                    value={draft.message}
                    onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                    placeholder="Pourquoi votre offre · ce que vous apportez au-delà du chèque…"
                    rows={3}
                    className="mt-1 w-full resize-y rounded-lg border border-border bg-white px-3 py-2 text-[14px] text-ink focus:border-accent focus:outline-none"
                  />
                </label>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <PitchButton type="submit" fullWidth>
                    Envoyer l’offre
                  </PitchButton>
                  <PitchButton
                    type="button"
                    variant="ghost"
                    fullWidth
                    onClick={() => setDraft(EMPTY_DRAFT)}
                  >
                    Vider
                  </PitchButton>
                </div>
                <p className="text-[11px] text-ink-muted">
                  Aperçu UI : l’offre apparaît immédiatement dans le panel ci-dessous. Aucun
                  paiement réel n’est déclenché dans ce prototype.
                </p>
              </form>
            </section>

            {/* Offres reçues */}
            <section className="rounded-2xl border border-border bg-white p-5">
              <header className="flex items-center justify-between gap-3">
                <p className="text-[14px] font-semibold text-ink">
                  Offres reçues · {offers.length}
                </p>
                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[12px] font-medium text-brand">
                  Syndication possible
                </span>
              </header>

              <div className="pa-scroll-x mt-3 flex gap-2 overflow-x-auto">
                {STATUS_TABS.map((tab) => {
                  const count =
                    tab.id === 'all'
                      ? offers.length
                      : offers.filter((offer) => offer.status === tab.id).length
                  const isActive = tab.id === offerTab
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOfferTab(tab.id)}
                      className={[
                        'whitespace-nowrap rounded-lg px-3 py-1.5 text-[12px] font-medium transition',
                        isActive
                          ? 'bg-ink text-white'
                          : 'bg-surface-strong text-ink hover:bg-border',
                      ].join(' ')}
                    >
                      {tab.label} · {count}
                    </button>
                  )
                })}
              </div>

              <ul className="mt-3 space-y-3">
                {visibleOffers.length === 0 ? (
                  <li className="rounded-lg border border-dashed border-border bg-surface-dim p-4 text-center text-[13px] text-ink-muted">
                    Aucune offre dans cette catégorie pour l’instant.
                  </li>
                ) : (
                  visibleOffers.map((offer) => (
                    <OfferRow
                      key={offer.id}
                      offer={offer}
                      projectId={project.id}
                      onUpdate={(next) => updateOfferStatus(offer.id, next)}
                    />
                  ))
                )}
              </ul>
            </section>

            {/* Recommandés */}
            <section className="space-y-3">
              <p className="text-[14px] font-semibold text-ink">Pitchs recommandés</p>
              <div className="space-y-4">
                {recommended.map((item) => (
                  <VideoCard
                    key={item.id}
                    project={item}
                    onOpen={() => setOpenPreview(item)}
                    density="compact"
                  />
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>

      <PitchVideoPreview project={openPreview} onClose={() => setOpenPreview(null)} />
    </AppShell>
  )
}

/* ──────────────────────────────────────────────────────────────────────────
   Ligne d’offre — porteur peut accepter, contre-proposer ou refuser.
   ────────────────────────────────────────────────────────────────────────── */

interface OfferRowProps {
  offer: ProjectOffer
  projectId: string
  onUpdate: (next: OfferStatus) => void
}

const TONE_CLASSES: Record<
  ReturnType<typeof toneFor>['tone'],
  string
> = {
  pending: 'bg-surface-strong text-ink',
  positive: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-brand-soft text-brand',
  negative: 'bg-red-50 text-red-600',
}

function toneFor(status: OfferStatus) {
  return OFFER_STATUS_META[status]
}

function OfferRow({ offer, projectId, onUpdate }: OfferRowProps) {
  const meta = OFFER_STATUS_META[offer.status]
  const initials = avatarInitials(offer.investorName)
  const escrowUrl = `/paiement/${projectId}?amount=${offer.amountUsdEquivalent}&equity=${offer.equityRequestedPct}`
  return (
    <li className="rounded-xl border border-border bg-surface-dim p-3">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white"
        >
          {initials || 'IN'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-semibold text-ink">{offer.investorName}</p>
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${TONE_CLASSES[meta.tone]}`}>
              {meta.label}
            </span>
          </div>
          <p className="text-[12px] text-ink-muted">
            {offer.investorRole} · {offer.investorCountry} · {offer.submittedAgoLabel}
          </p>
          <p className="mt-1 text-[14px] font-medium text-ink">
            {offer.amountLabel} pour {offer.equityRequestedPct} %
          </p>
          {offer.conditions.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-[12px] text-ink-muted">
              {offer.conditions.map((condition) => (
                <li key={condition}>· {condition}</li>
              ))}
            </ul>
          )}
          {offer.status === 'pending' && (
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
          )}
          {offer.status === 'accepted' && (
            <div className="mt-2 flex flex-wrap gap-2">
              <PitchLink
                to={escrowUrl}
                variant="primary"
                className="text-[12px]"
              >
                Procéder à l’escrow
              </PitchLink>
              <PitchLink
                to={escrowUrl}
                variant="ghost"
                className="text-[12px]"
              >
                Voir le contrat
              </PitchLink>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}
