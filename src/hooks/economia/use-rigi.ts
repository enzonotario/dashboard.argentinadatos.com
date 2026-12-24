import { useQuery } from '@tanstack/react-query'
import { fetchRigiEvaluacion, fetchRigiProyectos } from '@/services/rigi'
import { STALE } from '@/hooks/economia/stale-time'

const RIGI_GC = 7 * 24 * 60 * 60 * 1000

export function useRigiProyectos() {
  return useQuery({
    queryKey: ['economia', 'rigi', 'proyectos'],
    queryFn: fetchRigiProyectos,
    staleTime: STALE.monthly,
    gcTime: RIGI_GC,
  })
}

export function useRigiEvaluacion() {
  return useQuery({
    queryKey: ['economia', 'rigi', 'evaluacion'],
    queryFn: fetchRigiEvaluacion,
    staleTime: STALE.monthly,
    gcTime: RIGI_GC,
  })
}
