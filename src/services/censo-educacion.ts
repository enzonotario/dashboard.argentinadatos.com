import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CensoEducacionDepartamentosSchema,
  CensoEducacionNacionalSchema,
  DEFAULT_CENSO_EDUCACION_BASE,
  type CensoEducacionBase,
  type CensoEducacionDepartamentos,
  type CensoEducacionNacional,
} from '@/types/censo-educacion'

export function censoEducacionPaths(
  base: CensoEducacionBase = DEFAULT_CENSO_EDUCACION_BASE,
) {
  const prefix =
    base === '25' ? '/censo/2022/educacion/25-y-mas' : '/censo/2022/educacion'
  return {
    nacional: prefix,
    departamentos: `${prefix}/departamentos`,
  } as const
}

export const CENSO_EDUCACION_ENDPOINTS = {
  nacional: `${API_BASE_URL}${censoEducacionPaths().nacional}`,
  departamentos: `${API_BASE_URL}${censoEducacionPaths().departamentos}`,
  nacional5: `${API_BASE_URL}${censoEducacionPaths('5').nacional}`,
  departamentos5: `${API_BASE_URL}${censoEducacionPaths('5').departamentos}`,
} as const

export const CENSO_EDUCACION_SOURCES = {
  nacional: { name: 'ArgentinaDatos' as const, url: CENSO_EDUCACION_ENDPOINTS.nacional },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: CENSO_EDUCACION_ENDPOINTS.departamentos,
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

export async function fetchCensoEducacion(
  base: CensoEducacionBase = DEFAULT_CENSO_EDUCACION_BASE,
): Promise<CensoEducacionNacional> {
  const path = censoEducacionPaths(base).nacional
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoEducacionNacionalSchema, raw, path.slice(1))
}

export async function fetchCensoEducacionDepartamentos(
  base: CensoEducacionBase = DEFAULT_CENSO_EDUCACION_BASE,
): Promise<CensoEducacionDepartamentos> {
  const path = censoEducacionPaths(base).departamentos
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoEducacionDepartamentosSchema, raw, path.slice(1))
}
