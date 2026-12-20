import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CensoServiciosDepartamentosSchema,
  CensoServiciosNacionalSchema,
  type CensoServiciosDepartamentos,
  type CensoServiciosNacional,
} from '@/types/censo-servicios'

export const CENSO_SERVICIOS_PATHS = {
  nacional: '/censo/2022/hogares/servicios',
  departamentos: '/censo/2022/hogares/servicios/departamentos',
} as const

export const CENSO_SERVICIOS_ENDPOINTS = {
  nacional: `${API_BASE_URL}${CENSO_SERVICIOS_PATHS.nacional}`,
  departamentos: `${API_BASE_URL}${CENSO_SERVICIOS_PATHS.departamentos}`,
} as const

export const CENSO_SERVICIOS_SOURCES = {
  nacional: { name: 'ArgentinaDatos' as const, url: CENSO_SERVICIOS_ENDPOINTS.nacional },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: CENSO_SERVICIOS_ENDPOINTS.departamentos,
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

export async function fetchCensoServicios(): Promise<CensoServiciosNacional> {
  const path = CENSO_SERVICIOS_PATHS.nacional
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoServiciosNacionalSchema, raw, path.slice(1))
}

export async function fetchCensoServiciosDepartamentos(): Promise<CensoServiciosDepartamentos> {
  const path = CENSO_SERVICIOS_PATHS.departamentos
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(CensoServiciosDepartamentosSchema, raw, path.slice(1))
}
