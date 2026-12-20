import { useQuery } from '@tanstack/react-query'
import { fetchSalarios } from '@/services/salarios'
import { STALE } from '@/hooks/economia/stale-time'

export function useSalarios() {
  return useQuery({
    queryKey: ['economia', 'salarios'],
    queryFn: fetchSalarios,
    staleTime: STALE.monthly,
  })
}
