import { apiGet, API_BASE_URL } from '@/services/api'
import {
  MercadoTrabajoGruposSchema,
  MercadoTrabajoInformalidadSchema,
  MercadoTrabajoPerfilRowsSchema,
  MercadoTrabajoPerfilSchema,
  MercadoTrabajoPoblacionSchema,
  type MercadoTrabajoGrupoRow,
  type MercadoTrabajoInformalidadRow,
  type MercadoTrabajoPerfil,
  type MercadoTrabajoPerfilRow,
  type MercadoTrabajoPoblacionRow,
} from '@/types/mercado-trabajo'

const BASE = '/eph/mercado-trabajo'

export const MERCADO_TRABAJO_PATHS = {
  perfil: `${BASE}/perfil`,
  poblacion: `${BASE}/poblacion`,
  grupos: `${BASE}/grupos`,
  ocupados: `${BASE}/ocupados`,
  desocupados: `${BASE}/desocupados`,
  informalidad: `${BASE}/informalidad`,
} as const

type Resource = keyof typeof MERCADO_TRABAJO_PATHS

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

function mapResources<T>(build: (path: string) => T): Record<Resource, T> {
  return Object.fromEntries(
    Object.entries(MERCADO_TRABAJO_PATHS).map(([key, path]) => [key, build(path)]),
  ) as Record<Resource, T>
}

export const MERCADO_TRABAJO_ENDPOINTS = mapResources((path) => `${API_BASE_URL}${path}`)

export const MERCADO_TRABAJO_SOURCES = mapResources((path) => ({
  name: 'ArgentinaDatos' as const,
  url: `${DOCS_API}${path}`,
}))

async function fetchResource<T>(
  resource: Resource,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const path = MERCADO_TRABAJO_PATHS[resource]
  const raw = await apiGet<unknown>(path)
  try {
    return schema.parse(raw)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${path.slice(1)} response: ${message}`, { cause: err })
  }
}

export function fetchMercadoTrabajoPerfil(): Promise<MercadoTrabajoPerfil> {
  return fetchResource('perfil', MercadoTrabajoPerfilSchema)
}

export function fetchMercadoTrabajoPoblacion(): Promise<MercadoTrabajoPoblacionRow[]> {
  return fetchResource('poblacion', MercadoTrabajoPoblacionSchema)
}

export function fetchMercadoTrabajoGrupos(): Promise<MercadoTrabajoGrupoRow[]> {
  return fetchResource('grupos', MercadoTrabajoGruposSchema)
}

export function fetchMercadoTrabajoOcupados(): Promise<MercadoTrabajoPerfilRow[]> {
  return fetchResource('ocupados', MercadoTrabajoPerfilRowsSchema)
}

export function fetchMercadoTrabajoDesocupados(): Promise<MercadoTrabajoPerfilRow[]> {
  return fetchResource('desocupados', MercadoTrabajoPerfilRowsSchema)
}

export function fetchMercadoTrabajoInformalidad(): Promise<
  MercadoTrabajoInformalidadRow[]
> {
  return fetchResource('informalidad', MercadoTrabajoInformalidadSchema)
}
