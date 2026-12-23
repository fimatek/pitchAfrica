/**
 * API notifications — table `notifications` + abonnement Realtime.
 */

import { getSupabase } from '../supabase'

import { timeAgoLabel, type NotificationRow } from './types'

export interface AppNotification {
  id: string
  type: NotificationRow['type']
  title: string
  body: string
  link: string | null
  read: boolean
  timeLabel: string
}

function mapNotificationRow(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    link: row.link,
    read: row.read,
    timeLabel: timeAgoLabel(row.created_at),
  }
}

/** Dernières notifications de l'utilisateur (50 max). */
export async function listNotifications(userId: string): Promise<AppNotification[]> {
  const supabase = getSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return (data as NotificationRow[]).map(mapNotificationRow)
}

/** Marque une ou toutes les notifications comme lues. */
export async function markNotificationsRead(
  userId: string,
  notificationId?: string,
): Promise<void> {
  const supabase = getSupabase()
  if (!supabase) return

  let query = supabase.from('notifications').update({ read: true }).eq('user_id', userId)
  if (notificationId) query = query.eq('id', notificationId)
  const { error } = await query
  if (error) throw error
}

/** S'abonne aux nouvelles notifications. Retourne la fonction de désinscription. */
export function subscribeToNotifications(
  userId: string,
  onNotification: (notification: AppNotification) => void,
): () => void {
  const supabase = getSupabase()
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onNotification(mapNotificationRow(payload.new as NotificationRow)),
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
