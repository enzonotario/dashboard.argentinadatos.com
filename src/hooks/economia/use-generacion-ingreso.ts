import { useQuery } from '@tanstack/react-query'
import {
  fetchGeneracionIngresoIngresos,
  fetchGeneracionIngresoMeta,
  fetchGeneracionIngresoPuestos,
} from '@/services/generacion-ingreso'
import { STALE } from '@/hooks/economia/stale-time'

function useGeneracionIngresoResource<T>(resource: string, queryFn: () => Promise<T>) {
  return useQuery({
    queryKey: ['economia', 'generacion-ingreso', resource],
    queryFn,
    staleTime: STALE.monthly,
  })
}

export function useGeneracionIngresoMeta() {
  return useGeneracionIngresoResource('meta', fetchGeneracionIngresoMeta)
}

export function useGeneracionIngresoPuestos() {
  return useGeneracionIngresoResource('puestos', fetchGeneracionIngresoPuestos)
}

export function useGeneracionIngresoIngresos() {
  return useGeneracionIngresoResource('ingresos', fetchGeneracionIngresoIngresos)
}
