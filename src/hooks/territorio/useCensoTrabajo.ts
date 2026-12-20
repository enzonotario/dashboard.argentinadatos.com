import { useQuery } from '@tanstack/react-query'
import {
  fetchCensoTrabajo,
  fetchCensoTrabajoDepartamentos,
} from '@/services/censo-trabajo'

const STALE_CENSO = 7 * 24 * 60 * 60 * 1000

export function useCensoTrabajo() {
  return useQuery({
    queryKey: ['censo', '2022', 'trabajo'],
    queryFn: fetchCensoTrabajo,
    staleTime: STALE_CENSO,
  })
}

export function useCensoTrabajoDepartamentos(enabled: boolean) {
  return useQuery({
    queryKey: ['censo', '2022', 'trabajo', 'departamentos'],
    queryFn: fetchCensoTrabajoDepartamentos,
    enabled,
    staleTime: STALE_CENSO,
  })
}
