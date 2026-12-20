import { apiGet, API_BASE_URL } from '@/services/api'
import {
  IpcMetaSchema,
  IpcSeriesSchema,
  type IpcMeta,
  type IpcSeriePunto,
} from '@/types/ipc'

export const IPC_PATHS = {
  meta: '/finanzas/indices/ipc',
  series: '/finanzas/indices/ipc/series',
} as const

export const IPC_ENDPOINTS = {
  meta: `${API_BASE_URL}${IPC_PATHS.meta}`,
  series: `${API_BASE_URL}${IPC_PATHS.series}`,
} as const

/** Production URLs so source badges resolve to docs even in local DEV. */
const DOCS_API = 'https://api.argentinadatos.com/v1'

export const IPC_SOURCES = {
  meta: { name: 'ArgentinaDatos' as const, url: `${DOCS_API}${IPC_PATHS.meta}` },
  series: { name: 'ArgentinaDatos' as const, url: `${DOCS_API}${IPC_PATHS.series}` },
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

export async function fetchIpcMeta(): Promise<IpcMeta> {
  const raw = await apiGet<unknown>(IPC_PATHS.meta)
  return parseOrThrow(IpcMetaSchema, raw, 'finanzas/indices/ipc')
}

export async function fetchIpcSeries(): Promise<IpcSeriePunto[]> {
  const raw = await apiGet<unknown>(IPC_PATHS.series)
  return parseOrThrow(IpcSeriesSchema, raw, 'finanzas/indices/ipc/series')
}
