import { useQuery } from '@tanstack/react-query'
import {
  fetchBalanzaPagos,
  fetchBalanzaServicios,
  fetchDeudaExterna,
  fetchPosicionInversion,
  fetchSectorExternoMeta,
} from '@/services/sector-externo'
import { STALE } from '@/hooks/economia/stale-time'

const SECTOR_EXTERNO_GC = 7 * 24 * 60 * 60 * 1000

export function useSectorExternoMeta() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'meta'],
    queryFn: fetchSectorExternoMeta,
    staleTime: STALE.monthly,
    gcTime: SECTOR_EXTERNO_GC,
  })
}

export function useBalanzaPagos() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'balanza-pagos'],
    queryFn: fetchBalanzaPagos,
    staleTime: STALE.monthly,
    gcTime: SECTOR_EXTERNO_GC,
  })
}

export function useBalanzaServicios() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'balanza-pagos', 'servicios'],
    queryFn: fetchBalanzaServicios,
    staleTime: STALE.monthly,
    gcTime: SECTOR_EXTERNO_GC,
  })
}

export function useDeudaExterna() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'deuda-externa'],
    queryFn: fetchDeudaExterna,
    staleTime: STALE.monthly,
    gcTime: SECTOR_EXTERNO_GC,
  })
}

export function usePosicionInversion() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'posicion-inversion'],
    queryFn: fetchPosicionInversion,
    staleTime: STALE.monthly,
    gcTime: SECTOR_EXTERNO_GC,
  })
}
