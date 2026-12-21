import { apiGet, API_BASE_URL } from '@/services/api'
import {
  TurismoHoteleriaDestinosSchema,
  TurismoHoteleriaRegionesSchema,
  TurismoInternacionalSerieSchema,
  TurismoMetaSchema,
  type TurismoHoteleriaDestino,
  type TurismoHoteleriaRegion,
  type TurismoInternacional,
  type TurismoMeta,
} from '@/types/turismo'

export const TURISMO_PATHS = {
  meta: '/turismo/meta',
  hoteleriaRegiones: '/turismo/hoteleria/regiones',
  hoteleriaDestinos: '/turismo/hoteleria/destinos',
  internacional: '/turismo/internacional',
} as const

export const TURISMO_ENDPOINTS = {
  meta: `${API_BASE_URL}${TURISMO_PATHS.meta}`,
  hoteleriaRegiones: `${API_BASE_URL}${TURISMO_PATHS.hoteleriaRegiones}`,
  hoteleriaDestinos: `${API_BASE_URL}${TURISMO_PATHS.hoteleriaDestinos}`,
  internacional: `${API_BASE_URL}${TURISMO_PATHS.internacional}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const TURISMO_SOURCES = {
  meta: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${TURISMO_PATHS.meta}`,
  },
  hoteleriaRegiones: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${TURISMO_PATHS.hoteleriaRegiones}`,
  },
  hoteleriaDestinos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${TURISMO_PATHS.hoteleriaDestinos}`,
  },
  internacional: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${TURISMO_PATHS.internacional}`,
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

export async function fetchTurismoMeta(): Promise<TurismoMeta> {
  const raw = await apiGet<unknown>(TURISMO_PATHS.meta)
  return parseOrThrow(TurismoMetaSchema, raw, 'turismo/meta')
}

export async function fetchTurismoHoteleriaRegiones(): Promise<
  TurismoHoteleriaRegion[]
> {
  const raw = await apiGet<unknown>(TURISMO_PATHS.hoteleriaRegiones)
  return parseOrThrow(
    TurismoHoteleriaRegionesSchema,
    raw,
    'turismo/hoteleria/regiones',
  )
}

export async function fetchTurismoHoteleriaDestinos(): Promise<
  TurismoHoteleriaDestino[]
> {
  const raw = await apiGet<unknown>(TURISMO_PATHS.hoteleriaDestinos)
  return parseOrThrow(
    TurismoHoteleriaDestinosSchema,
    raw,
    'turismo/hoteleria/destinos',
  )
}

export async function fetchTurismoInternacional(): Promise<TurismoInternacional[]> {
  const raw = await apiGet<unknown>(TURISMO_PATHS.internacional)
  return parseOrThrow(
    TurismoInternacionalSerieSchema,
    raw,
    'turismo/internacional',
  )
}
