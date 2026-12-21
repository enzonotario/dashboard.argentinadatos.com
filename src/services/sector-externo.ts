import { apiGet, API_BASE_URL } from '@/services/api'
import {
  BalanzaPagosSerieSchema,
  BalanzaServicioSerieSchema,
  DeudaExternaSerieSchema,
  PosicionInversionSerieSchema,
  SectorExternoMetaSchema,
  type BalanzaPagosRow,
  type BalanzaServicioRow,
  type DeudaExternaRow,
  type PosicionInversionRow,
  type SectorExternoMeta,
} from '@/types/sector-externo'

export const SECTOR_EXTERNO_PATHS = {
  meta: '/sector-externo/meta',
  balanzaPagos: '/sector-externo/balanza-pagos',
  servicios: '/sector-externo/balanza-pagos/servicios',
  deudaExterna: '/sector-externo/deuda-externa',
  posicionInversion: '/sector-externo/posicion-inversion',
} as const

export const SECTOR_EXTERNO_ENDPOINTS = {
  meta: `${API_BASE_URL}${SECTOR_EXTERNO_PATHS.meta}`,
  balanzaPagos: `${API_BASE_URL}${SECTOR_EXTERNO_PATHS.balanzaPagos}`,
  servicios: `${API_BASE_URL}${SECTOR_EXTERNO_PATHS.servicios}`,
  deudaExterna: `${API_BASE_URL}${SECTOR_EXTERNO_PATHS.deudaExterna}`,
  posicionInversion: `${API_BASE_URL}${SECTOR_EXTERNO_PATHS.posicionInversion}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const SECTOR_EXTERNO_SOURCES = {
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${SECTOR_EXTERNO_PATHS.meta}`,
  },
  balanzaPagos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${SECTOR_EXTERNO_PATHS.balanzaPagos}`,
  },
  servicios: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${SECTOR_EXTERNO_PATHS.servicios}`,
  },
  deudaExterna: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${SECTOR_EXTERNO_PATHS.deudaExterna}`,
  },
  posicionInversion: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${SECTOR_EXTERNO_PATHS.posicionInversion}`,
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

export async function fetchSectorExternoMeta(): Promise<SectorExternoMeta> {
  const raw = await apiGet<unknown>(SECTOR_EXTERNO_PATHS.meta)
  return parseOrThrow(SectorExternoMetaSchema, raw, 'sector-externo/meta')
}

export async function fetchBalanzaPagos(): Promise<BalanzaPagosRow[]> {
  const raw = await apiGet<unknown>(SECTOR_EXTERNO_PATHS.balanzaPagos)
  return parseOrThrow(BalanzaPagosSerieSchema, raw, 'sector-externo/balanza-pagos')
}

export async function fetchBalanzaServicios(): Promise<BalanzaServicioRow[]> {
  const raw = await apiGet<unknown>(SECTOR_EXTERNO_PATHS.servicios)
  return parseOrThrow(
    BalanzaServicioSerieSchema,
    raw,
    'sector-externo/balanza-pagos/servicios',
  )
}

export async function fetchDeudaExterna(): Promise<DeudaExternaRow[]> {
  const raw = await apiGet<unknown>(SECTOR_EXTERNO_PATHS.deudaExterna)
  return parseOrThrow(
    DeudaExternaSerieSchema,
    raw,
    'sector-externo/deuda-externa',
  )
}

export async function fetchPosicionInversion(): Promise<PosicionInversionRow[]> {
  const raw = await apiGet<unknown>(SECTOR_EXTERNO_PATHS.posicionInversion)
  return parseOrThrow(
    PosicionInversionSerieSchema,
    raw,
    'sector-externo/posicion-inversion',
  )
}
