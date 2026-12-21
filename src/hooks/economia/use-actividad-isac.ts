import { useQuery } from '@tanstack/react-query'
import {
  fetchActividadIsac,
  fetchActividadIsacInsumos,
  fetchActividadIsacMeta,
} from '@/services/actividad-isac'
import { STALE } from '@/hooks/economia/stale-time'

const ISAC_GC = 7 * 24 * 60 * 60 * 1000

export function useActividadIsac() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'isac'],
    queryFn: fetchActividadIsac,
    staleTime: STALE.monthly,
    gcTime: ISAC_GC,
  })
}

export function useActividadIsacInsumos() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'isac', 'insumos'],
    queryFn: fetchActividadIsacInsumos,
    staleTime: STALE.monthly,
    gcTime: ISAC_GC,
  })
}

export function useActividadIsacMeta() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'isac', 'meta'],
    queryFn: fetchActividadIsacMeta,
    staleTime: STALE.monthly,
    gcTime: ISAC_GC,
  })
}
