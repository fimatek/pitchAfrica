/**
 * Squelette commun aux écrans authentifiés (feed, futur dashboard) :
 * TopBar fixe + Sidebar drawer + zone principale fluide.
 */

import { useState, type ReactNode } from 'react'

import type { LandingLang } from '../../content/landingCopy'

import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

interface AppShellProps {
  children: ReactNode
  lang: LandingLang
  onChangeLang: (lng: LandingLang) => void
  searchValue?: string
  onSearchChange?: (next: string) => void
  onSearchSubmit?: (next: string) => void
}

export function AppShell({
  children,
  lang,
  onChangeLang,
  searchValue,
  onSearchChange,
  onSearchSubmit,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-surface text-ink">
      <TopBar
        lang={lang}
        onChangeLang={onChangeLang}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
      />

      <div className="flex">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="min-w-0 flex-1 bg-surface">{children}</main>
      </div>
    </div>
  )
}
