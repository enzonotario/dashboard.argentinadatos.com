import { useQuery } from '@tanstack/react-query'
import {
  fetchCensoEducacion,
  fetchCensoEducacionDepartamentos,
} from '@/services/censo-educacion'

const STALE_CENSO = 7 * 24 * 60 * 60 * 1000

export function useCensoEducacion() {
  return useQuery({
    queryKey: ['censo', '2022', 'educacion'],
    queryFn: fetchCensoEducacion,
    staleTime: STALE_CENSO,
  })
}

export function useCensoEducacionDepartamentos(enabled: boolean) {
  return useQuery({
    queryKey: ['censo', '2022', 'educacion', 'departamentos'],
    queryFn: fetchCensoEducacionDepartamentos,
    enabled,
    staleTime: STALE_CENSO,
  })
}
