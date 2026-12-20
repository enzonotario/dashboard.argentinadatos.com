import { useQuery } from '@tanstack/react-query'
import {
  fetchEphPobreza,
  fetchEphPobrezaSeries,
  fetchEphTrabajo,
  fetchEphTrabajoSeries,
} from '@/services/eph'

const STALE_EPH = 12 * 60 * 60 * 1000

export function useEphPobreza() {
  return useQuery({
    queryKey: ['eph', 'pobreza'],
    queryFn: fetchEphPobreza,
    staleTime: STALE_EPH,
  })
}

export function useEphPobrezaSeries() {
  return useQuery({
    queryKey: ['eph', 'pobreza', 'series'],
    queryFn: fetchEphPobrezaSeries,
    staleTime: STALE_EPH,
  })
}

export function useEphTrabajo() {
  return useQuery({
    queryKey: ['eph', 'mercado-trabajo'],
    queryFn: fetchEphTrabajo,
    staleTime: STALE_EPH,
  })
}

export function useEphTrabajoSeries() {
  return useQuery({
    queryKey: ['eph', 'mercado-trabajo', 'series'],
    queryFn: fetchEphTrabajoSeries,
    staleTime: STALE_EPH,
  })
}
