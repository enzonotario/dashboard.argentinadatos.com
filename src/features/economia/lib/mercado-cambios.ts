import {
  finiteNumber,
  formatUsdMillions,
  formatUsdMillionsAxis,
  yoyFooter,
} from '@/features/economia/lib/sector-externo'
import type {
  MercadoCambiosConceptoRow,
  MercadoCambiosRow,
  MercadoCambiosSectorRow,
} from '@/types/mercado-cambios'

export const MERCADO_CAMBIOS_SOURCE_LABEL = 'ArgentinaDatos'
export const MERCADO_CAMBIOS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos del BCRA (Indicadores Cambiarios).'

export {
  finiteNumber,
  formatUsdMillions,
  formatUsdMillionsAxis,
  yoyFooter,
}

/** Range tabs for monthly stacked charts. */
export const MERCADO_CAMBIOS_RANGES = [
  { id: '12', label: '1A' },
  { id: '60', label: '5A' },
  { id: '120', label: '10A' },
  { id: 'max', label: 'Todo' },
] as const
export type MercadoCambiosRangeId = (typeof MERCADO_CAMBIOS_RANGES)[number]['id']

export interface FlowGroupDef {
  id: string
  name: string
  shortName: string
  /** Level-2 (or leaf) concept codes that belong to this group. */
  codes: readonly number[]
  ingresoField?: keyof MercadoCambiosRow
  egresoField?: keyof MercadoCambiosRow
  netoField?: keyof MercadoCambiosRow
}

/**
 * Top-level groupings derived from the BCRA conceptos tree (levels 2–3,
 * plus the unexplained residual leaf). Direct/portfolio and organismos sit
 * under their parent groups and appear when a row is expanded.
 */
export const FLOW_GROUPS: readonly FlowGroupDef[] = [
  {
    id: 'bienes',
    name: 'Bienes',
    shortName: 'Bienes',
    codes: [1001],
    ingresoField: 'cobrosExportacionesBienes',
    egresoField: 'pagosImportacionesBienes',
    netoField: 'bienes',
  },
  {
    id: 'servicios',
    name: 'Servicios',
    shortName: 'Servicios',
    codes: [1004],
    ingresoField: 'serviciosIngresos',
    egresoField: 'serviciosEgresos',
    netoField: 'servicios',
  },
  {
    id: 'ingresoPrimario',
    name: 'Ingreso primario',
    shortName: 'I. primario',
    codes: [1007],
    ingresoField: 'ingresoPrimarioIngresos',
    egresoField: 'ingresoPrimarioEgresos',
    netoField: 'ingresoPrimario',
  },
  {
    id: 'ingresoSecundario',
    name: 'Ingreso secundario',
    shortName: 'I. secundario',
    codes: [1010],
    ingresoField: 'ingresoSecundarioIngresos',
    egresoField: 'ingresoSecundarioEgresos',
    netoField: 'ingresoSecundario',
  },
  {
    id: 'cuentaCapital',
    name: 'Cuenta de capital',
    shortName: 'Cta. capital',
    codes: [2001, 2002],
    ingresoField: 'cuentaCapitalIngresos',
    egresoField: 'cuentaCapitalEgresos',
    netoField: 'cuentaCapital',
  },
  {
    id: 'inversionDirectaPortafolio',
    name: 'Inversión directa y de portafolio',
    shortName: 'Inv. directa',
    codes: [3001],
    ingresoField: 'inversionDirectaPortafolioIngresos',
    egresoField: 'inversionDirectaPortafolioEgresos',
    netoField: 'inversionDirectaPortafolio',
  },
  {
    id: 'prestamosFinancieros',
    name: 'Préstamos, títulos y organismos',
    shortName: 'Préstamos',
    codes: [3004],
    ingresoField: 'prestamosFinancierosIngresos',
    egresoField: 'prestamosFinancierosEgresos',
    netoField: 'prestamosFinancieros',
  },
  {
    id: 'compraVentaBilletes',
    name: 'Billetes y activos externos',
    shortName: 'Billetes',
    codes: [3007],
    ingresoField: 'compraVentaBilletesIngresos',
    egresoField: 'compraVentaBilletesEgresos',
    netoField: 'compraVentaBilletes',
  },
  {
    id: 'canjes',
    name: 'Operaciones de canje',
    shortName: 'Canjes',
    codes: [3010],
    netoField: 'canjes',
  },
  {
    id: 'titulosValoresEntidades',
    name: 'Títulos de entidades financieras',
    shortName: 'Títulos EF',
    codes: [3011],
    netoField: 'titulosValoresEntidades',
  },
  {
    id: 'suscripcionPrimaria',
    name: 'Suscripción primaria',
    shortName: 'Suscripción',
    codes: [3012],
    netoField: 'suscripcionPrimaria',
  },
  {
    id: 'otrosMovimientosFinancieros',
    name: 'Otros movimientos financieros',
    shortName: 'Otros fin.',
    codes: [3013],
    netoField: 'otrosMovimientosFinancieros',
  },
  {
    id: 'noInformado',
    name: 'Concepto no informado',
    shortName: 'No informado',
    codes: [4000],
    netoField: 'noInformado',
  },
] as const

export interface FlowAmounts {
  ingreso: number
  egreso: number
  neto: number
}

export interface CategoryRow extends FlowAmounts {
  id: string
  codigo: number
  name: string
  nivel: number
  children: CategoryRow[]
}

export function uniqueMeses(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fecha))].sort()
}

export function latestMes(
  rows: readonly { fecha: string }[],
  fallback?: string | null,
): string | null {
  return uniqueMeses(rows).at(-1) ?? fallback ?? null
}

export function resolveMes(
  selected: string | null,
  meses: readonly string[],
  fallback: string | null,
): string | null {
  if (selected && meses.includes(selected)) return selected
  return fallback
}

export function previousYearMes(fecha: string): string | null {
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return null
  return `${Number(match[1]) - 1}-${match[2]}-01`
}

export function mercadoRow(
  rows: readonly MercadoCambiosRow[],
  fecha: string | null,
): MercadoCambiosRow | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha)
}

export function filterLastMonths<T>(
  rows: readonly T[],
  rangeId: MercadoCambiosRangeId,
): T[] {
  if (rangeId === 'max') return [...rows]
  const n = Number(rangeId)
  if (!Number.isFinite(n) || n <= 0) return [...rows]
  return rows.slice(-n)
}

export function absMagnitude(value: number | null | undefined): number {
  const n = finiteNumber(value)
  return n == null ? 0 : Math.abs(n)
}

function signedFlows(neto: number): FlowAmounts {
  return {
    ingreso: neto > 0 ? neto : 0,
    egreso: neto < 0 ? Math.abs(neto) : 0,
    neto,
  }
}

export function groupFlowsFromWide(
  row: MercadoCambiosRow | undefined,
  group: FlowGroupDef,
): FlowAmounts {
  if (!row) return { ingreso: 0, egreso: 0, neto: 0 }
  if (group.ingresoField || group.egresoField) {
    const ingreso = absMagnitude(
      group.ingresoField ? (row[group.ingresoField] as number | null) : 0,
    )
    const egreso = absMagnitude(
      group.egresoField ? (row[group.egresoField] as number | null) : 0,
    )
    const neto =
      finiteNumber(
        group.netoField ? (row[group.netoField] as number | null) : null,
      ) ?? ingreso - egreso
    return { ingreso, egreso, neto }
  }
  const neto =
    finiteNumber(
      group.netoField ? (row[group.netoField] as number | null) : null,
    ) ?? 0
  return signedFlows(neto)
}

export function conceptosForFecha(
  rows: readonly MercadoCambiosConceptoRow[],
  fecha: string | null,
): MercadoCambiosConceptoRow[] {
  if (!fecha) return []
  return rows.filter((row) => row.fecha === fecha)
}

function childrenByParent(
  rows: readonly MercadoCambiosConceptoRow[],
): Map<number, MercadoCambiosConceptoRow[]> {
  const map = new Map<number, MercadoCambiosConceptoRow[]>()
  for (const row of rows) {
    if (row.codigoPadre == null) continue
    const list = map.get(row.codigoPadre)
    if (list) list.push(row)
    else map.set(row.codigoPadre, [row])
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.codigo - b.codigo)
  }
  return map
}

function nodeFlows(node: MercadoCambiosConceptoRow): FlowAmounts {
  const monto = finiteNumber(node.monto) ?? 0
  if (node.signo === 'ingreso') {
    return { ingreso: Math.abs(monto), egreso: 0, neto: monto }
  }
  if (node.signo === 'egreso') {
    return { ingreso: 0, egreso: Math.abs(monto), neto: monto }
  }
  return signedFlows(monto)
}

function toCategoryRow(
  node: MercadoCambiosConceptoRow,
  byParent: Map<number, MercadoCambiosConceptoRow[]>,
): CategoryRow {
  const children = (byParent.get(node.codigo) ?? []).map((child) =>
    toCategoryRow(child, byParent),
  )
  const flows =
    children.length > 0
      ? children.reduce<FlowAmounts>(
          (acc, child) => ({
            ingreso: acc.ingreso + child.ingreso,
            egreso: acc.egreso + child.egreso,
            neto: acc.neto + child.neto,
          }),
          { ingreso: 0, egreso: 0, neto: 0 },
        )
      : nodeFlows(node)
  return {
    id: String(node.codigo),
    codigo: node.codigo,
    name: node.concepto,
    nivel: node.nivel,
    children,
    ...flows,
  }
}

function mergeCapitalGroup(
  rows: readonly MercadoCambiosConceptoRow[],
  byParent: Map<number, MercadoCambiosConceptoRow[]>,
): CategoryRow | null {
  const ingresoNode = rows.find((row) => row.codigo === 2001)
  const egresoNode = rows.find((row) => row.codigo === 2002)
  if (!ingresoNode && !egresoNode) return null
  const children = [ingresoNode, egresoNode]
    .filter((node): node is MercadoCambiosConceptoRow => node != null)
    .map((node) => toCategoryRow(node, byParent))
  const flows = children.reduce<FlowAmounts>(
    (acc, child) => ({
      ingreso: acc.ingreso + child.ingreso,
      egreso: acc.egreso + child.egreso,
      neto: acc.neto + child.neto,
    }),
    { ingreso: 0, egreso: 0, neto: 0 },
  )
  return {
    id: 'cuentaCapital',
    codigo: 2000,
    name: 'Cuenta de capital',
    nivel: 2,
    children,
    ...flows,
  }
}

/** Month breakdown from the conceptos tree; falls back to the wide row. */
export function categoryRowsForMonth(
  conceptos: readonly MercadoCambiosConceptoRow[],
  fecha: string | null,
  wide: MercadoCambiosRow | undefined,
): CategoryRow[] {
  const monthRows = conceptosForFecha(conceptos, fecha)
  if (monthRows.length === 0) {
    return FLOW_GROUPS.map((group) => ({
      id: group.id,
      codigo: group.codes[0] ?? 0,
      name: group.name,
      nivel: 2,
      children: [],
      ...groupFlowsFromWide(wide, group),
    })).filter((row) => row.ingreso !== 0 || row.egreso !== 0 || row.neto !== 0)
  }

  const byParent = childrenByParent(monthRows)
  const byCode = new Map(monthRows.map((row) => [row.codigo, row]))
  const out: CategoryRow[] = []

  for (const group of FLOW_GROUPS) {
    if (group.id === 'cuentaCapital') {
      const capital = mergeCapitalGroup(monthRows, byParent)
      if (capital) out.push(capital)
      continue
    }
    const node = byCode.get(group.codes[0]!)
    if (!node) continue
    const row = toCategoryRow(node, byParent)
    out.push({ ...row, id: group.id, name: group.name })
  }
  return out
}

export function stackedFlowChart(
  rows: readonly MercadoCambiosRow[],
): {
  ingresos: {
    id: string
    name: string
    data: { date: string; value: number }[]
  }[]
  egresos: {
    id: string
    name: string
    data: { date: string; value: number }[]
  }[]
  neto: { date: string; value: number }[]
} {
  const ingresos = FLOW_GROUPS.map((group) => ({
    id: `${group.id}-ingreso`,
    name: `${group.shortName} · ingreso`,
    data: rows.map((row) => ({
      date: row.fecha,
      value: groupFlowsFromWide(row, group).ingreso,
    })),
  }))
  const egresos = FLOW_GROUPS.map((group) => ({
    id: `${group.id}-egreso`,
    name: `${group.shortName} · egreso`,
    data: rows.map((row) => ({
      date: row.fecha,
      value: -groupFlowsFromWide(row, group).egreso,
    })),
  }))
  const neto = rows.flatMap((row) => {
    const value = finiteNumber(row.neto)
    if (value == null) return []
    return [{ date: row.fecha, value }]
  })
  return { ingresos, egresos, neto }
}

export function sectoresForFecha(
  rows: readonly MercadoCambiosSectorRow[],
  fecha: string | null,
): MercadoCambiosSectorRow[] {
  if (!fecha) return []
  return rows
    .filter((row) => row.fecha === fecha && row.sector !== 0)
    .slice()
    .sort((a, b) => (finiteNumber(b.neto) ?? 0) - (finiteNumber(a.neto) ?? 0))
}

export function sectorNetoSeries(
  rows: readonly MercadoCambiosSectorRow[],
  sector: number | null,
): { date: string; value: number }[] {
  if (sector == null) return []
  return rows.flatMap((row) => {
    if (row.sector !== sector) return []
    const value = finiteNumber(row.neto)
    if (value == null) return []
    return [{ date: row.fecha, value }]
  })
}

