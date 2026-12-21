import { useQuery } from '@tanstack/react-query'
import {
  fetchActividadProvinciaRamas,
  fetchActividadProvinciasCatalogo,
  fetchActividadProvinciasSectores,
  fetchActividadProvinciasVab,
} from '@/services/actividad-provincias'
import { STALE } from '@/hooks/economia/stale-time'

const VAB_GC = 7 * 24 * 60 * 60 * 1000

export function useActividadProvinciasCatalogo() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'provincias', 'catalogo'],
    queryFn: fetchActividadProvinciasCatalogo,
    staleTime: STALE.monthly,
    gcTime: VAB_GC,
  })
}

export function useActividadProvinciasVab() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'provincias', 'vab'],
    queryFn: fetchActividadProvinciasVab,
    staleTime: STALE.monthly,
    gcTime: VAB_GC,
  })
}

export function useActividadProvinciasSectores() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'provincias', 'sectores'],
    queryFn: fetchActividadProvinciasSectores,
    staleTime: STALE.monthly,
    gcTime: VAB_GC,
  })
}

export function useActividadProvinciaRamas(provinciaId: string | null) {
  return useQuery({
    queryKey: ['economia', 'actividad', 'provincias', provinciaId, 'ramas'],
    queryFn: () => fetchActividadProvinciaRamas(provinciaId!),
    enabled: provinciaId != null && provinciaId.length > 0,
    staleTime: STALE.monthly,
    gcTime: VAB_GC,
  })
}
