/**
 * Onboarding PitchInvest — 4 étapes guidées par illustrations, multilingue (5 langues).
 *
 *  Étape 1 : Identité (rôle + nom + pays)
 *  Étape 2 : Confirmation SMS ou e-mail selon le canal choisi
 *  Étape 3 : Profil métier (secteur / montant / bio · porteur OU investisseur)
 *  Étape 4 : Préférences (langue, notifications, CGU) puis redirection
 *
 * Toute la copy passe par `ONBOARDING_COPY[lang]`. Le sélecteur de langue
 * dans la TopBar et le picker d'étape 4 sont synchronisés sur `form.preferredLang`.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { LogoMark } from '../components/LogoMark'
import { OnboardingIllustration, type IllustrationKind } from '../components/onboarding/OnboardingIllustration'
import { PitchButton } from '../components/PitchButton'
import { useAuth } from '../context/AuthContext'
import {
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  LiveIcon,
  MoneyIcon,
  SeedlingIcon,
  StarIcon,
} from '../components/yt/Icon'
import {
  AMOUNT_BUCKETS_PORTEUR,
  CAMPAIGN_WEEKS_OPTIONS,
  COUNTRY_OPTIONS,
  DIAL_CODES,
  EMPTY_FORM,
  ONBOARDING_SECTORS,
  ONBOARDING_STEPS,
  TICKET_BUCKETS,
  stepErrorKey,
  validateStep,
  type CampaignWeeks,
  type OnboardingForm,
  type OnboardingRole,
} from '../content/onboarding'
import {
  ONBOARDING_COPY,
  interpolate,
  type OnboardingCopy,
} from '../content/onboardingCopy'
import { LANG_ORDER, LANDING_COPY, type LandingLang } from '../content/landingCopy'
import { formatCount } from '../lib/formatters'

const TOTAL_STEPS = ONBOARDING_STEPS.length

export function OnboardingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const auth = useAuth()

  const initialRole = parseRole(searchParams.get('role'))
  const initialLang = parseLang(searchParams.get('lang'))

  const [form, setForm] = useState<OnboardingForm>(() => ({
    ...EMPTY_FORM,
    role: initialRole,
    preferredLang: initialLang,
    authChannel: auth.mode === 'supabase' ? 'email' : 'phone',
  }))
  const [step, setStep] = useState<number>(0)
  const [showError, setShowError] = useState(false)
  const [otpError, setOtpError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const copy = ONBOARDING_COPY[form.preferredLang]

  // Redirection finale vers le dashboard correspondant.
  useEffect(() => {
    if (step >= TOTAL_STEPS) {
      const next = form.role === 'investisseur' ? '/investisseur' : '/entreprise'
      navigate(`${next}?welcome=1`)
    }
  }, [step, form.role, navigate])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setShowError(false)
    setOtpError(null)
  }, [step])

  const stepValid = (step === 1 && Boolean(auth.user)) || validateStep(step, form)
  const errorKey = stepErrorKey(step, form)
  const errorMessage = errorKey ? copy.errors[errorKey] : null

  function update<K extends keyof OnboardingForm>(key: K, value: OnboardingForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function toggleSector(sector: string) {
    setForm((current) => {
      const exists = current.sectorsOfInterest.includes(sector)
      return {
        ...current,
        sectorsOfInterest: exists
          ? current.sectorsOfInterest.filter((s) => s !== sector)
          : [...current.sectorsOfInterest, sector],
      }
    })
  }

  function toggleCountry(country: string) {
    setForm((current) => {
      const exists = current.countriesOfInterest.includes(country)
      return {
        ...current,
        countriesOfInterest: exists
          ? current.countriesOfInterest.filter((c) => c !== country)
          : [...current.countriesOfInterest, country],
      }
    })
  }

  function pickRole(role: OnboardingRole) {
    setForm((current) => ({ ...current, role }))
  }

  function pickCountry(country: (typeof COUNTRY_OPTIONS)[number]) {
    setForm((current) => ({
      ...current,
      country: country.label,
      countryFlag: country.flag,
      dialCode: country.defaultDial,
    }))
  }

  async function requestOtp() {
    setOtpError(null)
    try {
      if (form.authChannel === 'email') {
        if (!form.email.includes('@')) return
        await auth.sendEmailOtp(form.email)
        return
      }
      if (!form.phone.replace(/\D/g, '')) return
      await auth.sendOtp(`${form.dialCode}${form.phone}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error('[PitchInvest] sendOtp failed:', err)
      if (/phone provider|Unsupported phone|sms n’est pas activé|phone_provider_disabled/i.test(message)) {
        setOtpError(
          'Le SMS n’est pas encore activé sur ce projet. Utilisez un e-mail pour recevoir le code.',
        )
        return
      }
      setOtpError(message.startsWith('Trop de codes') || message.startsWith('L’envoi')
        ? message
        : `Envoi OTP impossible · ${message}`)
    }
  }

  async function goNext() {
    if (!stepValid) {
      setShowError(true)
      return
    }
    setShowError(false)

    // Étape 1 : on doit valider l'OTP côté Supabase avant de passer à l'étape 2.
    if (step === 1 && auth.user) {
      setStep((current) => current + 1)
      return
    }

    if (step === 1) {
      setSubmitting(true)
      try {
        const result =
          form.authChannel === 'email'
            ? await auth.verifyEmailOtp(form.email, form.otp)
            : await auth.verifyOtp(`${form.dialCode}${form.phone}`, form.otp)
        if (!result) {
          setOtpError('Code OTP invalide.')
          return
        }
      } catch (err) {
        setOtpError(
          err instanceof Error ? err.message : 'Vérification OTP impossible.',
        )
        return
      } finally {
        setSubmitting(false)
      }
    }

    // Étape 3 (dernière) : persistance du profil (no-op en mode mock).
    if (step === TOTAL_STEPS - 1) {
      setSubmitting(true)
      try {
        await auth.upsertProfile({
          role: form.role,
          full_name: form.fullName,
          country: form.country,
          phone: form.phone ? `${form.dialCode}${form.phone}` : undefined,
          preferred_lang: form.preferredLang,
          sectors:
            form.role === 'investisseur'
              ? form.sectorsOfInterest
              : form.sector
                ? [form.sector]
                : [],
          countries:
            form.role === 'investisseur' ? form.countriesOfInterest : [form.country],
          ticket_bucket: form.role === 'investisseur' ? form.ticketBucket : undefined,
          amount_bucket: form.role === 'porteur' ? form.amountBucket : undefined,
          bio: form.role === 'investisseur' ? form.bioInvestor : form.bioPorteur,
          accept_tos: form.acceptTos,
        })
      } catch (err) {
        if (auth.mode === 'supabase') {
          setShowError(true)
          setOtpError(
            err instanceof Error ? err.message : 'Enregistrement du profil impossible.',
          )
          return
        }
      } finally {
        setSubmitting(false)
      }
    }

    setStep((current) => current + 1)
  }

  function goBack() {
    if (step === 0) return
    setStep((current) => current - 1)
  }

  const illustration: IllustrationKind = useMemo(() => {
    if (step === 0) return 'identity'
    if (step === 1) return 'phone'
    if (step === 2) return form.role === 'investisseur' ? 'investor' : 'porteur'
    return 'preferences'
  }, [step, form.role])

  return (
    <div className="min-h-screen bg-surface-dim">
      <OnboardingTopBar
        copy={copy}
        lang={form.preferredLang}
        onChangeLang={(value) => update('preferredLang', value)}
        onClose={() => navigate('/')}
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <Stepper current={step} copy={copy} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
          <aside className="hidden lg:block lg:sticky lg:top-6">
            <OnboardingIllustration kind={illustration} />
            <ContextCard
              step={step}
              role={form.role}
              copy={copy}
              authChannel={form.authChannel}
            />
          </aside>

          <main className="min-w-0 space-y-5">
            <OnboardingIllustration
              kind={illustration}
              className="lg:hidden"
            />

            {step === 0 && (
              <IdentityStep
                form={form}
                copy={copy}
                onChangeName={(value) => update('fullName', value)}
                onPickRole={pickRole}
                onPickCountry={pickCountry}
              />
            )}

            {step === 1 && (
              <PhoneStep
                form={form}
                copy={copy}
                otpSent={auth.otpSent}
                otpSending={auth.loading}
                authMode={auth.mode}
                onChangeDial={(value) => update('dialCode', value)}
                onChangePhone={(value) => update('phone', value)}
                onChangeEmail={(value) => update('email', value)}
                onChangeChannel={(value) => {
                  update('authChannel', value)
                  update('otp', '')
                  auth.resetState()
                  setOtpError(null)
                }}
                onChangeOtp={(value) => update('otp', value)}
                onRequestOtp={requestOtp}
                verified={Boolean(auth.user)}
              />
            )}

            {step === 2 && form.role === 'porteur' && (
              <PorteurProfileStep
                form={form}
                copy={copy}
                onChangeSector={(value) => update('sector', value)}
                onChangeAmount={(value) => update('amountBucket', value)}
                onChangeWeeks={(value) => update('campaignWeeks', value)}
                onChangeBio={(value) => update('bioPorteur', value)}
              />
            )}

            {step === 2 && form.role === 'investisseur' && (
              <InvestorProfileStep
                form={form}
                copy={copy}
                onChangeTicket={(value) => update('ticketBucket', value)}
                onToggleSector={toggleSector}
                onToggleCountry={toggleCountry}
                onChangeBio={(value) => update('bioInvestor', value)}
              />
            )}

            {step === 3 && (
              <PreferencesStep
                form={form}
                copy={copy}
                onChangeLang={(value) => update('preferredLang', value)}
                onToggleSms={() => update('notifSms', !form.notifSms)}
                onToggleEmail={() => update('notifEmail', !form.notifEmail)}
                onTogglePush={() => update('notifPush', !form.notifPush)}
                onToggleTos={() => update('acceptTos', !form.acceptTos)}
              />
            )}

            {showError && errorMessage && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
              >
                {errorMessage}
              </p>
            )}

            {otpError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
              >
                {otpError}
              </p>
            )}

            <NavBar
              step={step}
              copy={copy}
              onBack={goBack}
              onNext={() => void goNext()}
              canContinue={stepValid && !submitting}
              role={form.role}
              busy={submitting}
            />
          </main>
        </div>
      </div>
    </div>
  )
}

function parseRole(raw: string | null): OnboardingRole {
  return raw === 'investisseur' ? 'investisseur' : 'porteur'
}

function parseLang(raw: string | null): LandingLang {
  return (LANG_ORDER as readonly string[]).includes(raw ?? '')
    ? (raw as LandingLang)
    : 'fr'
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  TopBar (logo + badge + sélecteur langue + fermeture)
 * ──────────────────────────────────────────────────────────────────────────── */

function OnboardingTopBar({
  copy,
  lang,
  onChangeLang,
  onClose,
}: {
  copy: OnboardingCopy
  lang: LandingLang
  onChangeLang: (next: LandingLang) => void
  onClose: () => void
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <LogoMark to="/" compact />
        <div className="hidden items-center gap-2 text-[12px] text-ink-muted md:flex">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
          {copy.topbar.badge}
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher value={lang} onChange={onChangeLang} dense />
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.topbar.closeAria}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface-strong"
          >
            <CloseIcon size={18} />
          </button>
        </div>
      </div>
    </header>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Stepper
 * ──────────────────────────────────────────────────────────────────────────── */

function Stepper({ current, copy }: { current: number; copy: OnboardingCopy }) {
  const labels: Record<(typeof ONBOARDING_STEPS)[number]['id'], string> = {
    identity: copy.stepper.identity,
    phone: copy.stepper.phone,
    profile: copy.stepper.profile,
    preferences: copy.stepper.preferences,
  }
  return (
    <ol className="-mx-1 flex gap-2 overflow-x-auto pa-scroll-x px-1 text-[12px] sm:gap-3">
      {ONBOARDING_STEPS.map((stepMeta, index) => {
        const done = index < current
        const active = index === current
        return (
          <li
            key={stepMeta.id}
            className={[
              'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 transition',
              active
                ? 'border-ink bg-ink text-white'
                : done
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                  : 'border-border bg-white text-ink-muted',
            ].join(' ')}
          >
            <span
              aria-hidden
              className={[
                'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold',
                active
                  ? 'bg-white text-ink'
                  : done
                    ? 'bg-emerald-500 text-white'
                    : 'bg-surface-strong text-ink-muted',
              ].join(' ')}
            >
              {done ? <CheckIcon size={12} /> : index + 1}
            </span>
            <span className="whitespace-nowrap font-medium">{labels[stepMeta.id]}</span>
          </li>
        )
      })}
    </ol>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Context card (illustrations desktop)
 * ──────────────────────────────────────────────────────────────────────────── */

function ContextCard({
  step,
  role,
  copy,
  authChannel,
}: {
  step: number
  role: OnboardingRole
  copy: OnboardingCopy
  authChannel: OnboardingForm['authChannel']
}) {
  const profileContext =
    role === 'investisseur' ? copy.context.profileInvestor : copy.context.profilePorteur
  const items = [
    copy.context.identity,
    authChannel === 'email' ? copy.context.email : copy.context.phone,
    profileContext,
    copy.context.preferences,
  ]
  const item = items[step] ?? items[items.length - 1]
  return (
    <article className="mt-4 rounded-2xl border border-border bg-white p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
        {interpolate(copy.stepper.overline, { step: step + 1, total: TOTAL_STEPS })}
      </p>
      <p className="mt-1 text-[15px] font-semibold text-ink">{item.title}</p>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">{item.body}</p>
    </article>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Step 0 — Identité
 * ──────────────────────────────────────────────────────────────────────────── */

function IdentityStep({
  form,
  copy,
  onChangeName,
  onPickRole,
  onPickCountry,
}: {
  form: OnboardingForm
  copy: OnboardingCopy
  onChangeName: (value: string) => void
  onPickRole: (role: OnboardingRole) => void
  onPickCountry: (country: (typeof COUNTRY_OPTIONS)[number]) => void
}) {
  return (
    <Section title={copy.identity.title} subtitle={copy.identity.subtitle}>
      <div className="grid gap-3 sm:grid-cols-2">
        <RoleTile
          active={form.role === 'porteur'}
          onClick={() => onPickRole('porteur')}
          title={copy.identity.rolePorteurTitle}
          subtitle={copy.identity.rolePorteurSubtitle}
          icon={<LiveIcon size={20} />}
        />
        <RoleTile
          active={form.role === 'investisseur'}
          onClick={() => onPickRole('investisseur')}
          title={copy.identity.roleInvestorTitle}
          subtitle={copy.identity.roleInvestorSubtitle}
          icon={<SeedlingIcon size={20} />}
        />
      </div>

      <div className="mt-5">
        <LabeledField
          label={copy.identity.fullNameLabel}
          hint={copy.identity.fullNameHint}
        >
          <input
            type="text"
            value={form.fullName}
            onChange={(event) => onChangeName(event.target.value)}
            placeholder={
              form.role === 'porteur'
                ? copy.identity.fullNamePorteurPlaceholder
                : copy.identity.fullNameInvestorPlaceholder
            }
            className="w-full rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
            autoComplete="name"
          />
        </LabeledField>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">{copy.identity.countryLabel}</p>
        <p className="text-[12px] text-ink-muted">{copy.identity.countryHint}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {COUNTRY_OPTIONS.map((country) => {
            const active = country.label === form.country
            return (
              <button
                key={country.label}
                type="button"
                onClick={() => onPickCountry(country)}
                className={[
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[13px] transition',
                  active
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden className="text-[16px]">
                    {country.flag}
                  </span>
                  {country.label}
                </span>
                {active && <CheckIcon size={14} />}
              </button>
            )
          })}
        </div>
      </div>
    </Section>
  )
}

function RoleTile({
  active,
  onClick,
  title,
  subtitle,
  icon,
}: {
  active: boolean
  onClick: () => void
  title: string
  subtitle: string
  icon: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        'flex items-start gap-3 rounded-xl border p-4 text-left transition',
        active
          ? 'border-brand bg-brand-soft'
          : 'border-border bg-white hover:bg-surface-strong',
      ].join(' ')}
    >
      <span
        aria-hidden
        className={[
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white',
          active ? 'bg-brand' : 'bg-accent',
        ].join(' ')}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[12px] text-ink-muted">{subtitle}</span>
      </span>
    </button>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Step 1 — Téléphone + OTP
 * ──────────────────────────────────────────────────────────────────────────── */

function PhoneStep({
  form,
  copy,
  otpSent,
  otpSending,
  authMode,
  onChangeDial,
  onChangePhone,
  onChangeEmail,
  onChangeChannel,
  onChangeOtp,
  onRequestOtp,
  verified,
}: {
  form: OnboardingForm
  copy: OnboardingCopy
  otpSent: boolean
  otpSending: boolean
  authMode: 'supabase' | 'mock'
  onChangeDial: (value: string) => void
  onChangePhone: (value: string) => void
  onChangeEmail: (value: string) => void
  onChangeChannel: (value: 'phone' | 'email') => void
  onChangeOtp: (value: string) => void
  onRequestOtp: () => void
  verified: boolean
}) {
  const phoneRef = useRef<HTMLInputElement>(null)
  const otpRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (otpSent && otpRef.current) {
      otpRef.current.focus()
    }
  }, [otpSent])

  const isEmail = form.authChannel === 'email'
  const otpHint = otpSent
    ? isEmail
      ? interpolate(copy.phone.emailOtpHintSent, {
          email: form.email || '••••@••••',
        })
      : interpolate(copy.phone.otpHintSent, {
          dial: form.dialCode,
          phone: form.phone || '••••••',
        })
    : copy.phone.otpHintEmpty

  if (verified) {
    return (
      <Section
        title={isEmail ? copy.phone.emailTitle : copy.phone.title}
        subtitle={isEmail ? copy.phone.emailSubtitle : copy.phone.subtitle}
      >
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-[14px] font-semibold text-emerald-800">{copy.phone.verifiedTitle}</p>
          <p className="mt-1 text-[12px] text-emerald-700">{copy.phone.verifiedBody}</p>
        </div>
      </Section>
    )
  }

  return (
    <Section
      title={isEmail ? copy.phone.emailTitle : copy.phone.title}
      subtitle={isEmail ? copy.phone.emailSubtitle : copy.phone.subtitle}
    >
      {authMode === 'supabase' && (
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() => onChangeChannel('phone')}
            className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${
              form.authChannel === 'phone' ? 'bg-ink text-white' : 'bg-surface-strong text-ink'
            }`}
          >
            {copy.phone.channelSms}
          </button>
          <button
            type="button"
            onClick={() => onChangeChannel('email')}
            className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${
              form.authChannel === 'email' ? 'bg-ink text-white' : 'bg-surface-strong text-ink'
            }`}
          >
            {copy.phone.channelEmail}
          </button>
        </div>
      )}

      {isEmail ? (
        <LabeledField label={copy.phone.emailLabel} hint={copy.phone.emailHint}>
          <input
            type="email"
            value={form.email}
            onChange={(event) => onChangeEmail(event.target.value)}
            placeholder="vous@exemple.com"
            className="w-full rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
            autoComplete="email"
          />
        </LabeledField>
      ) : (
      <LabeledField label={copy.phone.phoneLabel} hint={copy.phone.phoneHint}>
        <div className="flex gap-2">
          <select
            value={form.dialCode}
            onChange={(event) => onChangeDial(event.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-brand"
            aria-label={copy.phone.dialAria}
          >
            {DIAL_CODES.map((dial) => (
              <option key={dial.code + dial.country} value={dial.code}>
                {dial.flag} {dial.code} · {dial.country}
              </option>
            ))}
          </select>
          <input
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => onChangePhone(event.target.value)}
            placeholder={copy.phone.phonePlaceholder}
            className="flex-1 rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
            autoComplete="tel"
          />
        </div>
      </LabeledField>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-dim p-3">
        <div>
          <p className="text-[13px] font-semibold text-ink">
            {isEmail ? copy.phone.emailOtpBlockTitle : copy.phone.otpBlockTitle}
          </p>
          <p className="text-[12px] text-ink-muted">
            {isEmail ? copy.phone.emailOtpBlockBody : copy.phone.otpBlockBody}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            <span
              aria-hidden
              className={`h-1.5 w-1.5 rounded-full ${authMode === 'supabase' ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            {authMode === 'supabase'
              ? isEmail
                ? copy.phone.badgeEmail
                : copy.phone.badgeSms
              : copy.phone.badgeMock}
          </p>
        </div>
        <PitchButton
          variant="subtle"
          onClick={onRequestOtp}
          disabled={
            otpSending ||
            (form.authChannel === 'email'
              ? !form.email.includes('@')
              : form.phone.replace(/\D/g, '').length < 6)
          }
          className="text-[12px]"
        >
          {otpSending
            ? copy.phone.sending
            : otpSent
              ? copy.phone.resendCode
              : copy.phone.sendCode}
        </PitchButton>
      </div>

      <LabeledField label={copy.phone.otpLabel} hint={otpHint}>
        <input
          ref={otpRef}
          type="text"
          inputMode="numeric"
          maxLength={8}
          value={form.otp}
          onChange={(event) =>
            onChangeOtp(event.target.value.replace(/\D/g, '').slice(0, 8))
          }
          placeholder="••••••••"
          aria-label={copy.phone.otpAria}
          className="w-44 rounded-xl border border-border bg-white px-3 py-2 text-center text-[20px] font-bold tracking-[0.4em] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </LabeledField>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Step 2A — Profil porteur
 * ──────────────────────────────────────────────────────────────────────────── */

function PorteurProfileStep({
  form,
  copy,
  onChangeSector,
  onChangeAmount,
  onChangeWeeks,
  onChangeBio,
}: {
  form: OnboardingForm
  copy: OnboardingCopy
  onChangeSector: (value: string) => void
  onChangeAmount: (value: OnboardingForm['amountBucket']) => void
  onChangeWeeks: (value: CampaignWeeks) => void
  onChangeBio: (value: string) => void
}) {
  return (
    <Section
      title={copy.porteurProfile.title}
      subtitle={copy.porteurProfile.subtitle}
    >
      <div>
        <p className="text-[13px] font-semibold text-ink">
          {copy.porteurProfile.sectorLabel}
        </p>
        <div className="mt-2 -mx-1 flex gap-2 overflow-x-auto pa-scroll-x px-1">
          {ONBOARDING_SECTORS.map((sector) => {
            const active = form.sector === sector
            return (
              <button
                key={sector}
                type="button"
                onClick={() => onChangeSector(sector)}
                className={[
                  'shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition',
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                {copy.sectorLabels[sector] ?? sector}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">
          {copy.porteurProfile.amountLabel}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {AMOUNT_BUCKETS_PORTEUR.map((bucket) => {
            const active = form.amountBucket === bucket.id
            const localized = copy.amountBuckets[bucket.id]
            return (
              <button
                key={bucket.id}
                type="button"
                onClick={() => onChangeAmount(bucket.id)}
                className={[
                  'rounded-xl border p-3 text-left transition',
                  active
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <p className="text-[13px] font-semibold">{localized.label}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{localized.hint}</p>
                <p className="mt-1 text-[11px] font-semibold">
                  {interpolate(copy.usdSuffix, {
                    amount: formatCount(bucket.defaultUsd),
                  })}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">
          {copy.porteurProfile.campaignLabel}
        </p>
        <div className="mt-2 flex gap-2">
          {CAMPAIGN_WEEKS_OPTIONS.map((weeks) => {
            const active = form.campaignWeeks === weeks
            return (
              <button
                key={weeks}
                type="button"
                onClick={() => onChangeWeeks(weeks)}
                className={[
                  'rounded-xl border px-3 py-2 text-[12px] font-medium transition',
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                {interpolate(copy.porteurProfile.weeksSuffix, { n: weeks })}
              </button>
            )
          })}
        </div>
      </div>

      <LabeledField
        label={copy.porteurProfile.bioLabel}
        hint={interpolate(copy.porteurProfile.bioHint, {
          count: form.bioPorteur.trim().length,
        })}
      >
        <textarea
          rows={3}
          value={form.bioPorteur}
          maxLength={280}
          onChange={(event) => onChangeBio(event.target.value)}
          placeholder={copy.porteurProfile.bioPlaceholder}
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </LabeledField>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Step 2B — Profil investisseur
 * ──────────────────────────────────────────────────────────────────────────── */

function InvestorProfileStep({
  form,
  copy,
  onChangeTicket,
  onToggleSector,
  onToggleCountry,
  onChangeBio,
}: {
  form: OnboardingForm
  copy: OnboardingCopy
  onChangeTicket: (value: OnboardingForm['ticketBucket']) => void
  onToggleSector: (sector: string) => void
  onToggleCountry: (country: string) => void
  onChangeBio: (value: string) => void
}) {
  return (
    <Section
      title={copy.investorProfile.title}
      subtitle={copy.investorProfile.subtitle}
    >
      <div>
        <p className="text-[13px] font-semibold text-ink">
          {copy.investorProfile.ticketLabel}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {TICKET_BUCKETS.map((bucket) => {
            const active = form.ticketBucket === bucket.id
            const localized = copy.ticketBuckets[bucket.id]
            return (
              <button
                key={bucket.id}
                type="button"
                onClick={() => onChangeTicket(bucket.id)}
                className={[
                  'rounded-xl border p-3 text-left transition',
                  active
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <p className="text-[13px] font-semibold">{localized.label}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{localized.hint}</p>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">
          {copy.investorProfile.sectorsLabel}
        </p>
        <p className="text-[12px] text-ink-muted">{copy.investorProfile.sectorsHint}</p>
        <div className="mt-2 -mx-1 flex flex-wrap gap-2 px-1">
          {ONBOARDING_SECTORS.map((sector) => {
            const active = form.sectorsOfInterest.includes(sector)
            return (
              <button
                key={sector}
                type="button"
                onClick={() => onToggleSector(sector)}
                className={[
                  'rounded-full border px-3 py-1.5 text-[12px] font-medium transition',
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                {copy.sectorLabels[sector] ?? sector}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">
          {copy.investorProfile.countriesLabel}
        </p>
        <p className="text-[12px] text-ink-muted">{copy.investorProfile.countriesHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {COUNTRY_OPTIONS.map((country) => {
            const active = form.countriesOfInterest.includes(country.label)
            return (
              <button
                key={country.label}
                type="button"
                onClick={() => onToggleCountry(country.label)}
                className={[
                  'rounded-full border px-3 py-1.5 text-[12px] font-medium transition',
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <span aria-hidden className="mr-1">
                  {country.flag}
                </span>
                {country.label}
              </button>
            )
          })}
        </div>
      </div>

      <LabeledField
        label={copy.investorProfile.bioLabel}
        hint={interpolate(copy.investorProfile.bioHint, {
          count: form.bioInvestor.trim().length,
        })}
      >
        <textarea
          rows={3}
          value={form.bioInvestor}
          maxLength={280}
          onChange={(event) => onChangeBio(event.target.value)}
          placeholder={copy.investorProfile.bioPlaceholder}
          className="w-full rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </LabeledField>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Step 3 — Préférences + CGU
 * ──────────────────────────────────────────────────────────────────────────── */

function PreferencesStep({
  form,
  copy,
  onChangeLang,
  onToggleSms,
  onToggleEmail,
  onTogglePush,
  onToggleTos,
}: {
  form: OnboardingForm
  copy: OnboardingCopy
  onChangeLang: (value: OnboardingForm['preferredLang']) => void
  onToggleSms: () => void
  onToggleEmail: () => void
  onTogglePush: () => void
  onToggleTos: () => void
}) {
  return (
    <Section title={copy.preferences.title} subtitle={copy.preferences.subtitle}>
      <div>
        <p className="text-[13px] font-semibold text-ink">
          {copy.preferences.languageLabel}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANG_ORDER.map((lang) => {
            const active = form.preferredLang === lang
            return (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLang(lang)}
                className={[
                  'rounded-full border px-3 py-1.5 text-[12px] font-medium transition',
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                {LANDING_COPY[lang].langLabel}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[13px] font-semibold text-ink">{copy.preferences.notifTitle}</p>
        <p className="text-[12px] text-ink-muted">{copy.preferences.notifBody}</p>
        <div className="mt-2 space-y-2">
          <ToggleRow
            label={copy.preferences.smsLabel}
            description={copy.preferences.smsDescription}
            active={form.notifSms}
            onToggle={onToggleSms}
          />
          <ToggleRow
            label={copy.preferences.emailLabel}
            description={copy.preferences.emailDescription}
            active={form.notifEmail}
            onToggle={onToggleEmail}
          />
          <ToggleRow
            label={copy.preferences.pushLabel}
            description={copy.preferences.pushDescription}
            active={form.notifPush}
            onToggle={onTogglePush}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleTos}
        aria-pressed={form.acceptTos}
        className={[
          'mt-5 flex w-full items-start gap-3 rounded-xl border p-4 text-left transition',
          form.acceptTos
            ? 'border-brand bg-brand-soft'
            : 'border-border bg-white hover:bg-surface-strong',
        ].join(' ')}
      >
        <span
          aria-hidden
          className={[
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2',
            form.acceptTos
              ? 'border-brand bg-brand text-white'
              : 'border-border-strong bg-white text-transparent',
          ].join(' ')}
        >
          <CheckIcon size={14} />
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold text-ink">
            {copy.preferences.tosTitle}
          </span>
          <span className="block text-[12px] text-ink-muted">
            {copy.preferences.tosBody}
          </span>
        </span>
      </button>

      <div className="mt-5 rounded-xl border border-border bg-surface-dim p-3">
        <p className="inline-flex items-center gap-2 text-[12px] font-semibold text-ink">
          <StarIcon size={14} filled className="text-brand" />
          {copy.preferences.bonusBadge}
        </p>
        <p className="text-[12px] text-ink-muted">{copy.preferences.bonusBody}</p>
      </div>
    </Section>
  )
}

function ToggleRow({
  label,
  description,
  active,
  onToggle,
}: {
  label: string
  description: string
  active: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-dim px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <p className="text-[11px] text-ink-muted">{description}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={active}
        className={[
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition',
          active ? 'bg-brand' : 'bg-border-strong',
        ].join(' ')}
      >
        <span
          className={[
            'inline-block h-5 w-5 transform rounded-full bg-white shadow transition',
            active ? 'translate-x-5' : 'translate-x-0.5',
          ].join(' ')}
        />
      </button>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Nav (footer mobile + desktop)
 * ──────────────────────────────────────────────────────────────────────────── */

function NavBar({
  step,
  copy,
  onBack,
  onNext,
  canContinue,
  role,
  busy,
}: {
  step: number
  copy: OnboardingCopy
  onBack: () => void
  onNext: () => void
  canContinue: boolean
  role: OnboardingRole
  busy?: boolean
}) {
  const isLast = step === TOTAL_STEPS - 1
  const finalLabel =
    role === 'investisseur' ? copy.nav.createInvestor : copy.nav.createPorteur
  return (
    <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
      <PitchButton
        variant="ghost"
        onClick={onBack}
        disabled={step === 0 || busy}
        icon={<ChevronIcon size={16} className="rotate-180" />}
      >
        {copy.nav.back}
      </PitchButton>
      <p className="text-[12px] text-ink-muted">
        {interpolate(copy.nav.indicator, { step: step + 1, total: TOTAL_STEPS })}
      </p>
      <PitchButton
        variant="primary"
        onClick={onNext}
        disabled={!canContinue || busy}
        icon={isLast ? <MoneyIcon size={16} /> : <ChevronIcon size={16} />}
      >
        {busy ? '…' : isLast ? finalLabel : copy.nav.continue}
      </PitchButton>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Atomes communs
 * ──────────────────────────────────────────────────────────────────────────── */

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <header>
        <h2 className="text-[18px] font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-1 text-[13px] text-ink-muted">{subtitle}</p>}
      </header>
      <div className="mt-4 space-y-1">{children}</div>
    </section>
  )
}

function LabeledField({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="mt-4">
      <label className="block">
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {hint && <span className="block text-[11px] text-ink-muted">{hint}</span>}
        <div className="mt-1.5">{children}</div>
      </label>
    </div>
  )
}
