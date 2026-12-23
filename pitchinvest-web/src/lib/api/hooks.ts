/**
 * Hooks TanStack Query — point d'entrée unique des pages vers la couche API.
 * En mode mock les fonctions résolvent instantanément sur `src/content/*`,
 * donc les pages fonctionnent à l'identique sans backend.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import type { OfferStatus } from '../../content/projectDetails'
import { isSupabaseConfigured } from '../env'

import { listPortfolio, updateEscrowMilestone } from './escrow'
import {
  createOffer,
  listMyOffers,
  listOffersForOwner,
  listOffersForPitch,
  respondToOffer,
  type CreateOfferInput,
} from './offers'
import {
  createPitch,
  getPitch,
  getPitchDetail,
  listOwnedPitches,
  listPitches,
  type CreatePitchInput,
} from './pitches'
import type { PitchProject } from './types'
import { listWatchlist, toggleWatchlist } from './watchlist'

export const queryKeys = {
  pitches: ['pitches'] as const,
  pitch: (id: string) => ['pitches', id] as const,
  pitchDetail: (id: string) => ['pitch-detail', id] as const,
  pitchOffers: (id: string) => ['offers', 'pitch', id] as const,
  myOffers: (userId: string) => ['offers', 'mine', userId] as const,
  ownerOffers: (userId: string) => ['offers', 'owner', userId] as const,
  ownedPitches: (userId: string) => ['pitches', 'owned', userId] as const,
  watchlist: (userId: string) => ['watchlist', userId] as const,
  portfolio: (userId: string) => ['portfolio', userId] as const,
}

/** Feed public. */
export function usePitches() {
  return useQuery({
    queryKey: queryKeys.pitches,
    queryFn: listPitches,
    staleTime: 60_000,
  })
}

/** Un pitch par id. */
export function usePitch(id: string) {
  return useQuery({
    queryKey: queryKeys.pitch(id),
    queryFn: () => getPitch(id),
    enabled: Boolean(id),
    staleTime: 60_000,
  })
}

/** Fiche détaillée (dépend du pitch chargé). */
export function usePitchDetail(project: PitchProject | null | undefined) {
  return useQuery({
    queryKey: queryKeys.pitchDetail(project?.id ?? 'none'),
    queryFn: () => getPitchDetail(project as PitchProject),
    enabled: Boolean(project),
    staleTime: 60_000,
  })
}

/** Offres d'un pitch (mode réel uniquement — RLS). */
export function usePitchOffers(pitchId: string) {
  return useQuery({
    queryKey: queryKeys.pitchOffers(pitchId),
    queryFn: () => listOffersForPitch(pitchId),
    enabled: Boolean(pitchId) && isSupabaseConfigured,
  })
}

/** Offres émises par l'investisseur connecté. */
export function useMyOffers(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.myOffers(userId ?? 'anon'),
    queryFn: () => listMyOffers(userId as string),
    enabled: Boolean(userId) && isSupabaseConfigured,
  })
}

/** Offres reçues sur tous les pitchs du porteur connecté. */
export function useOwnerOffers(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.ownerOffers(userId ?? 'anon'),
    queryFn: () => listOffersForOwner(userId as string),
    enabled: Boolean(userId) && isSupabaseConfigured,
  })
}

/** Pitchs du porteur connecté. */
export function useOwnedPitches(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.ownedPitches(userId ?? 'anon'),
    queryFn: () => listOwnedPitches(userId as string),
    enabled: Boolean(userId) && isSupabaseConfigured,
  })
}

/** Watchlist de l'investisseur connecté. */
export function useWatchlist(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.watchlist(userId ?? 'anon'),
    queryFn: () => listWatchlist(userId as string),
    enabled: Boolean(userId) && isSupabaseConfigured,
  })
}

/** Portefeuille escrow de l'investisseur connecté. */
export function usePortfolio(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.portfolio(userId ?? 'anon'),
    queryFn: () => listPortfolio(userId as string),
    enabled: Boolean(userId) && isSupabaseConfigured,
  })
}

/** Libération / contestation d'un jalon escrow. */
export function useUpdateEscrowMilestone(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ escrowId, action }: { escrowId: string; action: 'release' | 'dispute' }) =>
      updateEscrowMilestone(escrowId, action),
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio(userId) })
      }
    },
  })
}

export function useCreateOffer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateOfferInput) => createOffer(input),
    onSuccess: (_offer, input) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pitchOffers(input.pitchId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.pitch(input.pitchId) })
    },
  })
}

export function useRespondToOffer(_pitchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      offerId,
      status,
      counter,
    }: {
      offerId: string
      status: OfferStatus
      counter?: { amountLabel?: string; equityPct?: number; message?: string }
    }) => respondToOffer(offerId, status, counter),
    onSuccess: () => {
      // Invalide toutes les vues d'offres (fiche projet, inbox porteur, dashboard investisseur).
      void queryClient.invalidateQueries({ queryKey: ['offers'] })
    },
  })
}

export function useCreatePitch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePitchInput) => createPitch(input),
    onSuccess: (_pitch, input) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pitches })
      void queryClient.invalidateQueries({ queryKey: queryKeys.ownedPitches(input.ownerId) })
    },
  })
}

export function useToggleWatchlist(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ pitchId, note }: { pitchId: string; note?: string }) =>
      toggleWatchlist(userId as string, pitchId, note),
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.watchlist(userId) })
      }
    },
  })
}
