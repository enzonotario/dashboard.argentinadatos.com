import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchIcc,
  fetchIccMeta,
  fetchSipm,
  fetchSipmApertura,
  fetchSipmAperturasRecientes,
  fetchSipmMeta,
} from '@/services/precios-mayoristas'
import { STALE } from '@/hooks/economia/stale-time'

const PRECIOS_GC = 7 * 24 * 60 * 60 * 1000

export function useSipm() {
  return useQuery({
    queryKey: ['economia', 'sipm'],
    queryFn: fetchSipm,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_GC,
  })
}

export function useSipmMeta() {
  return useQuery({
    queryKey: ['economia', 'sipm', 'meta'],
    queryFn: fetchSipmMeta,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_GC,
  })
}

export function useSipmAperturasRecientes() {
  return useQuery({
    queryKey: ['economia', 'sipm', 'aperturas', 'recientes'],
    queryFn: fetchSipmAperturasRecientes,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_GC,
  })
}

export function useSipmAperturas(aperturaIds: readonly string[]) {
  return useQueries({
    queries: aperturaIds.map((aperturaId) => ({
      queryKey: ['economia', 'sipm', 'aperturas', aperturaId] as const,
      queryFn: () => fetchSipmApertura(aperturaId),
      staleTime: STALE.monthly,
      gcTime: PRECIOS_GC,
    })),
  })
}

export function useIcc() {
  return useQuery({
    queryKey: ['economia', 'icc'],
    queryFn: fetchIcc,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_GC,
  })
}

export function useIccMeta() {
  return useQuery({
    queryKey: ['economia', 'icc', 'meta'],
    queryFn: fetchIccMeta,
    staleTime: STALE.monthly,
    gcTime: PRECIOS_GC,
  })
}
