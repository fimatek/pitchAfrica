/**
 * Boutons partagés — style direct inspiré de YouTube (peu d’ombre, formes nettes).
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type PitchButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'subtle'
  | 'icon'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none'

const SIZE = 'px-4 py-2 text-[14px]'
const SIZE_ICON = 'h-10 w-10 text-[18px]'

const VARIANTS: Record<PitchButtonVariant, string> = {
  primary: `${SIZE} bg-brand text-white hover:bg-brand-dark focus-visible:outline-brand`,
  secondary: `${SIZE} bg-accent text-white hover:bg-accent-dark focus-visible:outline-accent`,
  ghost: `${SIZE} border border-border bg-white text-ink hover:bg-surface-strong focus-visible:outline-accent`,
  subtle: `${SIZE} bg-surface-strong text-ink hover:bg-border focus-visible:outline-accent`,
  icon: `${SIZE_ICON} bg-transparent text-ink hover:bg-surface-strong focus-visible:outline-accent`,
}

/** Concatène les classes Tailwind communes aux boutons et liens. */
export function combinePitchClasses(
  variant?: PitchButtonVariant,
  extras?: string,
): string {
  return [base, VARIANTS[variant ?? 'primary'], extras ?? '']
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface PitchButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PitchButtonVariant
  fullWidth?: boolean
  icon?: ReactNode
}

export function PitchButton({
  variant = 'primary',
  children,
  className,
  icon,
  fullWidth,
  ...rest
}: PitchButtonProps) {
  return (
    <button
      type="button"
      className={combinePitchClasses(
        variant,
        [fullWidth ? 'w-full' : '', className ?? ''].join(' ').trim(),
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
