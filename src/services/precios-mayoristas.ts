import { apiGet, API_BASE_URL } from '@/services/api'
import {
  IccMetaSchema,
  IccSerieSchema,
  SipmAperturaSerieSchema,
  SipmAperturasRecientesSchema,
  SipmMetaSchema,
  SipmSerieSchema,
  type IccMeta,
  type IccPunto,
  type SipmAperturaPunto,
  type SipmAperturaReciente,
  type SipmMeta,
  type SipmPunto,
} from '@/types/precios-mayoristas'

export const PRECIOS_MAYORISTAS_PATHS = {
  sipm: '/finanzas/indices/sipm',
  sipmMeta: '/finanzas/indices/sipm/meta',
  sipmRecientes: '/finanzas/indices/sipm/aperturas/recientes',
  icc: '/finanzas/indices/icc',
  iccMeta: '/finanzas/indices/icc/meta',
} as const

export function sipmAperturaPath(aperturaId: string): string {
  return `/finanzas/indices/sipm/aperturas/${encodeURIComponent(aperturaId)}`
}

export const PRECIOS_MAYORISTAS_ENDPOINTS = {
  sipm: `${API_BASE_URL}${PRECIOS_MAYORISTAS_PATHS.sipm}`,
  sipmMeta: `${API_BASE_URL}${PRECIOS_MAYORISTAS_PATHS.sipmMeta}`,
  sipmRecientes: `${API_BASE_URL}${PRECIOS_MAYORISTAS_PATHS.sipmRecientes}`,
  icc: `${API_BASE_URL}${PRECIOS_MAYORISTAS_PATHS.icc}`,
  iccMeta: `${API_BASE_URL}${PRECIOS_MAYORISTAS_PATHS.iccMeta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const PRECIOS_MAYORISTAS_SOURCES = {
  sipm: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_MAYORISTAS_PATHS.sipm}`,
  },
  sipmMeta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_MAYORISTAS_PATHS.sipmMeta}`,
  },
  sipmRecientes: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_MAYORISTAS_PATHS.sipmRecientes}`,
  },
  sipmApertura: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${sipmAperturaPath('division-15')}`,
  },
  icc: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_MAYORISTAS_PATHS.icc}`,
  },
  iccMeta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${PRECIOS_MAYORISTAS_PATHS.iccMeta}`,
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

export async function fetchSipm(): Promise<SipmPunto[]> {
  const raw = await apiGet<unknown>(PRECIOS_MAYORISTAS_PATHS.sipm)
  return parseOrThrow(SipmSerieSchema, raw, 'finanzas/indices/sipm')
}

export async function fetchSipmMeta(): Promise<SipmMeta> {
  const raw = await apiGet<unknown>(PRECIOS_MAYORISTAS_PATHS.sipmMeta)
  return parseOrThrow(SipmMetaSchema, raw, 'finanzas/indices/sipm/meta')
}

export async function fetchSipmAperturasRecientes(): Promise<SipmAperturaReciente[]> {
  const raw = await apiGet<unknown>(PRECIOS_MAYORISTAS_PATHS.sipmRecientes)
  return parseOrThrow(
    SipmAperturasRecientesSchema,
    raw,
    'finanzas/indices/sipm/aperturas/recientes',
  )
}

export async function fetchSipmApertura(
  aperturaId: string,
): Promise<SipmAperturaPunto[]> {
  const raw = await apiGet<unknown>(sipmAperturaPath(aperturaId))
  return parseOrThrow(
    SipmAperturaSerieSchema,
    raw,
    `finanzas/indices/sipm/aperturas/${aperturaId}`,
  )
}

export async function fetchIcc(): Promise<IccPunto[]> {
  const raw = await apiGet<unknown>(PRECIOS_MAYORISTAS_PATHS.icc)
  return parseOrThrow(IccSerieSchema, raw, 'finanzas/indices/icc')
}

export async function fetchIccMeta(): Promise<IccMeta> {
  const raw = await apiGet<unknown>(PRECIOS_MAYORISTAS_PATHS.iccMeta)
  return parseOrThrow(IccMetaSchema, raw, 'finanzas/indices/icc/meta')
}
