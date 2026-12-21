import type { EChartsType } from 'echarts/core'

/** Below this map width, labels show the unit name only and use 9px type. */
export const MAP_LABEL_NAME_ONLY_MAX_WIDTH = 480

const PROVINCE_MAP_SHORT_NAMES: Record<string, string> = {
  '02': 'CABA',
  '06': 'Bs. As.',
  '86': 'Sgo. del Estero',
  '94': 'T. del Fuego',
}

/** Short province names for on-map labels. Other ids fall back to `nombre`. */
export function provinceMapShortName(id: string, nombre?: string): string {
  return PROVINCE_MAP_SHORT_NAMES[id] ?? nombre ?? id
}

export function isNameOnlyMapWidth(mapWidth: number): boolean {
  if (mapWidth > 0) return mapWidth < MAP_LABEL_NAME_ONLY_MAX_WIDTH
  return (
    typeof window !== 'undefined' && window.innerWidth < MAP_LABEL_NAME_ONLY_MAX_WIDTH
  )
}

export function mapLabelTextStyle(isDark: boolean, compact: boolean) {
  return {
    fontSize: compact ? 9 : 10,
    lineHeight: compact ? 11 : 12,
    fontFamily: 'IBM Plex Sans, sans-serif',
    color: isDark ? '#f8fafc' : '#111827',
    textBorderColor: isDark ? '#0f172a' : '#ffffff',
    textBorderWidth: 2,
  }
}

/** Emphasis/select must reuse the normal label paint so selected units stay readable. */
export function mapLabelStateStyle(isDark: boolean, compact: boolean, show: boolean) {
  return {
    show,
    ...mapLabelTextStyle(isDark, compact),
  }
}

/** Two-line label: short name, then the tooltip-formatted value. Empty if no data. */
export function formatMapUnitLabel(
  name: string,
  raw: number | null | undefined,
  formatter: (value: number) => string,
  nameOnly: boolean,
): string {
  if (raw == null || !Number.isFinite(raw)) return ''
  if (nameOnly) return name
  return `${name}\n${formatter(raw)}`
}

/** Dense-map labels skip nulls and zeros; ranking uses absolute metric value. */
export function isLabelableMapValue(raw: number | null | undefined): raw is number {
  return raw != null && Number.isFinite(raw) && raw !== 0
}

export function denseLabelRank(raw: number): number {
  return Math.abs(raw)
}

/** About 14 labels at default zoom; more appear as the map is zoomed in. */
export function denseMapLabelCap(zoom: number): number {
  const z = Number.isFinite(zoom) && zoom > 0 ? zoom : 1
  return Math.max(12, Math.round(14 * z))
}

export function chartRoamZoom(
  chart: EChartsType,
  finder: { seriesIndex?: number; geoIndex?: number },
): number {
  const option = chart.getOption() as {
    series?: Array<{ zoom?: number | number[] }>
    geo?: Array<{ zoom?: number | number[] }>
  }
  const geoZoom =
    finder.geoIndex != null ? option.geo?.[finder.geoIndex]?.zoom : undefined
  const seriesZoom =
    finder.seriesIndex != null
      ? option.series?.[finder.seriesIndex]?.zoom
      : option.series?.[0]?.zoom
  const zoom = geoZoom ?? seriesZoom ?? 1
  const n = Array.isArray(zoom) ? zoom[0] : zoom
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 1
}

type Coord = number[] | Coord[]

function walkCoords(coords: unknown, visit: (lon: number, lat: number) => void) {
  if (!Array.isArray(coords) || coords.length === 0) return
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1])
    return
  }
  for (const child of coords as Coord[]) walkCoords(child, visit)
}

function ringCentroid(ring: unknown): { lon: number; lat: number; area: number } | null {
  if (!Array.isArray(ring) || ring.length === 0) return null
  let area = 0
  let cx = 0
  let cy = 0
  let count = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    if (!Array.isArray(a) || !Array.isArray(b)) continue
    if (typeof a[0] !== 'number' || typeof a[1] !== 'number') continue
    if (typeof b[0] !== 'number' || typeof b[1] !== 'number') continue
    const cross = a[0] * b[1] - b[0] * a[1]
    area += cross
    cx += (a[0] + b[0]) * cross
    cy += (a[1] + b[1]) * cross
    count += 1
  }
  if (count === 0) return null
  if (Math.abs(area) < 1e-12) {
    let lon = 0
    let lat = 0
    let n = 0
    walkCoords(ring, (x, y) => {
      lon += x
      lat += y
      n += 1
    })
    if (n === 0) return null
    return { lon: lon / n, lat: lat / n, area: 0 }
  }
  return { lon: cx / (3 * area), lat: cy / (3 * area), area: Math.abs(area / 2) }
}

/** Representative point: centroid of the largest outer ring. */
export function featureCentroid(geometry: {
  type?: string
  coordinates?: unknown
} | null | undefined): [number, number] | null {
  if (!geometry?.coordinates) return null
  const polygons: unknown[] =
    geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)
      ? geometry.coordinates
      : [geometry.coordinates]
  let best: { lon: number; lat: number; area: number } | null = null
  for (const polygon of polygons) {
    const ring = Array.isArray(polygon) ? polygon[0] : polygon
    const centroid = ringCentroid(ring)
    if (!centroid) continue
    if (!best || centroid.area > best.area) best = centroid
  }
  return best ? [best.lon, best.lat] : null
}

export interface DenseLabelCandidate {
  id: string
  lon: number
  lat: number
  text: string
  rank: number
}

interface LabelBox {
  left: number
  top: number
  right: number
  bottom: number
}

let measureCtx: CanvasRenderingContext2D | null = null

function measureLabelSize(
  text: string,
  fontSize: number,
  lineHeight: number,
  fontFamily: string,
): { width: number; height: number } {
  const lines = text.split('\n')
  if (typeof document === 'undefined') {
    const width = Math.max(...lines.map((line) => line.length * fontSize * 0.58), 8)
    return { width, height: lines.length * lineHeight }
  }
  if (!measureCtx) {
    const canvas = document.createElement('canvas')
    measureCtx = canvas.getContext('2d')
  }
  if (!measureCtx) {
    const width = Math.max(...lines.map((line) => line.length * fontSize * 0.58), 8)
    return { width, height: lines.length * lineHeight }
  }
  measureCtx.font = `${fontSize}px ${fontFamily}`
  const width = Math.max(...lines.map((line) => measureCtx!.measureText(line).width), 8)
  return { width: width + 8, height: lines.length * lineHeight + 6 }
}

function boxesOverlap(a: LabelBox, b: LabelBox, pad = 4): boolean {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  )
}

function asPixel(point: unknown): [number, number] | null {
  if (
    Array.isArray(point) &&
    typeof point[0] === 'number' &&
    typeof point[1] === 'number' &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1])
  ) {
    return [point[0], point[1]]
  }
  return null
}

function projectPoint(
  chart: EChartsType,
  finder: { seriesIndex?: number; geoIndex?: number },
  lon: number,
  lat: number,
): [number, number] | null {
  const finders: Array<{ seriesIndex?: number; geoIndex?: number }> = [finder]
  if (finder.geoIndex != null) finders.push({ seriesIndex: 0 })
  if (finder.seriesIndex != null) finders.push({ geoIndex: 0 })
  for (const candidate of finders) {
    try {
      const pixel = asPixel(chart.convertToPixel(candidate, [lon, lat]))
      if (pixel) return pixel
    } catch {
      // Try the next finder: map series and geo components use different indexes.
    }
  }
  return null
}

/**
 * Keep the highest-ranked labels whose projected boxes do not collide.
 * Used because map/geo series ignore labelLayout.hideOverlap.
 */
export function visibleDenseLabelIds(
  chart: EChartsType,
  finder: { seriesIndex?: number; geoIndex?: number },
  candidates: DenseLabelCandidate[],
  fontSize: number,
  lineHeight: number,
  fontFamily = 'IBM Plex Sans, sans-serif',
  maxLabels?: number,
): Set<string> {
  const ranked = [...candidates].sort((a, b) => b.rank - a.rank)
  const kept: LabelBox[] = []
  const ids = new Set<string>()
  const cap =
    maxLabels != null && Number.isFinite(maxLabels) && maxLabels > 0
      ? Math.floor(maxLabels)
      : Number.POSITIVE_INFINITY
  for (const candidate of ranked) {
    if (ids.size >= cap) break
    if (!candidate.text) continue
    const pixel = projectPoint(chart, finder, candidate.lon, candidate.lat)
    if (!pixel) continue
    const size = measureLabelSize(candidate.text, fontSize, lineHeight, fontFamily)
    const box: LabelBox = {
      left: pixel[0] - size.width / 2,
      top: pixel[1] - size.height / 2,
      right: pixel[0] + size.width / 2,
      bottom: pixel[1] + size.height / 2,
    }
    if (kept.some((other) => boxesOverlap(box, other))) continue
    kept.push(box)
    ids.add(candidate.id)
  }
  return ids
}

function seriesData(
  chart: EChartsType,
  seriesId: string,
): Array<Record<string, unknown>> | null {
  const option = chart.getOption() as {
    series?: Array<{ id?: string; data?: Array<Record<string, unknown>> }>
  }
  const series = option.series?.find((item) => item.id === seriesId)
  return series?.data ?? null
}

function itemId(item: Record<string, unknown>): string {
  return typeof item.id === 'string' ? item.id : String(item.name ?? '')
}

function itemLabelShow(item: Record<string, unknown>): boolean {
  if (!item.label || typeof item.label !== 'object') return false
  return Boolean((item.label as { show?: boolean }).show)
}

/** True when every series item already matches the desired label visibility. */
export function denseLabelVisibilityMatches(
  chart: EChartsType,
  seriesId: string,
  visibleIds: Set<string>,
  labelsVisible: boolean,
): boolean {
  const data = seriesData(chart, seriesId)
  if (!data) return false
  return data.every((item) => {
    const shouldShow = labelsVisible && visibleIds.has(itemId(item))
    return itemLabelShow(item) === shouldShow
  })
}

export function applyDenseLabelVisibility(
  chart: EChartsType,
  seriesId: string,
  visibleIds: Set<string>,
  labelsVisible: boolean,
): void {
  const data = seriesData(chart, seriesId)
  if (!data) return
  const next = data.map((item) => {
    const id = itemId(item)
    const prev =
      item.label && typeof item.label === 'object'
        ? (item.label as Record<string, unknown>)
        : {}
    return {
      ...item,
      label: {
        ...prev,
        show: labelsVisible && visibleIds.has(id),
      },
    }
  })
  chart.setOption({ series: [{ id: seriesId, data: next }] })
}
