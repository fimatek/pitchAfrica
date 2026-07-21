/**
 * Petit jeu d’icônes SVG inline — minimum requis pour le shell YouTube-like.
 * On évite une dépendance icônes pour rester ultra léger en 3G.
 */

import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function baseProps(size = 22): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
}

export function HamburgerIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

export function SearchIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function MicIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

export function PlayIcon({ size, ...props }: IconProps) {
  return (
    <svg
      width={size ?? 22}
      height={size ?? 22}
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
    >
      <path d="M8 5v14l11-7L8 5Z" />
    </svg>
  )
}

export function HomeIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-8.5Z" />
    </svg>
  )
}

export function TrendingIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M3 17 9 11l4 4 8-8" />
      <path d="M14 7h7v7" />
    </svg>
  )
}

export function LiveIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8" />
    </svg>
  )
}

export function BookmarkIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M6 4h12v17l-6-4-6 4V4Z" />
    </svg>
  )
}

export function ChatIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M21 12c0 4.5-4 7.5-9 7.5-1.4 0-2.7-.2-3.9-.6L3 21l1.4-4A7.4 7.4 0 0 1 3 12c0-4.5 4-7.5 9-7.5s9 3 9 7.5Z" />
    </svg>
  )
}

export function HeartIcon({
  filled,
  size,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={size ?? 22}
      height={size ?? 22}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M20.8 7.6a5 5 0 0 0-8.8-2.4 5 5 0 0 0-8.8 2.4c0 5.6 8.8 11 8.8 11s8.8-5.4 8.8-11Z" />
    </svg>
  )
}

export function ShareIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
      <path d="M16 6 12 2 8 6" />
      <path d="M12 2v14" />
    </svg>
  )
}

export function BellIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M18 16V11a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  )
}

export function PlusIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CloseIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function MoneyIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7 9v6M17 9v6" />
    </svg>
  )
}

export function CompassIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15 9-2 5-5 2 2-5 5-2Z" />
    </svg>
  )
}

export function SeedlingIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M12 20v-7" />
      <path d="M12 13c-4 0-7-3-7-7 4 0 7 3 7 7Z" />
      <path d="M12 13c4 0 7-3 7-7-4 0-7 3-7 7Z" />
    </svg>
  )
}

export function ChevronIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}

export function CheckIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="m5 12 5 5 9-11" />
    </svg>
  )
}

export function CalendarIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </svg>
  )
}

export function UploadIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M12 16V4M8 8l4-4 4 4M4 20h16" />
    </svg>
  )
}

export function StarIcon({
  filled,
  size,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={size ?? 22}
      height={size ?? 22}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m12 3 2.7 5.7 6.3.7-4.6 4.4 1.2 6.3L12 17.8 6.4 20.1l1.2-6.3L3 9.4l6.3-.7L12 3Z" />
    </svg>
  )
}

export function ChartIcon({ size, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4 4v16h16" />
      <path d="m7 14 3-4 3 3 5-7" />
    </svg>
  )
}
