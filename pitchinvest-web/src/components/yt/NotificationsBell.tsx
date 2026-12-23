/**
 * Cloche de notifications — temps réel en mode Supabase, alerte maquette sinon.
 * Badge de non-lues + dropdown ; les nouvelles notifications arrivent en direct
 * via Supabase Realtime (nouvelle offre, live qui commence, paiement confirmé).
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../../context/AuthContext'
import {
  listNotifications,
  markNotificationsRead,
  subscribeToNotifications,
  type AppNotification,
} from '../../lib/api/notifications'
import { isSupabaseConfigured } from '../../lib/env'

import { PitchButton } from '../PitchButton'
import { BellIcon } from './Icon'

export function NotificationsBell() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [items, setItems] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const realMode = isSupabaseConfigured && Boolean(user)
  const unreadCount = items.filter((n) => !n.read).length

  useEffect(() => {
    if (!realMode || !user) return
    let cancelled = false
    void listNotifications(user.id).then((list) => {
      if (!cancelled) setItems(list)
    })
    const unsubscribe = subscribeToNotifications(user.id, (notification) => {
      setItems((prev) => [notification, ...prev])
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [realMode, user])

  // Fermeture au clic hors du dropdown.
  useEffect(() => {
    if (!open) return
    const handler = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  if (!realMode) {
    return (
      <PitchButton
        aria-label={isSupabaseConfigured ? 'Connectez-vous pour voir les notifications' : 'Notifications (maquette)'}
        variant="icon"
        onClick={() => {
          if (isSupabaseConfigured) {
            navigate('/inscription')
            return
          }
          window.alert(
            'Notifications fictives : nouvelle offre, rappel pitch live, projet financé.',
          )
        }}
      >
        <BellIcon />
      </PitchButton>
    )
  }

  const openNotification = (notification: AppNotification) => {
    setItems((prev) =>
      prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)),
    )
    if (user) void markNotificationsRead(user.id, notification.id)
    setOpen(false)
    if (notification.link) navigate(notification.link)
  }

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    if (user) void markNotificationsRead(user.id)
  }

  return (
    <div ref={containerRef} className="relative">
      <PitchButton
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} non lues)` : ''}`}
        variant="icon"
        onClick={() => setOpen((o) => !o)}
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </PitchButton>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[340px] overflow-hidden rounded-2xl border border-border bg-white shadow-xl">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-[14px] font-semibold text-ink">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[12px] font-medium text-accent hover:underline"
              >
                Tout marquer lu
              </button>
            )}
          </header>
          <ul className="max-h-[380px] overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-[13px] text-ink-muted">
                Aucune notification pour l’instant.
              </li>
            )}
            {items.map((notification) => (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => openNotification(notification)}
                  className={[
                    'block w-full px-4 py-3 text-left transition hover:bg-surface-dim',
                    notification.read ? 'opacity-70' : 'bg-brand-soft/40',
                  ].join(' ')}
                >
                  <p className="text-[13px] font-semibold text-ink">{notification.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-ink-muted">
                    {notification.body}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">{notification.timeLabel}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
