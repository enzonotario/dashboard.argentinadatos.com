import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import {
  ELECCIONES_CALENDARIO_ANIO,
  fetchCalendarioElectoral,
  fetchEleccion,
  fetchElecciones,
  fetchEncuestas,
  fetchResultadosDepartamentos,
  fetchResultadosElectorales,
} from '@/services/elecciones'
import type { EleccionDetalle, ResultadosElectorales } from '@/types/elecciones'

const STALE_ELECCIONES = 60 * 60 * 1000

export function useElecciones() {
  return useQuery({
    queryKey: ['gobierno', 'elecciones'],
    queryFn: fetchElecciones,
    staleTime: STALE_ELECCIONES,
  })
}

export function useCalendarioElectoral(anio = ELECCIONES_CALENDARIO_ANIO) {
  return useQuery({
    queryKey: ['gobierno', 'elecciones', 'calendario', anio],
    queryFn: () => fetchCalendarioElectoral(anio),
    staleTime: STALE_ELECCIONES,
  })
}

function eleccionQuery(id: string) {
  return {
    queryKey: ['gobierno', 'elecciones', 'detalle', id],
    queryFn: () => fetchEleccion(id),
    staleTime: STALE_ELECCIONES,
  }
}

export function useEleccion(id: string | null | undefined) {
  return useQuery({ ...eleccionQuery(id ?? ''), enabled: Boolean(id) })
}

function combineDetalles(results: UseQueryResult<EleccionDetalle>[]) {
  const byId = new Map<string, EleccionDetalle>()
  for (const result of results) {
    if (result.data) byId.set(result.data.id, result.data)
  }
  return byId
}

/** Registry details (notes and sources) of several elections, by id. */
export function useEleccionDetalles(ids: readonly string[]) {
  return useQueries({ queries: ids.map(eleccionQuery), combine: combineDetalles })
}

function resultadosQuery(ruta: string) {
  return {
    queryKey: ['gobierno', 'elecciones', 'resultados', ruta],
    queryFn: () => fetchResultadosElectorales(ruta),
    staleTime: STALE_ELECCIONES,
  }
}

/** Results published at a registry route (`resultados[].ruta`). */
export function useResultadosElectorales(ruta: string | null | undefined) {
  return useQuery({
    ...resultadosQuery(ruta ?? ''),
    enabled: Boolean(ruta),
  })
}

function combineResultados(results: UseQueryResult<ResultadosElectorales | null>[]) {
  return {
    data: results.map((result) => result.data ?? null),
    isLoading: results.some((result) => result.isLoading),
    isError: results.some((result) => result.isError),
  }
}

/** Several results payloads, aligned with `rutas`. */
export function useResultadosElectoralesList(rutas: readonly string[]) {
  return useQueries({
    queries: rutas.map(resultadosQuery),
    combine: combineResultados,
  })
}

/** Heavy per-department payload: only fetched while `enabled`. */
export function useResultadosDepartamentos(
  ruta: string | null | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['gobierno', 'elecciones', 'departamentos', ruta],
    queryFn: () => fetchResultadosDepartamentos(ruta!),
    enabled: enabled && Boolean(ruta),
    staleTime: STALE_ELECCIONES,
  })
}

export function useEncuestas(ruta: string | null | undefined) {
  return useQuery({
    queryKey: ['gobierno', 'elecciones', 'encuestas', ruta],
    queryFn: () => fetchEncuestas(ruta!),
    enabled: Boolean(ruta),
    staleTime: STALE_ELECCIONES,
  })
}
