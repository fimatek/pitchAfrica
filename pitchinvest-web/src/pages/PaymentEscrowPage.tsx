/**
 * Écran 7 — Tunnel paiement & escrow (route `/paiement/:projectId`).
 *
 * Wizard 5 étapes :
 *   1. Récap du deal (porteur + investisseur + parts + conditions)
 *   2. Devise + jalons escrow (commission plateforme ajustable)
 *   3. Choix du moyen de paiement (mobile money / carte)
 *   4. OTP + signature digitale du contrat
 *   5. Confirmation (reçu mock + jalons réservés)
 *
 * 100 % maquette : aucune API ne tourne (pas de Stripe, Flutterwave, MoMo).
 * Toutes les conversions de devises sont calculées avec des taux fictifs.
 */

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useFlutterwave } from 'flutterwave-react-v3'

import { LogoMark } from '../components/LogoMark'
import { PitchButton } from '../components/PitchButton'
import { PitchLink } from '../components/PitchLink'
import {
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  LiveIcon,
  MoneyIcon,
  PlayIcon,
  StarIcon,
} from '../components/yt/Icon'
import { useAuth } from '../context/AuthContext'
import {
  PAYMENT_CHANNEL_META,
  type PaymentChannel,
} from '../content/dashboardInvestor'
import {
  COMMISSION_RANGE,
  CURRENCIES,
  CURRENCY_ORDER,
  DEFAULT_COMMISSION_PCT,
  DEFAULT_MILESTONE_TEMPLATE,
  PAYMENT_OPTIONS,
  buildDealProposal,
  buildMilestonesFromTemplate,
  convertFromUsd,
  formatCurrency,
  getPaymentOption,
  type DealProposal,
  type SupportedCurrency,
} from '../content/paymentFlow'
import { usePitch } from '../lib/api'
import { verifyFlutterwavePayment } from '../lib/api/escrow'
import { isFlutterwaveConfigured, isSupabaseConfigured } from '../lib/env'
import {
  buildFlutterwaveConfig,
  generateTxRef,
  type FlutterwaveResponse,
} from '../lib/flutterwave'
import { formatCount } from '../lib/formatters'
import { avatarInitials, projectPosterGradient } from '../lib/posterGradients'
import { getSupabase } from '../lib/supabase'

const STEPS = [
  { id: 'recap', label: 'Récap deal' },
  { id: 'tranches', label: 'Devise & tranches' },
  { id: 'method', label: 'Paiement' },
  { id: 'sign', label: 'OTP & signature' },
  { id: 'done', label: 'Confirmation' },
] as const

type StepIndex = 0 | 1 | 2 | 3 | 4

export function PaymentEscrowPage() {
  const params = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const projectId = params.id ?? ''
  const { data: project = null, isLoading: projectLoading } = usePitch(projectId)
  const { user, profile } = useAuth()

  const proposal = useMemo<DealProposal | null>(() => {
    if (!project) return null
    const overrideAmount = Number(searchParams.get('amount') ?? '')
    const overrideEquity = Number(searchParams.get('equity') ?? '')
    return buildDealProposal(project, {
      amountUsd: Number.isFinite(overrideAmount) && overrideAmount > 0 ? overrideAmount : undefined,
      equityPct: Number.isFinite(overrideEquity) && overrideEquity > 0 ? overrideEquity : undefined,
      investorName: profile?.full_name,
      investorCountry: profile?.country,
    })
  }, [project, searchParams, profile?.full_name, profile?.country])

  const [step, setStep] = useState<StepIndex>(0)
  const [currency, setCurrency] = useState<SupportedCurrency>('USD')
  const [commissionPct, setCommissionPct] = useState<number>(DEFAULT_COMMISSION_PCT)
  const [channel, setChannel] = useState<PaymentChannel | null>(
    proposal?.suggestedChannel ?? null,
  )
  const [phoneCountry, setPhoneCountry] = useState<string>('+225')
  const [phoneNumber, setPhoneNumber] = useState<string>('')
  const [cardName, setCardName] = useState<string>('')
  const [cardNumber, setCardNumber] = useState<string>('')
  const [cardExpiry, setCardExpiry] = useState<string>('')
  const [cardCvc, setCardCvc] = useState<string>('')
  const [otp, setOtp] = useState<string>('')
  const [signed, setSigned] = useState(false)
  const [reference, setReference] = useState<string | null>(null)
  const [verification, setVerification] = useState<
    'idle' | 'verifying' | 'confirmed' | 'failed'
  >('idle')
  const [paying, setPaying] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  // Référence unique de transaction, stable tant que la page est ouverte.
  const txRef = useMemo(() => generateTxRef(projectId || 'deal'), [projectId])

  // Devise transmise à Flutterwave (USD non supporté en mobile money sandbox → on retombe sur NGN).
  const flwCurrency: string = useMemo(() => {
    if (currency === 'USD') return 'USD'
    if (currency === 'NGN' || currency === 'KES' || currency === 'EUR') return currency
    return currency
  }, [currency])

  const totalUsd = proposal?.amountUsd ?? 0
  const commissionUsd = Math.round((totalUsd * commissionPct) / 100)
  const totalWithCommissionUsd = totalUsd + commissionUsd
  const totalLocal = convertFromUsd(totalWithCommissionUsd, currency)
  const principalLocal = convertFromUsd(totalUsd, currency)
  const commissionLocal = convertFromUsd(commissionUsd, currency)
  const milestones = buildMilestonesFromTemplate(DEFAULT_MILESTONE_TEMPLATE, totalUsd)
  const selectedOption = channel ? getPaymentOption(channel) : null

  // On débite uniquement la première tranche en sandbox — le reste reste séquestré.
  const firstTrancheUsd = milestones[0]?.amountUsd ?? totalUsd
  const firstTrancheLocal = convertFromUsd(firstTrancheUsd, currency)

  const flutterwaveConfig = useMemo(
    () =>
      buildFlutterwaveConfig({
        projectId: proposal?.project.id ?? projectId,
        amountLocal: firstTrancheLocal,
        currency: flwCurrency,
        customerEmail:
          user?.email || `${(user?.phone ?? phoneNumber).replace(/\D/g, '')}@pitchinvest.demo`,
        customerPhone: user?.phone ?? `${phoneCountry}${phoneNumber}`,
        customerName: proposal?.investorName ?? 'PitchInvest Investor',
        txRef,
        paymentOptions: mapChannelToFlwOptions(channel),
      }),
    [
      proposal,
      projectId,
      firstTrancheLocal,
      flwCurrency,
      user,
      phoneCountry,
      phoneNumber,
      txRef,
      channel,
    ],
  )

  const handleFlutterwavePayment = useFlutterwave(flutterwaveConfig)

  if (projectLoading) {
    return (
      <div className="min-h-screen bg-surface-dim">
        <PaymentTopBar onClose={() => window.history.back()} />
        <div className="mx-auto w-full max-w-2xl px-4 py-16">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-strong" />
        </div>
      </div>
    )
  }

  if (!project || !proposal) {
    return <NotFound projectId={projectId} />
  }

  if (isSupabaseConfigured && !user) {
    return (
      <div className="min-h-screen bg-surface-dim">
        <PaymentTopBar onClose={() => window.history.back()} />
        <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-[22px] font-bold text-accent">Connexion requise</h1>
          <p className="mt-3 text-[14px] text-ink-muted">
            Connectez-vous pour engager un paiement escrow sur ce deal.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <PitchLink to="/inscription?role=investisseur" variant="primary">
              Se connecter
            </PitchLink>
          </div>
        </div>
      </div>
    )
  }

  function handleFlutterwaveSuccess(response: FlutterwaveResponse) {
    const ok =
      response.status?.toLowerCase() === 'successful' ||
      response.status?.toLowerCase() === 'completed'
    if (!ok) {
      setPaymentError(`Paiement non finalisé (status: ${response.status}).`)
      return
    }
    const ref = response.tx_ref || `PA-${response.transaction_id}`
    setReference(ref)

    // Persistance puis vérification serveur (Edge Function `verify-flutterwave`).
    setVerification('verifying')
    void persistEscrowTransaction({
      projectId: proposal!.project.id,
      amountUsd: firstTrancheUsd,
      equityPct: proposal!.equityPct,
      currency,
      channel: channel ?? 'flutterwave',
      txRef: ref,
      transactionId: response.transaction_id,
      investorId: user?.id ?? null,
    }).then(async () => {
      if (!user || !response.transaction_id) {
        setVerification('idle')
        return
      }
      try {
        const status = await verifyFlutterwavePayment(response.transaction_id, ref)
        setVerification(status)
      } catch {
        // Le webhook Flutterwave reste la source de vérité en cas d'échec réseau.
        setVerification('idle')
      }
    })

    setStep(4)
  }

  function triggerFlutterwavePayment() {
    if (!isFlutterwaveConfigured) {
      setPaymentError(
        'Flutterwave n’est pas configuré (VITE_FLUTTERWAVE_PUBLIC_KEY manquant).',
      )
      return
    }
    setPaymentError(null)
    setPaying(true)
    handleFlutterwavePayment({
      callback: (response) => {
        // closePaymentModal() is called from the SDK on success — fermeture auto.
        setPaying(false)
        handleFlutterwaveSuccess(response)
      },
      onClose: () => {
        setPaying(false)
      },
    })
  }

  function goNext() {
    if (step === 3) {
      if (isFlutterwaveConfigured) {
        triggerFlutterwavePayment()
        return
      }
      setReference(`PA-${Date.now().toString(36).toUpperCase().slice(-8)}`)
    }
    setStep((current) => Math.min(4, (current + 1)) as StepIndex)
  }

  function goBack() {
    setStep((current) => Math.max(0, (current - 1)) as StepIndex)
  }

  function canContinue(): boolean {
    if (step === 0) return true
    if (step === 1) return commissionPct >= COMMISSION_RANGE.min && commissionPct <= COMMISSION_RANGE.max
    if (step === 2) {
      if (!channel) return false
      if (selectedOption?.family === 'mobile_money') {
        return phoneNumber.replace(/\D/g, '').length >= 6
      }
      if (selectedOption?.family === 'card') {
        return (
          cardName.trim().length > 1 &&
          cardNumber.replace(/\s/g, '').length >= 12 &&
          /^\d{2}\/\d{2}$/.test(cardExpiry) &&
          cardCvc.length >= 3
        )
      }
    }
    if (step === 3) {
      if (isFlutterwaveConfigured) return signed && !paying
      return otp.length === 6 && signed
    }
    return true
  }

  return (
    <div className="min-h-screen bg-surface-dim">
      <PaymentTopBar onClose={() => window.history.back()} />

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <Stepper current={step} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <main className="min-w-0 space-y-6">
            {step === 0 && <RecapStep proposal={proposal} />}
            {step === 1 && (
              <TranchesStep
                proposal={proposal}
                currency={currency}
                onChangeCurrency={setCurrency}
                commissionPct={commissionPct}
                onChangeCommissionPct={setCommissionPct}
              />
            )}
            {step === 2 && (
              <PaymentMethodStep
                channel={channel}
                onChangeChannel={setChannel}
                phoneCountry={phoneCountry}
                onChangePhoneCountry={setPhoneCountry}
                phoneNumber={phoneNumber}
                onChangePhoneNumber={setPhoneNumber}
                cardName={cardName}
                onChangeCardName={setCardName}
                cardNumber={cardNumber}
                onChangeCardNumber={setCardNumber}
                cardExpiry={cardExpiry}
                onChangeCardExpiry={setCardExpiry}
                cardCvc={cardCvc}
                onChangeCardCvc={setCardCvc}
              />
            )}
            {step === 3 && (
              <SignStep
                proposal={proposal}
                channel={channel}
                otp={otp}
                onChangeOtp={setOtp}
                signed={signed}
                onToggleSigned={() => setSigned((v) => !v)}
                flutterwaveMode={isFlutterwaveConfigured}
                firstTrancheLocal={firstTrancheLocal}
                currency={currency}
                paying={paying}
              />
            )}
            {step === 4 && (
              <SuccessStep
                proposal={proposal}
                reference={reference ?? 'PA-DEMO'}
                channel={channel}
                currency={currency}
                totalLocal={totalLocal}
                verification={verification}
              />
            )}

            {paymentError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
              >
                {paymentError}
              </p>
            )}

            {step !== 4 && (
              <NavBar
                step={step}
                onBack={goBack}
                onNext={goNext}
                canContinue={canContinue()}
                paying={paying}
                flutterwaveMode={isFlutterwaveConfigured && step === 3}
                amountLabel={
                  isFlutterwaveConfigured && step === 3
                    ? `${formatCurrency(firstTrancheLocal, currency)}`
                    : null
                }
              />
            )}
          </main>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <SummaryCard
              proposal={proposal}
              currency={currency}
              principalLocal={principalLocal}
              commissionLocal={commissionLocal}
              commissionPct={commissionPct}
              totalLocal={totalLocal}
              milestones={milestones}
              channel={channel}
              step={step}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  TopBar (minimaliste, mode secure)
 * ──────────────────────────────────────────────────────────────────────────── */

function PaymentTopBar({ onClose }: { onClose: () => void }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <LogoMark to="/" compact />
        <div className="hidden items-center gap-2 text-[12px] text-ink-muted sm:flex">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
          Mode démo · escrow simulé · aucune transaction réelle
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Quitter le tunnel paiement"
          className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface-strong"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </header>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Stepper
 * ──────────────────────────────────────────────────────────────────────────── */

function Stepper({ current }: { current: number }) {
  return (
    <ol className="-mx-1 flex gap-2 overflow-x-auto pa-scroll-x px-1 text-[12px] sm:gap-3">
      {STEPS.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li
            key={step.id}
            className={[
              'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 transition',
              active
                ? 'border-ink bg-ink text-white'
                : done
                  ? 'border-emerald-500/50 bg-emerald-50 text-emerald-700'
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
            <span className="whitespace-nowrap font-medium">{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Étape 1 — Récap
 * ──────────────────────────────────────────────────────────────────────────── */

function RecapStep({ proposal }: { proposal: DealProposal }) {
  const { project } = proposal
  return (
    <Section
      title="Récapitulatif du deal"
      subtitle="Vérifiez les conditions négociées avant d’ouvrir l’escrow."
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <div
          className="relative h-32 w-full overflow-hidden rounded-xl sm:w-52"
          style={{ background: projectPosterGradient(project.id) }}
        >
          <span className="absolute inset-0 flex items-center justify-center text-white/90">
            <PlayIcon size={32} />
          </span>
          <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {project.sector}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Projet financé
          </p>
          <h3 className="text-[18px] font-semibold text-ink">{project.title}</h3>
          <p className="text-[13px] text-ink-muted">
            {project.country} · {project.amountLabel} recherchés ({project.equityOfferedPct}% offerts)
          </p>
          <p className="mt-2 text-[13px] text-ink">{project.synopsis}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <PartyCard
          role="Porteur"
          name={inferEntrepreneurName(project.title)}
          subtitle={`${project.country} · KYC validé`}
          tone="accent"
        />
        <PartyCard
          role="Investisseur"
          name={proposal.investorName}
          subtitle={`${proposal.investorCountry} · Profil public`}
          tone="brand"
        />
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <KeyValue label="Montant engagé" value={`${formatCount(proposal.amountUsd)} USD`} />
        <KeyValue label="Parts cédées" value={`${proposal.equityPct} %`} />
        <KeyValue label="Format escrow" value="3 tranches par jalons" />
        <KeyValue label="Contrat" value="Template digital signable en ligne" />
      </dl>

      <div className="mt-5 rounded-xl border border-border bg-surface-dim p-4">
        <p className="text-[13px] font-semibold text-ink">Conditions spéciales</p>
        <ul className="mt-2 space-y-1 text-[13px] text-ink-muted">
          {proposal.conditions.map((condition) => (
            <li key={condition} className="flex gap-2">
              <CheckIcon size={14} className="mt-0.5 text-emerald-600" />
              <span>{condition}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

function PartyCard({
  role,
  name,
  subtitle,
  tone,
}: {
  role: string
  name: string
  subtitle: string
  tone: 'accent' | 'brand'
}) {
  const initials = avatarInitials(name)
  return (
    <article className="flex items-center gap-3 rounded-xl border border-border bg-surface-dim p-3">
      <span
        aria-hidden
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-white ${
          tone === 'brand' ? 'bg-brand' : 'bg-accent'
        }`}
      >
        {initials}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          {role}
        </p>
        <p className="text-[14px] font-semibold text-ink">{name}</p>
        <p className="text-[12px] text-ink-muted">{subtitle}</p>
      </div>
    </article>
  )
}

function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-surface-dim px-3 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className="text-right text-[13px] font-semibold text-ink">{value}</dd>
    </div>
  )
}

function inferEntrepreneurName(title: string): string {
  if (title.toLowerCase().includes('agritwin')) return 'Aminata Traoré'
  if (title.toLowerCase().includes('maziwa')) return 'James Otieno'
  if (title.toLowerCase().includes('téranga') || title.toLowerCase().includes('teranga'))
    return 'Fatou Mbaye'
  if (title.toLowerCase().includes('nano')) return 'Kojo Mensah'
  return 'Porteur·euse PitchInvest'
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Étape 2 — Devise + tranches + commission
 * ──────────────────────────────────────────────────────────────────────────── */

function TranchesStep({
  proposal,
  currency,
  onChangeCurrency,
  commissionPct,
  onChangeCommissionPct,
}: {
  proposal: DealProposal
  currency: SupportedCurrency
  onChangeCurrency: (next: SupportedCurrency) => void
  commissionPct: number
  onChangeCommissionPct: (next: number) => void
}) {
  const milestones = buildMilestonesFromTemplate(
    DEFAULT_MILESTONE_TEMPLATE,
    proposal.amountUsd,
  )

  return (
    <Section
      title="Devise & tranches escrow"
      subtitle="Choisissez la devise du déblocage et la commission plateforme. Les jalons restent les mêmes côté porteur."
    >
      <div>
        <p className="text-[13px] font-semibold text-ink">Devise du paiement</p>
        <div className="mt-2 -mx-1 flex gap-2 overflow-x-auto pa-scroll-x px-1">
          {CURRENCY_ORDER.map((code) => {
            const meta = CURRENCIES[code]
            const active = currency === code
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeCurrency(code)}
                className={[
                  'shrink-0 rounded-xl border px-3 py-2 text-left transition',
                  active
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-border bg-white text-ink hover:bg-surface-strong',
                ].join(' ')}
              >
                <span className="block text-[13px] font-semibold">{meta.code}</span>
                <span className="block text-[11px] text-ink-muted">{meta.label}</span>
                <span className="mt-1 block text-[11px] text-ink-muted">
                  1 USD ≈ {meta.rate} {meta.symbol}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-ink">Commission plateforme</p>
          <span className="text-[12px] text-ink-muted">
            Plage admise : {COMMISSION_RANGE.min}% – {COMMISSION_RANGE.max}%
          </span>
        </div>
        <input
          type="range"
          min={COMMISSION_RANGE.min}
          max={COMMISSION_RANGE.max}
          step={0.5}
          value={commissionPct}
          onChange={(event) => onChangeCommissionPct(Number(event.target.value))}
          className="mt-2 w-full accent-brand"
          aria-label="Commission plateforme"
        />
        <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
          <span>2 %</span>
          <span className="text-[13px] font-semibold text-brand">{commissionPct}%</span>
          <span>5 %</span>
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[13px] font-semibold text-ink">Tranches de déblocage</p>
        <ol className="mt-2 space-y-3">
          {milestones.map((milestone, index) => {
            const local = convertFromUsd(milestone.amountUsd, currency)
            const meta = DEFAULT_MILESTONE_TEMPLATE[index]
            return (
              <li
                key={milestone.id}
                className="rounded-xl border border-border bg-surface-dim p-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[14px] font-semibold text-ink">
                        {milestone.label}
                      </p>
                      <p className="text-[13px] font-semibold text-ink">
                        {milestone.percentage}% · {formatCurrency(local, currency)}
                      </p>
                    </div>
                    <p className="text-[12px] text-ink-muted">{milestone.dueLabel}</p>
                    <p className="text-[12px] text-ink-muted">{meta?.hint}</p>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-3 text-[12px] text-ink-muted">
          Les fonds restent dans l’escrow PitchInvest tant que les deux parties n’ont pas
          validé chaque jalon. Litige possible à tout moment depuis votre dashboard.
        </p>
      </div>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Étape 3 — Choix moyen de paiement
 * ──────────────────────────────────────────────────────────────────────────── */

function PaymentMethodStep({
  channel,
  onChangeChannel,
  phoneCountry,
  onChangePhoneCountry,
  phoneNumber,
  onChangePhoneNumber,
  cardName,
  onChangeCardName,
  cardNumber,
  onChangeCardNumber,
  cardExpiry,
  onChangeCardExpiry,
  cardCvc,
  onChangeCardCvc,
}: {
  channel: PaymentChannel | null
  onChangeChannel: (next: PaymentChannel) => void
  phoneCountry: string
  onChangePhoneCountry: (next: string) => void
  phoneNumber: string
  onChangePhoneNumber: (next: string) => void
  cardName: string
  onChangeCardName: (next: string) => void
  cardNumber: string
  onChangeCardNumber: (next: string) => void
  cardExpiry: string
  onChangeCardExpiry: (next: string) => void
  cardCvc: string
  onChangeCardCvc: (next: string) => void
}) {
  const mobileMoneyOptions = PAYMENT_OPTIONS.filter((o) => o.family === 'mobile_money')
  const cardOptions = PAYMENT_OPTIONS.filter((o) => o.family === 'card')
  const selected = channel ? getPaymentOption(channel) : null

  return (
    <Section
      title="Choisissez votre moyen de paiement"
      subtitle="Tous les canaux ci-dessous routent vers le compte escrow PitchInvest."
    >
      <div>
        <p className="text-[13px] font-semibold text-ink">Mobile money</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {mobileMoneyOptions.map((option) => (
            <ChannelTile
              key={option.channel}
              option={option}
              active={channel === option.channel}
              onSelect={() => onChangeChannel(option.channel)}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[13px] font-semibold text-ink">Carte bancaire / international</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {cardOptions.map((option) => (
            <ChannelTile
              key={option.channel}
              option={option}
              active={channel === option.channel}
              onSelect={() => onChangeChannel(option.channel)}
            />
          ))}
        </div>
      </div>

      {selected?.family === 'mobile_money' && (
        <div className="mt-6 rounded-xl border border-border bg-surface-dim p-4">
          <p className="text-[13px] font-semibold text-ink">
            Téléphone {PAYMENT_CHANNEL_META[selected.channel].label}
          </p>
          <p className="text-[12px] text-ink-muted">
            Un SMS de confirmation vous sera envoyé à ce numéro.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select
              value={phoneCountry}
              onChange={(event) => onChangePhoneCountry(event.target.value)}
              className="rounded-xl border border-border bg-white px-3 py-2 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-brand"
              aria-label="Indicatif pays"
            >
              <option value="+221">🇸🇳 +221</option>
              <option value="+223">🇲🇱 +223</option>
              <option value="+225">🇨🇮 +225</option>
              <option value="+226">🇧🇫 +226</option>
              <option value="+233">🇬🇭 +233</option>
              <option value="+254">🇰🇪 +254</option>
              <option value="+234">🇳🇬 +234</option>
            </select>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(event) => onChangePhoneNumber(event.target.value)}
              placeholder="07 12 34 56"
              className="flex-1 rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
              inputMode="tel"
            />
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-ink-muted">
            {selected.dialingHints.map((hint) => (
              <li
                key={hint}
                className="rounded-full bg-white px-2 py-0.5 text-ink"
              >
                {hint}
              </li>
            ))}
          </ul>
        </div>
      )}

      {selected?.family === 'card' && (
        <div className="mt-6 rounded-xl border border-border bg-surface-dim p-4">
          <p className="text-[13px] font-semibold text-ink">
            Carte traitée via {PAYMENT_CHANNEL_META[selected.channel].label}
          </p>
          <p className="text-[12px] text-ink-muted">
            Démonstration : la carte n’est jamais débitée. Utilisez n’importe quelle valeur.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <LabeledInput
              label="Nom sur la carte"
              value={cardName}
              onChange={onChangeCardName}
              autoComplete="cc-name"
            />
            <LabeledInput
              label="Numéro de carte"
              value={cardNumber}
              onChange={onChangeCardNumber}
              inputMode="numeric"
              maxLength={23}
            />
            <LabeledInput
              label="Expiration (MM/AA)"
              value={cardExpiry}
              onChange={onChangeCardExpiry}
              inputMode="numeric"
              maxLength={5}
            />
            <LabeledInput
              label="CVC"
              value={cardCvc}
              onChange={onChangeCardCvc}
              inputMode="numeric"
              maxLength={4}
            />
          </div>
        </div>
      )}
    </Section>
  )
}

function ChannelTile({
  option,
  active,
  onSelect,
}: {
  option: (typeof PAYMENT_OPTIONS)[number]
  active: boolean
  onSelect: () => void
}) {
  const meta = PAYMENT_CHANNEL_META[option.channel]
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        'flex items-start gap-3 rounded-xl border p-3 text-left transition',
        active
          ? 'border-brand bg-brand-soft'
          : 'border-border bg-white hover:border-border-strong',
      ].join(' ')}
    >
      <span
        aria-hidden
        className={[
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white',
          active ? 'bg-brand' : 'bg-accent',
        ].join(' ')}
      >
        {meta.label.slice(0, 2).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">{meta.label}</span>
        <span className="block text-[12px] text-ink-muted">{meta.subtitle}</span>
        <span className="mt-1 block text-[11px] text-ink-muted">
          {option.settlementHint}
        </span>
        <span className="mt-0.5 block text-[11px] text-ink-muted">
          {option.currencies.join(' · ')}
        </span>
      </span>
    </button>
  )
}

function LabeledInput({
  label,
  value,
  onChange,
  inputMode,
  maxLength,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  inputMode?: 'numeric' | 'tel' | 'text'
  maxLength?: number
  autoComplete?: string
}) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold text-ink">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        inputMode={inputMode}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className="mt-1 w-full rounded-xl border border-border bg-white px-3 py-2 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
      />
    </label>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Étape 4 — OTP + signature
 * ──────────────────────────────────────────────────────────────────────────── */

function SignStep({
  proposal,
  channel,
  otp,
  onChangeOtp,
  signed,
  onToggleSigned,
  flutterwaveMode,
  firstTrancheLocal,
  currency,
  paying,
}: {
  proposal: DealProposal
  channel: PaymentChannel | null
  otp: string
  onChangeOtp: (next: string) => void
  signed: boolean
  onToggleSigned: () => void
  flutterwaveMode: boolean
  firstTrancheLocal: number
  currency: SupportedCurrency
  paying: boolean
}) {
  function handleOtpInput(event: FormEvent<HTMLInputElement>) {
    const raw = (event.currentTarget.value || '').replace(/\D/g, '').slice(0, 6)
    onChangeOtp(raw)
  }

  return (
    <Section
      title={flutterwaveMode ? 'Signature & paiement sécurisé' : 'OTP & signature digitale'}
      subtitle={
        flutterwaveMode
          ? 'Le widget Flutterwave gère l’OTP et l’authentification 3-D Secure. Signez le contrat puis lancez le paiement.'
          : 'Étape finale avant le déblocage de la première tranche.'
      }
    >
      {flutterwaveMode ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-4">
          <p className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Flutterwave Sandbox actif
          </p>
          <p className="mt-1 text-[13px] text-ink">
            Première tranche débloquée : <strong>{formatCurrency(firstTrancheLocal, currency)}</strong>.
            {paying ? ' Paiement en cours…' : ' Le widget officiel s’ouvre au clic sur « Payer ».'}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Cartes test : <span className="font-mono">5531 8866 5214 2950</span> · OTP{' '}
            <span className="font-mono">12345</span>. Mobile money : suivez l’invite à l’écran.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-surface-dim p-4">
          <p className="text-[13px] font-semibold text-ink">Code OTP envoyé</p>
          <p className="text-[12px] text-ink-muted">
            Code à 6 chiffres envoyé via SMS / canal{' '}
            {channel ? PAYMENT_CHANNEL_META[channel].label : '—'}. Mode maquette : n’importe
            quelle valeur fonctionne.
          </p>
          <div className="mt-3 flex justify-center">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onInput={handleOtpInput}
              onChange={() => undefined}
              placeholder="••••••"
              aria-label="Code OTP"
              className="w-44 rounded-xl border border-border bg-white px-3 py-3 text-center text-[22px] font-bold tracking-[0.5em] text-ink placeholder:text-ink-soft focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-ink-muted">
            Vous n’avez rien reçu ?{' '}
            <button
              type="button"
              onClick={() => window.alert('Maquette : nouveau code envoyé (mock).')}
              className="font-semibold text-brand hover:underline"
            >
              Renvoyer le code
            </button>
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={onToggleSigned}
        aria-pressed={signed}
        className={[
          'mt-4 flex w-full items-start gap-3 rounded-xl border p-4 text-left transition',
          signed ? 'border-brand bg-brand-soft' : 'border-border bg-white hover:bg-surface-strong',
        ].join(' ')}
      >
        <span
          aria-hidden
          className={[
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2',
            signed ? 'border-brand bg-brand text-white' : 'border-border-strong bg-white text-transparent',
          ].join(' ')}
        >
          <CheckIcon size={14} />
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold text-ink">
            Je signe digitalement le contrat PitchInvest
          </span>
          <span className="block text-[12px] text-ink-muted">
            {proposal.investorName} engage {formatCount(proposal.amountUsd)} USD pour{' '}
            {proposal.equityPct}% de {proposal.project.title}. Conditions et jalons listés ci-dessus.
          </span>
          <span className="mt-1 block text-[11px] text-ink-muted">
            La signature électronique a valeur de contrat. Un PDF sera disponible dans le dashboard.
          </span>
        </span>
      </button>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Étape 5 — Succès
 * ──────────────────────────────────────────────────────────────────────────── */

function SuccessStep({
  proposal,
  reference,
  channel,
  currency,
  totalLocal,
  verification = 'idle',
}: {
  proposal: DealProposal
  reference: string
  channel: PaymentChannel | null
  currency: SupportedCurrency
  totalLocal: number
  verification?: 'idle' | 'verifying' | 'confirmed' | 'failed'
}) {
  const channelLabel = channel ? PAYMENT_CHANNEL_META[channel].label : 'paiement'
  return (
    <Section
      title="Bravo, l’escrow est ouvert"
      subtitle="La première tranche est en cours de validation par le porteur."
    >
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50 p-6 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
          <CheckIcon size={28} />
        </span>
        <h3 className="mt-3 text-[20px] font-bold text-ink">
          Deal confirmé · {proposal.project.title}
        </h3>
        <p className="mt-1 text-[13px] text-ink-muted">
          Référence escrow{' '}
          <span className="font-mono font-semibold text-ink">{reference}</span> ·{' '}
          {formatCurrency(totalLocal, currency)} via {channelLabel}.
        </p>
        {verification !== 'idle' && (
          <p
            className={[
              'mx-auto mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium',
              verification === 'confirmed'
                ? 'bg-emerald-500 text-white'
                : verification === 'failed'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-white text-ink-muted',
            ].join(' ')}
          >
            {verification === 'verifying' && 'Vérification serveur en cours…'}
            {verification === 'confirmed' && '✓ Paiement vérifié côté Flutterwave'}
            {verification === 'failed' &&
              'Vérification échouée — le webhook Flutterwave confirmera sous peu.'}
          </p>
        )}
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <KeyValue label="Statut" value="Tranche 1 réservée — validation porteur en cours" />
        <KeyValue label="Notification" value="SMS envoyé à Aminata Traoré" />
        <KeyValue label="Contrat" value="PDF disponible dans votre dashboard" />
        <KeyValue label="Litiges" value="Possible 30 j après chaque tranche" />
      </dl>

      <div className="mt-5 flex flex-wrap gap-3">
        <PitchLink to="/investisseur" variant="primary" icon={<MoneyIcon size={16} />}>
          Aller à mon dashboard
        </PitchLink>
        <PitchLink
          to={`/projet/${proposal.project.id}`}
          variant="ghost"
        >
          Revoir la fiche projet
        </PitchLink>
        <PitchLink
          to={`/live/${proposal.project.id}`}
          variant="subtle"
          icon={<LiveIcon size={16} />}
        >
          Replay / prochain live
        </PitchLink>
      </div>

      <p className="mt-5 inline-flex items-center gap-1 rounded-full bg-surface-dim px-3 py-1 text-[11px] text-ink-muted">
        <StarIcon size={12} filled className="text-brand" />
        Pensez à laisser un avis au porteur après la première tranche.
      </p>
    </Section>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Sticky summary
 * ──────────────────────────────────────────────────────────────────────────── */

function SummaryCard({
  proposal,
  currency,
  principalLocal,
  commissionLocal,
  commissionPct,
  totalLocal,
  milestones,
  channel,
  step,
}: {
  proposal: DealProposal
  currency: SupportedCurrency
  principalLocal: number
  commissionLocal: number
  commissionPct: number
  totalLocal: number
  milestones: ReturnType<typeof buildMilestonesFromTemplate>
  channel: PaymentChannel | null
  step: StepIndex
}) {
  const channelMeta = channel ? PAYMENT_CHANNEL_META[channel] : null
  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
          style={{ background: projectPosterGradient(proposal.project.id) }}
        >
          {avatarInitials(proposal.project.title)}
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
            Récapitulatif
          </p>
          <p className="truncate text-[14px] font-semibold text-ink">
            {proposal.project.title}
          </p>
          <p className="text-[12px] text-ink-muted">
            {proposal.project.country} · {proposal.equityPct}% des parts
          </p>
        </div>
      </header>

      <dl className="mt-4 space-y-2 text-[13px]">
        <SummaryRow label="Engagement" value={formatCurrency(principalLocal, currency)} />
        <SummaryRow
          label={`Commission (${commissionPct}%)`}
          value={formatCurrency(commissionLocal, currency)}
        />
        <div className="border-t border-border pt-2">
          <SummaryRow
            label="Total à régler"
            value={formatCurrency(totalLocal, currency)}
            strong
          />
        </div>
        <p className="text-[11px] text-ink-muted">
          Équivalent USD : {formatCount(proposal.amountUsd)} USD (engagement) ·{' '}
          {currency !== 'USD' && (
            <>
              Taux fictif 1 USD ≈ {CURRENCIES[currency].rate} {CURRENCIES[currency].symbol}
            </>
          )}
        </p>
      </dl>

      <div className="mt-4 rounded-xl bg-surface-dim p-3">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
          Canal de paiement
        </p>
        {channelMeta ? (
          <p className="mt-1 text-[13px] font-semibold text-ink">
            {channelMeta.label}
            <span className="block text-[11px] font-normal text-ink-muted">
              {channelMeta.subtitle}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-[12px] text-ink-muted">À choisir à l’étape 3.</p>
        )}
      </div>

      <div className="mt-4">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
          Tranches à venir
        </p>
        <ol className="mt-2 space-y-2">
          {milestones.map((milestone, index) => (
            <li
              key={milestone.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-surface-dim px-3 py-2"
            >
              <span className="flex items-center gap-2 text-[12px] font-medium text-ink">
                <span
                  aria-hidden
                  className={[
                    'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold',
                    index === 0 ? 'bg-brand text-white' : 'bg-white text-ink-muted',
                  ].join(' ')}
                >
                  {index + 1}
                </span>
                {milestone.label}
              </span>
              <span className="text-[12px] text-ink">
                {milestone.percentage}%
              </span>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-4 text-[11px] leading-snug text-ink-muted">
        Étape {step + 1} sur {STEPS.length}. Maquette PitchInvest — aucune transaction n’est exécutée.
      </p>
    </section>
  )
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={`text-[12px] ${strong ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
        {label}
      </span>
      <span
        className={`text-[13px] ${strong ? 'text-[15px] font-bold text-ink' : 'font-semibold text-ink'}`}
      >
        {value}
      </span>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Outils internes (Section, NavBar, NotFound)
 * ──────────────────────────────────────────────────────────────────────────── */

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <header>
        <h2 className="text-[18px] font-semibold text-ink">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-[13px] text-ink-muted">{subtitle}</p>
        )}
      </header>
      <div className="mt-4 space-y-1">{children}</div>
    </section>
  )
}

function NavBar({
  step,
  onBack,
  onNext,
  canContinue,
  paying,
  flutterwaveMode,
  amountLabel,
}: {
  step: number
  onBack: () => void
  onNext: () => void
  canContinue: boolean
  paying?: boolean
  flutterwaveMode?: boolean
  amountLabel?: string | null
}) {
  let cta = 'Continuer'
  if (step === 3) {
    if (flutterwaveMode) {
      cta = paying ? 'Paiement en cours…' : `Payer ${amountLabel ?? ''} via Flutterwave`
    } else {
      cta = 'Confirmer & signer'
    }
  }
  return (
    <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
      <PitchButton
        variant="ghost"
        onClick={onBack}
        disabled={step === 0 || paying}
        icon={<ChevronIcon size={16} className="rotate-180" />}
      >
        Précédent
      </PitchButton>
      <p className="text-[12px] text-ink-muted">
        Étape {step + 1} sur {STEPS.length} — vous pouvez revenir à tout moment.
      </p>
      <PitchButton
        variant="primary"
        onClick={onNext}
        disabled={!canContinue || paying}
        icon={<ChevronIcon size={16} />}
      >
        {cta}
      </PitchButton>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────────── *
 *  Helpers backend
 * ──────────────────────────────────────────────────────────────────────────── */

/** Mappe le canal sélectionné vers la liste `payment_options` attendue par FLW. */
function mapChannelToFlwOptions(channel: PaymentChannel | null): string {
  if (!channel) return 'card, mobilemoneyghana, mobilemoneyfranco, ussd'
  switch (channel) {
    case 'mtn':
    case 'orange':
    case 'wave':
      return 'mobilemoneyghana, mobilemoneyfranco, mobilemoneyuganda'
    case 'mpesa':
      return 'mpesa, mobilemoneyfranco'
    case 'stripe':
      return 'card'
    case 'flutterwave':
      return 'card, mobilemoneyghana, mobilemoneyfranco, mobilemoneyuganda, ussd, mpesa'
    default:
      return 'card, mobilemoneyghana, mobilemoneyfranco, ussd'
  }
}

interface PersistEscrowInput {
  projectId: string
  amountUsd: number
  equityPct: number
  currency: SupportedCurrency
  channel: PaymentChannel
  txRef: string
  transactionId: number | string | null
  investorId: string | null
}

/** Best-effort : enregistre la transaction Flutterwave dans Supabase. */
async function persistEscrowTransaction(input: PersistEscrowInput): Promise<void> {
  const supabase = getSupabase()
  if (!supabase || !input.investorId) return
  try {
    await supabase.from('escrow_transactions').insert({
      project_id: input.projectId,
      investor_id: input.investorId,
      amount_usd: input.amountUsd,
      equity_pct: input.equityPct,
      currency: input.currency,
      channel: input.channel,
      flw_tx_ref: input.txRef,
      flw_transaction_id: input.transactionId,
      status: 'pending',
    })
  } catch (err) {
    console.warn('[PitchInvest] persistEscrowTransaction:', err)
  }
}

function NotFound({ projectId }: { projectId: string }) {
  return (
    <div className="min-h-screen bg-surface-dim">
      <PaymentTopBar onClose={() => window.history.back()} />
      <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-[22px] font-bold text-accent">Tunnel paiement indisponible</h1>
        <p className="mt-3 text-[14px] text-ink-muted">
          Le projet « {projectId} » n’est pas reconnu dans cette maquette.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <PitchLink to="/feed" variant="primary">
            Retour au feed
          </PitchLink>
          <Link
            to="/investisseur"
            className="rounded-full border border-border bg-white px-4 py-2 text-[14px] font-medium text-ink hover:bg-surface-strong"
          >
            Mon dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
