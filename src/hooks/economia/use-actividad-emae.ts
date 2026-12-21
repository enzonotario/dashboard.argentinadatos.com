import { useQuery } from '@tanstack/react-query'
import {
  fetchActividadEmae,
  fetchActividadEmaeMeta,
  fetchActividadEmaeSectores,
} from '@/services/actividad-emae'
import { STALE } from '@/hooks/economia/stale-time'

const EMAE_GC = 7 * 24 * 60 * 60 * 1000

export function useActividadEmae() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'emae'],
    queryFn: fetchActividadEmae,
    staleTime: STALE.monthly,
    gcTime: EMAE_GC,
  })
}

export function useActividadEmaeSectores() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'emae', 'sectores'],
    queryFn: fetchActividadEmaeSectores,
    staleTime: STALE.monthly,
    gcTime: EMAE_GC,
  })
}

export function useActividadEmaeMeta() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'emae', 'meta'],
    queryFn: fetchActividadEmaeMeta,
    staleTime: STALE.monthly,
    gcTime: EMAE_GC,
  })
}
