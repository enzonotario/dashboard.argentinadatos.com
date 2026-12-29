import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import {
  ELECCIONES_CALENDARIO_ANIO,
  fetchCalendarioElectoral,
  fetchEleccion,
  fetchElecciones,
  fetchResultadosDepartamentos,
  fetchResultadosElectorales,
} from '@/services/elecciones'
import type { ResultadosElectorales } from '@/types/elecciones'

const STALE_ELECCIONES = 60 * 60 * 1000

export interface ResultadosRef {
  eleccionId: string
  cargo: string
}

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

export function useEleccion(id: string | null | undefined) {
  return useQuery({
    queryKey: ['gobierno', 'elecciones', 'detalle', id],
    queryFn: () => fetchEleccion(id!),
    enabled: Boolean(id),
    staleTime: STALE_ELECCIONES,
  })
}

function resultadosQuery(eleccionId: string, cargo: string) {
  return {
    queryKey: ['gobierno', 'elecciones', 'resultados', eleccionId, cargo],
    queryFn: () => fetchResultadosElectorales(eleccionId, cargo),
    staleTime: STALE_ELECCIONES,
  }
}

export function useResultadosElectorales(
  eleccionId: string | null | undefined,
  cargo: string | null | undefined,
) {
  const enabled = Boolean(eleccionId && cargo)
  return useQuery({
    ...resultadosQuery(eleccionId ?? '', cargo ?? ''),
    enabled,
  })
}

function combineResultados(results: UseQueryResult<ResultadosElectorales | null>[]) {
  return {
    data: results.map((result) => result.data ?? null),
    isLoading: results.some((result) => result.isLoading),
    isError: results.some((result) => result.isError),
  }
}

/** Several results payloads, aligned with `refs`. */
export function useResultadosElectoralesList(refs: readonly ResultadosRef[]) {
  return useQueries({
    queries: refs.map((ref) => resultadosQuery(ref.eleccionId, ref.cargo)),
    combine: combineResultados,
  })
}

/** Heavy per-department payload: only fetched while `enabled`. */
export function useResultadosDepartamentos(
  eleccionId: string | null | undefined,
  cargo: string | null | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['gobierno', 'elecciones', 'departamentos', eleccionId, cargo],
    queryFn: () => fetchResultadosDepartamentos(eleccionId!, cargo!),
    enabled: enabled && Boolean(eleccionId && cargo),
    staleTime: STALE_ELECCIONES,
  })
}
