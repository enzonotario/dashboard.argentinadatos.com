import { useQuery } from '@tanstack/react-query'
import {
  fetchComercioExteriorProvinciaProductos,
  fetchComercioExteriorProvinciasAnual,
  fetchComercioExteriorProvinciasCatalogo,
  fetchComercioExteriorProvinciasDestinos,
  fetchComercioExteriorProvinciasSemestral,
} from '@/services/comercio-exterior-provincias'
import { STALE } from '@/hooks/economia/stale-time'

const CE_PROV_GC = 7 * 24 * 60 * 60 * 1000

export function useComercioExteriorProvinciasCatalogo() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'provincias', 'catalogo'],
    queryFn: fetchComercioExteriorProvinciasCatalogo,
    staleTime: STALE.monthly,
    gcTime: CE_PROV_GC,
  })
}

export function useComercioExteriorProvinciasAnual() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'provincias', 'anual'],
    queryFn: fetchComercioExteriorProvinciasAnual,
    staleTime: STALE.monthly,
    gcTime: CE_PROV_GC,
  })
}

export function useComercioExteriorProvinciasSemestral() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'provincias', 'semestral'],
    queryFn: fetchComercioExteriorProvinciasSemestral,
    staleTime: STALE.monthly,
    gcTime: CE_PROV_GC,
  })
}

export function useComercioExteriorProvinciasDestinos() {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'provincias', 'destinos'],
    queryFn: fetchComercioExteriorProvinciasDestinos,
    staleTime: STALE.monthly,
    gcTime: CE_PROV_GC,
  })
}

export function useComercioExteriorProvinciaProductos(provinciaId: string | null) {
  return useQuery({
    queryKey: ['economia', 'comercio-exterior', 'provincias', provinciaId, 'productos'],
    queryFn: () => fetchComercioExteriorProvinciaProductos(provinciaId!),
    enabled: provinciaId != null && provinciaId.length > 0,
    staleTime: STALE.monthly,
    gcTime: CE_PROV_GC,
  })
}
