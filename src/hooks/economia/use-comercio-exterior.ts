import { useQuery } from '@tanstack/react-query'
import {
  fetchComercioExteriorCatalogo,
  fetchComercioExteriorPaisRubros,
  fetchComercioExteriorPaisesAnual,
  fetchComercioExteriorPaisesMensual,
  fetchComercioExteriorRubrosAnual,
} from '@/services/comercio-exterior'
import { STALE } from '@/hooks/economia/stale-time'

const CE_GC = 7 * 24 * 60 * 60 * 1000

export function useComercioExteriorCatalogo() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'catalogo'],
    queryFn: fetchComercioExteriorCatalogo,
    staleTime: STALE.monthly,
    gcTime: CE_GC,
  })
}

export function useComercioExteriorPaisesAnual() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'paises', 'anual'],
    queryFn: fetchComercioExteriorPaisesAnual,
    staleTime: STALE.monthly,
    gcTime: CE_GC,
  })
}

export function useComercioExteriorPaisesMensual() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'paises', 'mensual'],
    queryFn: fetchComercioExteriorPaisesMensual,
    staleTime: STALE.monthly,
    gcTime: CE_GC,
  })
}

export function useComercioExteriorRubrosAnual() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'rubros', 'anual'],
    queryFn: fetchComercioExteriorRubrosAnual,
    staleTime: STALE.monthly,
    gcTime: CE_GC,
  })
}

export function useComercioExteriorPaisRubros(paisId: string | null) {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'paises', paisId, 'rubros'],
    queryFn: () => fetchComercioExteriorPaisRubros(paisId!),
    enabled: paisId != null && paisId.length > 0,
    staleTime: STALE.monthly,
    gcTime: CE_GC,
  })
}
