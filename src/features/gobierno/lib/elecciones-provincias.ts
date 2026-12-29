/**
 * Explicit mapping between the INDEC province ids used by `/v1/elecciones`
 * and the feature ids of the province map (`/v1/geo/provincias`).
 * Kept dependency-free so the search index and OG specs can import it.
 */
export interface EleccionProvinciaMapEntry {
  /** INDEC id published by the elections API. */
  id: string
  /** Feature id in the province GeoJSON. */
  mapId: string
  slug: string
  nombre: string
}

function entry(id: string, slug: string, nombre: string): EleccionProvinciaMapEntry {
  return { id, mapId: id, slug, nombre }
}

export const ELECCION_PROVINCIAS: readonly EleccionProvinciaMapEntry[] = [
  entry('02', 'caba', 'CABA'),
  entry('06', 'buenos-aires', 'Buenos Aires'),
  entry('10', 'catamarca', 'Catamarca'),
  entry('14', 'cordoba', 'Córdoba'),
  entry('18', 'corrientes', 'Corrientes'),
  entry('22', 'chaco', 'Chaco'),
  entry('26', 'chubut', 'Chubut'),
  entry('30', 'entre-rios', 'Entre Ríos'),
  entry('34', 'formosa', 'Formosa'),
  entry('38', 'jujuy', 'Jujuy'),
  entry('42', 'la-pampa', 'La Pampa'),
  entry('46', 'la-rioja', 'La Rioja'),
  entry('50', 'mendoza', 'Mendoza'),
  entry('54', 'misiones', 'Misiones'),
  entry('58', 'neuquen', 'Neuquén'),
  entry('62', 'rio-negro', 'Río Negro'),
  entry('66', 'salta', 'Salta'),
  entry('70', 'san-juan', 'San Juan'),
  entry('74', 'san-luis', 'San Luis'),
  entry('78', 'santa-cruz', 'Santa Cruz'),
  entry('82', 'santa-fe', 'Santa Fe'),
  entry('86', 'santiago-del-estero', 'Santiago del Estero'),
  entry('90', 'tucuman', 'Tucumán'),
  entry('94', 'tierra-del-fuego', 'Tierra del Fuego'),
]

const BY_ID = new Map(ELECCION_PROVINCIAS.map((p) => [p.id, p]))
const BY_MAP_ID = new Map(ELECCION_PROVINCIAS.map((p) => [p.mapId, p]))
const BY_SLUG = new Map(ELECCION_PROVINCIAS.map((p) => [p.slug, p]))

export function eleccionProvinciaById(
  id: string | null | undefined,
): EleccionProvinciaMapEntry | undefined {
  return id ? BY_ID.get(id) : undefined
}

export function eleccionProvinciaByMapId(
  mapId: string | null | undefined,
): EleccionProvinciaMapEntry | undefined {
  return mapId ? BY_MAP_ID.get(mapId) : undefined
}

/** Accepts the slug or the INDEC id, as found in URLs. */
export function eleccionProvinciaByParam(
  param: string | null | undefined,
): EleccionProvinciaMapEntry | undefined {
  if (!param) return undefined
  const key = param.trim().toLowerCase()
  return BY_SLUG.get(key) ?? BY_ID.get(key)
}

export function eleccionProvinciaName(id: string, fallback?: string | null): string {
  return BY_ID.get(id)?.nombre ?? fallback ?? id
}

export const ELECCIONES_PATH = '/gobierno/elecciones'
export const ELECCIONES_RESULTADOS_PATH = '/gobierno/elecciones/resultados'
export const ELECCIONES_ENCUESTAS_PATH = '/gobierno/elecciones/encuestas'
export const ELECCIONES_PROVINCIAS_PREFIX = '/gobierno/elecciones/provincias/'

export function eleccionProvinciaPath(slug: string): string {
  return `${ELECCIONES_PROVINCIAS_PREFIX}${slug}`
}
