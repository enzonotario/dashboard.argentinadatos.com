import { useQuery } from '@tanstack/react-query'
import {
  fetchPreciosPromedioMeta,
  fetchPreciosPromedioSeries,
} from '@/services/precios-promedio'
import { STALE } from '@/hooks/economia/stale-time'

const PRECIOS_SERIES_GC = 7 * 24 * 60 * 60 * 1000

export function usePreciosPromedioMeta() {
  return useQuery({
    queryKey: ['economia', 'ipc', 'precios-promedio', 'meta'],
    queryFn: fetchPreciosPromedioMeta,
    staleTime: STALE.monthly,
  })
}

export function usePreciosPromedioSeries() {
  return useQuery({
    queryKey: ['economia', 'ipc', 'precios-promedio', 'series'],
    queryFn: fetchPreciosPromedioSeries,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_SERIES_GC,
  })
}
