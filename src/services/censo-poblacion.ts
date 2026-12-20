import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CensoPoblacionDepartamentosSchema,
  CensoPoblacionNacionalSchema,
  type CensoPoblacionDepartamentos,
  type CensoPoblacionNacional,
} from '@/types/censo-poblacion'

export const CENSO_POBLACION_PATHS = {
  nacional: '/censo/2022/poblacion',
  departamentos: '/censo/2022/poblacion/departamentos',
} as const

export const CENSO_POBLACION_ENDPOINTS = {
  nacional: `${API_BASE_URL}${CENSO_POBLACION_PATHS.nacional}`,
  departamentos: `${API_BASE_URL}${CENSO_POBLACION_PATHS.departamentos}`,
} as const

export const CENSO_POBLACION_SOURCES = {
  nacional: { name: 'ArgentinaDatos' as const, url: CENSO_POBLACION_ENDPOINTS.nacional },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: CENSO_POBLACION_ENDPOINTS.departamentos,
  },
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

export async function fetchCensoPoblacion(): Promise<CensoPoblacionNacional> {
  const path = CENSO_POBLACION_PATHS.nacional
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoPoblacionNacionalSchema, raw, path.slice(1))
}

export async function fetchCensoPoblacionDepartamentos(): Promise<CensoPoblacionDepartamentos> {
  const path = CENSO_POBLACION_PATHS.departamentos
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoPoblacionDepartamentosSchema, raw, path.slice(1))
}
