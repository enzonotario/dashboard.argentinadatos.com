import { formatDate, formatNumber } from '@/lib/format'
import { NO_DATA, type CsvRow } from '@/features/gobierno/lib/elecciones'
import { partyColorKey, partyColors } from '@/features/gobierno/lib/elecciones-colores'
import type { Encuesta, EncuestaPregunta, EncuestaResultado } from '@/types/elecciones'

/** Series with fewer polls start hidden in the chart. */
export const MIN_POLLS_VISIBLE = 3

export const PREGUNTA_LABELS: Record<EncuestaPregunta, string> = {
  candidato: 'Por candidato',
  espacio: 'Por espacio',
}

export function formatPollPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return `${formatNumber(value, { minimumFractionDigits: 0, maximumFractionDigits: 1 })} %`
}

/** Bare percentage for table cells whose unit is stated elsewhere. */
export function formatPollCell(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return formatNumber(value, { minimumFractionDigits: 0, maximumFractionDigits: 1 })
}

const SHORT_NAMES: Record<string, string> = {
  'cristina-fernandez-de-kirchner': 'C. Fernández de Kirchner',
  'la-libertad-avanza': 'La Libertad Avanza',
  'frente-de-izquierda-y-de-trabajadores-unidad': 'Frente de Izquierda',
}

/** Compact column header for a poll series. */
export function shortSeriesName(
  series: Pick<PollSeries, 'id' | 'nombre'>,
  pregunta: EncuestaPregunta,
): string {
  const known = SHORT_NAMES[series.id]
  if (known) return known
  if (pregunta === 'espacio') return series.nombre
  const parts = series.nombre.split(' ')
  return parts.length > 1 ? parts.slice(1).join(' ') : series.nombre
}

export function formatPollSample(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return formatNumber(value, { maximumFractionDigits: 0 })
}

/** Fieldwork dates, always with the day: "02/12 – 11/12/2026". */
export function formatPollDates(poll: Pick<Encuesta, 'desde' | 'hasta'>): string {
  const end = formatDate(poll.hasta, 'dd/MM/yyyy')
  if (!poll.desde || poll.desde === poll.hasta) return end
  const sameYear = poll.desde.slice(0, 4) === poll.hasta.slice(0, 4)
  return `${formatDate(poll.desde, sameYear ? 'dd/MM' : 'dd/MM/yyyy')} – ${end}`
}

/** Scenarios of one poll share pollster, fieldwork and publication. */
export function pollGroupKey(poll: Encuesta): string {
  return [poll.pregunta, poll.encuestadora, poll.desde, poll.hasta, poll.url ?? ''].join(
    '|',
  )
}

export interface PollRow {
  poll: Encuesta
  group: string
  /** Number of scenarios published for the same poll. */
  scenarios: number
  results: Map<string, EncuestaResultado>
}

/** Polls of one question, newest first, with scenarios of a poll kept together. */
export function pollRows(
  polls: readonly Encuesta[],
  pregunta: EncuestaPregunta,
): PollRow[] {
  const selected = polls.filter((poll) => poll.pregunta === pregunta)
  const counts = new Map<string, number>()
  for (const poll of selected) {
    const key = pollGroupKey(poll)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return selected
    .map((poll) => {
      const group = pollGroupKey(poll)
      return {
        poll,
        group,
        scenarios: counts.get(group) ?? 1,
        results: new Map(poll.resultados.map((r) => [r.id, r])),
      }
    })
    .sort(
      (a, b) =>
        b.poll.hasta.localeCompare(a.poll.hasta) ||
        b.poll.desde.localeCompare(a.poll.desde) ||
        a.group.localeCompare(b.group) ||
        a.poll.escenario - b.poll.escenario,
    )
}

export function scenarioLabel(row: PollRow): string | null {
  return row.scenarios > 1 ? `Escenario ${row.poll.escenario} de ${row.scenarios}` : null
}

export function pollsters(rows: readonly PollRow[]): string[] {
  return [...new Set(rows.map((row) => row.poll.encuestadora))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
}

export function distinctPolls(rows: readonly PollRow[]): number {
  return new Set(rows.map((row) => row.group)).size
}

/* ------------------------------------------------------------------ series */

/** Poll space names mapped to the party names known by the color module. */
const SPACE_ALIASES: Record<string, string> = {
  PERONISMO: 'UNION POR LA PATRIA',
  'PROVINCIAS UNIDAS': 'UNION POR CORDOBA',
}

function spaceKey(result: Pick<EncuestaResultado, 'nombre' | 'espacio'>): string {
  return partyColorKey(result.espacio || result.nombre)
}

function colorName(key: string): string {
  return SPACE_ALIASES[key] ?? key
}

/** One base color per political space, shared by both question types. */
export function spaceColors(polls: readonly Encuesta[]): (key: string) => string {
  const counts = new Map<string, number>()
  for (const poll of polls) {
    for (const result of poll.resultados) {
      const key = spaceKey(result)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const parties = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key]) => ({ nombre: colorName(key), color: null }))
  const colorOf = partyColors(parties)
  return (key) => colorOf({ nombre: colorName(key), color: null })
}

export type PollSymbol =
  'circle' | 'triangle' | 'rect' | 'diamond' | 'roundRect' | 'pin' | 'arrow'

const SYMBOLS: PollSymbol[] = [
  'circle',
  'triangle',
  'rect',
  'diamond',
  'pin',
  'arrow',
  'roundRect',
]

/** Lightness and hue shifts for further members of the same space. */
const SHADES: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [-0.16, -12],
  [0.14, 12],
  [-0.08, 28],
  [0.08, -28],
  [-0.24, 0],
]

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, s, l]
}

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

function shade(base: string, index: number): string {
  if (index === 0) return base
  const [dl, dh] = SHADES[index % SHADES.length]!
  const [h, s, l] = hexToHsl(base)
  const lightness = Math.min(0.72, Math.max(0.28, l + dl))
  return hslToHex((h + dh + 360) % 360, s, lightness)
}

export interface PollSeries {
  id: string
  nombre: string
  espacio: string | null
  /** Number of polls that asked about this option. */
  count: number
  color: string
  symbol: PollSymbol
  inhabilitado: boolean
}

/**
 * One series per candidate or space, most frequently asked first. Members of
 * the same space keep its hue and differ by shade and symbol.
 */
export function pollSeries(
  rows: readonly PollRow[],
  colorOfSpace: (key: string) => string,
): PollSeries[] {
  const byId = new Map<
    string,
    {
      result: EncuestaResultado
      groups: Set<string>
      peak: number
      inhabilitado: boolean
    }
  >()
  for (const row of rows) {
    for (const result of row.poll.resultados) {
      const entry = byId.get(result.id) ?? {
        result,
        groups: new Set<string>(),
        peak: 0,
        inhabilitado: false,
      }
      entry.groups.add(row.group)
      entry.peak = Math.max(entry.peak, result.porcentaje)
      entry.inhabilitado ||= Boolean(result.inhabilitado)
      byId.set(result.id, entry)
    }
  }
  const ordered = [...byId.values()].sort(
    (a, b) =>
      b.groups.size - a.groups.size ||
      b.peak - a.peak ||
      a.result.nombre.localeCompare(b.result.nombre, 'es'),
  )
  const members = new Map<string, number>()
  const spaceIndex = new Map<string, number>()
  return ordered.map(({ result, groups, inhabilitado }) => {
    const key = spaceKey(result)
    const member = members.get(key) ?? 0
    members.set(key, member + 1)
    if (!spaceIndex.has(key)) spaceIndex.set(key, spaceIndex.size)
    const symbol = SYMBOLS[(spaceIndex.get(key)! + member) % SYMBOLS.length]!
    return {
      id: result.id,
      nombre: result.nombre,
      espacio: result.espacio,
      count: groups.size,
      color: shade(colorOfSpace(key), member),
      symbol,
      inhabilitado,
    }
  })
}

export function otrosDetalleText(poll: Encuesta): string {
  return poll.otrosDetalle
    .map(
      (o) =>
        `${o.nombre}${o.espacio && o.espacio !== o.nombre ? ` (${o.espacio})` : ''}: ${formatPollPct(o.porcentaje)}`,
    )
    .join('; ')
}

/** One CSV row per poll or scenario; options that were not asked stay empty. */
export function pollsCsvRows(
  eleccionId: string,
  rows: readonly PollRow[],
  series: readonly PollSeries[],
): CsvRow[] {
  return rows.map(({ poll, results }) => {
    const row: CsvRow = {
      eleccion: eleccionId,
      id: poll.id,
      pregunta: poll.pregunta,
      escenario: poll.escenario,
      desde: poll.desde,
      hasta: poll.hasta,
      encuestadora: poll.encuestadora,
      muestra: poll.muestra,
      modalidad: poll.modalidad,
    }
    for (const s of series) row[s.id] = results.get(s.id)?.porcentaje ?? null
    row.otros = poll.otros
    row.blancoOIndeciso = poll.blancoOIndeciso
    row.otrosDetalle = otrosDetalleText(poll) || null
    row.inhabilitados =
      poll.resultados
        .filter((r) => r.inhabilitado)
        .map((r) => r.id)
        .join(' ') || null
    row.url = poll.url
    return row
  })
}
