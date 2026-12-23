/**
 * Interface Pitch Live — route `/live/:id`.
 *
 * Layout (desktop) :
 *   ┌─────────────────────────────────────────────────┬─────────────┐
 *   │ Status bar (EN DIRECT, spectateurs, phase, timer)│             │
 *   │ Jury : 5 webcams investisseurs                   │             │
 *   │ Stage entrepreneur (16/9) + contrôles            │   Chat      │
 *   │ Timeline phases                                  │  spectateurs│
 *   │ Panel offres en direct                           │             │
 *   └─────────────────────────────────────────────────┴─────────────┘
 */

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { PitchButton } from '../components/PitchButton'
import { PitchLink } from '../components/PitchLink'
import { AppShell } from '../components/yt/AppShell'
import {
  BellIcon,
  ChatIcon,
  CloseIcon,
  LiveIcon,
  MicIcon,
  MoneyIcon,
  PlayIcon,
  ShareIcon,
} from '../components/yt/Icon'
import {
  LIVE_CHAT_AMBIENT_POOL,
  LIVE_CHAT_SEED,
  LIVE_INVESTORS,
  LIVE_PHASES,
  getLiveSession,
  type LiveChatMessage,
  type LiveInvestor,
  type LiveOffer,
  type LiveOfferStatus,
} from '../content/liveSession'
import type { PitchProjectMock } from '../content/mockProjects'
import { getProjectDetail } from '../content/projectDetails'
import type { LandingLang } from '../content/landingCopy'
import { LiveKitStage } from '../components/live/LiveKitStage'
import { useAuth } from '../context/AuthContext'
import {
  useCreateOffer,
  usePitch,
  usePitchOffers,
  useRespondToOffer,
} from '../lib/api'
import {
  createLiveSession,
  getLiveSessionForPitch,
  listChatMessages,
  sendChatMessage,
  subscribeToChat,
  toggleLiveRecording,
  type LiveSessionRecord,
} from '../lib/api/live'
import { claimUnownedPitch } from '../lib/api/pitches'
import { isLivekitConfigured, isSupabaseConfigured } from '../lib/env'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'

/** Données live (chat, offres, sessions) dès que Supabase est configuré. */
const IS_REAL_DATA = isSupabaseConfigured
/** Vidéo WebRTC seulement si LiveKit est aussi configuré. */
const IS_REAL_VIDEO = isSupabaseConfigured && isLivekitConfigured

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Helpers de présentation
 * ──────────────────────────────────────────────────────────────────────────── */

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const INVESTOR_STATUS_META: Record<
  LiveInvestor['status'],
  { label: string; tone: string }
> = {
  speaking: { label: 'EN PAROLE', tone: 'bg-brand text-white' },
  live: { label: 'EN DIRECT', tone: 'bg-red-500 text-white' },
  muted: { label: 'MICRO COUPÉ', tone: 'bg-surface-strong text-ink' },
  'cam-off': { label: 'CAM OFF', tone: 'bg-surface-strong text-ink' },
}

const OFFER_STATUS_TONE: Record<LiveOfferStatus, string> = {
  pending: 'bg-surface-strong text-ink',
  accepted: 'bg-emerald-50 text-emerald-700',
  countered: 'bg-brand-soft text-brand',
  declined: 'bg-red-50 text-red-600',
}

const OFFER_STATUS_LABEL: Record<LiveOfferStatus, string> = {
  pending: 'En attente',
  accepted: 'Acceptée',
  countered: 'Contre-proposée',
  declined: 'Refusée',
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Page principale
 * ──────────────────────────────────────────────────────────────────────────── */

type ViewerRole = 'spectator' | 'porter'

export function LivePitchPage() {
  const navigate = useNavigate()
  const params = useParams<{ id: string }>()
  const projectId = params.id ?? ''

  const { user, profile } = useAuth()
  const { data: project = null, isLoading: projectLoading } = usePitch(projectId)
  const session = useMemo(() => getLiveSession(projectId), [projectId])
  const detail = useMemo(() => (project ? getProjectDetail(project) : null), [project])

  const [lang, setLang] = useState<LandingLang>('fr')
  const [role, setRole] = useState<ViewerRole>('spectator')

  /* ──── Session live réelle (Supabase + LiveKit) ──── */
  const [liveSession, setLiveSession] = useState<LiveSessionRecord | null>(null)
  const [liveParticipants, setLiveParticipants] = useState(0)
  const [isRecording, setRecording] = useState(false)
  const isOwner = Boolean(user && project?.ownerId === user.id)

  const toggleRecording = () => {
    if (!liveSession) return
    const action = isRecording ? 'stop' : 'start'
    setRecording(!isRecording)
    toggleLiveRecording(liveSession.id, action).catch((err) => {
      setRecording(isRecording)
      window.alert(
        `Enregistrement impossible : ${err instanceof Error ? err.message : err}`,
      )
    })
  }

  useEffect(() => {
    if (!IS_REAL_DATA || !projectId) return
    let cancelled = false
    void getLiveSessionForPitch(projectId).then(async (existing) => {
      if (cancelled) return
      if (existing) {
        setLiveSession(existing)
        return
      }
      // Le porteur crée la session à la volée s'il n'y en a pas.
      if (project && user && (isOwner || (!project.ownerId && profile?.role === 'porteur'))) {
        try {
          if (!project.ownerId) {
            await claimUnownedPitch(project.id)
          }
          const created = await createLiveSession(projectId, `Live Session · ${project.title}`)
          if (!cancelled) setLiveSession(created)
        } catch {
          /* pas de session : la page reste en attente */
        }
      }
    })
    return () => {
      cancelled = true
    }
  }, [projectId, isOwner, project, user, profile?.role])

  /* ──── Timer / phases ──── */
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [elapsedInPhase, setElapsedInPhase] = useState(0)
  const [isPaused, setPaused] = useState(false)
  const currentPhase = LIVE_PHASES[phaseIdx]
  const totalSeconds = currentPhase.seconds
  const secondsLeft = Math.max(0, totalSeconds - elapsedInPhase)
  const sessionEnded = phaseIdx === LIVE_PHASES.length - 1 && secondsLeft === 0

  useEffect(() => {
    if (isPaused || sessionEnded) return
    const id = setInterval(() => {
      setElapsedInPhase((prev) => {
        const next = prev + 1
        if (next >= totalSeconds) {
          // Avance vers la phase suivante en réinitialisant le compteur
          setPhaseIdx((idx) => Math.min(idx + 1, LIVE_PHASES.length - 1))
          return 0
        }
        return next
      })
    }, 1000)
    return () => clearInterval(id)
  }, [isPaused, sessionEnded, totalSeconds])

  /* ──── Audience ──── */
  const [viewers] = useState(() => session.initialViewers + Math.floor(Math.random() * 80))
  const [reactions, setReactions] = useState({ clap: 124, fire: 88, idea: 42, heart: 256 })

  /* ──── Chat ──── */
  const [chat, setChat] = useState<LiveChatMessage[]>(() =>
    IS_REAL_DATA ? [] : LIVE_CHAT_SEED,
  )
  const [draft, setDraft] = useState('')
  const ambientIdx = useRef(0)

  // Mode réel : historique + abonnement Realtime au chat de la session.
  useEffect(() => {
    if (!IS_REAL_DATA || !liveSession) return
    let cancelled = false
    void listChatMessages(liveSession.id).then((history) => {
      if (!cancelled) setChat(history)
    })
    const unsubscribe = subscribeToChat(liveSession.id, (message) => {
      setChat((prev) =>
        prev.some((m) => m.id === message.id) ? prev : [...prev, message],
      )
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [liveSession])

  // Mode maquette : ambiance live, un message public toutes les ~7 secondes.
  useEffect(() => {
    if (IS_REAL_DATA || isPaused || sessionEnded) return
    const id = setInterval(() => {
      setChat((prev) => {
        const pool = LIVE_CHAT_AMBIENT_POOL
        const next = pool[ambientIdx.current % pool.length]
        ambientIdx.current += 1
        return [
          ...prev,
          {
            ...next,
            id: `${next.id}-${Date.now()}`,
          },
        ]
      })
    }, 7500)
    return () => clearInterval(id)
  }, [isPaused, sessionEnded])

  const sendChat = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return

    if (IS_REAL_DATA && liveSession && user) {
      // Persisté + rediffusé à tous via Realtime (le message reviendra par l'abonnement).
      void sendChatMessage({
        sessionId: liveSession.id,
        authorId: user.id,
        authorName: profile?.full_name ?? user.phone ?? user.email ?? 'Participant',
        text: trimmed,
      })
      setDraft('')
      return
    }

    setChat((prev) => [
      ...prev,
      {
        id: `me-${Date.now()}`,
        from: 'Vous · maquette',
        avatar: 'PA',
        text: trimmed,
        tone: 'support',
      },
    ])
    setDraft('')
  }

  /* ──── Offres live ──── */
  const { data: remoteOffers = [] } = usePitchOffers(IS_REAL_DATA ? projectId : '')
  const createOfferMutation = useCreateOffer()
  const respondMutation = useRespondToOffer(projectId)

  const [offers, setOffers] = useState<LiveOffer[]>(() =>
    IS_REAL_DATA ? [] : session.seedOffers,
  )

  // Mode réel : projection des offres Supabase vers le format d'affichage live.
  useEffect(() => {
    if (!IS_REAL_DATA) return
    setOffers(
      remoteOffers.map((offer) => ({
        id: offer.id,
        investorId: offer.investorId ?? offer.investorName,
        amountLabel: offer.amountLabel,
        amountUsdEquivalent: offer.amountUsdEquivalent,
        equityPct: offer.equityRequestedPct,
        conditions: offer.conditions,
        status: offer.status as LiveOfferStatus,
        announcedAt: 0,
      })),
    )
  }, [remoteOffers])

  const investorById = useMemo(() => {
    const map = new Map<string, LiveInvestor>()
    LIVE_INVESTORS.forEach((inv) => map.set(inv.id, inv))
    return map
  }, [])

  const updateOffer = (id: string, status: LiveOfferStatus) => {
    setOffers((prev) => prev.map((offer) => (offer.id === id ? { ...offer, status } : offer)))
    if (IS_REAL_DATA) {
      respondMutation.mutate({ offerId: id, status })
    }
  }

  const announceRealOffer = () => {
    if (!user || !project) {
      window.alert('Connectez-vous pour annoncer une offre.')
      return
    }
    const amount = window.prompt('Montant de votre offre (équiv. USD) ?')
    const equity = window.prompt('% de parts demandées ?')
    const amountNumber = Number((amount ?? '').replace(/[^\d.]/g, ''))
    const equityNumber = Number((equity ?? '').replace(',', '.'))
    if (!amountNumber || !equityNumber) return
    createOfferMutation.mutate({
      pitchId: project.id,
      investorId: user.id,
      investorName: profile?.full_name ?? user.phone ?? 'Investisseur PitchInvest',
      amountLabel: `${amountNumber.toLocaleString('fr-FR')} USD`,
      amountUsdEquivalent: amountNumber,
      equityRequestedPct: equityNumber,
      conditions: ['Annoncée en live'],
      liveSessionId: liveSession?.id,
    })
  }

  /* ──── Chargement (mode réel) ──── */
  if (projectLoading) {
    return (
      <AppShell lang={lang} onChangeLang={setLang}>
        <div className="mx-auto w-full max-w-[1500px] px-3 pb-12 sm:px-6">
          <div className="mt-6 animate-pulse space-y-4">
            <div className="h-14 w-full rounded-2xl bg-surface-strong" />
            <div className="aspect-video w-full rounded-2xl bg-surface-strong" />
          </div>
        </div>
      </AppShell>
    )
  }

  /* ──── Cas projet introuvable ──── */
  if (!project || !detail) {
    return (
      <AppShell lang={lang} onChangeLang={setLang}>
        <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
          <h1 className="text-[24px] font-bold text-accent">Session live introuvable</h1>
          <p className="mt-3 text-[14px] text-ink-muted">
            Le projet associé n’existe pas (cette démo couvre 11 projets fictifs).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <PitchLink to="/feed" variant="secondary">
              Retour au feed
            </PitchLink>
          </div>
        </div>
      </AppShell>
    )
  }

  const teamName = project.title.split('·')[0]?.trim() ?? project.title

  return (
    <AppShell lang={lang} onChangeLang={setLang}>
      <div className="mx-auto w-full max-w-[1500px] px-3 pb-12 sm:px-6">
        <LiveStatusBar
          project={project}
          phaseIdx={phaseIdx}
          phaseLabel={currentPhase.label}
          secondsLeft={secondsLeft}
          sessionEnded={sessionEnded}
          viewers={IS_REAL_DATA ? liveParticipants : viewers}
          onClose={() => navigate(`/projet/${project.id}`)}
        />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr),360px]">
          {/* ====== Colonne principale ====== */}
          <div className="space-y-5">
            {IS_REAL_VIDEO ? (
              /* Scène WebRTC réelle : porteur + jury + partage d'écran (LiveKit) */
              !user ? (
                <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-border bg-black text-center text-[14px] text-white/85">
                  <div>
                    <p className="font-semibold">Connectez-vous pour rejoindre le live</p>
                    <p className="mt-1 text-white/60">
                      La salle WebRTC est réservée aux comptes PitchInvest.
                    </p>
                    <div className="mt-4">
                      <PitchLink to="/inscription" variant="primary">
                        Se connecter
                      </PitchLink>
                    </div>
                  </div>
                </div>
              ) : liveSession ? (
                <div className="space-y-3">
                  <LiveKitStage
                    sessionId={liveSession.id}
                    requestedRole={isOwner ? 'porter' : 'spectator'}
                    onParticipantCount={setLiveParticipants}
                  />
                  {isOwner && (
                    <div className="flex items-center justify-between rounded-2xl border border-border bg-white px-4 py-3">
                      <p className="text-[13px] text-ink-muted">
                        {isRecording
                          ? 'Enregistrement en cours — le replay sera publié dans le feed.'
                          : 'Enregistrez la session pour proposer un replay.'}
                      </p>
                      <PitchButton
                        variant={isRecording ? 'subtle' : 'primary'}
                        onClick={toggleRecording}
                      >
                        {isRecording ? '■ Arrêter l’enregistrement' : '● Enregistrer le live'}
                      </PitchButton>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-border bg-black text-center text-[14px] text-white/85">
                  <div>
                    <p className="font-semibold">Le live n’a pas encore démarré</p>
                    <p className="mt-1 text-white/60">
                      {isOwner
                        ? 'Création de votre salle en cours…'
                        : 'Le porteur ouvrira la salle prochainement — restez sur cette page.'}
                    </p>
                  </div>
                </div>
              )
            ) : (
              <>
                {/* Jury : 5 webcams (maquette) */}
                <section aria-label="Jury investisseurs en direct">
                  <header className="mb-2 flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-ink">
                      Jury · 5 investisseurs en plateau
                    </h2>
                    <span className="text-[12px] text-ink-muted">
                      Cliquez sur un tile pour mettre en valeur · maquette
                    </span>
                  </header>
                  <div className="pa-scroll-x flex gap-3 overflow-x-auto sm:grid sm:grid-cols-5 sm:gap-3 sm:overflow-visible">
                    {LIVE_INVESTORS.map((inv) => (
                      <InvestorTile key={inv.id} investor={inv} />
                    ))}
                  </div>
                </section>

                {/* Stage entrepreneur (maquette) */}
                <EntrepreneurStage
                  project={project}
                  teamName={teamName}
                  currentPhase={currentPhase.label}
                  currentHelper={currentPhase.helper}
                  secondsLeft={secondsLeft}
                  sessionEnded={sessionEnded}
                  onShare={async () => {
                    const text = `Pitch live ${project.title} sur PitchInvest`
                    try {
                      if (navigator.share) await navigator.share({ title: project.title, text })
                      else await navigator.clipboard.writeText(text)
                    } catch {
                      /* ignore */
                    }
                  }}
                  reactions={reactions}
                  onReact={(key) => setReactions((prev) => ({ ...prev, [key]: prev[key] + 1 }))}
                />
              </>
            )}

            {/* Timeline phases */}
            <PhaseTimeline
              phaseIdx={phaseIdx}
              elapsedInPhase={elapsedInPhase}
              sessionEnded={sessionEnded}
              isPaused={isPaused}
              onTogglePause={() => setPaused((p) => !p)}
              onSkip={() => {
                setPhaseIdx((idx) => Math.min(idx + 1, LIVE_PHASES.length - 1))
                setElapsedInPhase(0)
              }}
            />

            {/* Panel offres en direct */}
            <LiveOffersPanel
              offers={offers}
              investorById={investorById}
              role={IS_REAL_DATA ? (isOwner ? 'porter' : 'spectator') : role}
              onRoleSwitch={(next) => setRole(next)}
              onAction={(offerId, next) => updateOffer(offerId, next)}
              onAnnounce={() => {
                if (IS_REAL_DATA) {
                  announceRealOffer()
                  return
                }
                if (!currentPhase || currentPhase.id !== 'offers') {
                  window.alert(
                    'Les offres s’annoncent durant la phase « Annonce & décisions ». Avancez la phase ou attendez le timer.',
                  )
                  return
                }
                const newOffer: LiveOffer = {
                  id: `live-off-${Date.now()}`,
                  investorId: LIVE_INVESTORS[Math.floor(Math.random() * LIVE_INVESTORS.length)].id,
                  amountLabel: '8 000 000 CFA',
                  amountUsdEquivalent: 13000,
                  equityPct: 5,
                  conditions: ['Mentorat 4 h / mois'],
                  status: 'pending',
                  announcedAt: Date.now(),
                }
                setOffers((prev) => [newOffer, ...prev])
              }}
            />
          </div>

          {/* ====== Colonne droite : chat ====== */}
          <ChatColumn
            chat={chat}
            draft={draft}
            onChangeDraft={setDraft}
            onSubmit={sendChat}
            viewers={IS_REAL_DATA ? liveParticipants : viewers}
            paused={isPaused}
          />
        </div>

        {sessionEnded && (
          <SessionEndedBanner
            projectId={project.id}
            offers={offers}
            investorById={investorById}
          />
        )}
      </div>
    </AppShell>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Status bar haute (EN DIRECT, spectateurs, phase, timer, close)
 * ──────────────────────────────────────────────────────────────────────────── */

interface LiveStatusBarProps {
  project: PitchProjectMock
  phaseIdx: number
  phaseLabel: string
  secondsLeft: number
  sessionEnded: boolean
  viewers: number
  onClose: () => void
}

function LiveStatusBar({
  project,
  phaseIdx,
  phaseLabel,
  secondsLeft,
  sessionEnded,
  viewers,
  onClose,
}: LiveStatusBarProps) {
  return (
    <div className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-accent px-4 py-3 text-white sm:px-5">
      <div className="flex items-center gap-3">
        <span className="relative flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-70" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-brand" />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/85">
          {sessionEnded ? 'Session terminée' : 'En direct'}
        </p>
        <p className="text-[14px] font-semibold sm:text-[15px]">{project.title}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[12px]">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-medium">
          👁 {formatCount(viewers)} spectateurs
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-medium">
          Phase {phaseIdx + 1}/{LIVE_PHASES.length} · {phaseLabel}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-brand px-3 py-1 font-bold tabular-nums">
          ⏱ {formatClock(secondsLeft)}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Quitter la session live"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Tile webcam jury
 * ──────────────────────────────────────────────────────────────────────────── */

interface InvestorTileProps {
  investor: LiveInvestor
}

function InvestorTile({ investor }: InvestorTileProps) {
  const meta = INVESTOR_STATUS_META[investor.status]
  const initials = avatarInitials(investor.name)
  const camOff = investor.status === 'cam-off'
  const speaking = investor.status === 'speaking'

  return (
    <article
      className={[
        'relative aspect-video min-w-[220px] overflow-hidden rounded-xl text-white shadow-sm transition sm:min-w-0',
        speaking ? 'ring-2 ring-brand' : '',
      ].join(' ')}
      style={{
        backgroundImage: camOff
          ? undefined
          : `linear-gradient(135deg, hsl(${investor.accentHue} 70% 32%), #023246)`,
        backgroundColor: camOff ? '#0f172a' : undefined,
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          aria-hidden
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-[15px] font-bold text-white backdrop-blur"
        >
          {initials || 'IN'}
        </span>
      </div>
      <span
        className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.tone}`}
      >
        {meta.label}
      </span>
      <span className="absolute right-2 top-2 text-[16px] leading-none">{investor.countryFlag}</span>
      <div className="absolute bottom-2 left-2 right-2 flex items-end justify-between text-[12px]">
        <div className="min-w-0">
          <p className="truncate font-semibold">{investor.name}</p>
          <p className="truncate text-white/80">{investor.role}</p>
        </div>
        <span className="ml-2 inline-flex items-center gap-1 rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-medium">
          ★ {investor.reputation.toFixed(1)}
        </span>
      </div>
    </article>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Stage entrepreneur
 * ──────────────────────────────────────────────────────────────────────────── */

interface EntrepreneurStageProps {
  project: PitchProjectMock
  teamName: string
  currentPhase: string
  currentHelper: string
  secondsLeft: number
  sessionEnded: boolean
  onShare: () => void
  reactions: { clap: number; fire: number; idea: number; heart: number }
  onReact: (key: 'clap' | 'fire' | 'idea' | 'heart') => void
}

function EntrepreneurStage({
  project,
  teamName,
  currentPhase,
  currentHelper,
  secondsLeft,
  sessionEnded,
  onShare,
  reactions,
  onReact,
}: EntrepreneurStageProps) {
  const gradient = projectPosterGradient(project.id)
  const initials = avatarInitials(project.title)

  return (
    <section
      aria-label="Stage entrepreneur"
      className="overflow-hidden rounded-2xl border border-border bg-black"
    >
      <div className="relative aspect-video w-full" style={{ backgroundImage: gradient }}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-md bg-black/75 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          <LiveIcon size={14} /> Stage porteur · {currentPhase}
        </div>
        <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-md bg-black/75 px-2 py-1 text-[12px] font-medium text-white tabular-nums">
          ⏱ {formatClock(secondsLeft)}
        </div>

        {/* Avatar fictif central */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-white">
            <span
              aria-hidden
              className="flex h-20 w-20 items-center justify-center rounded-full bg-white/15 text-[22px] font-bold text-white backdrop-blur"
            >
              {initials || 'PA'}
            </span>
            <span className="rounded-full bg-black/55 px-3 py-1 text-[12px] font-medium backdrop-blur">
              {teamName} en direct
            </span>
          </div>
        </div>

        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <div className="min-w-0 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              {project.sector} · {project.country}
            </p>
            <p className="mt-1 text-[18px] font-semibold leading-tight sm:text-[22px]">
              {project.title}
            </p>
            <p className="mt-1 text-[12px] text-white/80">{currentHelper}</p>
          </div>
          <button
            type="button"
            onClick={onShare}
            className="hidden items-center gap-2 rounded-full bg-white/95 px-3 py-2 text-[12px] font-medium text-ink hover:bg-white sm:inline-flex"
          >
            <ShareIcon size={16} /> Partager le live
          </button>
        </div>

        {sessionEnded && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-white">
            <div className="rounded-2xl bg-black/70 px-6 py-4 text-center text-[14px] backdrop-blur">
              <p className="text-[16px] font-semibold">Session terminée · replay en préparation</p>
              <p className="mt-1 text-white/80">
                Le live va être encodé puis publié dans le feed (mock).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Barre de réactions / contrôles */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['clap', '👏', 'Applaudir'],
              ['fire', '🔥', 'Coup de cœur'],
              ['idea', '💡', 'Idée pertinente'],
              ['heart', '❤️', 'J’adore'],
            ] as const
          ).map(([key, emoji, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onReact(key)}
              aria-label={label}
              className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-border"
            >
              <span aria-hidden className="text-[14px]">
                {emoji}
              </span>
              {formatCount(reactions[key])}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              window.alert(
                'Lever la main : votre demande est envoyée au modérateur. Vous serez peut-être invité(e) sur scène.',
              )
            }
            className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1.5 text-[12px] font-medium text-accent hover:bg-accent-soft/80"
          >
            ✋ Lever la main
          </button>
          <button
            type="button"
            onClick={() =>
              window.alert('Demande de prise de parole envoyée au modérateur.')
            }
            className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-border"
          >
            <MicIcon size={14} /> Demander la parole
          </button>
          <button
            type="button"
            onClick={() => window.alert('Notification de prochain live activée.')}
            className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-border"
          >
            <BellIcon size={14} /> Suivre la chaîne
          </button>
        </div>
      </div>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Timeline phases
 * ──────────────────────────────────────────────────────────────────────────── */

interface PhaseTimelineProps {
  phaseIdx: number
  elapsedInPhase: number
  sessionEnded: boolean
  isPaused: boolean
  onTogglePause: () => void
  onSkip: () => void
}

function PhaseTimeline({
  phaseIdx,
  elapsedInPhase,
  sessionEnded,
  isPaused,
  onTogglePause,
  onSkip,
}: PhaseTimelineProps) {
  return (
    <section
      aria-label="Déroulé de la session"
      className="rounded-2xl border border-border bg-white p-4 sm:p-5"
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold text-ink">Déroulé · 17 minutes prévues</p>
          <p className="text-[12px] text-ink-muted">
            Format inspiré de « Qui veut être mon associé ». Le timer passe à la phase suivante
            automatiquement.
          </p>
        </div>
        <div className="flex gap-2">
          <PitchButton variant="ghost" onClick={onTogglePause} disabled={sessionEnded}>
            {isPaused ? 'Reprendre' : 'Mettre en pause'}
          </PitchButton>
          <PitchButton variant="subtle" onClick={onSkip} disabled={sessionEnded}>
            Phase suivante →
          </PitchButton>
        </div>
      </header>

      <ol className="grid gap-3 sm:grid-cols-4">
        {LIVE_PHASES.map((phase, index) => {
          const isActive = index === phaseIdx && !sessionEnded
          const isDone = index < phaseIdx || (index === phaseIdx && sessionEnded)
          const progressPct = isDone
            ? 100
            : isActive
              ? Math.min(100, Math.round((elapsedInPhase / phase.seconds) * 100))
              : 0
          return (
            <li
              key={phase.id}
              className={[
                'rounded-xl border p-3',
                isActive
                  ? 'border-brand bg-brand-soft'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-border bg-surface-dim',
              ].join(' ')}
            >
              <p
                className={[
                  'text-[11px] font-bold uppercase tracking-wider',
                  isActive ? 'text-brand' : isDone ? 'text-emerald-700' : 'text-ink-muted',
                ].join(' ')}
              >
                Étape 0{index + 1} · {phase.shortLabel}
              </p>
              <p className="mt-1 text-[14px] font-semibold text-ink">{phase.label}</p>
              <p className="mt-1 text-[12px] text-ink-muted">
                {Math.round(phase.seconds / 60)} min · {phase.helper}
              </p>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={[
                    'h-full rounded-full transition-all',
                    isActive ? 'bg-brand' : isDone ? 'bg-emerald-500' : 'bg-border',
                  ].join(' ')}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Panel offres live
 * ──────────────────────────────────────────────────────────────────────────── */

interface LiveOffersPanelProps {
  offers: LiveOffer[]
  investorById: Map<string, LiveInvestor>
  role: ViewerRole
  onRoleSwitch: (next: ViewerRole) => void
  onAction: (offerId: string, status: LiveOfferStatus) => void
  onAnnounce: () => void
}

function LiveOffersPanel({
  offers,
  investorById,
  role,
  onRoleSwitch,
  onAction,
  onAnnounce,
}: LiveOffersPanelProps) {
  const acceptedTotal = offers
    .filter((o) => o.status === 'accepted')
    .reduce((sum, offer) => sum + offer.amountUsdEquivalent, 0)

  return (
    <section
      aria-label="Offres annoncées en direct"
      className="rounded-2xl border border-border bg-white p-4 sm:p-5"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
            <MoneyIcon size={18} />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-ink">
              Offres en direct · {offers.length}
            </p>
            <p className="text-[12px] text-ink-muted">
              {acceptedTotal > 0
                ? `${acceptedTotal.toLocaleString('fr-FR')} USD eq. déjà sécurisés`
                : 'Aucune offre acceptée pour l’instant'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full bg-surface-strong p-1 text-[12px] font-medium">
            <button
              type="button"
              onClick={() => onRoleSwitch('spectator')}
              className={`rounded-full px-3 py-1 ${role === 'spectator' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'}`}
            >
              Spectateur
            </button>
            <button
              type="button"
              onClick={() => onRoleSwitch('porter')}
              className={`rounded-full px-3 py-1 ${role === 'porter' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'}`}
            >
              Vue porteur
            </button>
          </div>
          <PitchButton variant="subtle" onClick={onAnnounce}>
            + Annoncer une offre
          </PitchButton>
        </div>
      </header>

      {offers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-dim p-4 text-center text-[13px] text-ink-muted">
          Aucune offre encore annoncée. Le jury entrera dans cette phase à l’étape « Annonce &
          décisions ».
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {offers.map((offer) => {
            const investor = investorById.get(offer.investorId)
            return (
              <li
                key={offer.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface-dim p-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white"
                  >
                    {investor ? avatarInitials(investor.name) : 'IN'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold text-ink">
                        {investor?.name ?? 'Investisseur'}
                      </p>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${OFFER_STATUS_TONE[offer.status]}`}
                      >
                        {OFFER_STATUS_LABEL[offer.status]}
                      </span>
                    </div>
                    <p className="text-[12px] text-ink-muted">
                      {investor?.role} · {investor?.country}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">
                      {offer.amountLabel} pour {offer.equityPct} %
                    </p>
                    {offer.conditions.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-[12px] text-ink-muted">
                        {offer.conditions.map((condition) => (
                          <li key={condition}>· {condition}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                {role === 'porter' && offer.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <PitchButton
                      variant="primary"
                      className="text-[12px]"
                      onClick={() => onAction(offer.id, 'accepted')}
                    >
                      Accepter
                    </PitchButton>
                    <PitchButton
                      variant="ghost"
                      className="text-[12px]"
                      onClick={() => onAction(offer.id, 'countered')}
                    >
                      Contre-proposer
                    </PitchButton>
                    <PitchButton
                      variant="subtle"
                      className="text-[12px]"
                      onClick={() => onAction(offer.id, 'declined')}
                    >
                      Refuser
                    </PitchButton>
                  </div>
                )}
                {role === 'spectator' && offer.status === 'pending' && (
                  <p className="text-[11px] text-ink-muted">
                    Le porteur va répondre en direct (passez en vue porteur pour simuler la
                    décision).
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Colonne chat
 * ──────────────────────────────────────────────────────────────────────────── */

interface ChatColumnProps {
  chat: LiveChatMessage[]
  draft: string
  onChangeDraft: (next: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  viewers: number
  paused: boolean
}

const TONE_BUBBLE: Record<LiveChatMessage['tone'], string> = {
  support: 'bg-surface-strong text-ink',
  question: 'bg-brand-soft text-brand',
  reaction: 'bg-accent-soft text-accent',
  mod: 'bg-yellow-50 text-yellow-800 border border-yellow-200',
}

function ChatColumn({
  chat,
  draft,
  onChangeDraft,
  onSubmit,
  viewers,
  paused,
}: ChatColumnProps) {
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat])

  return (
    <aside
      aria-label="Chat spectateurs en direct"
      className="flex h-[480px] flex-col overflow-hidden rounded-2xl border border-border bg-white lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)]"
    >
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ChatIcon size={18} />
          <p className="text-[14px] font-semibold text-ink">Chat spectateurs</p>
        </div>
        <span className="text-[12px] text-ink-muted">
          {formatCount(viewers)} en ligne{paused ? ' · en pause' : ''}
        </span>
      </header>

      <ul className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {chat.map((message) => (
          <li key={message.id} className="flex items-start gap-2">
            <span
              aria-hidden
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white"
            >
              {message.avatar}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-ink">
                {message.from}{' '}
                {message.tone === 'mod' && (
                  <span className="ml-1 rounded bg-yellow-200 px-1 text-[10px] font-bold uppercase text-yellow-800">
                    MOD
                  </span>
                )}
              </p>
              <p
                className={`mt-0.5 inline-block rounded-2xl px-3 py-1.5 text-[13px] leading-snug ${TONE_BUBBLE[message.tone]}`}
              >
                {message.text}
              </p>
            </div>
          </li>
        ))}
        <div ref={chatEndRef} />
      </ul>

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 border-t border-border bg-surface-dim px-3 py-2"
      >
        <input
          value={draft}
          onChange={(event) => onChangeDraft(event.target.value)}
          placeholder="Saluez le jury, posez votre question…"
          maxLength={160}
          className="flex-1 rounded-full border border-border bg-white px-3 py-2 text-[13px] text-ink focus:border-accent focus:outline-none"
        />
        <PitchButton type="submit" disabled={!draft.trim()} className="px-3 py-2 text-[13px]">
          <PlayIcon size={14} />
          Envoyer
        </PitchButton>
      </form>
    </aside>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Bannière de fin de session
 * ──────────────────────────────────────────────────────────────────────────── */

interface SessionEndedBannerProps {
  projectId: string
  offers: LiveOffer[]
  investorById: Map<string, LiveInvestor>
}

function SessionEndedBanner({ projectId, offers, investorById }: SessionEndedBannerProps) {
  const accepted = offers.filter((o) => o.status === 'accepted')
  return (
    <section className="mt-5 rounded-2xl border border-border bg-accent p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-white/85">
            Replay en préparation
          </p>
          <h3 className="mt-1 text-[18px] font-semibold sm:text-[20px]">
            Merci ! La session est terminée.
          </h3>
          <p className="mt-1 text-[13px] text-white/85">
            {accepted.length > 0
              ? `${accepted.length} offre${accepted.length > 1 ? 's' : ''} acceptée${accepted.length > 1 ? 's' : ''} : `
              : 'Aucune offre acceptée — le porteur peut négocier en différé.'}
            {accepted.length > 0 &&
              accepted
                .map((offer) => {
                  const investor = investorById.get(offer.investorId)
                  return investor ? `${investor.name} (${offer.amountLabel})` : offer.amountLabel
                })
                .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PitchLink to={`/projet/${projectId}`} variant="ghost" className="!bg-white/10 !text-white !border-white/30 hover:!bg-white/20">
            Voir la fiche projet
          </PitchLink>
          <PitchLink to="/feed" variant="primary">
            Retour au feed
          </PitchLink>
        </div>
      </div>
    </section>
  )
}
