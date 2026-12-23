/**
 * Sidebar style YouTube — rail persistant en desktop, drawer en mobile.
 */

import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import {
  BookmarkIcon,
  ChatIcon,
  CloseIcon,
  CompassIcon,
  HomeIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  PlusIcon,
  SeedlingIcon,
  TrendingIcon,
} from './Icon'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

interface NavItem {
  to: string
  label: string
  icon: ReactNode
  /** Égalité stricte pour mettre en surbrillance. */
  exact?: boolean
}

const PRIMARY: NavItem[] = [
  { to: '/', label: 'Accueil', icon: <HomeIcon />, exact: true },
  { to: '/feed', label: 'Explorer le feed', icon: <CompassIcon /> },
  { to: '/feed?sort=trending', label: 'Tendances', icon: <TrendingIcon /> },
  { to: '/feed?status=deal_encours', label: 'Pitchs live', icon: <LiveIcon /> },
  { to: '/feed?status=finance', label: 'Récemment financés', icon: <MoneyIcon /> },
  { to: '/feed?saved=true', label: 'Projets sauvegardés', icon: <BookmarkIcon /> },
]

const CATEGORIES = [
  { key: 'Agri-food', label: 'Agri-food' },
  { key: 'Tech', label: 'Tech' },
  { key: 'Santé', label: 'Santé' },
  { key: 'Éducation', label: 'Éducation' },
  { key: 'Logistique', label: 'Logistique' },
  { key: 'Énergie', label: 'Énergie' },
]

const SECONDARY: NavItem[] = [
  { to: '/entreprise', label: 'Mon espace pitcheur', icon: <PlusIcon /> },
  { to: '/investisseur', label: 'Mon espace investisseur', icon: <SeedlingIcon /> },
  { to: '/feed?community=true', label: 'Communauté', icon: <ChatIcon /> },
]

function SidebarItem({ item, onClose }: { item: NavItem; onClose: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.exact}
      onClick={onClose}
      className={({ isActive }) =>
        [
          'flex items-center gap-5 rounded-lg px-3 py-2 text-[14px]',
          isActive
            ? 'bg-surface-strong font-medium text-ink'
            : 'text-ink hover:bg-surface-strong',
        ].join(' ')
      }
    >
      <span className="text-ink-muted">{item.icon}</span>
      <span>{item.label}</span>
    </NavLink>
  )
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const activeSector = params.get('sector') ?? ''

  return (
    <>
      {/* Overlay drawer mobile */}
      <div
        aria-hidden={!open}
        className={[
          'fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onClose}
      />

      <aside
        aria-label="Navigation latérale"
        className={[
          'fixed left-0 top-0 z-40 h-full w-64 bg-white pt-3 transition-transform lg:sticky lg:top-14 lg:z-10 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 lg:border-r lg:border-border',
          open ? 'translate-x-0 shadow-xl lg:shadow-none' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex items-center justify-between px-3 pb-3 lg:hidden">
          <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            <PlayIcon size={18} className="text-brand" />
            PitchInvest
          </span>
          <button
            type="button"
            aria-label="Fermer la barre latérale"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-strong"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <nav className="flex h-[calc(100%-3.5rem)] flex-col gap-1 overflow-y-auto px-2 pb-6 lg:h-full">
          {PRIMARY.map((item) => (
            <SidebarItem key={item.to} item={item} onClose={onClose} />
          ))}

          <hr className="my-3 border-border" />

          <p className="px-3 pb-1 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
            Catégories
          </p>
          {CATEGORIES.map((cat) => {
            const to = `/feed?sector=${encodeURIComponent(cat.key)}`
            const isActive = activeSector === cat.key
            return (
              <NavLink
                key={cat.key}
                to={to}
                onClick={onClose}
                className={[
                  'flex items-center gap-5 rounded-lg px-3 py-2 text-[14px]',
                  isActive
                    ? 'bg-brand-soft font-medium text-brand'
                    : 'text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <span
                  aria-hidden
                  className={[
                    'flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold',
                    isActive ? 'bg-brand text-white' : 'bg-surface-strong text-ink-muted',
                  ].join(' ')}
                >
                  {cat.label[0]}
                </span>
                {cat.label}
              </NavLink>
            )
          })}

          <hr className="my-3 border-border" />

          <p className="px-3 pb-1 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
            Communauté
          </p>
          {SECONDARY.map((item) => (
            <SidebarItem key={item.to} item={item} onClose={onClose} />
          ))}

          <hr className="my-3 border-border" />

          <p className="px-3 pb-2 text-[11px] leading-snug text-ink-muted">
            PitchInvest · pitchs, offres et lives synchronisés.
            <br />
            Connectez-vous pour publier, investir et payer.
          </p>
        </nav>
      </aside>
    </>
  )
}
