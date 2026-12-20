import type { IpcSeriePunto } from '@/types/ipc'
import type { SalarioPeriodo, SalarioSectorId } from '@/types/salarios'

const SALARIO_SECTORES = [
  'total',
  'privadoRegistrado',
  'publico',
  'noRegistrado',
] as const

export const SALARIO_REAL_BASE_DEFAULT = '2023-11'

export const SALARIO_SECTOR_LABEL: Record<SalarioSectorId, string> = {
  total: 'Total',
  privadoRegistrado: 'Privado registrado',
  publico: 'Público',
  noRegistrado: 'No registrado',
}

export interface SalarioRealPunto {
  periodo: string
  sector: SalarioSectorId
  salarioIndice: number
  ipcIndice: number
  salarioVia: number | null
  ipcVia: number | null
  real: number
  realRebased: number
  realVia: number | null
}

export function indiceSalarioReal(
  salarioIndice: number | null | undefined,
  ipcIndice: number | null | undefined,
): number | null {
  if (
    salarioIndice == null ||
    ipcIndice == null ||
    !Number.isFinite(salarioIndice) ||
    !Number.isFinite(ipcIndice) ||
    ipcIndice === 0
  ) {
    return null
  }
  return salarioIndice / ipcIndice
}

export function rebaseIndice(
  value: number | null | undefined,
  base: number | null | undefined,
): number | null {
  if (
    value == null ||
    base == null ||
    !Number.isFinite(value) ||
    !Number.isFinite(base) ||
    base === 0
  ) {
    return null
  }
  return (value / base) * 100
}

export function variacionInteranual(
  current: number | null | undefined,
  yearAgo: number | null | undefined,
): number | null {
  if (
    current == null ||
    yearAgo == null ||
    !Number.isFinite(current) ||
    !Number.isFinite(yearAgo) ||
    yearAgo === 0
  ) {
    return null
  }
  return (current / yearAgo - 1) * 100
}

export function periodoAnterior(periodo: string, months: number): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(periodo)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1 - months, 1))
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export function ipcNacionalPorPeriodo(
  series: readonly IpcSeriePunto[],
): Map<string, IpcSeriePunto> {
  const map = new Map<string, IpcSeriePunto>()
  for (const row of series) {
    if (row.regionId === 'nacional' && row.aperturaId === 'ipc-0') {
      map.set(row.periodo, row)
    }
  }
  return map
}

export function firstCommonPeriodo(
  salarios: readonly SalarioPeriodo[],
  ipcByPeriodo: Map<string, IpcSeriePunto>,
): string | null {
  for (const row of salarios) {
    const ipc = ipcByPeriodo.get(row.periodo)
    if (
      row.total.indice != null &&
      ipc?.indice != null &&
      Number.isFinite(row.total.indice) &&
      Number.isFinite(ipc.indice)
    ) {
      return row.periodo
    }
  }
  return null
}

export function resolveBasePeriodo(
  requested: string | undefined,
  salarios: readonly SalarioPeriodo[],
  ipcByPeriodo: Map<string, IpcSeriePunto>,
): string | null {
  const available = salarios
    .filter((row) => {
      const ipc = ipcByPeriodo.get(row.periodo)
      return row.total.indice != null && ipc?.indice != null
    })
    .map((row) => row.periodo)
  if (requested && available.includes(requested)) return requested
  if (available.includes(SALARIO_REAL_BASE_DEFAULT)) return SALARIO_REAL_BASE_DEFAULT
  return available[0] ?? firstCommonPeriodo(salarios, ipcByPeriodo)
}

export function serieSalarioReal(args: {
  salarios: readonly SalarioPeriodo[]
  ipcByPeriodo: Map<string, IpcSeriePunto>
  sector: SalarioSectorId
  basePeriodo: string
}): SalarioRealPunto[] {
  const raw: Array<Omit<SalarioRealPunto, 'realRebased' | 'realVia'>> = []
  for (const row of args.salarios) {
    const ipc = args.ipcByPeriodo.get(row.periodo)
    const salario = row[args.sector]
    const real = indiceSalarioReal(salario.indice, ipc?.indice ?? null)
    if (real == null || salario.indice == null || ipc?.indice == null) continue
    raw.push({
      periodo: row.periodo,
      sector: args.sector,
      salarioIndice: salario.indice,
      ipcIndice: ipc.indice,
      salarioVia: salario.via,
      ipcVia: ipc.via,
      real,
    })
  }
  const base = raw.find((p) => p.periodo === args.basePeriodo)?.real ?? raw[0]?.real
  const byPeriodo = new Map(raw.map((p) => [p.periodo, p]))
  return raw.map((point) => {
    const yearAgo = periodoAnterior(point.periodo, 12)
    const prev = yearAgo ? byPeriodo.get(yearAgo) : undefined
    return {
      ...point,
      realRebased: rebaseIndice(point.real, base) ?? point.real,
      realVia: variacionInteranual(point.real, prev?.real ?? null),
    }
  })
}

export function lastSalarioReal(
  series: readonly SalarioRealPunto[],
): SalarioRealPunto | null {
  return series.length ? series[series.length - 1]! : null
}

export function sectoresSalarioReal(args: {
  salarios: readonly SalarioPeriodo[]
  ipcByPeriodo: Map<string, IpcSeriePunto>
  basePeriodo: string
}): Record<SalarioSectorId, SalarioRealPunto[]> {
  return Object.fromEntries(
    SALARIO_SECTORES.map((sector) => [
      sector,
      serieSalarioReal({ ...args, sector }),
    ]),
  ) as Record<SalarioSectorId, SalarioRealPunto[]>
}
