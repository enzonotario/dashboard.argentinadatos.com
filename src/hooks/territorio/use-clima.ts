import { useQuery } from '@tanstack/react-query'
import {
  fetchClimaEstadoTiempo,
  fetchClimaEstaciones,
  fetchClimaMeta,
  fetchClimaPronostico,
  fetchClimaTemperaturas,
} from '@/services/clima'

const CLIMA_GC = 7 * 24 * 60 * 60 * 1000
/** SMN observations refresh about every 3 hours. */
const STALE_CLIMA = 30 * 60 * 1000
/** Catalog and daily max/min change slowly; keep a long cache. */
const STALE_CLIMA_LONG = 6 * 60 * 60 * 1000

export function useClimaMeta() {
  return useQuery({
    queryKey: ['territorio', 'clima', 'meta'],
    queryFn: fetchClimaMeta,
    staleTime: STALE_CLIMA,
    gcTime: CLIMA_GC,
  })
}

export function useClimaEstadoTiempo() {
  return useQuery({
    queryKey: ['territorio', 'clima', 'estado-tiempo'],
    queryFn: fetchClimaEstadoTiempo,
    staleTime: STALE_CLIMA,
    gcTime: CLIMA_GC,
  })
}

export function useClimaPronostico() {
  return useQuery({
    queryKey: ['territorio', 'clima', 'pronostico'],
    queryFn: fetchClimaPronostico,
    staleTime: STALE_CLIMA,
    gcTime: CLIMA_GC,
  })
}

export function useClimaEstaciones() {
  return useQuery({
    queryKey: ['territorio', 'clima', 'estaciones'],
    queryFn: fetchClimaEstaciones,
    staleTime: STALE_CLIMA_LONG,
    gcTime: CLIMA_GC,
  })
}

/** ~3 MB daily series. Enable only when the temperatures section needs it. */
export function useClimaTemperaturas(enabled = true) {
  return useQuery({
    queryKey: ['territorio', 'clima', 'temperaturas'],
    queryFn: fetchClimaTemperaturas,
    enabled,
    staleTime: STALE_CLIMA_LONG,
    gcTime: CLIMA_GC,
  })
}
