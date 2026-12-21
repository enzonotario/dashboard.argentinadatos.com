import { apiGet, API_BASE_URL } from '@/services/api'
import {
  EphIngresosDecilesSchema,
  EphIngresosDesigualdadSchema,
  EphIngresosMetaSchema,
  type EphIngresosDecilRow,
  type EphIngresosDesigualdadRow,
  type EphIngresosMeta,
} from '@/types/eph-ingresos'

export const EPH_INGRESOS_PATHS = {
  meta: '/eph/ingresos/meta',
  deciles: '/eph/ingresos/deciles',
  desigualdad: '/eph/ingresos/desigualdad',
} as const

export const EPH_INGRESOS_ENDPOINTS = {
  meta: `${API_BASE_URL}${EPH_INGRESOS_PATHS.meta}`,
  deciles: `${API_BASE_URL}${EPH_INGRESOS_PATHS.deciles}`,
  desigualdad: `${API_BASE_URL}${EPH_INGRESOS_PATHS.desigualdad}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const EPH_INGRESOS_SOURCES = {
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${EPH_INGRESOS_PATHS.meta}`,
  },
  deciles: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${EPH_INGRESOS_PATHS.deciles}`,
  },
  desigualdad: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${EPH_INGRESOS_PATHS.desigualdad}`,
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

export async function fetchEphIngresosMeta(): Promise<EphIngresosMeta> {
  const raw = await apiGet<unknown>(EPH_INGRESOS_PATHS.meta)
  return parseOrThrow(EphIngresosMetaSchema, raw, 'eph/ingresos/meta')
}

export async function fetchEphIngresosDeciles(): Promise<EphIngresosDecilRow[]> {
  const raw = await apiGet<unknown>(EPH_INGRESOS_PATHS.deciles)
  return parseOrThrow(EphIngresosDecilesSchema, raw, 'eph/ingresos/deciles')
}

export async function fetchEphIngresosDesigualdad(): Promise<EphIngresosDesigualdadRow[]> {
  const raw = await apiGet<unknown>(EPH_INGRESOS_PATHS.desigualdad)
  return parseOrThrow(EphIngresosDesigualdadSchema, raw, 'eph/ingresos/desigualdad')
}
