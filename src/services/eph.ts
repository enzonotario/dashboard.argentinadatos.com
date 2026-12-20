import { apiGet, API_BASE_URL } from '@/services/api'
import {
  EphPobrezaSeriesSchema,
  EphPobrezaSnapshotSchema,
  EphTrabajoSeriesSchema,
  EphTrabajoSnapshotSchema,
  type EphPobrezaSeriePunto,
  type EphPobrezaSnapshot,
  type EphTrabajoSeriePunto,
  type EphTrabajoSnapshot,
} from '@/types/eph'

export const EPH_PATHS = {
  pobreza: '/eph/pobreza',
  pobrezaSeries: '/eph/pobreza/series',
  trabajo: '/eph/mercado-trabajo',
  trabajoSeries: '/eph/mercado-trabajo/series',
} as const

export const EPH_ENDPOINTS = {
  pobreza: `${API_BASE_URL}${EPH_PATHS.pobreza}`,
  pobrezaSeries: `${API_BASE_URL}${EPH_PATHS.pobrezaSeries}`,
  trabajo: `${API_BASE_URL}${EPH_PATHS.trabajo}`,
  trabajoSeries: `${API_BASE_URL}${EPH_PATHS.trabajoSeries}`,
} as const

export const EPH_SOURCES = {
  pobreza: { name: 'ArgentinaDatos' as const, url: EPH_ENDPOINTS.pobreza },
  pobrezaSeries: { name: 'ArgentinaDatos' as const, url: EPH_ENDPOINTS.pobrezaSeries },
  trabajo: { name: 'ArgentinaDatos' as const, url: EPH_ENDPOINTS.trabajo },
  trabajoSeries: { name: 'ArgentinaDatos' as const, url: EPH_ENDPOINTS.trabajoSeries },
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

export async function fetchEphPobreza(): Promise<EphPobrezaSnapshot> {
  const path = EPH_PATHS.pobreza
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(EphPobrezaSnapshotSchema, raw, path.slice(1))
}

export async function fetchEphPobrezaSeries(): Promise<EphPobrezaSeriePunto[]> {
  const path = EPH_PATHS.pobrezaSeries
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(EphPobrezaSeriesSchema, raw, path.slice(1))
}

export async function fetchEphTrabajo(): Promise<EphTrabajoSnapshot> {
  const path = EPH_PATHS.trabajo
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(EphTrabajoSnapshotSchema, raw, path.slice(1))
}

export async function fetchEphTrabajoSeries(): Promise<EphTrabajoSeriePunto[]> {
  const path = EPH_PATHS.trabajoSeries
  const raw = await apiGet<unknown>(path)
  return parseOrThrow(EphTrabajoSeriesSchema, raw, path.slice(1))
}
