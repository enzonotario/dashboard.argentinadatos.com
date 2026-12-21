import { useQuery } from '@tanstack/react-query'
import {
  fetchTurismoHoteleriaDestinos,
  fetchTurismoHoteleriaRegiones,
  fetchTurismoInternacional,
  fetchTurismoMeta,
} from '@/services/turismo'
import { STALE } from '@/hooks/economia/stale-time'

const TURISMO_GC = 7 * 24 * 60 * 60 * 1000

export function useTurismoMeta() {
  return useQuery({
    queryKey: ['economia', 'turismo', 'meta'],
    queryFn: fetchTurismoMeta,
    staleTime: STALE.monthly,
    gcTime: TURISMO_GC,
  })
}

export function useTurismoHoteleriaRegiones() {
  return useQuery({
    queryKey: ['economia', 'turismo', 'hoteleria', 'regiones'],
    queryFn: fetchTurismoHoteleriaRegiones,
    staleTime: STALE.monthly,
    gcTime: TURISMO_GC,
  })
}

export function useTurismoHoteleriaDestinos() {
  return useQuery({
    queryKey: ['economia', 'turismo', 'hoteleria', 'destinos'],
    queryFn: fetchTurismoHoteleriaDestinos,
    staleTime: STALE.monthly,
    gcTime: TURISMO_GC,
  })
}

export function useTurismoInternacional() {
  return useQuery({
    queryKey: ['economia', 'turismo', 'internacional'],
    queryFn: fetchTurismoInternacional,
    staleTime: STALE.monthly,
    gcTime: TURISMO_GC,
  })
}
