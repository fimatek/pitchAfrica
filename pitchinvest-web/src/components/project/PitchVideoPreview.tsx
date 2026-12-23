/**
 * Modale watch-page façon YouTube : lecteur fictif + actions + description + reco.
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { STATUS_META } from '../../content/mockProjects'
import { useAuth } from '../../context/AuthContext'
import { usePitches, useToggleWatchlist, useWatchlist, type PitchProject } from '../../lib/api'
import { isSupabaseConfigured } from '../../lib/env'
import { formatCount } from '../../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../../lib/posterGradients'

import { PitchButton } from '../PitchButton'
import { StreamPlayer, hasPlayableVideo } from './StreamPlayer'
import {
  BookmarkIcon,
  ChatIcon,
  CloseIcon,
  HeartIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  ShareIcon,
} from '../yt/Icon'

interface PitchVideoPreviewProps {
  project: PitchProject | null
  onClose: () => void
}

export function PitchVideoPreview({ project, onClose }: PitchVideoPreviewProps) {
  const navigate = useNavigate()
  const [liked, setLiked] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [likeBoost, setLikeBoost] = useState(0)
  const [commentBoost, setCommentBoost] = useState(0)
  const [draftComment, setDraftComment] = useState('')

  useEffect(() => {
    if (!project) return undefined
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [project, onClose])

  useEffect(() => {
    setLiked(false)
    setBookmarked(false)
    setLikeBoost(0)
    setCommentBoost(0)
    setDraftComment('')
  }, [project?.id])

  const { data: allPitches = [] } = usePitches()
  const related = useMemo<PitchProject[]>(() => {
    if (!project) return []
    return allPitches.filter((item) => item.id !== project.id).slice(0, 6)
  }, [allPitches, project])

  // Watchlist réelle (bouton « Sauvegarder ») quand Supabase est configuré.
  const { user } = useAuth()
  const { data: watchlist = [] } = useWatchlist(user?.id)
  const toggleWatchlistMutation = useToggleWatchlist(user?.id)
  const isSaved = isSupabaseConfigured
    ? watchlist.some((entry) => entry.pitchId === project?.id)
    : bookmarked

  const handleBookmark = () => {
    if (isSupabaseConfigured && user && project) {
      toggleWatchlistMutation.mutate({ pitchId: project.id })
      return
    }
    setBookmarked((b) => !b)
  }

  if (!project) return null

  const gradient = projectPosterGradient(project.id)
  const status = STATUS_META[project.status]
  const initials = avatarInitials(project.title)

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
      /* ignore cancellations */
    }
    try {
      await navigator.clipboard.writeText(url)
      window.alert('Lien du pitch copié dans le presse-papier.')
    } catch {
      window.prompt('Copie manuelle :', text)
    }
  }

  const submitComment = () => {
    if (!draftComment.trim()) return
    setCommentBoost((c) => c + 1)
    setDraftComment('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Lecteur · ${project.title}`}
    >
      <button
        type="button"
        aria-label="Fermer la prévisualisation"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <div className="relative flex h-full w-full max-h-[calc(100vh-1rem)] flex-col overflow-y-auto bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:max-w-6xl sm:rounded-2xl">
        {/* Bouton fermer (sticky) */}
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink shadow-md hover:bg-surface-strong"
        >
          <CloseIcon />
        </button>

        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[1fr,360px]">
          {/* Colonne principale — lecteur + actions + description + commentaires */}
          <div className="min-w-0 space-y-5">
            <div className="relative overflow-hidden rounded-xl bg-black">
              {hasPlayableVideo(project) ? (
                <StreamPlayer project={project} autoplay />
              ) : (
                <div className="aspect-video w-full" style={{ backgroundImage: gradient }}>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                    <button
                      type="button"
                      aria-label="Lecture simulée"
                      className="flex h-20 w-20 items-center justify-center rounded-full bg-white/85 text-ink shadow-lg transition hover:scale-105"
                    >
                      <PlayIcon size={32} />
                    </button>
                  </div>
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/80 px-2 py-1 text-[12px] font-medium text-white">
                    ≈ {project.pitchDurationMin} min · 720p
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-[20px] font-semibold leading-snug text-ink sm:text-[22px]">
                  {project.title}
                </h2>
                <Link
                  to={`/projet/${project.id}`}
                  onClick={onClose}
                  className="shrink-0 rounded-full bg-surface-strong px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-border"
                >
                  Voir la fiche complète →
                </Link>
              </div>
              <p className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
                <span>{formatCount(project.views)} vues</span>
                <span aria-hidden>·</span>
                <span>il y a 2 jours</span>
                <span aria-hidden>·</span>
                <span className="rounded-md bg-surface-strong px-2 py-0.5 font-medium text-ink">
                  {project.country}
                </span>
                <span className="rounded-md bg-brand-soft px-2 py-0.5 font-medium text-brand">
                  {project.sector}
                </span>
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-medium text-accent">
                  {status.badge}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[14px] font-bold text-white"
                >
                  {initials || 'PA'}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    Équipe {project.title.split('·')[0]?.trim() ?? project.title}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {project.equityOfferedPct}% parts proposées · {project.offersCount} offres reçues
                  </p>
                </div>
                <PitchButton variant="secondary" className="ml-2">
                  S’abonner
                </PitchButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={liked}
                  onClick={handleLike}
                  className={[
                    'flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium transition',
                    liked
                      ? 'bg-brand text-white hover:bg-brand-dark'
                      : 'bg-surface-strong text-ink hover:bg-border',
                  ].join(' ')}
                >
                  <HeartIcon size={18} filled={liked} />
                  {formatCount(project.likes + likeBoost)}
                </button>

                <a
                  href="#comments-input"
                  className="flex items-center gap-2 rounded-full bg-surface-strong px-3 py-2 text-[13px] font-medium text-ink hover:bg-border"
                >
                  <ChatIcon size={18} />
                  {formatCount(project.comments + commentBoost)}
                </a>

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-2 rounded-full bg-surface-strong px-3 py-2 text-[13px] font-medium text-ink hover:bg-border"
                >
                  <ShareIcon size={18} />
                  Partager
                </button>

                <button
                  type="button"
                  aria-pressed={isSaved}
                  onClick={handleBookmark}
                  className={[
                    'flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium transition',
                    isSaved
                      ? 'bg-accent text-white hover:bg-accent-dark'
                      : 'bg-surface-strong text-ink hover:bg-border',
                  ].join(' ')}
                >
                  <BookmarkIcon size={18} />
                  {isSaved ? 'Sauvegardé' : 'Sauvegarder'}
                </button>
              </div>
            </div>

            <div className="grid gap-2 rounded-2xl border border-border bg-surface-dim p-4 text-[14px] text-ink">
              <p className="font-medium">{project.synopsis}</p>
              <dl className="mt-2 grid gap-3 text-[13px] sm:grid-cols-3">
                <div>
                  <dt className="font-semibold text-ink-muted">Montant recherché</dt>
                  <dd className="text-ink">{project.amountLabel}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-muted">Parts proposées</dt>
                  <dd className="text-ink">{project.equityOfferedPct} %</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-muted">Session live</dt>
                  <dd className="text-ink">{project.liveSessionLabel}</dd>
                </div>
              </dl>
              <p className="mt-1 text-[12px] text-ink-muted">{status.hint}</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <PitchButton
                fullWidth
                onClick={() => {
                  onClose()
                  navigate(`/projet/${project.id}#offer`)
                }}
              >
                <MoneyIcon size={18} />
                Faire une offre
              </PitchButton>
              <PitchButton
                fullWidth
                variant="secondary"
                onClick={() => {
                  onClose()
                  navigate(`/live/${project.id}`)
                }}
              >
                <LiveIcon size={18} />
                Rejoindre le pitch live
              </PitchButton>
            </div>

            {/* Zone commentaires (mockée) */}
            <section id="comments-input" className="space-y-3 border-t border-border pt-4">
              <h3 className="text-[15px] font-semibold text-ink">
                {formatCount(project.comments + commentBoost)} commentaires
              </h3>
              <div className="flex gap-3">
                <span
                  aria-hidden
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white"
                >
                  JI
                </span>
                <div className="flex-1">
                  <textarea
                    value={draftComment}
                    onChange={(event) => setDraftComment(event.target.value)}
                    placeholder="Ajouter un commentaire public…"
                    rows={2}
                    className="w-full resize-y rounded-lg border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <PitchButton
                      variant="subtle"
                      onClick={() => setDraftComment('')}
                      disabled={!draftComment}
                    >
                      Annuler
                    </PitchButton>
                    <PitchButton onClick={submitComment} disabled={!draftComment.trim()}>
                      Commenter
                    </PitchButton>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Colonne droite — projets recommandés */}
          <aside className="space-y-3" aria-label="Pitchs recommandés">
            <h3 className="text-[15px] font-semibold text-ink">Pitchs recommandés</h3>
            <ul className="space-y-3">
              {related.map((item) => {
                const itemGradient = projectPosterGradient(item.id)
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        // Remplacement à la volée : on ferme et notifie une nouvelle ouverture
                        onClose()
                        setTimeout(() => {
                          // Forcer un événement custom pour que la page mère puisse réagir
                          window.dispatchEvent(
                            new CustomEvent('pitch:open-project', { detail: item.id }),
                          )
                        }, 80)
                      }}
                      className="flex w-full gap-3 rounded-lg p-1 text-left hover:bg-surface-strong"
                    >
                      <span
                        className="relative h-[68px] w-[120px] shrink-0 overflow-hidden rounded-md bg-cover bg-center"
                        style={
                          item.thumbnailUrl
                            ? { backgroundImage: `url(${item.thumbnailUrl})` }
                            : { backgroundImage: itemGradient }
                        }
                      >
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-medium text-white">
                          {item.pitchDurationMin}:00
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium leading-snug text-ink pa-clamp-2">
                          {item.title}
                        </span>
                        <span className="block text-[12px] text-ink-muted">
                          {item.country} · {item.sector}
                        </span>
                        <span className="block text-[12px] text-ink-muted">
                          {formatCount(item.views)} vues · {item.offersCount} offres
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  )
}
