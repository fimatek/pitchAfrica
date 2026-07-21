import { LANG_ORDER, LANDING_COPY, type LandingLang } from '../content/landingCopy'

interface LanguageSwitcherProps {
  value: LandingLang
  onChange: (lng: LandingLang) => void
  /** Variante compacte pour la TopBar (icone + code). */
  dense?: boolean
}

export function LanguageSwitcher({ value, onChange, dense }: LanguageSwitcherProps) {
  return (
    <div className="relative">
      <label className="sr-only" htmlFor="lang-select">
        Choisir la langue · Choose language
      </label>
      <select
        id="lang-select"
        className={
          dense
            ? 'rounded-full border border-border bg-white px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-surface-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'
            : 'w-full rounded-full border border-border bg-white px-3 py-2 text-[14px] font-medium text-ink hover:bg-surface-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'
        }
        value={value}
        onChange={(event) => onChange(event.target.value as LandingLang)}
      >
        {LANG_ORDER.map((code) => (
          <option key={code} value={code}>
            {dense ? code.toUpperCase() : LANDING_COPY[code].langLabel}
          </option>
        ))}
      </select>
    </div>
  )
}
