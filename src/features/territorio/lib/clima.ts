import { formatDate, formatNumber } from '@/lib/format'
import type {
  ClimaEstadoRow,
  ClimaEstacion,
  ClimaPronosticoEstacion,
  ClimaPronosticoPunto,
  ClimaTemperaturaDia,
  ClimaTemperaturaEstacion,
} from '@/types/clima'

export const CLIMA_FOOTNOTE = 'Fuente: ArgentinaDatos, con datos de SMN.'
export const CLIMA_DEFAULT_STATION = 'aeroparque'
export const CLIMA_MAINLAND_MIN_LAT = -60

export const CLIMA_MAP_METRICS = [
  'temperatura',
  'sensacionTermica',
  'humedad',
  'viento',
] as const
export type ClimaMapMetric = (typeof CLIMA_MAP_METRICS)[number]

export const CLIMA_MAP_METRIC_LABEL: Record<ClimaMapMetric, string> = {
  temperatura: 'Temperatura',
  sensacionTermica: 'Sensación térmica',
  humedad: 'Humedad',
  viento: 'Viento',
}

export interface ClimaStationOption {
  slug: string
  label: string
  provincia: string | null
}

export interface ClimaKpiStation {
  slug: string
  estacion: string
  provincia: string | null
  value: number
}

export interface ClimaForecastDay {
  fecha: string
  minima: number | null
  maxima: number | null
  precipitacion: number
}

export interface ClimaYearRecords {
  hottest: { fecha: string; value: number } | null
  coldest: { fecha: string; value: number } | null
  promedioMaxima: number | null
  promedioMinima: number | null
  dias: number
}

export interface ClimaWeekRankRow {
  slug: string
  estacion: string
  provincia: string | null
  value: number
  fecha: string
}

export function finiteNumber(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null
  return value
}

export function displayOrDash(value: string | null | undefined): string {
  const text = value?.trim()
  return text ? text : '—'
}

export function formatTemp(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1 })} °C`
}

export function formatTempShort(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return formatNumber(n, { maximumFractionDigits: 1 })
}

export function formatHumidity(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 0 })} %`
}

export function formatPressure(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1, useGrouping: false })} hPa`
}

export function formatWindSpeed(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 0 })} km/h`
}

export function formatPrecip(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1 })} mm`
}

export function formatWind(
  direction: string | null | undefined,
  speed: number | null | undefined,
): string {
  const dir = direction?.trim()
  const spd = finiteNumber(speed)
  if (!dir && spd == null) return '—'
  if (dir === 'Calma' || spd === 0) return dir ? `${dir}` : 'Calma'
  if (dir && spd != null) return `${dir} ${formatWindSpeed(spd)}`
  if (spd != null) return formatWindSpeed(spd)
  return dir ?? '—'
}

const WIND_DIRECTION_ABBR: Record<string, string> = {
  Norte: 'N',
  Noreste: 'NE',
  Este: 'E',
  Sudeste: 'SE',
  Sur: 'S',
  Sudoeste: 'SO',
  Oeste: 'O',
  Noroeste: 'NO',
  Calma: 'Calma',
  'Direcciones Variables': 'Var',
}

export const CLIMA_OBSERVATION_SORT_OPTIONS = [
  { id: 'estacion', label: 'Estación' },
  { id: 'temperatura', label: 'Temperatura' },
  { id: 'sensacionTermica', label: 'Sensación térmica' },
  { id: 'humedad', label: 'Humedad' },
  { id: 'viento', label: 'Viento' },
] as const

export type ClimaObservationSortId =
  (typeof CLIMA_OBSERVATION_SORT_OPTIONS)[number]['id']

const CLIMA_OBSERVATION_SORT_FALLBACK_LABEL: Record<string, string> = {
  provincia: 'Provincia',
  estadoCielo: 'Cielo',
  presion: 'Presión',
}

export function climaObservationSortLabel(id: string): string {
  const known = CLIMA_OBSERVATION_SORT_OPTIONS.find((option) => option.id === id)
  return known?.label ?? CLIMA_OBSERVATION_SORT_FALLBACK_LABEL[id] ?? id
}

export function abbreviateWindDirection(
  direction: string | null | undefined,
): string | null {
  const dir = direction?.trim()
  if (!dir) return null
  return WIND_DIRECTION_ABBR[dir] ?? dir
}

/** Compact wind text for the mobile observation list; omits missing parts. */
export function formatObservationMobileWind(
  direction: string | null | undefined,
  speed: number | null | undefined,
): string | null {
  const dir = abbreviateWindDirection(direction)
  const spd = finiteNumber(speed)
  if (!dir && spd == null) return null
  if (dir === 'Calma' || spd === 0) return 'Calma'
  if (dir && spd != null) {
    return `${dir} ${formatNumber(spd, { maximumFractionDigits: 0 })} km/h`
  }
  if (spd != null) return `${formatNumber(spd, { maximumFractionDigits: 0 })} km/h`
  return dir
}

/** Line 2 of a mobile observation row: provincia · cielo, omitting blanks. */
export function formatObservationMobilePlace(row: {
  provincia: string | null
  estadoCielo: string | null
}): string | null {
  const parts = [row.provincia?.trim(), row.estadoCielo?.trim()].filter(
    (part): part is string => Boolean(part),
  )
  return parts.length > 0 ? parts.join(' · ') : null
}

/** Line 3 of a mobile observation row; omits missing metrics instead of dashes. */
export function formatObservationMobileMetrics(row: {
  sensacionTermica: number | null
  humedad: number | null
  vientoDireccion: string | null
  vientoVelocidad: number | null
  presion: number | null
}): string | null {
  const parts: string[] = []
  const feelsLike = finiteNumber(row.sensacionTermica)
  if (feelsLike != null) {
    parts.push(`ST ${formatNumber(feelsLike, { maximumFractionDigits: 1 })}°`)
  }
  const humidity = finiteNumber(row.humedad)
  if (humidity != null) {
    parts.push(`Hum ${formatNumber(humidity, { maximumFractionDigits: 0 })} %`)
  }
  const wind = formatObservationMobileWind(row.vientoDireccion, row.vientoVelocidad)
  if (wind) parts.push(`Viento ${wind}`)
  const pressure = finiteNumber(row.presion)
  if (pressure != null) {
    parts.push(
      `${formatNumber(pressure, { maximumFractionDigits: 1, useGrouping: false })} hPa`,
    )
  }
  return parts.length > 0 ? parts.join(' · ') : null
}

export function formatDegreesWind(
  degrees: number | null | undefined,
  speed: number | null | undefined,
): string {
  const spd = finiteNumber(speed)
  const deg = finiteNumber(degrees)
  if (deg == null && spd == null) return '—'
  if (spd === 0) return 'Calma'
  const compass = deg == null ? null : compassFromDegrees(deg)
  if (compass && spd != null) return `${compass} ${formatWindSpeed(spd)}`
  if (spd != null) return formatWindSpeed(spd)
  return compass ?? '—'
}

const COMPASS = [
  'Norte',
  'Noreste',
  'Este',
  'Sudeste',
  'Sur',
  'Sudoeste',
  'Oeste',
  'Noroeste',
] as const

export function compassFromDegrees(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360
  const index = Math.round(normalized / 45) % 8
  return COMPASS[index] ?? 'Norte'
}

export function formatObservationStamp(
  fecha: string | null | undefined,
  hora: string | null | undefined,
): string {
  if (!fecha) return '—'
  const day = formatDate(fecha, 'dd/MM')
  const time = hora?.trim()
  return time ? `${day} ${time}` : day
}

export function formatMapMetric(metric: ClimaMapMetric, value: number): string {
  if (metric === 'humedad') return formatHumidity(value)
  if (metric === 'viento') return formatWindSpeed(value)
  return formatTemp(value)
}

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function isAntarcticStation(row: {
  provincia?: string | null
  lat?: number | null
}): boolean {
  if ((row.provincia ?? '').toLowerCase().includes('antárt')) return true
  if ((row.provincia ?? '').toLowerCase().includes('antart')) return true
  const lat = finiteNumber(row.lat)
  return lat != null && lat < CLIMA_MAINLAND_MIN_LAT
}

export function hasMapCoords(row: {
  lat: number | null
  lon: number | null
}): row is { lat: number; lon: number } {
  return (
    finiteNumber(row.lat) != null &&
    finiteNumber(row.lon) != null &&
    (row.lat as number) >= CLIMA_MAINLAND_MIN_LAT
  )
}

export function stationDisplayName(
  slug: string,
  names: {
    estado?: readonly ClimaEstadoRow[]
    estaciones?: readonly ClimaEstacion[]
    pronostico?: readonly ClimaPronosticoEstacion[]
    temperaturas?: readonly ClimaTemperaturaEstacion[]
  },
): string {
  const fromEstado = names.estado?.find((row) => row.slug === slug)?.estacion
  if (fromEstado) return fromEstado
  const fromCatalog = names.estaciones?.find((row) => row.slug === slug)?.estacion
  if (fromCatalog) return fromCatalog
  const fromTemps = names.temperaturas?.find((row) => row.slug === slug)?.estacion
  if (fromTemps) return fromTemps
  const fromForecast = names.pronostico?.find((row) => row.slug === slug)?.estacion
  if (fromForecast) return fromForecast
  return slug
}

export function forecastStationOptions(
  pronostico: readonly ClimaPronosticoEstacion[],
  estado: readonly ClimaEstadoRow[],
  estaciones: readonly ClimaEstacion[],
): ClimaStationOption[] {
  return pronostico
    .filter((row) => row.slug)
    .map((row) => ({
      slug: row.slug,
      label: stationDisplayName(row.slug, { estado, estaciones, pronostico }),
      provincia: row.provincia,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

export function defaultForecastSlug(options: readonly ClimaStationOption[]): string {
  if (options.some((option) => option.slug === CLIMA_DEFAULT_STATION)) {
    return CLIMA_DEFAULT_STATION
  }
  const buenosAires = options.find(
    (option) =>
      (option.provincia ?? '').includes('Ciudad Autónoma') ||
      option.label.toLowerCase().includes('aeroparque') ||
      option.label.toLowerCase().includes('buenos aires'),
  )
  return buenosAires?.slug ?? options[0]?.slug ?? CLIMA_DEFAULT_STATION
}

export function median(values: readonly number[]): number | null {
  const sorted = values
    .filter((value) => Number.isFinite(value))
    .slice()
    .sort((a, b) => a - b)
  if (sorted.length === 0) return null
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]!
  return (sorted[mid - 1]! + sorted[mid]!) / 2
}

export function hottestStation(rows: readonly ClimaEstadoRow[]): ClimaKpiStation | null {
  return extremeStation(rows, 'temperatura', 'max')
}

export function coldestStation(rows: readonly ClimaEstadoRow[]): ClimaKpiStation | null {
  return extremeStation(rows, 'temperatura', 'min')
}

export function windiestStation(rows: readonly ClimaEstadoRow[]): ClimaKpiStation | null {
  return extremeStation(rows, 'vientoVelocidad', 'max')
}

function extremeStation(
  rows: readonly ClimaEstadoRow[],
  key: 'temperatura' | 'vientoVelocidad',
  mode: 'min' | 'max',
): ClimaKpiStation | null {
  let best: ClimaKpiStation | null = null
  for (const row of rows) {
    if (isAntarcticStation(row)) continue
    const value = finiteNumber(row[key])
    if (value == null) continue
    if (best == null || (mode === 'max' ? value > best.value : value < best.value)) {
      best = {
        slug: row.slug,
        estacion: row.estacion || row.slug,
        provincia: row.provincia,
        value,
      }
    }
  }
  return best
}

export function nationalMedianTemp(rows: readonly ClimaEstadoRow[]): number | null {
  return median(
    rows
      .filter((row) => !isAntarcticStation(row))
      .map((row) => finiteNumber(row.temperatura))
      .filter((value): value is number => value != null),
  )
}

export function mapMetricValue(
  row: ClimaEstadoRow,
  metric: ClimaMapMetric,
): number | null {
  if (metric === 'temperatura') return finiteNumber(row.temperatura)
  if (metric === 'sensacionTermica') return finiteNumber(row.sensacionTermica)
  if (metric === 'humedad') return finiteNumber(row.humedad)
  return finiteNumber(row.vientoVelocidad)
}

export function observationTooltipLines(row: ClimaEstadoRow): string[] {
  const lines = [
    row.provincia ? row.provincia : 'Sin provincia',
    `Cielo: ${displayOrDash(row.estadoCielo)}`,
    `Temperatura: ${formatTemp(row.temperatura)}`,
    `Sensación: ${formatTemp(row.sensacionTermica)}`,
    `Humedad: ${formatHumidity(row.humedad)}`,
    `Viento: ${formatWind(row.vientoDireccion, row.vientoVelocidad)}`,
    `Presión: ${formatPressure(row.presion)}`,
  ]
  if (finiteNumber(row.visibilidadKm) != null) {
    lines.push(
      `Visibilidad: ${formatNumber(row.visibilidadKm as number, { maximumFractionDigits: 0 })} km`,
    )
  }
  if (row.fecha || row.hora) {
    lines.push(`Observación: ${formatObservationStamp(row.fecha, row.hora)}`)
  }
  return lines
}

export function filterObservations(
  rows: readonly ClimaEstadoRow[],
  query: string,
): ClimaEstadoRow[] {
  const needle = normalizeSearch(query)
  if (!needle) return [...rows]
  return rows.filter((row) => {
    const haystack = normalizeSearch(
      [row.estacion, row.provincia ?? '', row.estadoCielo ?? '', row.slug].join(' '),
    )
    return haystack.includes(needle)
  })
}

function compareBasic(a: unknown, b: unknown): number {
  return a === b ? 0 : (a as number) > (b as number) ? 1 : -1
}

function observationSortValue(
  row: ClimaEstadoRow,
  id: string,
): string | number | null {
  if (id === 'viento') return finiteNumber(row.vientoVelocidad) ?? -1
  if (id === 'estacion') return row.estacion
  if (id === 'provincia') return row.provincia
  if (id === 'estadoCielo') return row.estadoCielo
  if (id === 'temperatura') return row.temperatura
  if (id === 'sensacionTermica') return row.sensacionTermica
  if (id === 'humedad') return row.humedad
  if (id === 'presion') return row.presion
  return null
}

/** Same accessors and compare order as the desktop observations table. */
export function sortObservations(
  rows: readonly ClimaEstadoRow[],
  sorting: { id: string; desc: boolean } | undefined,
): ClimaEstadoRow[] {
  if (!sorting) return [...rows]
  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const a = observationSortValue(left.row, sorting.id)
      const b = observationSortValue(right.row, sorting.id)
      const cmp =
        typeof a === 'string' || typeof b === 'string'
          ? compareBasic(
              String(a ?? '').toLowerCase(),
              String(b ?? '').toLowerCase(),
            )
          : compareBasic(a, b)
      if (cmp !== 0) return sorting.desc ? -cmp : cmp
      return left.index - right.index
    })
    .map((item) => item.row)
}

export function filterStationOptions(
  options: readonly ClimaStationOption[],
  query: string,
): ClimaStationOption[] {
  const needle = normalizeSearch(query)
  if (!needle) return [...options]
  return options.filter((option) =>
    normalizeSearch(`${option.label} ${option.provincia ?? ''} ${option.slug}`).includes(
      needle,
    ),
  )
}

export function forecastStamp(point: ClimaPronosticoPunto): string {
  return `${point.fecha} ${point.hora}`.trim()
}

export function forecastDailySummaries(
  points: readonly ClimaPronosticoPunto[],
): ClimaForecastDay[] {
  const byDay = new Map<string, ClimaPronosticoPunto[]>()
  for (const point of points) {
    if (!point.fecha) continue
    const list = byDay.get(point.fecha) ?? []
    list.push(point)
    byDay.set(point.fecha, list)
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, dayPoints]) => {
      const temps = dayPoints
        .map((point) => finiteNumber(point.temperatura))
        .filter((value): value is number => value != null)
      const precipitacion = dayPoints.reduce((sum, point) => {
        const value = finiteNumber(point.precipitacion)
        return value == null ? sum : sum + value
      }, 0)
      return {
        fecha,
        minima: temps.length ? Math.min(...temps) : null,
        maxima: temps.length ? Math.max(...temps) : null,
        precipitacion,
      }
    })
}

export function yearRecords(serie: readonly ClimaTemperaturaDia[]): ClimaYearRecords {
  let hottest: ClimaYearRecords['hottest'] = null
  let coldest: ClimaYearRecords['coldest'] = null
  const maxes: number[] = []
  const mins: number[] = []
  for (const day of serie) {
    const max = finiteNumber(day.temperaturaMaxima)
    const min = finiteNumber(day.temperaturaMinima)
    if (max != null) {
      maxes.push(max)
      if (!hottest || max > hottest.value) hottest = { fecha: day.fecha, value: max }
    }
    if (min != null) {
      mins.push(min)
      if (!coldest || min < coldest.value) coldest = { fecha: day.fecha, value: min }
    }
  }
  const avg = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  return {
    hottest,
    coldest,
    promedioMaxima: avg(maxes),
    promedioMinima: avg(mins),
    dias: serie.length,
  }
}

function lastDays(
  serie: readonly ClimaTemperaturaDia[],
  days: number,
): ClimaTemperaturaDia[] {
  if (serie.length <= days) return [...serie]
  return serie.slice(-days)
}

export function weekMaxRanking(
  stations: readonly ClimaTemperaturaEstacion[],
  limit = 8,
): ClimaWeekRankRow[] {
  const rows: ClimaWeekRankRow[] = []
  for (const station of stations) {
    let best: ClimaWeekRankRow | null = null
    for (const day of lastDays(station.serie, 7)) {
      const value = finiteNumber(day.temperaturaMaxima)
      if (value == null) continue
      if (!best || value > best.value) {
        best = {
          slug: station.slug,
          estacion: station.estacion || station.slug,
          provincia: station.provincia,
          value,
          fecha: day.fecha,
        }
      }
    }
    if (best) rows.push(best)
  }
  return rows.sort((a, b) => b.value - a.value).slice(0, limit)
}

export function weekMinRanking(
  stations: readonly ClimaTemperaturaEstacion[],
  limit = 8,
): ClimaWeekRankRow[] {
  const rows: ClimaWeekRankRow[] = []
  for (const station of stations) {
    let best: ClimaWeekRankRow | null = null
    for (const day of lastDays(station.serie, 7)) {
      const value = finiteNumber(day.temperaturaMinima)
      if (value == null) continue
      if (!best || value < best.value) {
        best = {
          slug: station.slug,
          estacion: station.estacion || station.slug,
          provincia: station.provincia,
          value,
          fecha: day.fecha,
        }
      }
    }
    if (best) rows.push(best)
  }
  return rows.sort((a, b) => a.value - b.value).slice(0, limit)
}

export function formatDayLabel(fecha: string): string {
  return formatDate(fecha, 'EEE dd/MM')
}
