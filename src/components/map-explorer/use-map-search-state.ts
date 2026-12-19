import { useCallback, useMemo } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import type { z } from 'zod'
import {
  parseMapSearch,
  parsePathAndSearch,
  serializeMapSearch,
  withSearchParams,
} from '@/components/map-explorer/map-search'

function isEmbedPath(pathname: string): boolean {
  return pathname === '/embed' || pathname.startsWith('/embed/')
}

function asSearchRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

/**
 * URL-backed filter state for "Mapa de …" pages.
 * Defaults stay out of the query string; updates replace history so a year
 * slider drag does not push dozens of entries.
 */
export function useMapSearchState<TSearch extends Record<string, unknown>>(
  schema: z.ZodType<unknown>,
  defaults: TSearch,
): {
  search: TSearch
  setSearch: (patch: Partial<TSearch>) => void
} {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const locationSearch = useRouterState({
    select: (state) => asSearchRecord(state.location.search),
  })

  const raw = useMemo(() => {
    if (!isEmbedPath(pathname)) return locationSearch
    const path = typeof locationSearch.path === 'string' ? locationSearch.path : ''
    return parsePathAndSearch(path).search
  }, [locationSearch, pathname])

  const search = useMemo(
    () => parseMapSearch(schema, raw, defaults),
    [defaults, raw, schema],
  )

  const setSearch = useCallback(
    (patch: Partial<TSearch>) => {
      const next = { ...search, ...patch }
      const serialized = serializeMapSearch(next, defaults)

      if (isEmbedPath(pathname)) {
        void navigate({
          to: '/embed',
          search: (prev: unknown) => {
            const prevRecord = asSearchRecord(prev)
            const currentPath =
              typeof prevRecord.path === 'string' ? prevRecord.path : '/'
            const { pathname: embedPathname } = parsePathAndSearch(currentPath)
            return {
              ...prevRecord,
              path: withSearchParams(
                embedPathname,
                serialized as Record<string, unknown>,
              ),
            }
          },
          replace: true,
          resetScroll: false,
        })
        return
      }

      const panel =
        typeof locationSearch.panel === 'string' && locationSearch.panel.length > 0
          ? locationSearch.panel
          : undefined

      void navigate({
        to: '.',
        search: () => ({
          ...(panel ? { panel } : {}),
          ...serialized,
        }),
        replace: true,
        resetScroll: false,
      })
    },
    [defaults, locationSearch.panel, navigate, pathname, search],
  )

  return { search, setSearch }
}
