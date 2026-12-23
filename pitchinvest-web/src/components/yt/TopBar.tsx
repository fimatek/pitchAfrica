/**
 * Barre supérieure inspirée de YouTube :
 * - Gauche  : hamburger (toggle sidebar) + logo PitchInvest
 * - Centre  : barre de recherche
 * - Droite  : Pitcher (CTA orange), notifications, langue, avatar
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { LanguageSwitcher } from '../LanguageSwitcher'
import { LogoMark } from '../LogoMark'
import { PitchLink } from '../PitchLink'
import type { LandingLang } from '../../content/landingCopy'
import { useAuth } from '../../context/AuthContext'
import { avatarInitials } from '../../lib/posterGradients'

import { HamburgerIcon, PlusIcon, SearchIcon } from './Icon'
import { NotificationsBell } from './NotificationsBell'
import { SearchBar } from './SearchBar'

interface TopBarProps {
  onToggleSidebar: () => void
  searchValue?: string
  onSearchChange?: (next: string) => void
  onSearchSubmit?: (next: string) => void
  lang: LandingLang
  onChangeLang: (lng: LandingLang) => void
}

export function TopBar({
  onToggleSidebar,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  lang,
  onChangeLang,
}: TopBarProps) {
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const initials = avatarInitials(profile?.full_name || user?.phone || user?.email || 'PI') || 'PI'
  const dashboardPath = profile?.role === 'porteur' ? '/entreprise' : '/investisseur'

  useEffect(() => {
    if (!menuOpen) return
    const handler = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const handleSubmit = (next: string) => {
    if (onSearchSubmit) {
      onSearchSubmit(next)
      return
    }
    navigate(`/feed${next ? `?q=${encodeURIComponent(next)}` : ''}`)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white">
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Ouvrir/fermer la barre latérale"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-strong"
          >
            <HamburgerIcon />
          </button>
          <LogoMark to="/" compact />
        </div>

        <div className="hidden flex-1 justify-center px-4 md:flex">
          <div className="w-full max-w-[640px]">
            <SearchBar
              value={searchValue}
              onChange={onSearchChange}
              onSubmit={handleSubmit}
            />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => navigate('/feed')}
            aria-label="Rechercher"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-strong md:hidden"
          >
            <SearchIcon />
          </button>

          <PitchLink to="/entreprise" variant="subtle" className="hidden sm:inline-flex">
            <PlusIcon size={18} />
            <span>Pitcher</span>
          </PitchLink>

          <NotificationsBell />

          <div className="hidden md:block">
            <LanguageSwitcher dense onChange={onChangeLang} value={lang} />
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label={user ? 'Mon profil' : 'Se connecter'}
              onClick={() => {
                if (!user) {
                  navigate('/inscription')
                  return
                }
                setMenuOpen((open) => !open)
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white hover:bg-accent-dark"
            >
              {user ? initials : 'PI'}
            </button>
            {menuOpen && user && (
              <div className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
                <div className="border-b border-border px-4 py-3">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {profile?.full_name ?? 'Compte PitchInvest'}
                  </p>
                  <p className="truncate text-[12px] text-ink-muted">
                    {profile?.role === 'porteur' ? 'Porteur de projet' : 'Investisseur'}
                  </p>
                </div>
                <button
                  type="button"
                  className="block w-full px-4 py-2.5 text-left text-[13px] text-ink hover:bg-surface-dim"
                  onClick={() => {
                    setMenuOpen(false)
                    navigate(dashboardPath)
                  }}
                >
                  Mon espace
                </button>
                <button
                  type="button"
                  className="block w-full px-4 py-2.5 text-left text-[13px] text-ink hover:bg-surface-dim"
                  onClick={() => {
                    setMenuOpen(false)
                    void signOut().then(() => navigate('/'))
                  }}
                >
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recherche mobile sous la barre lorsque la TopBar passe en mode compact */}
      <div className="px-3 pb-3 md:hidden">
        <SearchBar
          value={searchValue}
          onChange={onSearchChange}
          onSubmit={handleSubmit}
        />
      </div>
    </header>
  )
}
