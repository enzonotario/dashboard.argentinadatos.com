import { useQuery } from '@tanstack/react-query'
import {
  fetchBarriosPopulares,
  fetchBarriosPopularesPuntos,
} from '@/services/barrios-populares'

const STALE_BARRIOS = 7 * 24 * 60 * 60 * 1000

export function useBarriosPopulares() {
  return useQuery({
    queryKey: ['geo', 'barrios-populares'],
    queryFn: fetchBarriosPopulares,
    staleTime: STALE_BARRIOS,
  })
}

export function useBarriosPopularesPuntos(enabled: boolean) {
  return useQuery({
    queryKey: ['geo', 'barrios-populares', 'puntos'],
    queryFn: fetchBarriosPopularesPuntos,
    enabled,
    staleTime: STALE_BARRIOS,
  })
}
