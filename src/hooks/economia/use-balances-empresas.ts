import { useQuery } from '@tanstack/react-query'
import {
  fetchBalanceDetalle,
  fetchBalancesEmpresa,
  fetchBalancesEntidades,
  fetchBalancesUltimos,
} from '@/services/balances-empresas'
import { STALE } from '@/hooks/economia/stale-time'

export function useBalancesUltimos() {
  return useQuery({
    queryKey: ['economia', 'balances-empresas', 'ultimos'],
    queryFn: fetchBalancesUltimos,
    staleTime: STALE.daily,
  })
}

export function useBalancesEntidades() {
  return useQuery({
    queryKey: ['economia', 'balances-empresas', 'entidades'],
    queryFn: fetchBalancesEntidades,
    staleTime: STALE.daily,
  })
}

/** Every filing of one entity. Idle while `cuit` is null. */
export function useBalancesEmpresa(cuit: string | null) {
  return useQuery({
    queryKey: ['economia', 'balances-empresas', 'empresa', cuit],
    queryFn: () => fetchBalancesEmpresa(cuit!),
    enabled: cuit != null,
    staleTime: STALE.daily,
  })
}

/** One filing with its accounts. Idle while `id` is null. */
export function useBalanceDetalle(cuit: string | null, id: number | null) {
  return useQuery({
    queryKey: ['economia', 'balances-empresas', 'detalle', cuit, id],
    queryFn: () => fetchBalanceDetalle(cuit!, id!),
    enabled: cuit != null && id != null,
    staleTime: STALE.monthly,
  })
}
