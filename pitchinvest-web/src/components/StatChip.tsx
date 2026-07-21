/**
 * Vignette KPI · style YouTube : carte blanche bordée, ton ink sobre.
 */

interface StatChipProps {
  value: string
  caption: string
}

export function StatChip({ value, caption }: StatChipProps) {
  return (
    <article className="rounded-2xl border border-border bg-white px-4 py-5">
      <p className="text-[28px] font-bold tracking-tight text-accent">{value}</p>
      <p className="mt-1 text-[13px] text-ink-muted">{caption}</p>
    </article>
  )
}
