import { apiGet, API_BASE_URL } from '@/services/api'
import {
  GeneracionIngresoIngresosSchema,
  GeneracionIngresoMetaSchema,
  GeneracionIngresoPuestosSchema,
  type GeneracionIngresoIngresosRow,
  type GeneracionIngresoMeta,
  type GeneracionIngresoPuestosRow,
} from '@/types/generacion-ingreso'

const BASE = '/actividad/generacion-ingreso'

export const GENERACION_INGRESO_PATHS = {
  meta: BASE,
  puestos: `${BASE}/puestos`,
  ingresos: `${BASE}/ingresos`,
} as const

type Resource = keyof typeof GENERACION_INGRESO_PATHS

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

function mapResources<T>(build: (path: string) => T): Record<Resource, T> {
  return Object.fromEntries(
    Object.entries(GENERACION_INGRESO_PATHS).map(([key, path]) => [key, build(path)]),
  ) as Record<Resource, T>
}

export const GENERACION_INGRESO_ENDPOINTS = mapResources(
  (path) => `${API_BASE_URL}${path}`,
)

export const GENERACION_INGRESO_SOURCES = mapResources((path) => ({
  name: 'ArgentinaDatos' as const,
  url: `${DOCS_API}${path}`,
}))

async function fetchResource<T>(
  resource: Resource,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const path = GENERACION_INGRESO_PATHS[resource]
  const raw = await apiGet<unknown>(path)
  try {
    return schema.parse(raw)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${path.slice(1)} response: ${message}`, { cause: err })
  }
}

export function fetchGeneracionIngresoMeta(): Promise<GeneracionIngresoMeta> {
  return fetchResource('meta', GeneracionIngresoMetaSchema)
}

export function fetchGeneracionIngresoPuestos(): Promise<GeneracionIngresoPuestosRow[]> {
  return fetchResource('puestos', GeneracionIngresoPuestosSchema)
}

export function fetchGeneracionIngresoIngresos(): Promise<
  GeneracionIngresoIngresosRow[]
> {
  return fetchResource('ingresos', GeneracionIngresoIngresosSchema)
}
