import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CanastaCrianzaSchema,
  CanastasHogaresSchema,
  CanastasMetaSchema,
  CanastasSchema,
  type CanastaCrianzaPunto,
  type CanastaHogarPunto,
  type CanastaPunto,
  type CanastasMeta,
} from '@/types/canastas'

export const CANASTAS_PATHS = {
  series: '/finanzas/indices/canastas',
  meta: '/finanzas/indices/canastas/meta',
  hogares: '/finanzas/indices/canastas/hogares',
  crianza: '/finanzas/indices/canasta-crianza',
} as const

export const CANASTAS_ENDPOINTS = {
  series: `${API_BASE_URL}${CANASTAS_PATHS.series}`,
  meta: `${API_BASE_URL}${CANASTAS_PATHS.meta}`,
  hogares: `${API_BASE_URL}${CANASTAS_PATHS.hogares}`,
  crianza: `${API_BASE_URL}${CANASTAS_PATHS.crianza}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const CANASTAS_SOURCES = {
  series: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CANASTAS_PATHS.series}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CANASTAS_PATHS.meta}`,
  },
  hogares: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CANASTAS_PATHS.hogares}`,
  },
  crianza: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CANASTAS_PATHS.crianza}`,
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

export async function fetchCanastas(): Promise<CanastaPunto[]> {
  const raw = await apiGet<unknown>(CANASTAS_PATHS.series)
  return parseOrThrow(CanastasSchema, raw, 'finanzas/indices/canastas')
}

export async function fetchCanastasMeta(): Promise<CanastasMeta> {
  const raw = await apiGet<unknown>(CANASTAS_PATHS.meta)
  return parseOrThrow(CanastasMetaSchema, raw, 'finanzas/indices/canastas/meta')
}

export async function fetchCanastasHogares(): Promise<CanastaHogarPunto[]> {
  const raw = await apiGet<unknown>(CANASTAS_PATHS.hogares)
  return parseOrThrow(CanastasHogaresSchema, raw, 'finanzas/indices/canastas/hogares')
}

export async function fetchCanastaCrianza(): Promise<CanastaCrianzaPunto[]> {
  const raw = await apiGet<unknown>(CANASTAS_PATHS.crianza)
  return parseOrThrow(CanastaCrianzaSchema, raw, 'finanzas/indices/canasta-crianza')
}
