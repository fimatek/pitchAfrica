/**
 * Carte vidéo style YouTube : thumbnail 16/9 + ligne titre/chaîne/méta.
 * Au survol, lecture muette du clip de prévisualisation (previewUrl).
 * Le clic ouvre la modale de prévisualisation (PitchVideoPreview).
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import type { PitchProjectMock } from '../../content/mockProjects'
import { STATUS_META } from '../../content/mockProjects'
import { formatCount } from '../../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../../lib/posterGradients'

import { PlayIcon } from './Icon'

interface VideoCardProps {
  project: PitchProjectMock
  onOpen: () => void
  /** Variante denser pour le rail de tendances. */
  density?: 'default' | 'compact'
}

function formatDuration(minutes: number) {
  const total = Math.max(45, minutes * 60)
  const m = Math.floor(total / 60)
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

const STATUS_DOT: Record<PitchProjectMock['status'], string> = {
  recherche: 'bg-emerald-500',
  deal_encours: 'bg-brand',
  finance: 'bg-accent',
}

export function VideoCard({ project, onOpen, density = 'default' }: VideoCardProps) {
  const gradient = useMemo(() => projectPosterGradient(project.id), [project.id])
  const statusMeta = STATUS_META[project.status]
  const initials = avatarInitials(project.title)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const hoverTimer = useRef<number | null>(null)
  const [previewing, setPreviewing] = useState(false)

  const isCompact = density === 'compact'
  const thumbnailUrl = project.thumbnailUrl
  const previewUrl = project.previewUrl

  useEffect(() => {
    return () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
    }
  }, [])

  const startPreview = () => {
    if (!previewUrl) return
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => {
      setPreviewing(true)
      const node = videoRef.current
      if (!node) return
      node.currentTime = 0
      void node.play().catch(() => {
        /* autoplay bloqué : on garde la miniature */
      })
    }, 280)
  }

  const stopPreview = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
    hoverTimer.current = null
    const node = videoRef.current
    if (node) {
      node.pause()
      node.currentTime = 0
    }
    setPreviewing(false)
  }

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={onOpen}
        onMouseEnter={startPreview}
        onMouseLeave={stopPreview}
        onFocus={startPreview}
        onBlur={stopPreview}
        aria-label={`Ouvrir le pitch « ${project.title} »`}
        className="relative block w-full overflow-hidden rounded-xl bg-surface-invert outline-none ring-accent transition focus-visible:ring-2"
      >
        <div
          className="relative aspect-video w-full bg-cover bg-center"
          style={thumbnailUrl ? undefined : { backgroundImage: gradient }}
        >
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {previewUrl && (
            <video
              ref={videoRef}
              src={previewUrl}
              muted
              loop
              playsInline
              preload="metadata"
              poster={thumbnailUrl ?? undefined}
              className={[
                'absolute inset-0 h-full w-full object-cover transition-opacity duration-200',
                previewing ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
            />
          )}

          {/* Voile sombre subtil pour lisibilité titre overlay éventuel */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/15" />

          {/* Badge live / status (top-left) */}
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            <span className={`inline-block h-2 w-2 rounded-full ${STATUS_DOT[project.status]}`} aria-hidden />
            {statusMeta.badge}
          </div>

          {/* Recommandation perso (top-right) */}
          {project.tailorFit && (
            <span className="absolute right-2 top-2 rounded-md bg-brand px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Pour vous
            </span>
          )}

          {/* Pastille play centrée au hover — masquée pendant la preview vidéo */}
          <span
            className={[
              'absolute inset-0 flex items-center justify-center transition',
              previewing ? 'opacity-0' : 'opacity-0 group-hover:opacity-100',
            ].join(' ')}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white">
              <PlayIcon size={26} />
            </span>
          </span>

          {/* Durée (bottom-right) */}
          <span className="absolute bottom-2 right-2 rounded-md bg-black/85 px-1.5 py-0.5 text-[12px] font-medium text-white">
            {formatDuration(project.pitchDurationMin)}
          </span>
        </div>
      </button>

      <div className={`flex gap-3 ${isCompact ? 'pt-2' : 'pt-3'}`}>
        <span
          aria-hidden
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white"
        >
          {initials || 'PA'}
        </span>

        <div className="min-w-0 flex-1">
          <Link
            to={`/projet/${project.id}`}
            className="block text-[15px] font-medium leading-snug text-ink hover:text-brand pa-clamp-2 focus:outline-none focus-visible:underline"
          >
            {project.title}
          </Link>

          <Link
            to={`/projet/${project.id}`}
            className="mt-1 block text-[13px] text-ink-muted hover:text-ink"
          >
            {project.country} · {project.sector}
          </Link>

          <p className="text-[13px] text-ink-muted">
            {formatCount(project.views)} vues · {project.offersCount} offres · {project.equityOfferedPct} % parts
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-surface-strong px-2 py-0.5 text-[12px] font-medium text-ink">
              {project.amountLabel}
            </span>
            {project.liveSessionLabel && (
              <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent">
                {project.liveSessionLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
