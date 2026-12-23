/**
 * Contexte d'auth PitchInvest — abstraction au-dessus de Supabase.
 *
 * Comportement :
 *  - Si Supabase est configuré (`isSupabaseConfigured`), on relie session/OTP au
 *    backend réel.
 *  - Sinon, on retombe sur un mode "mock" purement local : la promesse est
 *    résolue immédiatement, et l'utilisateur est synthétisé en mémoire.
 *
 * Ce contexte expose :
 *  - `sendOtp(phone)` / `verifyOtp(phone, code)` : SMS OTP.
 *  - `sendEmailOtp(email)` / `verifyEmailOtp(email, code)` : repli e-mail si le
 *    provider téléphone n'est pas encore activé côté Supabase.
 *  - `signOut()` : déconnecte.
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

import { getMyProfile } from '../lib/api/profiles'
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
  profile: AuthUserProfile | null
  loading: boolean
  error: string | null
  /** `true` une fois `sendOtp` / `sendEmailOtp` résolu avec succès. */
  otpSent: boolean
}

interface AuthContextValue extends AuthState {
  sendOtp: (phone: string) => Promise<void>
  verifyOtp: (phone: string, token: string) => Promise<AuthUserLike | null>
  sendEmailOtp: (email: string) => Promise<void>
  verifyEmailOtp: (email: string, token: string) => Promise<AuthUserLike | null>
  signOut: () => Promise<void>
  upsertProfile: (payload: AuthUserProfile) => Promise<void>
  refreshProfile: () => Promise<void>
  resetState: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toAuthUser(user: { id: string; phone?: string | null; email?: string | null }): AuthUserLike {
  return {
    id: user.id,
    phone: user.phone ?? null,
    email: user.email ?? null,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode: AuthMode = isSupabaseConfigured ? 'supabase' : 'mock'
  const [user, setUser] = useState<AuthUserLike | null>(null)
  const [profile, setProfile] = useState<AuthUserProfile | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const [otpSent, setOtpSent] = useState(false)

  const hydrateProfile = useCallback(async (userId: string | undefined) => {
    if (!userId || !isSupabaseConfigured) {
      setProfile(null)
      return
    }
    try {
      const next = await getMyProfile(userId)
      setProfile(next)
    } catch {
      setProfile(null)
    }
  }, [])

  // Hydrate la session existante (rafraîchissement de page).
  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const session = data.session
      if (session?.user) {
        const nextUser = toAuthUser(session.user)
        setUser(nextUser)
        await hydrateProfile(nextUser.id)
      }
      if (mounted) setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      if (session?.user) {
        const nextUser = toAuthUser(session.user)
        setUser(nextUser)
        void hydrateProfile(nextUser.id)
      } else {
        setUser(null)
        setProfile(null)
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [hydrateProfile])

  const sendOtp = useCallback(async (phone: string) => {
    setError(null)
    setLoading(true)
    setOtpSent(false)
    try {
      const supabase = getSupabase()
      if (!supabase) {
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

  const sendEmailOtp = useCallback(async (email: string) => {
    setError(null)
    setLoading(true)
    setOtpSent(false)
    try {
      const supabase = getSupabase()
      if (!supabase) {
        await new Promise((r) => setTimeout(r, 700))
        setOtpSent(true)
        return
      }
      const { error: err } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/inscription`,
        },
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
        const verified = data.user ? toAuthUser(data.user) : null
        if (verified) {
          setUser(verified)
          await hydrateProfile(verified.id)
        }
        return verified
      } catch (err) {
        setError(humanError(err))
        throw err
      } finally {
        setLoading(false)
      }
    },
    [hydrateProfile],
  )

  const verifyEmailOtp = useCallback(
    async (email: string, token: string): Promise<AuthUserLike | null> => {
      setError(null)
      setLoading(true)
      try {
        const supabase = getSupabase()
        if (!supabase) {
          await new Promise((r) => setTimeout(r, 400))
          const synthetic: AuthUserLike = {
            id: `mock-${Date.now().toString(36)}`,
            phone: null,
            email,
          }
          setUser(synthetic)
          return synthetic
        }
        const normalizedEmail = email.trim().toLowerCase()
        const normalizedToken = token.trim()
        const types = ['email', 'signup', 'magiclink'] as const
        let data: { user: { id: string; phone?: string | null; email?: string | null } | null } | null =
          null
        let lastError: unknown = null
        for (const type of types) {
          const result = await supabase.auth.verifyOtp({
            email: normalizedEmail,
            token: normalizedToken,
            type,
          })
          if (!result.error) {
            data = result.data
            lastError = null
            break
          }
          lastError = result.error
        }
        if (lastError) throw lastError
        if (!data) throw new Error('Vérification OTP impossible.')
        const verified = data.user ? toAuthUser(data.user) : null
        if (verified) {
          setUser(verified)
          await hydrateProfile(verified.id)
        }
        return verified
      } catch (err) {
        setError(humanError(err))
        throw err
      } finally {
        setLoading(false)
      }
    },
    [hydrateProfile],
  )

  const signOut = useCallback(async () => {
    setLoading(true)
    try {
      const supabase = getSupabase()
      if (supabase) {
        await supabase.auth.signOut()
      }
      setUser(null)
      setProfile(null)
      setOtpSent(false)
    } finally {
      setLoading(false)
    }
  }, [])

  const upsertProfile = useCallback(
    async (payload: AuthUserProfile) => {
      const supabase = getSupabase()
      if (!supabase) return
      const { data } = await supabase.auth.getUser()
      const current = data.user
      if (!current) {
        throw new Error('Connectez-vous avant d’enregistrer le profil.')
      }
      const { error: err } = await supabase
        .from('profiles')
        .upsert(
          {
            id: current.id,
            ...payload,
            phone: payload.phone ?? current.phone ?? null,
          },
          { onConflict: 'id' },
        )
      if (err) {
        setError(humanError(err))
        throw err
      }
      setProfile(payload)
    },
    [],
  )

  const refreshProfile = useCallback(async () => {
    await hydrateProfile(user?.id)
  }, [hydrateProfile, user?.id])

  const resetState = useCallback(() => {
    setError(null)
    setOtpSent(false)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      user,
      profile,
      loading,
      error,
      otpSent,
      sendOtp,
      verifyOtp,
      sendEmailOtp,
      verifyEmailOtp,
      signOut,
      upsertProfile,
      refreshProfile,
      resetState,
    }),
    [
      mode,
      user,
      profile,
      loading,
      error,
      otpSent,
      sendOtp,
      verifyOtp,
      sendEmailOtp,
      verifyEmailOtp,
      signOut,
      upsertProfile,
      refreshProfile,
      resetState,
    ],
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
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Une erreur inconnue est survenue.'

  if (/rate limit|over_email_send_rate_limit|429/i.test(raw)) {
    return 'Trop de codes e-mail ont été demandés. Attendez environ une heure, puis réessayez.'
  }
  if (/phone provider|Unsupported phone|phone_provider_disabled/i.test(raw)) {
    return 'L’envoi SMS n’est pas activé sur ce projet.'
  }
  if (/sms|africastalking|hook/i.test(raw)) {
    return `L’envoi SMS a échoué · ${raw}`
  }
  return raw
}
