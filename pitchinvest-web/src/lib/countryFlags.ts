import { COUNTRY_OPTIONS } from '../content/onboarding'

const FLAGS = new Map(COUNTRY_OPTIONS.map((country) => [country.label, country.flag]))

export function countryFlag(country: string | undefined | null): string {
  if (!country) return '🌍'
  return FLAGS.get(country) ?? '🌍'
}
