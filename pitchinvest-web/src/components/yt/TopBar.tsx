/**
 * Barre supérieure inspirée de YouTube :
 * - Gauche  : hamburger (toggle sidebar) + logo PitchInvest
 * - Centre  : barre de recherche
 * - Droite  : Pitcher (CTA orange), notifications, langue, avatar
 */

import { useNavigate } from 'react-router-dom'

import { LanguageSwitcher } from '../LanguageSwitcher'
import { LogoMark } from '../LogoMark'
import { PitchButton } from '../PitchButton'
import { PitchLink } from '../PitchLink'
import type { LandingLang } from '../../content/landingCopy'

import { BellIcon, HamburgerIcon, PlusIcon, SearchIcon } from './Icon'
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

          <PitchButton
            aria-label="Notifications (maquette)"
            variant="icon"
            onClick={() =>
              window.alert(
                'Notifications fictives : nouvelle offre, rappel pitch live, projet financé.',
              )
            }
          >
            <BellIcon />
          </PitchButton>

          <div className="hidden md:block">
            <LanguageSwitcher dense onChange={onChangeLang} value={lang} />
          </div>

          <button
            type="button"
            aria-label="Mon profil (maquette)"
            onClick={() => window.alert('Profil utilisateur : à brancher après auth OTP.')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white hover:bg-accent-dark"
          >
            PA
          </button>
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
