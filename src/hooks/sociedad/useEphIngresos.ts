import { useQuery } from '@tanstack/react-query'
import {
  fetchEphIngresosDeciles,
  fetchEphIngresosDesigualdad,
  fetchEphIngresosMeta,
} from '@/services/eph-ingresos'
import { STALE_QUARTERLY } from '@/hooks/sociedad/stale'

export function useEphIngresosMeta() {
  return useQuery({
    queryKey: ['sociedad', 'eph', 'ingresos', 'meta'],
    queryFn: fetchEphIngresosMeta,
    staleTime: STALE_QUARTERLY,
  })
}

export function useEphIngresosDeciles() {
  return useQuery({
    queryKey: ['sociedad', 'eph', 'ingresos', 'deciles'],
    queryFn: fetchEphIngresosDeciles,
    staleTime: STALE_QUARTERLY,
  })
}

export function useEphIngresosDesigualdad() {
  return useQuery({
    queryKey: ['sociedad', 'eph', 'ingresos', 'desigualdad'],
    queryFn: fetchEphIngresosDesigualdad,
    staleTime: STALE_QUARTERLY,
  })
}
