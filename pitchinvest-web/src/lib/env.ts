/**
 * Lecture centralisée des variables d'environnement Vite (`import.meta.env`).
 *
 * Pourquoi un module dédié ?
 *  1. Une seule source de vérité — pas de double `import.meta.env.VITE_…` dispersé.
 *  2. Des flags `isXxxConfigured` qui permettent au reste de l'app de basculer
 *     élégamment entre mode mock (par défaut, démo) et mode backend réel.
 *  3. Aucune erreur à l'exécution si les variables manquent : on logge un warning
 *     en dev et on retombe sur le comportement maquette.
 */

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

const FLW_PUBLIC_KEY = (import.meta.env.VITE_FLUTTERWAVE_PUBLIC_KEY ?? '').trim()
const FLW_REDIRECT_URL = (
  import.meta.env.VITE_FLUTTERWAVE_REDIRECT_URL ?? ''
).trim()

export const env = {
  supabase: {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
  },
  flutterwave: {
    publicKey: FLW_PUBLIC_KEY,
    redirectUrl: FLW_REDIRECT_URL || undefined,
  },
} as const

/** `true` dès que l'URL Supabase et la clé anonyme sont fournies. */
export const isSupabaseConfigured: boolean =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20

/** `true` dès qu'une clé publique sandbox/live Flutterwave est fournie. */
export const isFlutterwaveConfigured: boolean =
  FLW_PUBLIC_KEY.startsWith('FLWPUBK')

if (import.meta.env.DEV) {
  if (!isSupabaseConfigured) {
    console.info(
      '[PitchInvest] Supabase non configuré — OTP en mode maquette. ' +
        'Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env.local.',
    )
  }
  if (!isFlutterwaveConfigured) {
    console.info(
      '[PitchInvest] Flutterwave non configuré — escrow en mode maquette. ' +
        'Renseignez VITE_FLUTTERWAVE_PUBLIC_KEY dans .env.local.',
    )
  }
}
