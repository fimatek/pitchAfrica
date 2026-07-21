/**
 * Rangée horizontale de chips (façon YouTube : « All · Music · Sport… »).
 */

interface FilterChip<T extends string> {
  id: T
  label: string
}

interface FilterChipsProps<T extends string> {
  items: ReadonlyArray<FilterChip<T>>
  value: T
  onChange: (next: T) => void
  ariaLabel?: string
}

export function FilterChips<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: FilterChipsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel ?? 'Filtres rapides'}
      className="pa-scroll-x flex gap-2 overflow-x-auto px-1 py-1"
    >
      {items.map((chip) => {
        const isActive = chip.id === value
        return (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(chip.id)}
            className={[
              'whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition',
              isActive
                ? 'bg-ink text-white'
                : 'bg-surface-strong text-ink hover:bg-border',
            ].join(' ')}
          >
            {chip.label}
          </button>
        )
      })}
    </div>
  )
}
