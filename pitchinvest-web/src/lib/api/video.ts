/**
 * API vidéo — upload direct vers Cloudflare Stream via l'Edge Function
 * `stream-upload-url`, puis lecture via le player embarqué Stream.
 */

import { env } from '../env'
import { getSupabase } from '../supabase'

import { attachPitchVideo } from './pitches'

export interface StreamUploadTicket {
  uploadUrl: string
  videoId: string
}

/** Demande une URL d'upload direct (réservé au propriétaire du pitch). */
export async function requestUploadUrl(pitchId: string): Promise<StreamUploadTicket> {
  const supabase = getSupabase()
  if (!supabase) {
    throw new Error('Upload vidéo indisponible en mode maquette.')
  }
  const { data, error } = await supabase.functions.invoke('stream-upload-url', {
    body: { pitchId },
  })
  if (error) throw error
  if (!data?.uploadUrl) throw new Error(data?.error ?? 'URL d’upload indisponible.')
  return { uploadUrl: data.uploadUrl, videoId: data.videoId }
}

/**
 * Envoie le fichier vidéo directement chez Cloudflare (Direct Creator Upload),
 * puis marque le pitch en transcodage. Le webhook `stream-webhook` basculera
 * le statut à `ready` quand la vidéo sera lisible.
 */
export async function uploadPitchVideo(
  pitchId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const ticket = await requestUploadUrl(pitchId)

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', ticket.uploadUrl)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload Cloudflare échoué (HTTP ${xhr.status}).`))
    xhr.onerror = () => reject(new Error('Upload Cloudflare interrompu.'))

    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })

  await attachPitchVideo(pitchId, ticket.videoId, 'processing')
  return ticket.videoId
}

/** URL du player embarqué Cloudflare Stream. */
export function streamIframeSrc(videoId: string): string {
  return `https://customer-${env.cloudflareStream.customerCode}.cloudflarestream.com/${videoId}/iframe`
}

/** URL de la miniature générée par Stream. */
export function streamThumbnailUrl(videoId: string): string {
  return `https://customer-${env.cloudflareStream.customerCode}.cloudflarestream.com/${videoId}/thumbnails/thumbnail.jpg?time=1s&height=360`
}
