import { useQuery } from '@tanstack/react-query'
import {
  fetchMercadoCambios,
  fetchMercadoCambiosConceptos,
  fetchMercadoCambiosMeta,
  fetchMercadoCambiosSectores,
} from '@/services/mercado-cambios'
import { STALE } from '@/hooks/economia/stale-time'

const MERCADO_CAMBIOS_GC = 7 * 24 * 60 * 60 * 1000

export function useMercadoCambios() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'mercado-cambios'],
    queryFn: fetchMercadoCambios,
    staleTime: STALE.monthly,
    gcTime: MERCADO_CAMBIOS_GC,
  })
}

export function useMercadoCambiosMeta() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'mercado-cambios', 'meta'],
    queryFn: fetchMercadoCambiosMeta,
    staleTime: STALE.monthly,
    gcTime: MERCADO_CAMBIOS_GC,
  })
}

export function useMercadoCambiosConceptos() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'mercado-cambios', 'conceptos'],
    queryFn: fetchMercadoCambiosConceptos,
    staleTime: STALE.monthly,
    gcTime: MERCADO_CAMBIOS_GC,
  })
}

export function useMercadoCambiosSectores() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'mercado-cambios', 'sectores'],
    queryFn: fetchMercadoCambiosSectores,
    staleTime: STALE.monthly,
    gcTime: MERCADO_CAMBIOS_GC,
  })
}
