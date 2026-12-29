import { apiGet, ApiError } from '@/services/api'
import {
  CalendarioElectoralSchema,
  EleccionDetalleSchema,
  EleccionesSchema,
  ResultadosDepartamentosSchema,
  ResultadosElectoralesSchema,
  type CalendarioElectoral,
  type Eleccion,
  type EleccionDetalle,
  type ResultadosDepartamentos,
  type ResultadosElectorales,
} from '@/types/elecciones'

/** Year of the calendar shown on the Elecciones page. */
export const ELECCIONES_CALENDARIO_ANIO = 2027

const segment = encodeURIComponent

export const ELECCIONES_PATHS = {
  list: '/elecciones',
  calendario: (anio: number) => `/elecciones/calendario/${anio}`,
  eleccion: (id: string) => `/elecciones/${segment(id)}`,
  resultados: (id: string, cargo: string) =>
    `/elecciones/${segment(id)}/resultados/${segment(cargo)}`,
  departamentos: (id: string, cargo: string) =>
    `/elecciones/${segment(id)}/resultados/${segment(cargo)}/departamentos`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

function source(path: string) {
  return { name: 'ArgentinaDatos' as const, url: `${DOCS_API}${path}` }
}

export const ELECCIONES_SOURCES = {
  list: source(ELECCIONES_PATHS.list),
  calendario: source(ELECCIONES_PATHS.calendario(ELECCIONES_CALENDARIO_ANIO)),
  eleccion: (id: string) => source(ELECCIONES_PATHS.eleccion(id)),
  resultados: (id: string, cargo: string) =>
    source(ELECCIONES_PATHS.resultados(id, cargo)),
  departamentos: (id: string, cargo: string) =>
    source(ELECCIONES_PATHS.departamentos(id, cargo)),
}

async function getParsed<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const raw = await apiGet<unknown>(path)
  try {
    return schema.parse(raw)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${path.slice(1)} response: ${message}`, { cause: err })
  }
}

/** A missing results resource is an empty state, not a failure. */
async function orNullWhenMissing<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

export function fetchElecciones(): Promise<Eleccion[]> {
  return getParsed(ELECCIONES_PATHS.list, EleccionesSchema)
}

export function fetchCalendarioElectoral(anio: number): Promise<CalendarioElectoral> {
  return getParsed(ELECCIONES_PATHS.calendario(anio), CalendarioElectoralSchema)
}

export function fetchEleccion(id: string): Promise<EleccionDetalle> {
  return getParsed(ELECCIONES_PATHS.eleccion(id), EleccionDetalleSchema)
}

export function fetchResultadosElectorales(
  id: string,
  cargo: string,
): Promise<ResultadosElectorales | null> {
  return orNullWhenMissing(
    getParsed(ELECCIONES_PATHS.resultados(id, cargo), ResultadosElectoralesSchema),
  )
}

export function fetchResultadosDepartamentos(
  id: string,
  cargo: string,
): Promise<ResultadosDepartamentos | null> {
  return orNullWhenMissing(
    getParsed(ELECCIONES_PATHS.departamentos(id, cargo), ResultadosDepartamentosSchema),
  )
}
