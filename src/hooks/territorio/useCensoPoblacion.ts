import { useQuery } from '@tanstack/react-query'
import {
  fetchCensoPoblacion,
  fetchCensoPoblacionDepartamentos,
} from '@/services/censo-poblacion'

const STALE_CENSO = 7 * 24 * 60 * 60 * 1000

export function useCensoPoblacion() {
  return useQuery({
    queryKey: ['censo', '2022', 'poblacion'],
    queryFn: fetchCensoPoblacion,
    staleTime: STALE_CENSO,
  })
}

export function useCensoPoblacionDepartamentos(enabled: boolean) {
  return useQuery({
    queryKey: ['censo', '2022', 'poblacion', 'departamentos'],
    queryFn: fetchCensoPoblacionDepartamentos,
    enabled,
    staleTime: STALE_CENSO,
  })
}
