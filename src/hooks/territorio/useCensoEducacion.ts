import { useQuery } from '@tanstack/react-query'
import {
  fetchCensoEducacion,
  fetchCensoEducacionDepartamentos,
} from '@/services/censo-educacion'
import type { CensoEducacionBase } from '@/types/censo-educacion'

const STALE_CENSO = 7 * 24 * 60 * 60 * 1000

export function useCensoEducacion(base: CensoEducacionBase) {
  return useQuery({
    queryKey: ['censo', '2022', 'educacion', base],
    queryFn: () => fetchCensoEducacion(base),
    staleTime: STALE_CENSO,
  })
}

export function useCensoEducacionDepartamentos(
  base: CensoEducacionBase,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['censo', '2022', 'educacion', base, 'departamentos'],
    queryFn: () => fetchCensoEducacionDepartamentos(base),
    enabled,
    staleTime: STALE_CENSO,
  })
}
