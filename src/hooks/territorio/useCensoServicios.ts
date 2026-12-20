import { useQuery } from '@tanstack/react-query'
import {
  fetchCensoServicios,
  fetchCensoServiciosDepartamentos,
} from '@/services/censo-servicios'

const STALE_CENSO = 7 * 24 * 60 * 60 * 1000

export function useCensoServicios() {
  return useQuery({
    queryKey: ['censo', '2022', 'hogares', 'servicios'],
    queryFn: fetchCensoServicios,
    staleTime: STALE_CENSO,
  })
}

export function useCensoServiciosDepartamentos(enabled: boolean) {
  return useQuery({
    queryKey: ['censo', '2022', 'hogares', 'servicios', 'departamentos'],
    queryFn: fetchCensoServiciosDepartamentos,
    enabled,
    staleTime: STALE_CENSO,
  })
}
