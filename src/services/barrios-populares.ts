import { apiGet, API_BASE_URL } from '@/services/api'
import {
  BarriosPopularesNacionalSchema,
  BarriosPopularesPuntosSchema,
  type BarriosPopularesNacional,
  type BarriosPopularesPuntos,
} from '@/types/barrios-populares'

export const BARRIOS_POPULARES_PATHS = {
  nacional: '/geo/barrios-populares',
  puntos: '/geo/barrios-populares/puntos',
} as const

export const BARRIOS_POPULARES_ENDPOINTS = {
  nacional: `${API_BASE_URL}${BARRIOS_POPULARES_PATHS.nacional}`,
  puntos: `${API_BASE_URL}${BARRIOS_POPULARES_PATHS.puntos}`,
} as const

export const BARRIOS_POPULARES_SOURCES = {
  nacional: { name: 'ArgentinaDatos' as const, url: BARRIOS_POPULARES_ENDPOINTS.nacional },
  puntos: { name: 'ArgentinaDatos' as const, url: BARRIOS_POPULARES_ENDPOINTS.puntos },
} as const

function parseOrThrow<T>(
  schema: { parse: (data: unknown) => T },
  data: unknown,
  label: string,
): T {
  try {
    return schema.parse(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${label} response: ${message}`, { cause: err })
  }
}

export async function fetchBarriosPopulares(): Promise<BarriosPopularesNacional> {
  const path = BARRIOS_POPULARES_PATHS.nacional
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(BarriosPopularesNacionalSchema, raw, path.slice(1))
}

export async function fetchBarriosPopularesPuntos(): Promise<BarriosPopularesPuntos> {
  const path = BARRIOS_POPULARES_PATHS.puntos
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(BarriosPopularesPuntosSchema, raw, path.slice(1))
}
