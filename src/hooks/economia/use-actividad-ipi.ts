import { useQuery } from '@tanstack/react-query'
import {
  fetchActividadIpiManufacturero,
  fetchActividadIpiManufactureroDivisiones,
  fetchActividadIpiMeta,
  fetchActividadIpiMinero,
  fetchActividadIpiMineroDesglose,
} from '@/services/actividad-ipi'
import { STALE } from '@/hooks/economia/stale-time'

const IPI_GC = 7 * 24 * 60 * 60 * 1000

export function useActividadIpiManufacturero() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'ipi', 'manufacturero'],
    queryFn: fetchActividadIpiManufacturero,
    staleTime: STALE.monthly,
    gcTime: IPI_GC,
  })
}

export function useActividadIpiManufactureroDivisiones() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'ipi', 'manufacturero', 'divisiones'],
    queryFn: fetchActividadIpiManufactureroDivisiones,
    staleTime: STALE.monthly,
    gcTime: IPI_GC,
  })
}

export function useActividadIpiMinero() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'ipi', 'minero'],
    queryFn: fetchActividadIpiMinero,
    staleTime: STALE.monthly,
    gcTime: IPI_GC,
  })
}

export function useActividadIpiMineroDesglose() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'ipi', 'minero', 'desglose'],
    queryFn: fetchActividadIpiMineroDesglose,
    staleTime: STALE.monthly,
    gcTime: IPI_GC,
  })
}

export function useActividadIpiMeta() {
  return useQuery({
    queryKey: ['economia', 'actividad', 'ipi', 'meta'],
    queryFn: fetchActividadIpiMeta,
    staleTime: STALE.monthly,
    gcTime: IPI_GC,
  })
}
