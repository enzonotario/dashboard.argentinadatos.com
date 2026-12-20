import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CensoEducacionDepartamentosSchema,
  CensoEducacionNacionalSchema,
  type CensoEducacionDepartamentos,
  type CensoEducacionNacional,
} from '@/types/censo-educacion'

export const CENSO_EDUCACION_ENDPOINTS = {
  nacional: `${API_BASE_URL}/censo/2022/educacion`,
  departamentos: `${API_BASE_URL}/censo/2022/educacion/departamentos`,
} as const

export const CENSO_EDUCACION_SOURCES = {
  nacional: { name: 'INDEC' as const, url: CENSO_EDUCACION_ENDPOINTS.nacional },
  departamentos: {
    name: 'INDEC' as const,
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

export async function fetchCensoEducacion(): Promise<CensoEducacionNacional> {
  const raw = await apiGet<unknown>('/censo/2022/educacion')
  return parseOrThrow(CensoEducacionNacionalSchema, raw, 'censo/2022/educacion')
}

export async function fetchCensoEducacionDepartamentos(): Promise<CensoEducacionDepartamentos> {
  const raw = await apiGet<unknown>('/censo/2022/educacion/departamentos')
  return parseOrThrow(
    CensoEducacionDepartamentosSchema,
    raw,
    'censo/2022/educacion/departamentos',
  )
}
