/**
 * Contexte d'auth PitchInvest — abstraction au-dessus de Supabase.
 *
 * Comportement :
 *  - Si Supabase est configuré (`isSupabaseConfigured`), on relie session/OTP au
 *    backend réel.
 *  - Sinon, on retombe sur un mode "mock" purement local : la promesse est
 *    résolue immédiatement, et l'utilisateur est synthétisé en mémoire.
 *
 * Ce contexte volontairement minimaliste expose 4 actions :
 *  - `sendOtp(phone)` : envoie le SMS (ou simule l'envoi).
 *  - `verifyOtp(phone, code)` : valide le code et hydrate `user`.
 *  - `signOut()` : déconnecte côté Supabase (ou efface le mock local).
 *  - `upsertProfile(payload)` : enregistre/écrase la ligne `public.profiles`.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { getSupabase, type AuthUserLike } from '../lib/supabase'
import { isSupabaseConfigured } from '../lib/env'

export type AuthMode = 'supabase' | 'mock'

export interface AuthUserProfile {
  role: 'porteur' | 'investisseur'
  full_name: string
  country?: string
  phone?: string
  preferred_lang: string
  sectors?: string[]
  countries?: string[]
  ticket_bucket?: string
  amount_bucket?: string
  bio?: string
  accept_tos: boolean
}

interface AuthState {
  mode: AuthMode
  user: AuthUserLike | null
  loading: boolean
  error: string | null
  /** `true` une fois `sendOtp` résolu avec succès. */
  otpSent: boolean
}

interface AuthContextValue extends AuthState {
  sendOtp: (phone: string) => Promise<void>
  verifyOtp: (phone: string, token: string) => Promise<AuthUserLike | null>
  signOut: () => Promise<void>
  upsertProfile: (payload: AuthUserProfile) => Promise<void>
  resetState: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode: AuthMode = isSupabaseConfigured ? 'supabase' : 'mock'
  const [user, setUser] = useState<AuthUserLike | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [otpSent, setOtpSent] = useState(false)

  // Hydrate la session existante (rafraîchissement de page).
  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return

    let mounted = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      const session = data.session
      if (session?.user) {
        setUser({
          id: session.user.id,
          phone: session.user.phone ?? null,
          email: session.user.email ?? null,
        })
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      if (session?.user) {
        setUser({
          id: session.user.id,
          phone: session.user.phone ?? null,
          email: session.user.email ?? null,
        })
      } else {
        setUser(null)
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const sendOtp = useCallback(async (phone: string) => {
    setError(null)
    setLoading(true)
    setOtpSent(false)
    try {
      const supabase = getSupabase()
      if (!supabase) {
        // Mode mock — délai artificiel pour reproduire l'UX réelle.
        await new Promise((r) => setTimeout(r, 700))
        setOtpSent(true)
        return
      }
      const normalized = normalizePhone(phone)
      const { error: err } = await supabase.auth.signInWithOtp({
        phone: normalized,
        options: { channel: 'sms' },
      })
      if (err) throw err
      setOtpSent(true)
    } catch (err) {
      setError(humanError(err))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const verifyOtp = useCallback(
    async (phone: string, token: string): Promise<AuthUserLike | null> => {
      setError(null)
      setLoading(true)
      try {
        const supabase = getSupabase()
        if (!supabase) {
          await new Promise((r) => setTimeout(r, 400))
          const synthetic: AuthUserLike = {
            id: `mock-${Date.now().toString(36)}`,
            phone,
            email: null,
          }
          setUser(synthetic)
          return synthetic
        }
        const normalized = normalizePhone(phone)
        const { data, error: err } = await supabase.auth.verifyOtp({
          phone: normalized,
          token: token.trim(),
          type: 'sms',
        })
        if (err) throw err
        const verified = data.user
          ? {
              id: data.user.id,
              phone: data.user.phone ?? null,
              email: data.user.email ?? null,
            }
          : null
        if (verified) setUser(verified)
        return verified
      } catch (err) {
        setError(humanError(err))
        throw err
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    setLoading(true)
    try {
      const supabase = getSupabase()
      if (supabase) {
        await supabase.auth.signOut()
      }
      setUser(null)
      setOtpSent(false)
    } finally {
      setLoading(false)
    }
  }, [])

  const upsertProfile = useCallback(
    async (payload: AuthUserProfile) => {
      const supabase = getSupabase()
      if (!supabase || !user) return
      const { error: err } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            ...payload,
            phone: payload.phone ?? user.phone ?? null,
          },
          { onConflict: 'id' },
        )
      if (err) {
        setError(humanError(err))
        throw err
      }
    },
    [user],
  )

  const resetState = useCallback(() => {
    setError(null)
    setOtpSent(false)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      user,
      loading,
      error,
      otpSent,
      sendOtp,
      verifyOtp,
      signOut,
      upsertProfile,
      resetState,
    }),
    [mode, user, loading, error, otpSent, sendOtp, verifyOtp, signOut, upsertProfile, resetState],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth() doit être utilisé à l’intérieur d’<AuthProvider>.')
  }
  return ctx
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Utilitaires
 * ──────────────────────────────────────────────────────────────────────────── */

/** Force le format E.164 (+225XXXXXXXX) attendu par Supabase Auth. */
function normalizePhone(raw: string): string {
  const trimmed = raw.trim().replace(/\s/g, '')
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/[^\d]/g, '')
  }
  return '+' + trimmed.replace(/[^\d]/g, '')
}

function humanError(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  return 'Une erreur inconnue est survenue.'
}
