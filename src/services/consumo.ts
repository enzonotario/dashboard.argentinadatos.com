import { apiGet, API_BASE_URL } from '@/services/api'
import {
  ConsumoMetaSchema,
  ConsumoProvinciasSchema,
  ConsumoVentasSchema,
  type ConsumoMeta,
  type ConsumoProvinciaPunto,
  type ConsumoVentasPunto,
} from '@/types/consumo'

export const CONSUMO_PATHS = {
  meta: '/consumo/supermercados',
  ventas: '/consumo/supermercados/ventas',
  provincias: '/consumo/supermercados/provincias',
  mayoristas: '/consumo/autoservicios-mayoristas/ventas',
} as const

export const CONSUMO_ENDPOINTS = {
  meta: `${API_BASE_URL}${CONSUMO_PATHS.meta}`,
  ventas: `${API_BASE_URL}${CONSUMO_PATHS.ventas}`,
  provincias: `${API_BASE_URL}${CONSUMO_PATHS.provincias}`,
  mayoristas: `${API_BASE_URL}${CONSUMO_PATHS.mayoristas}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const CONSUMO_SOURCES = {
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CONSUMO_PATHS.meta}`,
  },
  ventas: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CONSUMO_PATHS.ventas}`,
  },
  provincias: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CONSUMO_PATHS.provincias}`,
  },
  mayoristas: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CONSUMO_PATHS.mayoristas}`,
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

export async function fetchConsumoMeta(): Promise<ConsumoMeta> {
  const raw = await apiGet<unknown>(CONSUMO_PATHS.meta)
  return parseOrThrow(ConsumoMetaSchema, raw, 'consumo/supermercados')
}

export async function fetchConsumoVentas(): Promise<ConsumoVentasPunto[]> {
  const raw = await apiGet<unknown>(CONSUMO_PATHS.ventas)
  return parseOrThrow(ConsumoVentasSchema, raw, 'consumo/supermercados/ventas')
}

export async function fetchConsumoProvincias(): Promise<ConsumoProvinciaPunto[]> {
  const raw = await apiGet<unknown>(CONSUMO_PATHS.provincias)
  return parseOrThrow(ConsumoProvinciasSchema, raw, 'consumo/supermercados/provincias')
}

export async function fetchConsumoMayoristas(): Promise<ConsumoVentasPunto[]> {
  const raw = await apiGet<unknown>(CONSUMO_PATHS.mayoristas)
  return parseOrThrow(
    ConsumoVentasSchema,
    raw,
    'consumo/autoservicios-mayoristas/ventas',
  )
}
