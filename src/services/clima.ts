import { apiGet, API_BASE_URL } from '@/services/api'
import {
  ClimaEstadoSerieSchema,
  ClimaEstacionesSchema,
  ClimaMetaSchema,
  ClimaPronosticoSerieSchema,
  ClimaTemperaturasSchema,
  type ClimaEstadoRow,
  type ClimaEstacion,
  type ClimaMeta,
  type ClimaPronosticoEstacion,
  type ClimaTemperaturaEstacion,
} from '@/types/clima'

export const CLIMA_PATHS = {
  estadoTiempo: '/clima/estado-tiempo',
  pronostico: '/clima/pronostico',
  estaciones: '/clima/estaciones',
  temperaturas: '/clima/temperaturas',
  meta: '/clima/meta',
} as const

export const CLIMA_ENDPOINTS = {
  estadoTiempo: `${API_BASE_URL}${CLIMA_PATHS.estadoTiempo}`,
  pronostico: `${API_BASE_URL}${CLIMA_PATHS.pronostico}`,
  estaciones: `${API_BASE_URL}${CLIMA_PATHS.estaciones}`,
  temperaturas: `${API_BASE_URL}${CLIMA_PATHS.temperaturas}`,
  meta: `${API_BASE_URL}${CLIMA_PATHS.meta}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const CLIMA_SOURCES = {
  estadoTiempo: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CLIMA_PATHS.estadoTiempo}`,
  },
  pronostico: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CLIMA_PATHS.pronostico}`,
  },
  estaciones: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CLIMA_PATHS.estaciones}`,
  },
  temperaturas: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CLIMA_PATHS.temperaturas}`,
  },
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${CLIMA_PATHS.meta}`,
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

export async function fetchClimaEstadoTiempo(): Promise<ClimaEstadoRow[]> {
  const raw = await apiGet<unknown>(CLIMA_PATHS.estadoTiempo)
  return parseOrThrow(ClimaEstadoSerieSchema, raw, 'clima/estado-tiempo')
}

export async function fetchClimaPronostico(): Promise<ClimaPronosticoEstacion[]> {
  const raw = await apiGet<unknown>(CLIMA_PATHS.pronostico)
  return parseOrThrow(ClimaPronosticoSerieSchema, raw, 'clima/pronostico')
}

export async function fetchClimaEstaciones(): Promise<ClimaEstacion[]> {
  const raw = await apiGet<unknown>(CLIMA_PATHS.estaciones)
  return parseOrThrow(ClimaEstacionesSchema, raw, 'clima/estaciones')
}

export async function fetchClimaTemperaturas(): Promise<ClimaTemperaturaEstacion[]> {
  const raw = await apiGet<unknown>(CLIMA_PATHS.temperaturas)
  return parseOrThrow(ClimaTemperaturasSchema, raw, 'clima/temperaturas')
}

export async function fetchClimaMeta(): Promise<ClimaMeta> {
  const raw = await apiGet<unknown>(CLIMA_PATHS.meta)
  return parseOrThrow(ClimaMetaSchema, raw, 'clima/meta')
}
