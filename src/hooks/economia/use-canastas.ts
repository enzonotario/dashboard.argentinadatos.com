import { useQuery } from '@tanstack/react-query'
import {
  fetchCanastaCrianza,
  fetchCanastas,
  fetchCanastasHogares,
  fetchCanastasMeta,
} from '@/services/canastas'
import { STALE } from '@/hooks/economia/stale-time'

const CANASTAS_GC = 7 * 24 * 60 * 60 * 1000

export function useCanastas() {
  return useQuery({
    queryKey: ['economia', 'canastas', 'series'],
    queryFn: fetchCanastas,
    staleTime: STALE.monthly,
    gcTime: CANASTAS_GC,
  })
}

export function useCanastasMeta() {
  return useQuery({
    queryKey: ['economia', 'canastas', 'meta'],
    queryFn: fetchCanastasMeta,
    staleTime: STALE.monthly,
    gcTime: CANASTAS_GC,
  })
}

export function useCanastasHogares() {
  return useQuery({
    queryKey: ['economia', 'canastas', 'hogares'],
    queryFn: fetchCanastasHogares,
    staleTime: STALE.monthly,
    gcTime: CANASTAS_GC,
  })
}

export function useCanastaCrianza() {
  return useQuery({
    queryKey: ['economia', 'canastas', 'crianza'],
    queryFn: fetchCanastaCrianza,
    staleTime: STALE.monthly,
    gcTime: CANASTAS_GC,
  })
}
