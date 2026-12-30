import { apiGet, API_BASE_URL } from '@/services/api'
import {
  BalanceDetalleSchema,
  BalancesEmpresaSchema,
  BalancesEntidadesSchema,
  BalancesUltimosSchema,
  type BalanceDetalle,
  type BalanceEntidad,
  type BalancesEmpresa,
  type BalanceUltimo,
} from '@/types/balances-empresas'

export const BALANCES_EMPRESAS_PATHS = {
  ultimos: '/finanzas/balances/ultimos',
  entidades: '/finanzas/balances/entidades',
  empresa: (cuit: string) => `/finanzas/balances/${encodeURIComponent(cuit)}`,
  presentacion: (cuit: string, id: number) =>
    `/finanzas/balances/${encodeURIComponent(cuit)}/${id}`,
} as const

export const BALANCES_EMPRESAS_ENDPOINTS = {
  ultimos: `${API_BASE_URL}${BALANCES_EMPRESAS_PATHS.ultimos}`,
  entidades: `${API_BASE_URL}${BALANCES_EMPRESAS_PATHS.entidades}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const BALANCES_EMPRESAS_SOURCES = {
  ultimos: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCES_EMPRESAS_PATHS.ultimos}`,
  },
  entidades: {
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCES_EMPRESAS_PATHS.entidades}`,
  },
  empresa: (cuit: string) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCES_EMPRESAS_PATHS.empresa(cuit)}`,
  }),
  presentacion: (cuit: string, id: number) => ({
    name: 'ArgentinaDatos' as const,
    url: `${DOCS_API}${BALANCES_EMPRESAS_PATHS.presentacion(cuit, id)}`,
  }),
} as const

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

export async function fetchBalancesUltimos(): Promise<BalanceUltimo[]> {
  const raw = await apiGet<unknown>(BALANCES_EMPRESAS_PATHS.ultimos)
  return parseOrThrow(BalancesUltimosSchema, raw, 'finanzas/balances/ultimos')
}

export async function fetchBalancesEntidades(): Promise<BalanceEntidad[]> {
  const raw = await apiGet<unknown>(BALANCES_EMPRESAS_PATHS.entidades)
  return parseOrThrow(BalancesEntidadesSchema, raw, 'finanzas/balances/entidades')
}

export async function fetchBalancesEmpresa(cuit: string): Promise<BalancesEmpresa> {
  const raw = await apiGet<unknown>(BALANCES_EMPRESAS_PATHS.empresa(cuit))
  return parseOrThrow(BalancesEmpresaSchema, raw, `finanzas/balances/${cuit}`)
}

export async function fetchBalanceDetalle(
  cuit: string,
  id: number,
): Promise<BalanceDetalle> {
  const raw = await apiGet<unknown>(BALANCES_EMPRESAS_PATHS.presentacion(cuit, id))
  return parseOrThrow(BalanceDetalleSchema, raw, `finanzas/balances/${cuit}/${id}`)
}
