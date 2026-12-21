import { apiGet } from '@/services/api'
import {
  BcraSerieCatalogSchema,
  BcraSerieSchema,
  type BcraSerieCatalogItem,
  type BcraSeriePunto,
  type BcraSerieSlug,
} from '@/types/bcra-series'

export const BCRA_SERIES_PATHS = {
  catalog: '/finanzas/bcra/series',
  serie: (slug: string) => `/finanzas/bcra/series/${slug}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const BCRA_SERIES_SOURCES = {
  catalog: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BCRA_SERIES_PATHS.catalog}`,
  },
  serie: (slug: string) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BCRA_SERIES_PATHS.serie(slug)}`,
  }),
} as const

export const BCRA_SERIES_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de BCRA.'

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

export async function fetchBcraSeriesCatalog(): Promise<BcraSerieCatalogItem[]> {
  const raw = await apiGet<unknown>(BCRA_SERIES_PATHS.catalog)
  return parseOrThrow(BcraSerieCatalogSchema, raw, 'finanzas/bcra/series')
}

export async function fetchBcraSerie(
  slug: BcraSerieSlug | string,
): Promise<BcraSeriePunto[]> {
  const raw = await apiGet<unknown>(BCRA_SERIES_PATHS.serie(slug))
  return parseOrThrow(BcraSerieSchema, raw, `finanzas/bcra/series/${slug}`)
}
