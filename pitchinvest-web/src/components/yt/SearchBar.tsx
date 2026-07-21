/**
 * Champ de recherche YouTube-like (input pillule + bouton loupe contigu).
 */

import { useState, type FormEvent } from 'react'

import { MicIcon, SearchIcon } from './Icon'

interface SearchBarProps {
  value?: string
  onChange?: (next: string) => void
  onSubmit?: (next: string) => void
  placeholder?: string
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Rechercher un projet, un secteur, un pays…',
}: SearchBarProps) {
  const [internal, setInternal] = useState('')
  const current = value ?? internal

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit?.(current)
  }

  const handleChange = (next: string) => {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  return (
    <form
      role="search"
      className="flex w-full items-center gap-2"
      onSubmit={handleSubmit}
    >
      <div className="flex h-10 flex-1 overflow-hidden rounded-full border border-border bg-white shadow-inner shadow-black/[0.03] focus-within:border-accent">
        <span
          className="hidden h-full w-12 items-center justify-center text-ink-muted md:flex"
          aria-hidden
        >
          <SearchIcon size={18} />
        </span>
        <input
          type="search"
          className="h-full flex-1 bg-transparent px-4 text-[14px] text-ink placeholder:text-ink-soft focus:outline-none md:px-2"
          placeholder={placeholder}
          value={current}
          onChange={(event) => handleChange(event.target.value)}
          aria-label="Rechercher sur PitchInvest"
        />
        <button
          type="submit"
          className="flex h-full w-14 items-center justify-center border-l border-border bg-surface-strong text-ink-muted hover:bg-border focus:outline-none focus-visible:bg-border"
          aria-label="Lancer la recherche"
        >
          <SearchIcon size={20} />
        </button>
      </div>

      <button
        type="button"
        className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-strong text-ink-muted hover:bg-border md:flex"
        aria-label="Recherche vocale (maquette)"
        onClick={() => window.alert('Recherche vocale : à brancher après MVP.')}
      >
        <MicIcon size={18} />
      </button>
    </form>
  )
}
