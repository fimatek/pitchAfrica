import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/env'

import { PitchLink } from './PitchLink'
import { AppShell } from './yt/AppShell'
import type { LandingLang } from '../content/landingCopy'

interface RequireAuthProps {
  children: ReactNode
  lang: LandingLang
  onChangeLang: (lng: LandingLang) => void
  roleHint?: 'porteur' | 'investisseur'
}

export function RequireAuth({
  children,
  lang,
  onChangeLang,
  roleHint,
}: RequireAuthProps) {
  const { user, profile, loading } = useAuth()

  if (!isSupabaseConfigured) return <>{children}</>

  if (loading) {
    return (
      <AppShell lang={lang} onChangeLang={onChangeLang}>
        <div className="mx-auto w-full max-w-3xl px-4 py-16">
          <div className="h-24 animate-pulse rounded-2xl bg-surface-strong" />
        </div>
      </AppShell>
    )
  }

  if (!user) {
    const roleQuery = roleHint ? `?role=${roleHint}` : ''
    return (
      <AppShell lang={lang} onChangeLang={onChangeLang}>
        <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
          <h1 className="text-[24px] font-bold text-accent">Connexion requise</h1>
          <p className="mt-3 text-[14px] text-ink-muted">
            Connectez-vous pour accéder à cet espace et retrouver vos pitchs, offres et paiements.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <PitchLink to={`/inscription${roleQuery}`} variant="primary">
              Se connecter
            </PitchLink>
            <PitchLink to="/feed" variant="secondary">
              Explorer le feed
            </PitchLink>
          </div>
        </div>
      </AppShell>
    )
  }

  if (!profile) {
    const roleQuery = roleHint ? `?role=${roleHint}` : ''
    return (
      <AppShell lang={lang} onChangeLang={onChangeLang}>
        <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
          <h1 className="text-[24px] font-bold text-accent">Profil à compléter</h1>
          <p className="mt-3 text-[14px] text-ink-muted">
            Terminez l’inscription pour activer votre espace personnel.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to={`/inscription${roleQuery}`}
              className="rounded-full bg-brand px-5 py-2 text-[14px] font-semibold text-white hover:bg-brand-dark"
            >
              Compléter mon profil
            </Link>
          </div>
        </div>
      </AppShell>
    )
  }

  return <>{children}</>
}
