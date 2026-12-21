import { useQuery } from '@tanstack/react-query'
import {
  fetchBalanceCambiario,
  fetchBalanceCambiarioConceptos,
  fetchBalanceCambiarioMeta,
} from '@/services/balance-cambiario'
import { STALE } from '@/hooks/economia/stale-time'

const BALANCE_CAMBIARIO_GC = 7 * 24 * 60 * 60 * 1000

export function useBalanceCambiario() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'balance-cambiario'],
    queryFn: fetchBalanceCambiario,
    staleTime: STALE.monthly,
    gcTime: BALANCE_CAMBIARIO_GC,
  })
}

export function useBalanceCambiarioMeta() {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'balance-cambiario', 'meta'],
    queryFn: fetchBalanceCambiarioMeta,
    staleTime: STALE.monthly,
    gcTime: BALANCE_CAMBIARIO_GC,
  })
}

/** Lazy: only fetch the long-format concept tree when explicitly enabled. */
export function useBalanceCambiarioConceptos(enabled = false) {
  return useQuery({
    queryKey: ['economia', 'sector-externo', 'balance-cambiario', 'conceptos'],
    queryFn: fetchBalanceCambiarioConceptos,
    staleTime: STALE.monthly,
    gcTime: BALANCE_CAMBIARIO_GC,
    enabled,
  })
}
