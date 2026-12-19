import { apiGet, API_BASE_URL } from '@/services/api'
import {
  PresupuestoEjecucionSchema,
  PresupuestoFinalidadSchema,
  PresupuestoProvinciaSerieSchema,
  PresupuestoProvinciasIndexSchema,
  PresupuestoProvinciasYearSchema,
  type PresupuestoEjecucion,
  type PresupuestoFinalidad,
  type PresupuestoProvinciaSerie,
  type PresupuestoProvinciasIndex,
  type PresupuestoProvinciasYear,
} from '@/types/presupuesto'
import {
  PresupuestoProyectoFinalidadSchema,
  PresupuestoProyectoIncisosSchema,
  PresupuestoProyectoIndexSchema,
  PresupuestoProyectoJurisdiccionesSchema,
  PresupuestoProyectoNinezSchema,
  PresupuestoProyectoRecursosSchema,
  type PresupuestoProyectoFinalidad,
  type PresupuestoProyectoIncisos,
  type PresupuestoProyectoIndex,
  type PresupuestoProyectoJurisdicciones,
  type PresupuestoProyectoNinez,
  type PresupuestoProyectoRecursos,
} from '@/types/presupuesto-proyecto'

export const PRESUPUESTO_ENDPOINTS = {
  ejecucion: `${API_BASE_URL}/finanzas/presupuesto/ejecucion`,
  finalidad: `${API_BASE_URL}/finanzas/presupuesto/finalidad`,
  provincias: `${API_BASE_URL}/finanzas/presupuesto/provincias`,
  provinciasAnio: (anio: number) =>
    `${API_BASE_URL}/finanzas/presupuesto/provincias/${anio}`,
  provinciasSerie: (id: string) =>
    `${API_BASE_URL}/finanzas/presupuesto/provincias/series/${encodeURIComponent(id)}`,
  proyecto: `${API_BASE_URL}/finanzas/presupuesto/proyecto`,
  proyectoFinalidad: `${API_BASE_URL}/finanzas/presupuesto/proyecto/finalidad`,
  proyectoJurisdicciones: `${API_BASE_URL}/finanzas/presupuesto/proyecto/jurisdicciones`,
  proyectoIncisos: `${API_BASE_URL}/finanzas/presupuesto/proyecto/incisos`,
  proyectoRecursos: `${API_BASE_URL}/finanzas/presupuesto/proyecto/recursos`,
  proyectoNinez: `${API_BASE_URL}/finanzas/presupuesto/proyecto/ninez`,
} as const

export const PRESUPUESTO_SOURCES = {
  ejecucion: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.ejecucion },
  finalidad: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.finalidad },
  provincias: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.provincias },
  proyecto: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.proyecto },
  proyectoFinalidad: {
    name: 'ArgentinaDatos' as const,
    url: PRESUPUESTO_ENDPOINTS.proyectoFinalidad,
  },
  proyectoJurisdicciones: {
    name: 'ArgentinaDatos' as const,
    url: PRESUPUESTO_ENDPOINTS.proyectoJurisdicciones,
  },
  proyectoIncisos: {
    name: 'ArgentinaDatos' as const,
    url: PRESUPUESTO_ENDPOINTS.proyectoIncisos,
  },
  proyectoRecursos: {
    name: 'ArgentinaDatos' as const,
    url: PRESUPUESTO_ENDPOINTS.proyectoRecursos,
  },
  proyectoNinez: {
    name: 'ArgentinaDatos' as const,
    url: PRESUPUESTO_ENDPOINTS.proyectoNinez,
  },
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

export async function fetchPresupuestoEjecucion(): Promise<PresupuestoEjecucion> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/ejecucion')
  return parseOrThrow(PresupuestoEjecucionSchema, raw, 'finanzas/presupuesto/ejecucion')
}

export async function fetchPresupuestoFinalidad(): Promise<PresupuestoFinalidad> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/finalidad')
  return parseOrThrow(PresupuestoFinalidadSchema, raw, 'finanzas/presupuesto/finalidad')
}

export async function fetchPresupuestoProvinciasIndex(): Promise<PresupuestoProvinciasIndex> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/provincias')
  return parseOrThrow(
    PresupuestoProvinciasIndexSchema,
    raw,
    'finanzas/presupuesto/provincias',
  )
}

export async function fetchPresupuestoProvinciasAnio(
  anio: number,
): Promise<PresupuestoProvinciasYear> {
  const raw = await apiGet<unknown>(`/finanzas/presupuesto/provincias/${anio}`)
  return parseOrThrow(
    PresupuestoProvinciasYearSchema,
    raw,
    `finanzas/presupuesto/provincias/${anio}`,
  )
}

export async function fetchPresupuestoProvinciaSerie(
  id: string,
): Promise<PresupuestoProvinciaSerie> {
  const raw = await apiGet<unknown>(
    `/finanzas/presupuesto/provincias/series/${encodeURIComponent(id)}`,
  )
  return parseOrThrow(
    PresupuestoProvinciaSerieSchema,
    raw,
    `finanzas/presupuesto/provincias/series/${id}`,
  )
}

async function fetchProyectoJson(path: string): Promise<unknown> {
  return apiGet<unknown>(path)
}

export async function fetchPresupuestoProyecto(): Promise<PresupuestoProyectoIndex> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto')
  return parseOrThrow(PresupuestoProyectoIndexSchema, raw, 'finanzas/presupuesto/proyecto')
}

export async function fetchPresupuestoProyectoFinalidad(): Promise<PresupuestoProyectoFinalidad> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto/finalidad')
  return parseOrThrow(
    PresupuestoProyectoFinalidadSchema,
    raw,
    'finanzas/presupuesto/proyecto/finalidad',
  )
}

export async function fetchPresupuestoProyectoJurisdicciones(): Promise<PresupuestoProyectoJurisdicciones> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto/jurisdicciones')
  return parseOrThrow(
    PresupuestoProyectoJurisdiccionesSchema,
    raw,
    'finanzas/presupuesto/proyecto/jurisdicciones',
  )
}

export async function fetchPresupuestoProyectoIncisos(): Promise<PresupuestoProyectoIncisos> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto/incisos')
  return parseOrThrow(
    PresupuestoProyectoIncisosSchema,
    raw,
    'finanzas/presupuesto/proyecto/incisos',
  )
}

export async function fetchPresupuestoProyectoRecursos(): Promise<PresupuestoProyectoRecursos> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto/recursos')
  return parseOrThrow(
    PresupuestoProyectoRecursosSchema,
    raw,
    'finanzas/presupuesto/proyecto/recursos',
  )
}

export async function fetchPresupuestoProyectoNinez(): Promise<PresupuestoProyectoNinez> {
  const raw = await fetchProyectoJson('/finanzas/presupuesto/proyecto/ninez')
  return parseOrThrow(
    PresupuestoProyectoNinezSchema,
    raw,
    'finanzas/presupuesto/proyecto/ninez',
  )
}
