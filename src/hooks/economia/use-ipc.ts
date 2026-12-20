import { useQuery } from '@tanstack/react-query'
import { fetchIpcMeta, fetchIpcSeries } from '@/services/ipc'
import { STALE } from '@/hooks/economia/stale-time'

const IPC_SERIES_GC = 7 * 24 * 60 * 60 * 1000

export function useIpcMeta() {
  return useQuery({
    queryKey: ['economia', 'ipc', 'meta'],
    queryFn: fetchIpcMeta,
    staleTime: STALE.monthly,
  })
}

export function useIpcSeries() {
  return useQuery({
    queryKey: ['economia', 'ipc', 'series'],
    queryFn: fetchIpcSeries,
    staleTime: STALE.monthly,
    gcTime: IPC_SERIES_GC,
  })
}
