/**
 * Dégradé déterministe servant de poster vidéo low-fi tant qu’aucun CDN
 * (Mux/Cloudinary) n’est branché. Reste autour de l’orange #FF5500 et du
 * teal #023246 pour conserver l’identité visuelle.
 */

const PALETTES: Array<{ from: string; to: string }> = [
  { from: '#FF5500', to: '#023246' },
  { from: '#FF7A33', to: '#012435' },
  { from: '#FFA571', to: '#023246' },
  { from: '#FF5500', to: '#1A4A60' },
  { from: '#D94800', to: '#023246' },
  { from: '#FF6B1F', to: '#02161F' },
]

export function projectPosterGradient(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i)
    hash |= 0
  }
  const palette = PALETTES[Math.abs(hash) % PALETTES.length]
  return `linear-gradient(135deg, ${palette.from} 0%, ${palette.to} 100%)`
}

/** Petite initiale colorée utilisée comme « avatar de chaîne ». */
export function avatarInitials(name: string) {
  return name
    .split(/\s|·/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 2)
}
