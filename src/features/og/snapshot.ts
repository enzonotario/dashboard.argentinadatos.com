/**
 * Turns a resolved card into plain data for the version of the page without
 * JavaScript: current values, SVG charts and tables with the exact figures.
 * `scripts/agent-docs.mjs` renders it as HTML and Markdown.
 */
import { clipLabel } from '@/features/og/card-helpers'
import { PROVINCE_NAMES, renderArgentinaMapSvg } from '@/features/og/map'
import { barsBlock, sparkPath } from '@/features/og/markup'
import { formatRaw } from '@/features/og/raw-format'
import type {
  OgBarItem,
  OgCard,
  OgKpiBlock,
  OgSeriesLine,
  OgSparklineTile,
  OgSparkPoint,
  OgTable,
  OgTile,
} from '@/features/og/types'
import { provinceShortName } from '@/features/territorio/lib/ejecucion-provincial'
import {
  formatCategoryDate,
  formatSeriesDate,
  type LabelGranularity,
} from '@/lib/date-granularity'

export interface SnapshotKpi {
  label: string
  value: string
  change?: string
  caption?: string
}

export interface SnapshotFigure {
  /** Visible caption and accessible name of the chart. */
  label: string
  svg: string
}

export interface PageSnapshot {
  kpis: SnapshotKpi[]
  figures: SnapshotFigure[]
  tables: OgTable[]
  /** Period of the data, when it is not the build date. */
  dataDate?: string
  note?: string
}

/** Small enough for its labels to stay readable when scaled to a phone. */
const CHART_W = 420
const LINE_H = 170
const BAR_ROW_H = 34
const BAR_FONT = 14
const BAR_LABEL_CHARS = 17
const MAP_W = 300
const MAP_H = 340

const SCALE_NOTE =
  'En los importes abreviados, M son millones y B son billones (un millón de millones).'

function joinUnit(value: string, unit?: string): string {
  return unit ? `${value} ${unit}` : value
}

function withUnit(label: string, unit?: string): string {
  return unit ? `${label} (${unit})` : label
}

function changeOf(
  kpi: Pick<OgKpiBlock, 'changeText' | 'changeAbsText' | 'changeLabel'> & {
    valueText: string
    unit?: string
  },
  defaultLabel: string,
): string | undefined {
  // Some cards highlight the variation itself; repeating it adds nothing.
  if (!kpi.changeText || kpi.changeText === kpi.valueText) return undefined
  const isPoints = kpi.unit?.startsWith('%') && !/%|pp/.test(kpi.changeText)
  const text = isPoints ? `${kpi.changeText} pp` : kpi.changeText
  const abs = kpi.changeAbsText ? ` (${kpi.changeAbsText})` : ''
  return `${text}${abs} ${kpi.changeLabel ?? defaultLabel}`.trim()
}

function snapshotKpi(kpi: OgKpiBlock | OgSeriesLine, changeLabel: string): SnapshotKpi {
  return {
    label: kpi.label,
    value: joinUnit(kpi.valueText, kpi.unit),
    change: changeOf(kpi, changeLabel),
    caption: 'caption' in kpi ? kpi.caption : undefined,
  }
}

/** Current value read from the points: exact and in the unit of the table. */
function lineKpi(
  kpi: OgKpiBlock | OgSeriesLine | OgSparklineTile,
  line: Line,
): SnapshotKpi {
  const last = line.points.at(-1)
  const base = snapshotKpi(kpi, 'respecto del dato anterior')
  return last
    ? { ...base, value: joinUnit((line.format ?? formatRaw)(last.value), line.unit) }
    : base
}

/** Live quotes carry a time: one row per day is enough for a table. */
function dayKey(date: string): string {
  return date.slice(0, 10)
}

function dateFormatter(
  points: readonly OgSparkPoint[],
  period?: LabelGranularity,
): (date: string) => string {
  const dates = points.map((point) => dayKey(point.date))
  return (date) =>
    period
      ? formatCategoryDate(dayKey(date), period)
      : formatSeriesDate(dayKey(date), dates)
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function figure(svg: string, label: string): SnapshotFigure[] {
  if (!svg) return []
  return [
    {
      label,
      // A function, because `$` in a replacement string is a pattern.
      svg: svg.replace(
        '<svg ',
        () => `<svg role="img" aria-label="${escapeAttribute(label)}" `,
      ),
    },
  ]
}

interface Line {
  label: string
  unit?: string
  points: OgSparkPoint[]
  stroke: string
  format?: (value: number) => string
  status?: (date: string) => string | null
}

function withStatus(label: string, status?: string | null): string {
  return status ? `${label} (${status})` : label
}

function lineFigure(line: Line, period?: LabelGranularity): SnapshotFigure[] {
  const { points, format = formatRaw } = line
  if (points.length < 2) return []
  const date = dateFormatter(points, period)
  const values = points.map((point) => point.value)
  const label = [
    `${withUnit(line.label, line.unit)}, de ${date(points[0]!.date)} a ${date(points.at(-1)!.date)}`,
    `Mínimo ${format(Math.min(...values))}, máximo ${format(Math.max(...values))}, último ${format(values.at(-1)!)}`,
  ].join('. ')
  return figure(sparkPath(points, CHART_W, LINE_H, line.stroke, true), `${label}.`)
}

/** One date column and one column per line, newest first. */
function linesTable(
  caption: string,
  lines: readonly Line[],
  period?: LabelGranularity,
): OgTable {
  const all = lines.flatMap((line) => line.points)
  const date = dateFormatter(lines[0]!.points, period)
  const byLine = lines.map(
    (line) => new Map(line.points.map((point) => [dayKey(point.date), point.value])),
  )
  const days = [...new Set(all.map((point) => dayKey(point.date)))].sort().reverse()
  return {
    caption: `${caption}: últimos ${days.length} datos`,
    columns: [
      period && period !== 'year' ? 'Período' : period === 'year' ? 'Año' : 'Fecha',
      ...lines.map((line) => withUnit(line.label, line.unit)),
    ],
    rows: days.map((day) => [
      withStatus(date(day), lines[0]!.status?.(day)),
      ...lines.map((line, index) => {
        const value = byLine[index]!.get(day)
        return value == null ? '—' : (line.format ?? formatRaw)(value)
      }),
    ]),
  }
}

function lastDateOf(lines: readonly Line[], period?: LabelGranularity): string {
  const last = lines
    .map((line) => line.points.at(-1)!)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1)!
  return withStatus(
    dateFormatter(lines[0]!.points, period)(last.date),
    lines[0]!.status?.(last.date),
  )
}

function barsFigure(
  items: readonly OgBarItem[],
  caption: string,
  accent: string,
): SnapshotFigure[] {
  const shown = items
    .slice(0, 6)
    .map((item) => ({ ...item, label: clipLabel(item.label, BAR_LABEL_CHARS) }))
  const values = items
    .slice(0, 6)
    .map(
      (item) =>
        `${item.name ?? item.label} ${item.detail ?? item.note ?? formatRaw(item.value)}`,
    )
  return figure(
    barsBlock(shown, CHART_W, BAR_ROW_H, accent, BAR_FONT),
    `${caption}: ${values.join('; ')}.`,
  )
}

function itemsTable(
  items: readonly OgBarItem[],
  caption: string,
  valueUnit: string | undefined,
  total: number | undefined,
): OgTable {
  const grouped = items.some((item) => item.group)
  const cut = total != null && total > items.length
  return {
    caption: cut ? `${caption}: primeros ${items.length} de ${total}` : caption,
    columns: ['Nombre', ...(grouped ? ['Grupo'] : []), withUnit('Valor', valueUnit)],
    rows: items.map((item) => [
      item.name ?? item.label,
      ...(grouped ? [item.group ?? '—'] : []),
      item.detail ?? (valueUnit || !item.note ? formatRaw(item.value) : item.note),
    ]),
  }
}

function tileSnapshot(tile: OgTile, accent: string): PageSnapshot {
  if (tile.kind === 'kpi' || tile.kind === 'sparkline') {
    if (tile.kind === 'kpi') {
      const kpis = [snapshotKpi(tile, 'respecto del dato anterior')]
      return { kpis, figures: [], tables: [] }
    }
    const line: Line = {
      label: tile.label,
      unit: tile.pointUnit ?? tile.unit,
      points: tile.points,
      stroke: tile.stroke ?? accent,
    }
    return {
      kpis: [{ ...lineKpi(tile, line), caption: lastDateOf([line]) }],
      figures: lineFigure(line),
      tables: [linesTable(tile.label, [line])],
    }
  }
  if (tile.kind === 'bars') {
    return {
      kpis: [],
      figures: barsFigure(tile.items, tile.label, accent),
      tables: [itemsTable(tile.items, tile.label, tile.unit, undefined)],
    }
  }
  return {
    kpis: [],
    figures: [],
    tables: [
      {
        caption: tile.label,
        columns: ['Nombre', tile.leftName, tile.rightName],
        rows: tile.items.map((item) => [
          item.label,
          formatRaw(item.left),
          formatRaw(item.right),
        ]),
      },
    ],
  }
}

function mapTables(card: Extract<OgCard, { kind: 'map' }>, caption: string): OgTable[] {
  const real = card.regionValue ?? ((value: number) => value)
  const rows = card.regions
    .flatMap(({ id, value }) =>
      value == null || !Number.isFinite(value) ? [] : [{ id, value: real(value) }],
    )
    .sort((a, b) => b.value - a.value)
  return [
    {
      caption: `${caption}, por provincia`,
      columns: ['Provincia', withUnit('Valor', card.valueUnit)],
      rows: rows.map(({ id, value }) => [
        provinceShortName(id, PROVINCE_NAMES.get(id)),
        formatRaw(value),
      ]),
    },
    ...(card.itemsCaption
      ? [itemsTable(card.items, card.itemsCaption, card.valueUnit, undefined)]
      : []),
  ]
}

function cardSnapshot(card: OgCard, title: string, accent: string): PageSnapshot {
  switch (card.kind) {
    case 'text':
      return { kpis: [], figures: [], tables: [] }
    case 'series': {
      const line: Line = {
        label: card.seriesLabel ?? card.kpi.label,
        unit: card.pointUnit ?? card.kpi.unit,
        points: card.points,
        stroke: card.stroke,
        format: card.formatPoint,
        status: card.pointStatus,
      }
      return {
        kpis: [lineKpi(card.kpi, line)],
        figures: lineFigure(line, card.period),
        tables: [linesTable(line.label, [line], card.period)],
        dataDate: lastDateOf([line], card.period),
      }
    }
    case 'multiSeries': {
      const lines = card.series.map((line) => ({
        ...line,
        unit: line.pointUnit ?? line.unit,
      }))
      return {
        kpis: lines.map((line) => lineKpi(line, line)),
        figures: lines.flatMap((line) => lineFigure(line, card.period)),
        tables: [linesTable(title, lines, card.period)],
        dataDate: lastDateOf(lines, card.period),
      }
    }
    case 'ranking': {
      const caption = card.caption ?? title
      return {
        kpis: card.kpi ? [snapshotKpi(card.kpi, '')] : [],
        figures: barsFigure(card.items, caption, accent),
        tables: card.items.length
          ? [itemsTable(card.items, caption, card.valueUnit, card.total)]
          : [],
      }
    }
    case 'map': {
      const caption = card.caption ?? title
      return {
        kpis: card.kpi ? [snapshotKpi(card.kpi, '')] : [],
        figures: [
          ...figure(
            renderArgentinaMapSvg(card.regions, card.palette, MAP_W, MAP_H),
            `Mapa de Argentina por provincia. ${card.regionsCaption ?? caption}.`,
          ),
          ...barsFigure(card.items, card.itemsCaption ?? caption, accent),
        ],
        tables: mapTables(card, card.regionsCaption ?? caption),
      }
    }
    case 'tiles': {
      const tiles = card.tiles.map((tile) => tileSnapshot(tile, accent))
      return {
        kpis: tiles.flatMap((tile) => tile.kpis),
        figures: tiles.flatMap((tile) => tile.figures),
        tables: tiles.flatMap((tile) => tile.tables),
      }
    }
  }
}

/** Text version of a card, or null when it holds no data. */
export function buildSnapshot(
  card: OgCard,
  { title, accent }: { title: string; accent: string },
): PageSnapshot | null {
  const base = cardSnapshot(card, title, accent)
  const snapshot = {
    ...base,
    kpis: [...base.kpis, ...(card.extraKpis ?? []).map((kpi) => snapshotKpi(kpi, ''))],
  }
  const tables = card.table ? [card.table] : snapshot.tables
  if (tables.length === 0 && snapshot.kpis.length === 0) return null
  const abbreviated = [
    ...snapshot.kpis.flatMap(({ value, change }) => [value, change ?? '']),
    ...snapshot.figures.map(({ label }) => label),
  ].some((text) => /\d B\b/.test(text))
  const notes = [card.note, abbreviated && SCALE_NOTE].filter(Boolean)
  return {
    ...snapshot,
    tables,
    dataDate: card.dataDate ?? snapshot.dataDate,
    note: notes.length > 0 ? notes.join(' ') : undefined,
  }
}
