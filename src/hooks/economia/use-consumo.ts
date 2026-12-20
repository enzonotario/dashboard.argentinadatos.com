import { useQuery } from '@tanstack/react-query'
import {
  fetchConsumoMayoristas,
  fetchConsumoMeta,
  fetchConsumoProvincias,
  fetchConsumoVentas,
} from '@/services/consumo'
import { STALE } from '@/hooks/economia/stale-time'

const CONSUMO_GC = 7 * 24 * 60 * 60 * 1000

export function useConsumoMeta() {
  return useQuery({
    queryKey: ['economia', 'consumo', 'meta'],
    queryFn: fetchConsumoMeta,
    staleTime: STALE.monthly,
    gcTime: CONSUMO_GC,
  })
}

export function useConsumoVentas() {
  return useQuery({
    queryKey: ['economia', 'consumo', 'ventas'],
    queryFn: fetchConsumoVentas,
    staleTime: STALE.monthly,
    gcTime: CONSUMO_GC,
  })
}

export function useConsumoProvincias() {
  return useQuery({
    queryKey: ['economia', 'consumo', 'provincias'],
    queryFn: fetchConsumoProvincias,
    staleTime: STALE.monthly,
    gcTime: CONSUMO_GC,
  })
}

export function useConsumoMayoristas() {
  return useQuery({
    queryKey: ['economia', 'consumo', 'mayoristas'],
    queryFn: fetchConsumoMayoristas,
    staleTime: STALE.monthly,
    gcTime: CONSUMO_GC,
  })
}
