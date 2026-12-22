import type {
  PresupuestoNinezPrograma,
  PresupuestoProyectoFinalidadAnio,
  PresupuestoProyectoIndex,
  PresupuestoProyectoNinez,
  PresupuestoProyectoTotal,
} from '@/types/presupuesto-proyecto'
import { shareOfTotal } from '@/features/gobierno/lib/presupuesto'

export const FINALIDAD_SOCIAL_ID = 3
export const FUNCION_SEGURIDAD_SOCIAL_ID = 3
export const NINEZ_TOP_PROGRAMAS = 8
export const JURISDICCION_TOP = 10

export function latestProyecto(
  data: PresupuestoProyectoIndex | undefined,
): PresupuestoProyectoTotal | null {
  if (!data || data.totales.length === 0) return null
  return data.totales[data.totales.length - 1] ?? null
}

export function proyectoFinalidadYear(
  serie: PresupuestoProyectoFinalidadAnio[] | undefined,
  anio: number | null,
): PresupuestoProyectoFinalidadAnio | null {
  if (!serie || anio == null) return null
  return serie.find((row) => row.anio === anio) ?? null
}

export function finalidadCreditoTotal(
  year: PresupuestoProyectoFinalidadAnio | null,
): number | null {
  if (!year) return null
  const total = year.finalidades.reduce((sum, item) => sum + item.credito, 0)
  return Number.isFinite(total) && total !== 0 ? total : null
}

export function seguridadSocialShare(
  year: PresupuestoProyectoFinalidadAnio | null,
): number | null {
  const total = finalidadCreditoTotal(year)
  const social = year?.finalidades.find((item) => item.id === FINALIDAD_SOCIAL_ID)
  const seguridad = social?.funciones.find(
    (item) => item.id === FUNCION_SEGURIDAD_SOCIAL_ID,
  )
  return seguridad ? shareOfTotal(seguridad.credito, total) : null
}

const TRAMITE_2027_FALLBACK =
  'Sancionada por el Congreso el 22/12/2026, pendiente de promulgación. Los montos son los del proyecto: no incluyen los cambios del Senado, como el financiamiento universitario de $9,3 billones.'

export function tramiteTexto(
  row:
    | Pick<PresupuestoProyectoTotal, 'anio' | 'leyAprobada' | 'tramite'>
    | null
    | undefined,
): string | null {
  if (!row) return null
  const fromApi = row.tramite?.trim()
  if (fromApi) return fromApi
  if (row.leyAprobada !== false && row.anio === 2027) return TRAMITE_2027_FALLBACK
  return null
}

export function leyAprobadaLabel(
  value: boolean | null,
  tramite?: string | null,
): string {
  if (value === true) return tramite?.trim() ? 'Ley sancionada' : 'Ley aprobada'
  if (value === false) return 'Sin ley · presupuesto prorrogado'
  if (tramite?.trim()) return 'En trámite'
  return 'Sin aprobación registrada'
}

export function nominalChangePct(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (
    current == null ||
    previous == null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null
  }
  return ((current - previous) / previous) * 100
}

export function ninezProgramaLabel(program: PresupuestoNinezPrograma): string {
  const name = program.programaNombre?.trim()
  if (name) return name
  return `SAF ${program.saf} · Programa ${program.programa}`
}

export function ninezProgramaDetalle(program: PresupuestoNinezPrograma): string | null {
  const safName = program.safNombre?.trim() || program.servicio?.trim()
  if (safName) return safName
  if (program.jurisdiccion?.nombre) return program.jurisdiccion.nombre
  return null
}

export function ninezPorJurisdiccion(
  data: PresupuestoProyectoNinez | undefined,
): Array<{ jurisdiccion: string; creditoPonderado: number }> {
  if (!data) return []
  if (data.porJurisdiccion && data.porJurisdiccion.length > 0) {
    return [...data.porJurisdiccion].sort((a, b) => b.creditoPonderado - a.creditoPonderado)
  }
  const sums = new Map<string, number>()
  for (const program of data.programas) {
    const name =
      program.jurisdiccion?.nombre ??
      program.safNombre ??
      program.servicio ??
      `SAF ${program.saf}`
    sums.set(name, (sums.get(name) ?? 0) + program.creditoPonderado)
  }
  return [...sums.entries()]
    .map(([jurisdiccion, creditoPonderado]) => ({ jurisdiccion, creditoPonderado }))
    .sort((a, b) => b.creditoPonderado - a.creditoPonderado)
}

export function formatNominalChange(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toLocaleString('es-AR', { maximumFractionDigits: 1 })} %`
}

export const PROYECTO_2027_DEFLACION_NOTE =
  'La variación es nominal. El CER promedio de 2027 no está disponible, así que no hay deflactación para ese año.'

export const RECURSOS_FIGURATIVAS_NOTE =
  'En 2018–2020 el gráfico excluye contribuciones figurativas; el archivo las publica aparte.'
