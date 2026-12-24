import { apiGet, API_BASE_URL } from '@/services/api'
import {
  RigiEvaluacionSchema,
  RigiProyectosSchema,
  type RigiEvaluacion,
  type RigiProyecto,
} from '@/types/rigi'

export const RIGI_PATHS = {
  proyectos: '/rigi/proyectos',
  evaluacion: '/rigi/evaluacion',
} as const

export const RIGI_ENDPOINTS = {
  proyectos: `${API_BASE_URL}${RIGI_PATHS.proyectos}`,
  evaluacion: `${API_BASE_URL}${RIGI_PATHS.evaluacion}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const RIGI_SOURCES = {
  proyectos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${RIGI_PATHS.proyectos}`,
  },
  evaluacion: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${RIGI_PATHS.evaluacion}`,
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

export async function fetchRigiProyectos(): Promise<RigiProyecto[]> {
  const raw = await apiGet<unknown>(RIGI_PATHS.proyectos)
  return parseOrThrow(RigiProyectosSchema, raw, 'rigi/proyectos')
}

export async function fetchRigiEvaluacion(): Promise<RigiEvaluacion> {
  const raw = await apiGet<unknown>(RIGI_PATHS.evaluacion)
  return parseOrThrow(RigiEvaluacionSchema, raw, 'rigi/evaluacion')
}
