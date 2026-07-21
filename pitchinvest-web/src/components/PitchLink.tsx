/**
 * Lien routé qui reprend exactement le style visuel de PitchButton.
 */

import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

import type { PitchButtonVariant } from './PitchButton'
import { combinePitchClasses } from './PitchButton'

type PitchLinkProps = Omit<LinkProps, 'className'> & {
  variant?: PitchButtonVariant
  stretch?: boolean
  icon?: ReactNode
  className?: string
}

export function PitchLink({
  variant = 'primary',
  stretch,
  icon,
  className,
  children,
  ...rest
}: PitchLinkProps) {
  return (
    <Link
      {...rest}
      className={combinePitchClasses(
        variant,
        [stretch ? 'w-full' : '', className ?? ''].join(' ').trim(),
      )}
    >
      {icon}
      {children}
    </Link>
  )
}
