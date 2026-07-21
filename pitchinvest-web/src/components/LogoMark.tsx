/**
 * Logo PitchInvest — play orange + wordmark teal façon plateforme vidéo.
 */

import { Link } from 'react-router-dom'

interface LogoMarkProps {
  /** Ancre vers l’accueil. */
  to?: string
  /** Taille compacte (header dense). */
  compact?: boolean
}

export function LogoMark({ to, compact }: LogoMarkProps) {
  const wordmarkSize = compact ? 'text-[18px]' : 'text-[20px]'
  const badgeSize = compact ? 'h-8 w-8' : 'h-9 w-9'

  const content = (
    <span className="flex items-center gap-2">
      <span
        className={`flex ${badgeSize} items-center justify-center rounded-xl bg-brand`}
        aria-hidden
      >
        <svg
          className="h-4 w-4 translate-x-[1px] text-white"
          viewBox="0 0 14 14"
          fill="currentColor"
        >
          <path d="M3.5 1.5v11l9-5.5-9-5.5Z" />
        </svg>
      </span>
      <span className={`${wordmarkSize} font-bold tracking-tight text-accent`}>
        Pitch<span className="text-brand">Invest</span>
      </span>
    </span>
  )

  if (to) {
    return (
      <Link
        to={to}
        className="inline-flex shrink-0 items-center"
        aria-label="PitchInvest · accueil"
      >
        {content}
      </Link>
    )
  }

  return (
    <span className="inline-flex shrink-0 items-center" aria-label="PitchInvest">
      {content}
    </span>
  )
}
