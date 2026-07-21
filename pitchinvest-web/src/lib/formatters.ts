/** Formats entiers façon téléphone français (sans exposer Intl partout). */
export function formatCount(value: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value)
}
