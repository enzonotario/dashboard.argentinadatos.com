import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import { fetchBcraSerie, fetchBcraSeriesCatalog } from '@/services/bcra-series'
import type { BcraSerieSlug } from '@/types/bcra-series'

const BCRA_SERIES_GC = 7 * 24 * 60 * 60 * 1000

export function useBcraSeriesCatalog() {
  return useQuery({
    queryKey: ['economia', 'finanzas', 'bcra', 'series', 'catalog'],
    queryFn: fetchBcraSeriesCatalog,
    staleTime: STALE.daily,
    gcTime: BCRA_SERIES_GC,
  })
}

export function useBcraSerie(slug: BcraSerieSlug | string, enabled = true) {
  return useQuery({
    queryKey: ['economia', 'finanzas', 'bcra', 'series', slug],
    queryFn: () => fetchBcraSerie(slug),
    staleTime: STALE.daily,
    gcTime: BCRA_SERIES_GC,
    enabled: Boolean(slug) && enabled,
  })
}
