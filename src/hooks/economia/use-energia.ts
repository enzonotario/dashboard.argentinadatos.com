import { useQuery } from '@tanstack/react-query'
import { LIVE_REFETCH_INTERVAL, STALE } from '@/hooks/economia/stale-time'
import {
  fetchCammesaDemanda,
  fetchCammesaGeneracion,
  fetchCammesaParticipacion,
  fetchEnergiaDemanda,
  fetchEnergiaEmbalses,
  fetchEnergiaEmbalsesCaudalesProgramados,
  fetchEnergiaEmbalsesMeta,
  fetchEnergiaEmbalsesSerie,
  fetchEnergiaGeneracion,
  fetchEnergiaMeta,
  fetchEnergiaRegiones,
} from '@/services/energia'

const ENERGIA_GC = 7 * 24 * 60 * 60 * 1000

export function useEnergiaDemanda() {
  return useQuery({
    queryKey: ['economia', 'energia', 'demanda'],
    queryFn: fetchEnergiaDemanda,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaGeneracion() {
  return useQuery({
    queryKey: ['economia', 'energia', 'generacion'],
    queryFn: fetchEnergiaGeneracion,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaRegiones() {
  return useQuery({
    queryKey: ['economia', 'energia', 'regiones'],
    queryFn: fetchEnergiaRegiones,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaMeta() {
  return useQuery({
    queryKey: ['economia', 'energia', 'meta'],
    queryFn: fetchEnergiaMeta,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaEmbalses() {
  return useQuery({
    queryKey: ['economia', 'energia', 'embalses'],
    queryFn: fetchEnergiaEmbalses,
    staleTime: STALE.intraday,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaEmbalsesSerie() {
  return useQuery({
    queryKey: ['economia', 'energia', 'embalses', 'serie'],
    queryFn: fetchEnergiaEmbalsesSerie,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaEmbalsesCaudalesProgramados() {
  return useQuery({
    queryKey: ['economia', 'energia', 'embalses', 'caudales-programados'],
    queryFn: fetchEnergiaEmbalsesCaudalesProgramados,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useEnergiaEmbalsesMeta() {
  return useQuery({
    queryKey: ['economia', 'energia', 'embalses', 'meta'],
    queryFn: fetchEnergiaEmbalsesMeta,
    staleTime: STALE.daily,
    gcTime: ENERGIA_GC,
  })
}

export function useCammesaDemanda(regionId: number) {
  return useQuery({
    queryKey: ['economia', 'energia', 'live', 'demanda', regionId],
    queryFn: () => fetchCammesaDemanda(regionId),
    staleTime: STALE.live,
    gcTime: ENERGIA_GC,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    retry: 1,
  })
}

export function useCammesaGeneracion(regionId: number) {
  return useQuery({
    queryKey: ['economia', 'energia', 'live', 'generacion', regionId],
    queryFn: () => fetchCammesaGeneracion(regionId),
    staleTime: STALE.live,
    gcTime: ENERGIA_GC,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    retry: 1,
  })
}

export function useCammesaParticipacion(regionId: number) {
  return useQuery({
    queryKey: ['economia', 'energia', 'live', 'participacion', regionId],
    queryFn: () => fetchCammesaParticipacion(regionId),
    staleTime: STALE.live,
    gcTime: ENERGIA_GC,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    retry: 1,
  })
}
