/**
 * Modale « Publier un pitch » — crée la ligne `pitches` puis envoie la vidéo
 * vers Cloudflare Stream, ou vers Storage si Stream n’est pas disponible.
 * Visible uniquement en mode réel (Supabase configuré + utilisateur connecté).
 */

import { useState, type FormEvent } from 'react'

import { useAuth } from '../../context/AuthContext'
import { useCreatePitch } from '../../lib/api'
import { uploadPitchVideo } from '../../lib/api/video'
import { SECTOR_FILTERS, COUNTRY_FILTERS } from '../../content/mockProjects'
import { isSupabaseConfigured } from '../../lib/env'

import { PitchButton } from '../PitchButton'
import { CloseIcon } from '../yt/Icon'

interface PitchUploadModalProps {
  open: boolean
  onClose: () => void
}

type UploadStep = 'form' | 'uploading' | 'done' | 'error'

export function PitchUploadModal({ open, onClose }: PitchUploadModalProps) {
  const { user } = useAuth()
  const createPitchMutation = useCreatePitch()

  const [title, setTitle] = useState('')
  const [sector, setSector] = useState<string>('Tech')
  const [country, setCountry] = useState<string>('Sénégal')
  const [currency, setCurrency] = useState('USD')
  const [amount, setAmount] = useState('')
  const [equity, setEquity] = useState('')
  const [synopsis, setSynopsis] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const [step, setStep] = useState<UploadStep>('form')
  const [progress, setProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')

  if (!open) return null

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    const amountNumber = Number(amount.replace(/[^\d.]/g, ''))
    const equityNumber = Number(equity.replace(',', '.'))
    if (!title.trim() || !amountNumber || !equityNumber || !synopsis.trim()) {
      window.alert('Titre, montant, % de parts et synopsis sont requis.')
      return
    }

    try {
      setStep('uploading')
      const pitch = await createPitchMutation.mutateAsync({
        ownerId: user.id,
        title: title.trim(),
        sector,
        country,
        currencyLabel: currency,
        amountLabel: `${amountNumber.toLocaleString('fr-FR')} ${currency}`,
        amountUsdEquivalent: amountNumber,
        equityOfferedPct: equityNumber,
        synopsis: synopsis.trim(),
      })

      if (file && isSupabaseConfigured) {
        await uploadPitchVideo(pitch.id, file, setProgress)
      }
      setStep('done')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error))
      setStep('error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Publier un pitch"
    >
      <div className="relative w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" style={{ maxHeight: '92vh' }}>
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface-strong text-ink hover:bg-border"
        >
          <CloseIcon />
        </button>

        <h2 className="text-[20px] font-bold text-ink">Publier un pitch</h2>
        <p className="mt-1 text-[13px] text-ink-muted">
          Vidéo de 3 min max — transcodée automatiquement pour tous les débits.
        </p>

        {step === 'uploading' && (
          <div className="mt-6 space-y-3">
            <p className="text-[14px] font-medium text-ink">
              {progress < 100 ? `Envoi de la vidéo… ${progress}%` : 'Finalisation…'}
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-strong">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[12px] text-ink-muted">
              Ne fermez pas cette fenêtre pendant l’envoi.
            </p>
          </div>
        )}

        {step === 'done' && (
          <div className="mt-6 space-y-4">
            <p className="rounded-xl bg-emerald-50 p-4 text-[14px] text-emerald-700">
              Pitch publié ! La vidéo est en ligne, ou le sera dès la fin du
              transcodage si Cloudflare Stream est actif.
            </p>
            <PitchButton fullWidth onClick={onClose}>
              Fermer
            </PitchButton>
          </div>
        )}

        {step === 'error' && (
          <div className="mt-6 space-y-4">
            <p className="rounded-xl bg-red-50 p-4 text-[14px] text-red-600">
              Échec : {errorMessage}
            </p>
            <PitchButton fullWidth variant="secondary" onClick={() => setStep('form')}>
              Réessayer
            </PitchButton>
          </div>
        )}

        {step === 'form' && (
          <form className="mt-5 space-y-3" onSubmit={submit}>
            <label className="block text-[13px]">
              <span className="font-medium text-ink-muted">Titre du projet</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : AgriTwin · irrigation solaire précise"
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[13px]">
                <span className="font-medium text-ink-muted">Secteur</span>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
                >
                  {SECTOR_FILTERS.filter((s) => s !== 'Tous').map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[13px]">
                <span className="font-medium text-ink-muted">Pays</span>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
                >
                  {COUNTRY_FILTERS.filter((c) => c !== 'Tous pays').map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-[13px]">
                <span className="font-medium text-ink-muted">Devise</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
                >
                  {['USD', 'XOF', 'CFA', 'NGN', 'KES', 'GHS', 'TND'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[13px] sm:col-span-2">
                <span className="font-medium text-ink-muted">Montant recherché (équiv. USD)</span>
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Ex : 48 000"
                  className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-[13px]">
              <span className="font-medium text-ink-muted">% de parts proposées</span>
              <input
                inputMode="decimal"
                value={equity}
                onChange={(e) => setEquity(e.target.value)}
                placeholder="Ex : 15"
                className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
              />
            </label>

            <label className="block text-[13px]">
              <span className="font-medium text-ink-muted">Synopsis (1-2 phrases)</span>
              <textarea
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                rows={2}
                placeholder="Ce que fait le projet, pour qui, avec quelle traction."
                className="mt-1 w-full resize-y rounded-lg border border-border px-3 py-2 text-[14px] focus:border-accent focus:outline-none"
              />
            </label>

            <label className="block text-[13px]">
              <span className="font-medium text-ink-muted">
                Vidéo du pitch {isSupabaseConfigured ? '(mp4/webm, 3 min max)' : '(désactivé en mode maquette)'}
              </span>
              <input
                type="file"
                accept="video/*"
                disabled={!isSupabaseConfigured}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 w-full rounded-lg border border-dashed border-border px-3 py-2 text-[13px] file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-[13px] file:font-medium file:text-white"
              />
            </label>

            <PitchButton type="submit" fullWidth>
              Publier {file ? 'et envoyer la vidéo' : '(vidéo plus tard)'}
            </PitchButton>
          </form>
        )}
      </div>
    </div>
  )
}
