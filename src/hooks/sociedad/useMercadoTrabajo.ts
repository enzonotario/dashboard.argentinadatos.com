import { useQuery } from '@tanstack/react-query'
import {
  fetchMercadoTrabajoDesocupados,
  fetchMercadoTrabajoGrupos,
  fetchMercadoTrabajoInformalidad,
  fetchMercadoTrabajoOcupados,
  fetchMercadoTrabajoPerfil,
  fetchMercadoTrabajoPoblacion,
} from '@/services/mercado-trabajo'
import { STALE_QUARTERLY } from '@/hooks/sociedad/stale'

function useMercadoTrabajoResource<T>(resource: string, queryFn: () => Promise<T>) {
  return useQuery({
    queryKey: ['sociedad', 'eph', 'mercado-trabajo', resource],
    queryFn,
    staleTime: STALE_QUARTERLY,
  })
}

export function useMercadoTrabajoPerfil() {
  return useMercadoTrabajoResource('perfil', fetchMercadoTrabajoPerfil)
}

export function useMercadoTrabajoPoblacion() {
  return useMercadoTrabajoResource('poblacion', fetchMercadoTrabajoPoblacion)
}

export function useMercadoTrabajoGrupos() {
  return useMercadoTrabajoResource('grupos', fetchMercadoTrabajoGrupos)
}

export function useMercadoTrabajoOcupados() {
  return useMercadoTrabajoResource('ocupados', fetchMercadoTrabajoOcupados)
}

export function useMercadoTrabajoDesocupados() {
  return useMercadoTrabajoResource('desocupados', fetchMercadoTrabajoDesocupados)
}

export function useMercadoTrabajoInformalidad() {
  return useMercadoTrabajoResource('informalidad', fetchMercadoTrabajoInformalidad)
}
