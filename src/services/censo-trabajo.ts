import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CensoTrabajoDepartamentosSchema,
  CensoTrabajoNacionalSchema,
  type CensoTrabajoDepartamentos,
  type CensoTrabajoNacional,
} from '@/types/censo-trabajo'

export const CENSO_TRABAJO_PATHS = {
  nacional: '/censo/2022/trabajo',
  departamentos: '/censo/2022/trabajo/departamentos',
} as const

export const CENSO_TRABAJO_ENDPOINTS = {
  nacional: `${API_BASE_URL}${CENSO_TRABAJO_PATHS.nacional}`,
  departamentos: `${API_BASE_URL}${CENSO_TRABAJO_PATHS.departamentos}`,
} as const

export const CENSO_TRABAJO_SOURCES = {
  nacional: { name: 'ArgentinaDatos' as const, url: CENSO_TRABAJO_ENDPOINTS.nacional },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: CENSO_TRABAJO_ENDPOINTS.departamentos,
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

export async function fetchCensoTrabajo(): Promise<CensoTrabajoNacional> {
  const path = CENSO_TRABAJO_PATHS.nacional
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoTrabajoNacionalSchema, raw, path.slice(1))
}

export async function fetchCensoTrabajoDepartamentos(): Promise<CensoTrabajoDepartamentos> {
  const path = CENSO_TRABAJO_PATHS.departamentos
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoTrabajoDepartamentosSchema, raw, path.slice(1))
}
