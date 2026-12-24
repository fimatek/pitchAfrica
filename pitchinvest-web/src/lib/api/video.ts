/**
 * API vidéo — upload direct vers Cloudflare Stream via l'Edge Function
 * `stream-upload-url`. Si Stream n'est pas activé sur le compte Cloudflare,
 * la vidéo est stockée dans le bucket public Supabase `pitch-videos`.
 */

import { env } from '../env'
import { getSupabase } from '../supabase'

import { attachPitchPreview, attachPitchVideo } from './pitches'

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
  if (error) throw new Error(await readFunctionError(error))
  if (!data?.uploadUrl) throw new Error(data?.error ?? 'URL d’upload indisponible.')
  return { uploadUrl: data.uploadUrl, videoId: data.videoId }
}

/**
 * Envoie le fichier vidéo. Cloudflare Stream est tenté en premier ;
 * en cas d'échec (Stream non activé, token sans droit), repli Storage.
 */
export async function uploadPitchVideo(
  pitchId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  try {
    const ticket = await requestUploadUrl(pitchId)
    await uploadToCloudflare(ticket.uploadUrl, file, onProgress)
    await attachPitchVideo(pitchId, ticket.videoId, 'processing')
    return ticket.videoId
  } catch (streamError) {
    try {
      return await uploadPitchVideoToStorage(pitchId, file, onProgress)
    } catch (storageError) {
      const streamMessage =
        streamError instanceof Error ? streamError.message : String(streamError)
      const storageMessage =
        storageError instanceof Error ? storageError.message : String(storageError)
      throw new Error(`${streamMessage} Repli stockage : ${storageMessage}`)
    }
  }
}

async function uploadToCloudflare(
  uploadUrl: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', uploadUrl)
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
}

async function uploadPitchVideoToStorage(
  pitchId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const supabase = getSupabase()
  if (!supabase) {
    throw new Error('Upload vidéo indisponible en mode maquette.')
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié.')

  const extension = fileExtension(file)
  const path = `${user.id}/${pitchId}/pitch.${extension}`
  onProgress?.(8)

  const { error } = await supabase.storage.from('pitch-videos').upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type || `video/${extension}`,
  })
  if (error) throw new Error(error.message)

  const { data } = supabase.storage.from('pitch-videos').getPublicUrl(path)
  if (!data.publicUrl) throw new Error('URL publique de la vidéo indisponible.')

  await attachPitchPreview(pitchId, data.publicUrl)
  onProgress?.(100)
  return data.publicUrl
}

function fileExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName
  if (file.type.includes('webm')) return 'webm'
  if (file.type.includes('quicktime')) return 'mov'
  return 'mp4'
}

async function readFunctionError(error: unknown): Promise<string> {
  const fallback =
    error instanceof Error ? error.message : 'Edge Function returned a non-2xx status code'
  const context =
    error && typeof error === 'object' && 'context' in error
      ? (error as { context?: { json?: () => Promise<unknown>; text?: () => Promise<string> } })
          .context
      : undefined
  try {
    const body = context?.json ? await context.json() : null
    if (body && typeof body === 'object' && 'error' in body && body.error) {
      return String(body.error)
    }
    if (body && typeof body === 'object' && 'message' in body && body.message) {
      return String(body.message)
    }
  } catch {
    try {
      const text = context?.text ? await context.text() : ''
      if (text) return text
    } catch {
      /* le corps a déjà été lu */
    }
  }
  return fallback
}

/** URL du player embarqué Cloudflare Stream. */
export function streamIframeSrc(videoId: string): string {
  return `https://customer-${env.cloudflareStream.customerCode}.cloudflarestream.com/${videoId}/iframe`
}

/** URL de la miniature générée par Stream. */
export function streamThumbnailUrl(videoId: string): string {
  return `https://customer-${env.cloudflareStream.customerCode}.cloudflarestream.com/${videoId}/thumbnails/thumbnail.jpg?time=1s&height=360`
}
