/**
 * Lecteur vidéo : Cloudflare Stream (HLS) si une vidéo transcodée existe,
 * sinon clip MP4 de test (`previewUrl`). Sans média, les vues retombent
 * sur le dégradé maquette.
 */

import { streamIframeSrc } from '../../lib/api/video'
import { isStreamConfigured } from '../../lib/env'
import type { PitchProject } from '../../lib/api'

interface StreamPlayerProps {
  project: PitchProject
  title?: string
  autoplay?: boolean
}

function hasStreamVideo(project: PitchProject | null | undefined): boolean {
  return Boolean(
    isStreamConfigured &&
      project?.streamVideoId &&
      (project.videoStatus === 'ready' || project.videoStatus === undefined),
  )
}

/** `true` si ce pitch peut être lu (Stream ou clip MP4 de test). */
export function hasPlayableVideo(project: PitchProject | null | undefined): boolean {
  return Boolean(hasStreamVideo(project) || project?.previewUrl)
}

export function StreamPlayer({ project, title, autoplay = false }: StreamPlayerProps) {
  if (hasStreamVideo(project) && project.streamVideoId) {
    const src = `${streamIframeSrc(project.streamVideoId)}${autoplay ? '?autoplay=true' : ''}`
    return (
      <iframe
        src={src}
        title={title ?? `Pitch vidéo · ${project.title}`}
        className="aspect-video w-full"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    )
  }

  if (!project.previewUrl) return null

  return (
    <video
      src={project.previewUrl}
      poster={project.thumbnailUrl ?? undefined}
      title={title ?? `Pitch vidéo · ${project.title}`}
      className="aspect-video w-full bg-black"
      controls
      playsInline
      autoPlay={autoplay}
      preload="metadata"
    />
  )
}
