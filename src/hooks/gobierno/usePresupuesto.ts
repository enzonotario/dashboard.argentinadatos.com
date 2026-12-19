import { useQuery } from '@tanstack/react-query'
import {
  fetchPresupuestoEjecucion,
  fetchPresupuestoFinalidad,
  fetchPresupuestoProyecto,
  fetchPresupuestoProyectoFinalidad,
  fetchPresupuestoProyectoIncisos,
  fetchPresupuestoProyectoJurisdicciones,
  fetchPresupuestoProyectoNinez,
  fetchPresupuestoProyectoRecursos,
} from '@/services/presupuesto'

const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000

export function usePresupuestoEjecucion() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'ejecucion'],
    queryFn: fetchPresupuestoEjecucion,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoFinalidad() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'finalidad'],
    queryFn: fetchPresupuestoFinalidad,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyecto() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto'],
    queryFn: fetchPresupuestoProyecto,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyectoFinalidad() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto', 'finalidad'],
    queryFn: fetchPresupuestoProyectoFinalidad,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyectoJurisdicciones() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto', 'jurisdicciones'],
    queryFn: fetchPresupuestoProyectoJurisdicciones,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyectoIncisos() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto', 'incisos'],
    queryFn: fetchPresupuestoProyectoIncisos,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyectoRecursos() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto', 'recursos'],
    queryFn: fetchPresupuestoProyectoRecursos,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProyectoNinez() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'proyecto', 'ninez'],
    queryFn: fetchPresupuestoProyectoNinez,
    staleTime: STALE_ANNUAL,
  })
}
