/**
 * Scène live réelle — LiveKit WebRTC.
 *
 * Remplace les tiles CSS simulées quand `VITE_LIVEKIT_URL` est configurée :
 *  - grille des participants publiant caméra / partage d'écran (porteur + jury)
 *  - contrôles micro / caméra / écran pour les rôles publisher
 *  - compteur de participants réel remonté au parent
 */

import { useEffect, useState } from 'react'
import {
  ControlBar,
  GridLayout,
  LiveKitRoom,
  ParticipantTile,
  RoomAudioRenderer,
  useParticipants,
  useTracks,
} from '@livekit/components-react'
import '@livekit/components-styles'
import { Track } from 'livekit-client'

import { fetchLiveToken, type LiveTokenGrant } from '../../lib/api/live'

interface LiveKitStageProps {
  sessionId: string
  /** Rôle souhaité — le serveur rétrograde en `spectator` si non autorisé. */
  requestedRole: 'porter' | 'jury' | 'spectator'
  onParticipantCount?: (count: number) => void
  onGrantedRole?: (role: LiveTokenGrant['role']) => void
}

export function LiveKitStage({
  sessionId,
  requestedRole,
  onParticipantCount,
  onGrantedRole,
}: LiveKitStageProps) {
  const [grant, setGrant] = useState<LiveTokenGrant | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setGrant(null)
    setError(null)
    fetchLiveToken(sessionId, requestedRole)
      .then((next) => {
        if (cancelled) return
        setGrant(next)
        onGrantedRole?.(next.role)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, requestedRole])

  if (error) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-border bg-black text-center text-[14px] text-white/85">
        <div>
          <p className="font-semibold">Connexion au live impossible</p>
          <p className="mt-1 text-white/60">{error}</p>
        </div>
      </div>
    )
  }

  if (!grant) {
    return (
      <div className="flex aspect-video w-full animate-pulse items-center justify-center rounded-2xl bg-black text-[14px] text-white/70">
        Connexion à la salle live…
      </div>
    )
  }

  const canPublish = grant.role === 'porter' || grant.role === 'jury'

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-black" data-lk-theme="default">
      <LiveKitRoom
        serverUrl={grant.url}
        token={grant.token}
        connect
        video={canPublish}
        audio={canPublish}
        style={{ height: 'auto' }}
      >
        <StageTracks onParticipantCount={onParticipantCount} />
        <RoomAudioRenderer />
        {canPublish && (
          <ControlBar
            variation="minimal"
            controls={{ camera: true, microphone: true, screenShare: true, leave: true }}
          />
        )}
      </LiveKitRoom>
    </div>
  )
}

function StageTracks({
  onParticipantCount,
}: {
  onParticipantCount?: (count: number) => void
}) {
  const participants = useParticipants()
  useEffect(() => {
    onParticipantCount?.(participants.length)
  }, [participants.length, onParticipantCount])

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  )

  return (
    <GridLayout tracks={tracks} style={{ minHeight: '360px' }}>
      <ParticipantTile />
    </GridLayout>
  )
}
