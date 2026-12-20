import { apiGet, API_BASE_URL } from '@/services/api'
import { SalariosIndexSchema, type SalariosIndex } from '@/types/salarios'

export const SALARIOS_PATH = '/finanzas/indices/salarios'
export const SALARIOS_ENDPOINT = `${API_BASE_URL}${SALARIOS_PATH}`
export const SALARIOS_SOURCE = { name: 'ArgentinaDatos' as const, url: SALARIOS_ENDPOINT }

function parseOrThrow<T>(
  schema: { parse: (data: unknown) => T },
  data: unknown,
  label: string,
): T {
  try {
    return schema.parse(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${label} response: ${message}`, { cause: err })
  }
}

export async function fetchSalarios(): Promise<SalariosIndex> {
  const raw = await apiGet<unknown>(SALARIOS_PATH)
  return parseOrThrow(SalariosIndexSchema, raw, 'finanzas/indices/salarios')
}
