import { apiGet, API_BASE_URL, fetchJson } from '@/services/api'
import {
  CammesaDemandaPointSchema,
  CammesaGeneracionPointSchema,
  CammesaParticipacionSchema,
  EnergiaDemandaSerieSchema,
  EnergiaGeneracionSerieSchema,
  EnergiaMetaSchema,
  EnergiaRegionesSchema,
  type CammesaDemandaPoint,
  type CammesaGeneracionPoint,
  type CammesaParticipacion,
  type EnergiaDemandaRow,
  type EnergiaGeneracionRow,
  type EnergiaMeta,
  type EnergiaRegion,
} from '@/types/energia'

export const ENERGIA_PATHS = {
  demanda: '/energia/demanda',
  generacion: '/energia/generacion',
  regiones: '/energia/regiones',
  meta: '/energia/meta',
} as const

export const ENERGIA_ENDPOINTS = {
  demanda: `${API_BASE_URL}${ENERGIA_PATHS.demanda}`,
  generacion: `${API_BASE_URL}${ENERGIA_PATHS.generacion}`,
  regiones: `${API_BASE_URL}${ENERGIA_PATHS.regiones}`,
  meta: `${API_BASE_URL}${ENERGIA_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const ENERGIA_SOURCES = {
  demanda: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ENERGIA_PATHS.demanda}`,
  },
  generacion: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ENERGIA_PATHS.generacion}`,
  },
  regiones: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ENERGIA_PATHS.regiones}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${ENERGIA_PATHS.meta}`,
  },
} as const

export const CAMMESA_LIVE_BASE = 'https://api.cammesa.com/demanda-svc'

export const CAMMESA_LIVE_SOURCE = {
  name: 'CAMMESA' as const,
  url: 'https://cammesa.com.ar',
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

/** Keep rows that parse; drop malformed CAMMESA points instead of failing the feed. */
function parseRowsLenient<T>(
  schema: { safeParse: (data: unknown) => { success: true; data: T } | { success: false } },
  data: unknown,
): T[] {
  if (!Array.isArray(data)) return []
  const rows: T[] = []
  for (const item of data) {
    const parsed = schema.safeParse(item)
    if (parsed.success) rows.push(parsed.data)
  }
  return rows
}

export async function fetchEnergiaDemanda(): Promise<EnergiaDemandaRow[]> {
  const raw = await apiGet<unknown>(ENERGIA_PATHS.demanda)
  return parseOrThrow(EnergiaDemandaSerieSchema, raw, 'energia/demanda')
}

export async function fetchEnergiaGeneracion(): Promise<EnergiaGeneracionRow[]> {
  const raw = await apiGet<unknown>(ENERGIA_PATHS.generacion)
  return parseOrThrow(EnergiaGeneracionSerieSchema, raw, 'energia/generacion')
}

export async function fetchEnergiaRegiones(): Promise<EnergiaRegion[]> {
  const raw = await apiGet<unknown>(ENERGIA_PATHS.regiones)
  return parseOrThrow(EnergiaRegionesSchema, raw, 'energia/regiones')
}

export async function fetchEnergiaMeta(): Promise<EnergiaMeta> {
  const raw = await apiGet<unknown>(ENERGIA_PATHS.meta)
  return parseOrThrow(EnergiaMetaSchema, raw, 'energia/meta')
}

export async function fetchCammesaDemanda(
  regionId: number,
): Promise<CammesaDemandaPoint[]> {
  const raw = await fetchJson<unknown>(
    `${CAMMESA_LIVE_BASE}/demanda/ObtieneDemandaYTemperaturaRegion?id_region=${regionId}`,
  )
  return parseRowsLenient(CammesaDemandaPointSchema, raw)
}

export async function fetchCammesaGeneracion(
  regionId: number,
): Promise<CammesaGeneracionPoint[]> {
  const raw = await fetchJson<unknown>(
    `${CAMMESA_LIVE_BASE}/generacion/ObtieneGeneracioEnergiaPorRegion?id_region=${regionId}`,
  )
  return parseRowsLenient(CammesaGeneracionPointSchema, raw)
}

export async function fetchCammesaParticipacion(
  regionId: number,
): Promise<CammesaParticipacion | null> {
  const raw = await fetchJson<unknown>(
    `${CAMMESA_LIVE_BASE}/generacion/ObtieneParticipacionEnergiaPorRegion?id_region=${regionId}`,
  )
  const parsed = CammesaParticipacionSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
