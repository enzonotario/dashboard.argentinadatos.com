/** Cards and tables of `/datos/<id>`, built from the dataset rows. */
import type { DatasetDefinition, DatasetRow } from '@/features/datasets/catalog'
import { clippedLabel } from '@/features/og/card-helpers'
import { formatRaw } from '@/features/og/raw-format'
import type { OgCard, OgTable } from '@/features/og/types'
import { formatCategoryDate, labelFromFrequency } from '@/lib/date-granularity'
import { formatDate, formatNumber } from '@/lib/format'

const TABLE_ROWS = 30
const CHART_ROWS = 5

/** Series datasets without a `valor` column nor `chartKeys`. */
const SERIES_KEYS: Record<string, string> = {
  'presupuesto-ejecucion': 'creditoDevengado',
}

interface DatasetMetric {
  key: string
  label: string
  unit: string
  /** Column that names each row. */
  name: string
  /**
   * Rows to compare. `latest-date`: only the last period. `latest-per-name`: the
   * last row of each name. `recent`: the newest rows, in date order.
   */
  scope?: 'latest-date' | 'latest-per-name' | 'recent'
  where?: (row: DatasetRow) => boolean
}

/**
 * Metric of each dataset that is a list and not a series. Datasets missing here
 * (people, events, coordinates) have nothing to rank and only get a table.
 */
const LIST_METRICS: Record<string, DatasetMetric> = {
  dolares: {
    key: 'venta',
    label: 'Venta',
    unit: 'ARS',
    name: 'casa',
    scope: 'latest-per-name',
  },
  'dolares-actual': { key: 'venta', label: 'Venta', unit: 'ARS', name: 'nombre' },
  'riesgo-pais-actual': {
    key: 'valor',
    label: 'Riesgo país',
    unit: 'puntos básicos',
    name: 'fecha',
  },
  'bonos-cer': { key: 'tirPorcentaje', label: 'TIR', unit: '%', name: 'ticker' },
  'senado-bloques': {
    key: 'integrantes',
    label: 'Integrantes',
    unit: 'bancas',
    name: 'nombre',
  },
  'diputados-actas': {
    key: 'afirmativos',
    label: 'Votos afirmativos',
    unit: 'votos',
    name: 'titulo',
    scope: 'recent',
  },
  'senado-actas': {
    key: 'afirmativos',
    label: 'Votos afirmativos',
    unit: 'votos',
    name: 'titulo',
    scope: 'recent',
  },
  'imig-flujo-12m': {
    key: 'usd_billions',
    label: 'Flujo de 12 meses',
    unit: 'miles de millones de USD',
    name: 'concepto',
  },
  'presupuesto-finalidad': {
    key: 'devengado',
    label: 'Devengado',
    unit: 'millones de pesos',
    name: 'finalidad',
    scope: 'latest-date',
  },
  'presupuesto-provincias': {
    key: 'devengado',
    label: 'Devengado',
    unit: 'millones de pesos',
    name: 'nombre',
    scope: 'latest-date',
  },
  'provincias-poblacion': {
    key: 'poblacion',
    label: 'Población',
    unit: 'hab.',
    name: 'nombre',
  },
  'ejecucion-provincial': {
    key: 'gastosTotales',
    label: 'Gastos totales',
    unit: 'millones de pesos',
    name: 'nombre',
  },
  'bonos-usd': { key: 'last', label: 'Último precio', unit: 'USD', name: 'ticker' },
  'arg-stocks': {
    key: 'pctChange',
    label: 'Variación diaria',
    unit: '%',
    name: 'symbol',
  },
  'ons-corp': { key: 'pctChange', label: 'Variación diaria', unit: '%', name: 'symbol' },
  cedears: { key: 'pctChange', label: 'Variación diaria', unit: '%', name: 'symbol' },
  letras: { key: 'temPorcentaje', label: 'TEM', unit: '%', name: 'ticker' },
  'plazo-fijo': {
    key: 'tnaClientes',
    label: 'TNA para clientes',
    unit: '%',
    name: 'entidad',
  },
  'hipotecarios-uva': { key: 'tnaPercent', label: 'TNA', unit: '%', name: 'entidad' },
  'rendimientos-ars': { key: 'apy', label: 'APY', unit: '%', name: 'entidad' },
  'cuentas-remuneradas-ars': { key: 'tna', label: 'TNA', unit: '%', name: 'entidad' },
  'cuentas-remuneradas-usd': { key: 'tna', label: 'TNA', unit: '%', name: 'entidad' },
  'fci-comparatasas': {
    key: 'tnaEstimada',
    label: 'TNA estimada',
    unit: '%',
    name: 'nombre',
  },
  'balances-empresas-ultimos': {
    key: 'activo',
    label: 'Activo, balances en pesos',
    unit: 'ARS',
    name: 'nombre',
    where: (row) => row.moneda === 'ARS',
  },
  'balances-empresas-entidades': {
    key: 'presentaciones',
    label: 'Presentaciones',
    unit: 'balances',
    name: 'nombre',
  },
  'comparadolar-usd': { key: 'ask', label: 'Venta', unit: 'ARS', name: 'proveedor' },
}

/** Numeric column of a series, the same one the page charts. */
export function datasetSeriesKey(
  dataset: DatasetDefinition,
  rows: readonly DatasetRow[],
): string | undefined {
  return [
    ...(dataset.chartKeys ?? []),
    'valor',
    ...(SERIES_KEYS[dataset.id] ? [SERIES_KEYS[dataset.id]!] : []),
  ].find((key) => rows.some((row) => typeof row[key] === 'number'))
}

/**
 * Lists without their own date are stamped with the UTC time of the request,
 * which is already tomorrow during the Argentine evening.
 */
function isFetchStamp(rows: readonly DatasetRow[]): boolean {
  const first = String(rows[0]?.fecha).slice(0, 10)
  return (
    /^\d{4}-/.test(first) &&
    first > formatDate(new Date().toISOString(), 'yyyy-MM-dd') &&
    rows.every((row) => String(row.fecha).slice(0, 10) === first)
  )
}

export function rowsLabel(count: number): string {
  return count === 1 ? '1 fila' : `${formatNumber(count)} filas`
}

/** Which rows a ranked table holds, and out of how many that were ranked. */
function rankedScope(metric: DatasetMetric, shown: number, ranked: number): string {
  if (metric.scope === 'recent') {
    return shown < ranked
      ? `${shown} más recientes de ${formatNumber(ranked)} filas`
      : `${rowsLabel(ranked)}, de la más reciente a la más antigua`
  }
  const among = {
    'latest-date': ' del último período',
    'latest-per-name': ', la última de cada nombre',
    all: '',
  }[metric.scope ?? 'all']
  const order = `por ${metric.label} (${metric.unit}), de mayor a menor`
  return shown < ranked
    ? `primeras ${shown} de ${rowsLabel(ranked)}${among}, ${order}`
    : `${rowsLabel(ranked)}${among}, ${order}`
}

/** Same columns as the table of the page. `scope` says which rows are shown. */
export function datasetTable(
  dataset: DatasetDefinition,
  rows: readonly DatasetRow[],
  scope: string,
): OgTable {
  const columns = Object.keys(rows[0]!).filter(
    (key) => key !== 'live' && !(key === 'fecha' && isFetchStamp(rows)),
  )
  const period = labelFromFrequency(dataset.frequency)
  const cell = (row: DatasetRow, key: string) => {
    const value = row[key]
    if (value == null || value === '') return '—'
    if (typeof value === 'number') {
      return key === 'anio' ? String(value) : formatRaw(value)
    }
    if (typeof value === 'boolean') return value ? 'sí' : 'no'
    if (/^\d{4}-\d{2}-\d{2}(T|\s|$)/.test(value)) {
      return period && key === 'fecha'
        ? formatCategoryDate(value, period)
        : formatDate(value)
    }
    return value
  }
  const unit = columns.length === 2 ? `, unidad: ${dataset.unit}` : ''
  return {
    caption: `${dataset.name} · ${scope}${unit}`,
    columns,
    rows: rows.map((row) => columns.map((key) => cell(row, key))),
  }
}

function byDateDesc(a: DatasetRow, b: DatasetRow): number {
  return String(b.fecha).localeCompare(String(a.fecha))
}

function scopedRows(metric: DatasetMetric, rows: readonly DatasetRow[]): DatasetRow[] {
  const valid = rows.filter(
    (row) => Number.isFinite(row[metric.key]) && (metric.where?.(row) ?? true),
  )
  if (metric.scope === 'recent') {
    return valid.filter((row) => row.fecha).sort(byDateDesc)
  }
  const sorted = (list: DatasetRow[]) =>
    list.sort((a, b) => Number(b[metric.key]) - Number(a[metric.key]))
  if (metric.scope === 'latest-date') {
    const last = [...valid].sort(byDateDesc)[0]?.fecha
    return sorted(valid.filter((row) => row.fecha === last))
  }
  if (metric.scope === 'latest-per-name') {
    const last = new Map<unknown, DatasetRow>()
    for (const row of [...valid].sort(byDateDesc)) {
      if (!last.has(row[metric.name])) last.set(row[metric.name], row)
    }
    return sorted([...last.values()])
  }
  return sorted([...valid])
}

/** Card of a dataset that is a list of things and not a series. */
export function datasetRanking(
  dataset: DatasetDefinition,
  rows: readonly DatasetRow[],
): OgCard {
  const dates = rows.map((row) => String(row.fecha)).filter(Boolean)
  const lastDate = dates.sort().at(-1)
  const period = labelFromFrequency(dataset.frequency)
  const dataDate =
    lastDate && !isFetchStamp(rows)
      ? period
        ? formatCategoryDate(lastDate, period)
        : formatDate(lastDate)
      : undefined

  const metric = LIST_METRICS[dataset.id]
  const ranked = metric ? scopedRows(metric, rows) : []
  const first = ranked[0]
  if (!metric || !first) {
    const recent = [...rows].sort(byDateDesc).slice(0, TABLE_ROWS)
    const order = new Set(dates).size > 1 ? 'más recientes' : 'primeras'
    const scope =
      recent.length < rows.length
        ? `${recent.length} ${order} de ${rowsLabel(rows.length)}`
        : rowsLabel(rows.length)
    return { kind: 'text', dataDate, table: datasetTable(dataset, recent, scope) }
  }

  const nameOf = (row: DatasetRow) =>
    metric.name === 'fecha' ? formatDate(row.fecha) : String(row[metric.name])
  const valueOf = (row: DatasetRow) => row[metric.key] as number
  const shown = ranked.slice(0, TABLE_ROWS)
  return {
    kind: 'ranking',
    kpi: {
      label: `${metric.label} · ${clippedLabel(nameOf(first), 28).label}`,
      valueText: formatNumber(valueOf(first)),
      unit: metric.unit,
    },
    items: ranked.slice(0, CHART_ROWS).map((row) => ({
      ...clippedLabel(nameOf(row), 24),
      value: valueOf(row),
      note: formatNumber(valueOf(row)),
    })),
    caption:
      metric.scope === 'recent'
        ? `${metric.label} (${metric.unit}) · más recientes`
        : `${metric.label} (${metric.unit}) · de mayor a menor`,
    valueUnit: metric.unit,
    dataDate,
    table: datasetTable(dataset, shown, rankedScope(metric, shown.length, ranked.length)),
    note:
      first.parcial === true
        ? 'El último año está en curso: los montos son parciales.'
        : undefined,
  }
}
