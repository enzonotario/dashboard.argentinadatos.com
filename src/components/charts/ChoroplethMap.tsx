import { MapChromeControls } from '@/components/charts/MapChromeControls'
import { useDenseMapLabelCull } from '@/components/charts/useDenseMapLabelCull'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import {
  choroplethFillColor,
  colorAtRamp,
  denseLabelRank,
  featureCentroid,
  formatMapUnitLabel,
  isLabelableMapValue,
  isNameOnlyMapWidth,
  mapLabelPaintForBackground,
  mapLabelPaintForFill,
  mapLabelStateStyle,
  mapLabelTextStyle,
  provinceLabelOverBackground,
  provinceMapShortName,
  type DenseLabelCandidate,
  type MapLabelPaint,
} from '@/lib/map-labels'
import {
  boundingCoordsFromFeatures,
  colorDomain,
  withoutPolarFeatures,
  choroplethPaletteColors,
  piecesFromBreaks,
  quantileBreaks,
  robustColorScale,
  scaleValue,
  unscaleValue,
  type ChoroplethPalette,
  type ChoroplethScale,
} from '@/lib/choropleth'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useGeoMap } from '@/hooks/territorio/useGeo'
import type { GeoFeatureCollection, GeoFeatureProperties } from '@/types/geo'

export type ChoroplethLevel = 'provincias' | 'departamentos'
export type ChoroplethLegend = 'continuous' | 'piecewise'
export type { ChoroplethPalette }

/** Overlay point in WGS84. `value` scales the symbol; `meta` is extra tooltip text. */
export interface ChoroplethPoint {
  id: string
  name: string
  lon: number
  lat: number
  value?: number
  meta?: string
}

export interface ChoroplethTooltipContext {
  id: string
  properties: GeoFeatureProperties
  value: number | null
}

export interface ChoroplethMapProps {
  level: ChoroplethLevel
  values: Record<string, number | null>
  valueFormatter?: (value: number) => string
  /** Sequential color interpolation. Quantile/log help skewed count data. */
  scale?: ChoroplethScale
  legend?: ChoroplethLegend
  /** Extra tooltip lines under the formatted value. */
  tooltipExtra?: (ctx: ChoroplethTooltipContext) => string[]
  noDataColor?: string
  selectedId?: string | null
  /** Highlight several features at once (e.g. every department of an aglomerado). */
  selectedIds?: readonly string[] | null
  onSelect?: (id: string) => void
  className?: string
  /** Pixel height, or `'fill'` to stretch with the parent (min 420px). */
  height?: number | 'fill'
  /**
   * Named color ramp from low to high. Defaults to `blues`.
   * `greenToRed` (low = better) and `redToGreen` (high = better) share a
   * muted green–yellow–red scale. `deficitSurplus` diverges around zero.
   */
  palette?: ChoroplethPalette
  /** Explicit ramp from low to high. Overrides `palette` when it has ≥ 2 colors. */
  colors?: string[]
  /**
   * Optional map bounds as `[[west, north], [east, south]]`.
   * Defaults to the feature extent, ignoring latitudes south of -60.
   */
  boundingCoords?: [[number, number], [number, number]]
  /**
   * Initial visibility of on-map labels. Default true.
   * The shared chrome checkbox "Ocultar etiquetas" toggles this per instance.
   */
  showLabels?: boolean
  /** Short names keyed by feature id. Falls back to GeoJSON `nombre`. */
  labelNames?: Record<string, string>
  /** Continuous legend end labels. Defaults depend on the palette. */
  legendEnds?: [string, string]
  /** Force the color domain to be symmetric around zero. */
  centerZero?: boolean
  /**
   * Compress magnitude with a robust cap and square-root scale.
   * Opt-in: other maps keep the existing linear / quantile / log coloring.
   */
  robustScale?: boolean
  /**
   * Optional scatter overlay in WGS84. Unused (`undefined` / `[]`) keeps the
   * current map series only — no visual change.
   */
  points?: ChoroplethPoint[]
  /** Scatter series / legend name. */
  pointsLabel?: string
  /** Point fill. Defaults to `--chart-5` (accent that reads in light and dark). */
  pointColor?: string
  /** Uniform scatter size in pixels. When set, `value` is tooltip-only. */
  pointSize?: number
  onPointClick?: (id: string) => void
  /** Format overlay point values in the tooltip. Defaults to `valueFormatter`. */
  pointsValueFormatter?: (value: number) => string
  /**
   * Reverse the sequential ramp so low values take the darkest color.
   * Ignored for diverging palettes.
   */
  invertScale?: boolean
  /**
   * Explicit fill per feature id for categorical maps. When set, the
   * sequential visualMap and legend are dropped; the caller renders its own.
   */
  fillColors?: Record<string, string>
  /** Per-feature value text for labels and tooltips. Overrides `valueFormatter`. */
  unitValueText?: (id: string, value: number) => string
  /** Restrict a department map to the features of one province. */
  provinceId?: string
}

/** Nudge two-line labels off small province polygons so they do not cover neighbors. */
const PROVINCE_LABEL_OFFSET: Record<string, [number, number]> = {
  '02': [48, 6], // CABA → Río de la Plata
  '06': [2, 18], // Buenos Aires, south of CABA
  '10': [-38, -6], // Catamarca, west
  '14': [8, 4], // Córdoba
  '18': [34, 8], // Corrientes, east
  '22': [30, -10], // Chaco, north-east
  '30': [40, 8], // Entre Ríos, east
  '34': [20, -12], // Formosa
  '38': [-4, -18], // Jujuy, north
  '46': [-18, -8], // La Rioja, north-west
  '50': [-12, 16], // Mendoza, south
  '54': [32, 2], // Misiones, east
  '66': [-34, 0], // Salta, west
  '70': [-44, 14], // San Juan, west-south
  '74': [22, 10], // San Luis, east
  '82': [28, 10], // Santa Fe, east of Córdoba
  '86': [18, -4], // Santiago del Estero
  '90': [8, -20], // Tucumán, north
  '94': [-100, 38], // Tierra del Fuego, onto Isla Grande (centroid includes Malvinas)
}

function scaledLabelOffset(
  offset: [number, number] | undefined,
  mapWidth: number,
): [number, number] | undefined {
  if (!offset) return undefined
  const scale = mapWidth > 0 ? Math.max(0.85, Math.min(1, mapWidth / 720)) : 1
  return [Math.round(offset[0] * scale), Math.round(offset[1] * scale)]
}

const registeredMaps = new Set<string>()

function mapKey(level: ChoroplethLevel, provinceId?: string): string {
  return provinceId
    ? `ad-geo-${level}-mainland-${provinceId}`
    : `ad-geo-${level}-mainland`
}

/** Bounds with proportional padding, so small provinces such as CABA fill the map. */
function tightBounds(
  features: GeoFeatureCollection['features'],
): [[number, number], [number, number]] | undefined {
  let west = Infinity
  let east = -Infinity
  let south = Infinity
  let north = -Infinity
  const walk = (coords: unknown): void => {
    if (!Array.isArray(coords)) return
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      west = Math.min(west, coords[0])
      east = Math.max(east, coords[0])
      south = Math.min(south, coords[1])
      north = Math.max(north, coords[1])
      return
    }
    for (const child of coords) walk(child)
  }
  for (const feature of features) walk(feature.geometry.coordinates)
  if (!Number.isFinite(west)) return undefined
  const padLon = (east - west) * 0.04
  const padLat = (north - south) * 0.04
  return [
    [west - padLon, north + padLat],
    [east + padLon, south - padLat],
  ]
}

function defaultFormatter(value: number): string {
  return value.toLocaleString('es-AR')
}

/** Below this map width the visualMap sits under the chart so it cannot cover Patagonia. */
const COMPACT_LEGEND_MAX_WIDTH = 640

type CompactLegendModel =
  | {
      kind: 'piecewise'
      muted: string
      pieces: Array<{ color: string; label: string }>
    }
  | {
      kind: 'continuous'
      muted: string
      colors: string[]
      minLabel: string
      maxLabel: string
    }

function ChoroplethCompactLegend({ model }: { model: CompactLegendModel }) {
  if (model.kind === 'piecewise') {
    return (
      <div
        className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-2 py-1.5"
        role="img"
        aria-label="Leyenda del mapa"
      >
        {model.pieces.map((piece) => (
          <span
            key={`${piece.label}-${piece.color}`}
            className="inline-flex max-w-full items-center gap-1 font-mono text-[9px] leading-none"
            style={{ color: model.muted }}
            title={piece.label}
          >
            <span
              className="size-2.5 shrink-0 rounded-[1px]"
              style={{ backgroundColor: piece.color }}
            />
            <span className="max-w-[11rem] truncate">{piece.label}</span>
          </span>
        ))}
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-1 px-2 py-1.5 font-mono text-[10px] leading-none"
      style={{ color: model.muted }}
      role="img"
      aria-label={`Leyenda del mapa: ${model.minLabel} a ${model.maxLabel}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate" title={model.minLabel}>
          {model.minLabel}
        </span>
        <span className="min-w-0 truncate text-right" title={model.maxLabel}>
          {model.maxLabel}
        </span>
      </div>
      <span
        className="h-2 w-full rounded-sm"
        style={{
          background: `linear-gradient(to right, ${model.colors.join(', ')})`,
        }}
      />
    </div>
  )
}

function isCompactLegendWidth(mapWidth: number): boolean {
  if (mapWidth > 0) return mapWidth < COMPACT_LEGEND_MAX_WIDTH
  return typeof window !== 'undefined' && window.innerWidth < COMPACT_LEGEND_MAX_WIDTH
}

function ensureRegistered(key: string, geo: GeoFeatureCollection): void {
  if (registeredMaps.has(key)) return
  // Clone so the query cache is not mutated if the chart library annotates features.
  const cloned = JSON.parse(JSON.stringify(geo)) as GeoFeatureCollection
  cloned.features = withoutPolarFeatures(cloned.features)
  echarts.registerMap(key, cloned as Parameters<typeof echarts.registerMap>[1])
  registeredMaps.add(key)
}

function sequentialColors(
  isDark: boolean,
  palette: ChoroplethPalette,
  override?: string[],
): string[] {
  if (override && override.length >= 2) return override
  return choroplethPaletteColors(palette, isDark)
}

const POINT_SIZE_MIN = 2
const POINT_SIZE_MAX = 6
const POINTS_SERIES_ID = 'choropleth-points'
const CABA_SERIES_ID = 'choropleth-caba'
const CABA_PROVINCE_ID = '02'
/** Fallback WGS84 point when the CABA feature centroid cannot be computed. */
const CABA_MARKER_COORD: [number, number] = [-58.44, -34.61]
const CABA_SYMBOL_SIZE = 11
const CABA_SYMBOL_SIZE_SELECTED = 13
/** Same polar cutoff as `withoutPolarFeatures` so overlay points stay on the mainland map. */
const POINT_MIN_LAT = -60

function plottablePoints(points: ChoroplethPoint[] | undefined): ChoroplethPoint[] {
  if (!points?.length) return []
  return points.filter(
    (point) =>
      Number.isFinite(point.lon) &&
      Number.isFinite(point.lat) &&
      point.lat >= POINT_MIN_LAT,
  )
}

function pointSymbolSize(value: number | undefined, maxValue: number): number {
  if (value == null || !Number.isFinite(value) || maxValue <= 0) return POINT_SIZE_MIN
  const t = Math.sqrt(Math.max(0, value) / maxValue)
  return Math.min(POINT_SIZE_MAX, POINT_SIZE_MIN + t * (POINT_SIZE_MAX - POINT_SIZE_MIN))
}

export function ChoroplethMap({
  level,
  values,
  valueFormatter = defaultFormatter,
  scale = 'linear',
  legend = 'continuous',
  tooltipExtra,
  noDataColor,
  selectedId,
  selectedIds,
  onSelect,
  className,
  height = 440,
  palette = 'blues',
  colors,
  boundingCoords,
  showLabels = true,
  labelNames,
  legendEnds,
  centerZero = false,
  robustScale = false,
  points,
  pointsLabel,
  pointColor,
  pointSize,
  onPointClick,
  pointsValueFormatter,
  invertScale = false,
  fillColors,
  unitValueText,
  provinceId,
}: ChoroplethMapProps) {
  const geoQuery = useGeoMap(level)
  const geoData = useMemo(() => {
    if (!geoQuery.data || !provinceId) return geoQuery.data
    return {
      ...geoQuery.data,
      features: geoQuery.data.features.filter(
        (feature) => feature.properties.provinciaId === provinceId,
      ),
    }
  }, [geoQuery.data, provinceId])
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const chartBoxRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const [labelsVisible, setLabelsVisible] = useState(showLabels)
  const compactLegend = isCompactLegendWidth(mapWidth)
  const nameOnlyLabels = isNameOnlyMapWidth(mapWidth)
  const denseLabels = level === 'departamentos'

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  const propertiesById = useMemo(() => {
    const map = new Map<string, GeoFeatureProperties>()
    for (const feature of withoutPolarFeatures(geoData?.features ?? [])) {
      map.set(feature.properties.id, feature.properties)
    }
    return map
  }, [geoData])

  useEffect(() => {
    if (!geoData) return
    ensureRegistered(mapKey(level, provinceId), geoData)
  }, [geoData, level, provinceId])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => {
      setMapWidth(wrap.clientWidth)
      chartRef.current?.getEchartsInstance()?.resize()
    })
    observer.observe(wrap)
    if (chartBoxRef.current) observer.observe(chartBoxRef.current)
    setMapWidth(wrap.clientWidth)
    return () => observer.disconnect()
  }, [geoData])

  const overlayPoints = useMemo(() => plottablePoints(points), [points])
  const hasPoints = overlayPoints.length > 0
  /** Province maps use geo so the CABA scatter stays locked to roam/zoom. */
  const useGeo = hasPoints || level === 'provincias'

  const resetRoam = useCallback(() => {
    const instance = chartRef.current?.getEchartsInstance()
    if (!instance) return
    if (useGeo) {
      instance.setOption({
        geo: { zoom: 1, center: null },
      })
      return
    }
    instance.setOption({
      series: [{ id: 'choropleth', zoom: 1, center: null }],
    })
  }, [useGeo])

  const chartModel = useMemo<{
    option: EChartsMapOption
    legend: CompactLegendModel | null
  } | null>(() => {
    if (!geoData) return null
    const key = mapKey(level, provinceId)
    ensureRegistered(key, geoData)
    const emptyColor = noDataColor ?? (isDark ? '#334155' : '#e5e7eb')
    const diverging = centerZero || palette === 'deficitSurplus'
    const baseRamp = sequentialColors(isDark, palette, colors)
    const ramp = invertScale && !diverging ? [...baseRamp].reverse() : baseRamp

    const features = withoutPolarFeatures(geoData.features)
    const rawValues = features.map((f) => values[f.properties.id] ?? null)
    const domain = colorDomain(rawValues)
    const scaledFinite = domain.finite.map((v) => scaleValue(v, scale))
    const robust = robustScale ? robustColorScale(rawValues, { diverging }) : null
    let scaledMin = scaledFinite.length ? Math.min(...scaledFinite) : 0
    let scaledMax = scaledFinite.length ? Math.max(...scaledFinite) : 1
    if (robust) {
      scaledMin = robust.min
      scaledMax = robust.max
    } else if (diverging && scale === 'linear') {
      const absValues = domain.finite
        .map((value) => Math.abs(value))
        .sort((a, b) => a - b)
      const p90 =
        absValues.length === 0
          ? 1
          : absValues[
              Math.min(absValues.length - 1, Math.floor(0.9 * (absValues.length - 1)))
            ]!
      const absMax = Math.max(p90, 1e-9)
      scaledMin = -absMax
      scaledMax = absMax
    }

    const bounds =
      boundingCoords ??
      (provinceId ? tightBounds(features) : boundingCoordsFromFeatures(features))
    const layoutCenter: [string, string] = ['50%', '52%']
    const layoutSize = labelsVisible && level === 'provincias' ? '96%' : '92%'
    const aspectScale = 0.85
    const scaleLimit = { min: 0.6, max: 12 }
    const overlayColor = pointColor ?? tokens.chart5
    const overlayName = pointsLabel ?? 'Puntos'
    const maxPointValue = overlayPoints.reduce((max, point) => {
      const value = point.value
      if (value == null || !Number.isFinite(value) || value <= max) return max
      return value
    }, 0)
    const selectedSet = new Set(
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
          ? [selectedId]
          : [],
    )
    const scatterData = overlayPoints.map((point) => ({
      id: point.id,
      name: point.name,
      value: [point.lon, point.lat, point.value ?? 0] as [number, number, number],
      raw: point.value != null && Number.isFinite(point.value) ? point.value : null,
      meta: point.meta,
      pointName: point.name,
      symbolSize:
        pointSize != null && Number.isFinite(pointSize) && pointSize > 0
          ? pointSize
          : pointSymbolSize(point.value, maxPointValue),
    }))

    const usePiecewise =
      !robust && !diverging && (legend === 'piecewise' || scale === 'quantile')
    const pieces = usePiecewise
      ? piecesFromBreaks(
          scale === 'quantile'
            ? quantileBreaks(scaledFinite, 6)
            : quantileBreaks(scaledFinite.length ? scaledFinite : [0, 1], 5),
        )
      : undefined
    const continuousMaxForFill = scaledMax === scaledMin ? scaledMin + 1 : scaledMax
    const backgroundPaint = mapLabelPaintForBackground(isDark)
    const highlightPaint = mapLabelPaintForFill(tokens.chart3)
    const formatRegionLabel = (params: unknown) => {
      const p = params as {
        name?: string
        data?: { id?: string; raw?: number | null }
      }
      const id = p.data?.id ?? p.name ?? ''
      const nombre = propertiesById.get(id)?.nombre ?? id
      const short =
        level === 'provincias'
          ? provinceMapShortName(id, labelNames?.[id] ?? nombre)
          : (labelNames?.[id] ?? nombre)
      const raw = p.data?.raw ?? values[id] ?? null
      return formatMapUnitLabel(
        short,
        raw,
        unitValueText ? (value) => unitValueText(id, value) : valueFormatter,
        nameOnlyLabels,
      )
    }

    const data = features.map((feature) => {
      const id = feature.properties.id
      const raw = values[id]
      const hasValue = raw != null && Number.isFinite(raw)
      let painted: number | undefined
      if (robust) {
        painted = robust.transform(raw) ?? undefined
      } else if (hasValue) {
        const scaled = scaleValue(raw, scale)
        painted =
          diverging && scale === 'linear'
            ? Math.max(scaledMin, Math.min(scaledMax, scaled))
            : scaled
      }
      const labelOffset =
        labelsVisible && level === 'provincias'
          ? scaledLabelOffset(PROVINCE_LABEL_OFFSET[id], mapWidth)
          : undefined
      const showItemLabel = labelsVisible && hasValue && !denseLabels
      const selected = selectedSet.has(id)
      const customFill = fillColors
        ? hasValue
          ? (fillColors[id] ?? emptyColor)
          : emptyColor
        : undefined
      const fill = customFill
        ? customFill
        : selected
        ? tokens.chart3
        : choroplethFillColor({
            painted,
            hasValue,
            emptyColor,
            ramp,
            piecewise: usePiecewise,
            pieces,
            min: scaledMin,
            max: continuousMaxForFill,
          })
      const overBackground = provinceLabelOverBackground(id, labelOffset)
      const paint: MapLabelPaint = overBackground
        ? backgroundPaint
        : mapLabelPaintForFill(fill)
      const statePaint: MapLabelPaint = overBackground
        ? backgroundPaint
        : customFill
          ? paint
          : highlightPaint
      const customState = customFill
        ? { areaColor: customFill, borderColor: tokens.foreground, borderWidth: 1.6 }
        : undefined
      const hideCabaPolygon = level === 'provincias' && id === CABA_PROVINCE_ID
      const hiddenCabaStyle = {
        areaColor: 'rgba(0,0,0,0)',
        borderColor: 'rgba(0,0,0,0)',
        borderWidth: 0,
        opacity: 0,
      }
      return {
        name: id,
        id,
        value: painted,
        raw: hasValue ? raw : null,
        selected,
        silent: hideCabaPolygon,
        itemStyle: hideCabaPolygon
          ? hiddenCabaStyle
          : customFill
            ? { areaColor: customFill }
            : hasValue
            ? undefined
            : { areaColor: emptyColor },
        label: {
          show: showItemLabel,
          ...paint,
          ...(labelOffset ? { offset: labelOffset } : {}),
        },
        emphasis: hideCabaPolygon
          ? { disabled: true, label: { ...statePaint }, itemStyle: hiddenCabaStyle }
          : customState
            ? { label: { ...statePaint }, itemStyle: customState }
            : { label: { ...statePaint } },
        select: hideCabaPolygon
          ? { disabled: true, label: { ...statePaint }, itemStyle: hiddenCabaStyle }
          : customState
            ? { label: { ...statePaint }, itemStyle: customState }
            : { label: { ...statePaint } },
      }
    })
    const cabaDatum = data.find((item) => item.id === CABA_PROVINCE_ID)
    const cabaFeature = features.find(
      (feature) => feature.properties.id === CABA_PROVINCE_ID,
    )
    const cabaCentroid = cabaFeature
      ? (featureCentroid(cabaFeature.geometry) ?? CABA_MARKER_COORD)
      : CABA_MARKER_COORD
    const cabaSelected = selectedSet.has(CABA_PROVINCE_ID)
    const cabaFill = fillColors
      ? (fillColors[CABA_PROVINCE_ID] ?? emptyColor)
      : cabaSelected
      ? tokens.chart3
      : choroplethFillColor({
          painted: typeof cabaDatum?.value === 'number' ? cabaDatum.value : undefined,
          hasValue: cabaDatum?.raw != null && Number.isFinite(cabaDatum.raw),
          emptyColor,
          ramp,
          piecewise: usePiecewise,
          pieces,
          min: scaledMin,
          max: continuousMaxForFill,
        })
    const cabaBorder = isDark ? 'rgba(248, 250, 252, 0.92)' : 'rgba(15, 23, 42, 0.88)'
    const cabaSeries =
      level === 'provincias' && cabaDatum
        ? [
            {
              id: CABA_SERIES_ID,
              type: 'scatter' as const,
              coordinateSystem: 'geo' as const,
              geoIndex: 0,
              data: [
                {
                  id: CABA_PROVINCE_ID,
                  name: CABA_PROVINCE_ID,
                  value: [cabaCentroid[0], cabaCentroid[1]] as [number, number],
                  raw: cabaDatum.raw,
                  symbolSize: cabaSelected
                    ? CABA_SYMBOL_SIZE_SELECTED
                    : CABA_SYMBOL_SIZE,
                  itemStyle: {
                    color: cabaFill,
                    borderColor: cabaBorder,
                    borderWidth: 1.6,
                  },
                },
              ],
              symbol: 'circle',
              z: 12,
              clip: true,
              emphasis: {
                scale: 1.18,
                itemStyle: {
                  borderColor: cabaBorder,
                  borderWidth: 2,
                },
              },
            },
          ]
        : []
    const legendText =
      legendEnds ??
      (diverging
        ? (['Superávit', 'Déficit'] as [string, string])
        : (['Mayor', 'Menor'] as [string, string]))

    const pieceLabel = (min: number, max: number) =>
      `${valueFormatter(unscaleValue(min, scale))} – ${valueFormatter(unscaleValue(max, scale))}`

    const formatContinuous = (t: number): string => {
      if (!robust) return valueFormatter(unscaleValue(t, scale))
      if (robust.diverging) {
        if (t >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
        if (t <= -1 + 1e-9) return `≤ ${valueFormatter(-robust.cap)}`
        if (Math.abs(t) < 1e-9) return valueFormatter(0)
        const raw = Math.sign(t) * robust.cap * t * t
        return valueFormatter(raw)
      }
      if (t >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
      if (t <= 1e-9) return valueFormatter(robust.floor)
      return valueFormatter(robust.floor + (robust.cap - robust.floor) * t * t)
    }

    const continuousMax = scaledMax === scaledMin ? scaledMin + 1 : scaledMax
    const continuousMinLabel = `${legendText[1]} · ${formatContinuous(scaledMin)}`
    const continuousMaxLabel = `${formatContinuous(continuousMax)} · ${legendText[0]}`
    const compactLegendModel: CompactLegendModel | null = fillColors
      ? null
      : compactLegend
      ? usePiecewise
        ? {
            kind: 'piecewise',
            muted: tokens.muted,
            pieces: (pieces ?? []).map((piece, index, list) => ({
              color: colorAtRamp(ramp, list.length <= 1 ? 0 : index / (list.length - 1)),
              label: pieceLabel(piece.min, piece.max),
            })),
          }
        : {
            kind: 'continuous',
            muted: tokens.muted,
            colors: ramp,
            minLabel: continuousMinLabel,
            maxLabel: continuousMaxLabel,
          }
      : null

    return {
      legend: compactLegendModel,
      option: {
        animation: false,
        tooltip: {
          trigger: 'item',
          backgroundColor: tokens.popover,
          borderColor: tokens.border,
          textStyle: {
            color: tokens.foreground,
            fontSize: 11,
            fontFamily: 'IBM Plex Sans, sans-serif',
          },
          formatter: (params: unknown) => {
            const p = params as {
              seriesId?: string
              seriesType?: string
              name?: string
              data?: {
                id?: string
                raw?: number | null
                pointName?: string
                meta?: string
              }
            }
            if (p.seriesId === POINTS_SERIES_ID) {
              const pointName = p.data?.pointName ?? p.name ?? ''
              const lines = [`<strong>${escapeHtml(pointName)}</strong>`]
              const pointRaw = p.data?.raw
              if (pointRaw != null && Number.isFinite(pointRaw)) {
                lines.push(escapeHtml((pointsValueFormatter ?? valueFormatter)(pointRaw)))
              }
              if (p.data?.meta) lines.push(escapeHtml(p.data.meta))
              return lines.join('<br/>')
            }
            const id = p.data?.id ?? p.name ?? ''
            const props = propertiesById.get(id)
            const nombre = props?.nombre ?? id
            const provincia = props?.provinciaNombre
            const raw = p.data?.raw ?? values[id] ?? null
            const lines = [`<strong>${escapeHtml(nombre)}</strong>`]
            if (provincia && provincia !== nombre) {
              lines.push(escapeHtml(provincia))
            }
            if (raw == null || !Number.isFinite(raw)) {
              lines.push('Sin dato')
            } else {
              lines.push(
                escapeHtml(unitValueText ? unitValueText(id, raw) : valueFormatter(raw)),
              )
            }
            if (props) {
              const extra = tooltipExtra?.({
                id,
                properties: props,
                value: raw ?? null,
              })
              for (const line of extra ?? []) lines.push(escapeHtml(line))
            }
            return lines.join('<br/>')
          },
        },
        visualMap: fillColors
          ? undefined
          : usePiecewise
          ? {
              type: 'piecewise' as const,
              show: !compactLegend,
              ...(useGeo ? { seriesIndex: 0 } : {}),
              pieces: (pieces ?? []).map((piece) => ({
                min: piece.min,
                max: piece.max,
                label: pieceLabel(piece.min, piece.max),
              })),
              left: 8,
              bottom: 8,
              itemWidth: 10,
              itemHeight: 10,
              textStyle: {
                color: tokens.muted,
                fontSize: 10,
                fontFamily: 'IBM Plex Mono, monospace',
              },
              inRange: { color: ramp },
              outOfRange: { color: emptyColor },
            }
          : {
              type: 'continuous' as const,
              show: !compactLegend,
              ...(useGeo ? { seriesIndex: 0 } : {}),
              min: scaledMin,
              max: continuousMax,
              left: 8,
              bottom: 8,
              text: [continuousMaxLabel, continuousMinLabel],
              formatter: (value: unknown) => {
                const t = typeof value === 'number' ? value : Number(value)
                if (!Number.isFinite(t)) return ''
                return formatContinuous(t)
              },
              textStyle: {
                color: tokens.muted,
                fontSize: 10,
                fontFamily: 'IBM Plex Mono, monospace',
              },
              inRange: { color: ramp },
              outOfRange: { color: emptyColor },
              calculable: false,
              itemWidth: 10,
              itemHeight: 80,
            },
        ...(useGeo
          ? {
              geo: {
                map: key,
                roam: true,
                scaleLimit,
                nameProperty: 'id',
                boundingCoords: bounds,
                layoutCenter,
                layoutSize,
                aspectScale,
                // Province maps are drawn by geo (the map series hosts on it).
                // Labels and hover live on geo; department overlays keep geo silent.
                silent: level !== 'provincias',
                itemStyle: {
                  areaColor: emptyColor,
                  borderColor: isDark
                    ? 'rgba(226, 232, 240, 0.42)'
                    : 'rgba(55, 48, 40, 0.38)',
                  borderWidth: level === 'departamentos' ? 0.45 : 0.8,
                },
                emphasis:
                  level === 'provincias'
                    ? {
                        label: mapLabelStateStyle(
                          isDark,
                          nameOnlyLabels,
                          labelsVisible,
                        ),
                        itemStyle: {
                          areaColor: tokens.chart3,
                          borderColor: tokens.foreground,
                          borderWidth: 1,
                        },
                      }
                    : { disabled: true },
                label:
                  level === 'provincias'
                    ? {
                        show: labelsVisible,
                        ...mapLabelTextStyle(isDark, nameOnlyLabels),
                        formatter: formatRegionLabel,
                      }
                    : { show: false },
                labelLayout:
                  level === 'provincias' && labelsVisible
                    ? { hideOverlap: false, moveOverlap: 'shiftY' }
                    : undefined,
                regions:
                  level === 'provincias'
                    ? data.map((item) => ({
                        name: item.id,
                        silent: item.silent,
                        itemStyle: item.itemStyle,
                        label: item.label,
                        emphasis: item.emphasis,
                        select: item.select,
                      }))
                    : undefined,
              },
            }
          : {}),
        series: [
          {
            id: 'choropleth',
            type: 'map' as const,
            map: key,
            ...(useGeo
              ? { geoIndex: 0 }
              : {
                  roam: true,
                  scaleLimit,
                  boundingCoords: bounds,
                  layoutCenter,
                  layoutSize,
                  aspectScale,
                }),
            selectedMode: selectedSet.size > 1 ? 'multiple' : 'single',
            nameProperty: 'id',
            data,
            itemStyle: {
              areaColor: emptyColor,
              borderColor: isDark
                ? 'rgba(226, 232, 240, 0.42)'
                : 'rgba(55, 48, 40, 0.38)',
              borderWidth: level === 'departamentos' ? 0.45 : 0.8,
            },
            label: {
              show: labelsVisible,
              ...mapLabelTextStyle(isDark, nameOnlyLabels),
              formatter: formatRegionLabel,
            },
            labelLayout: labelsVisible && !denseLabels
              ? { hideOverlap: false, moveOverlap: 'shiftY' }
              : undefined,
            emphasis: {
              label: mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
              itemStyle: {
                areaColor: tokens.chart3,
                borderColor: tokens.foreground,
                borderWidth: 1,
              },
            },
            select: {
              itemStyle: {
                areaColor: tokens.chart3,
                borderColor: tokens.foreground,
                borderWidth: 1.2,
              },
              label: mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
            },
          },
          ...cabaSeries,
          ...(hasPoints
            ? [
                {
                  id: POINTS_SERIES_ID,
                  type: 'scatter' as const,
                  name: overlayName,
                  coordinateSystem: 'geo' as const,
                  geoIndex: 0,
                  data: scatterData,
                  symbol: 'circle',
                  z: 10,
                  clip: true,
                  large: overlayPoints.length >= 2000,
                  largeThreshold: 2000,
                  progressive: 400,
                  progressiveThreshold: 2000,
                  itemStyle: {
                    color: overlayColor,
                    opacity: 0.45,
                  },
                  emphasis: {
                    scale: 1.35,
                    itemStyle: { opacity: 0.92 },
                  },
                },
              ]
            : []),
        ],
      },
    }
  }, [
    geoData,
    level,
    values,
    valueFormatter,
    scale,
    legend,
    tooltipExtra,
    noDataColor,
    selectedId,
    selectedIds,
    palette,
    colors,
    boundingCoords,
    labelsVisible,
    labelNames,
    nameOnlyLabels,
    denseLabels,
    legendEnds,
    centerZero,
    robustScale,
    tokens,
    isDark,
    propertiesById,
    mapWidth,
    compactLegend,
    overlayPoints,
    hasPoints,
    useGeo,
    pointsLabel,
    pointColor,
    pointSize,
    pointsValueFormatter,
    invertScale,
    fillColors,
      unitValueText,
    provinceId,
  ])

  const onEvents = useMemo(
    () => ({
      click: (params: {
        seriesId?: string
        seriesType?: string
        componentType?: string
        data?: { id?: string }
        name?: string
      }) => {
        if (params.seriesId === CABA_SERIES_ID) {
          const id = params.data?.id ?? CABA_PROVINCE_ID
          if (id && onSelect) onSelect(id)
          return
        }
        if (params.seriesId === POINTS_SERIES_ID) {
          const id = params.data?.id
          if (id && onPointClick) onPointClick(id)
          return
        }
        const id = params.data?.id ?? params.name
        if (id && onSelect) onSelect(id)
      },
    }),
    [onSelect, onPointClick],
  )

  const denseCandidates = useMemo<DenseLabelCandidate[]>(() => {
    if (!denseLabels || !geoData) return []
    const out: DenseLabelCandidate[] = []
    for (const feature of withoutPolarFeatures(geoData.features)) {
      const id = feature.properties.id
      const raw = values[id]
      if (!isLabelableMapValue(raw)) continue
      const centroid = featureCentroid(feature.geometry)
      if (!centroid) continue
      const nombre = labelNames?.[id] ?? feature.properties.nombre ?? id
      out.push({
        id,
        lon: centroid[0],
        lat: centroid[1],
        text: formatMapUnitLabel(
          nombre,
          raw,
          unitValueText ? (value) => unitValueText(id, value) : valueFormatter,
          nameOnlyLabels,
        ),
        rank: denseLabelRank(raw),
      })
    }
    return out
  }, [
    denseLabels,
    geoData,
    values,
    labelNames,
    valueFormatter,
    unitValueText,
    nameOnlyLabels,
  ])

  const denseFinder = useMemo(
    () => (useGeo ? { geoIndex: 0 } : { seriesIndex: 0 }),
    [useGeo],
  )

  useDenseMapLabelCull({
    chartRef,
    enabled: denseLabels && Boolean(chartModel),
    labelsVisible,
    candidates: denseCandidates,
    seriesId: 'choropleth',
    finder: denseFinder,
    isDark,
    compact: nameOnlyLabels,
    revision: chartModel,
  })

  const option = chartModel?.option ?? null

  let body: ReactNode
  if (geoQuery.isError) {
    body = (
      <div className="text-destructive flex h-full items-center justify-center font-mono text-xs">
        No se pudo cargar la geometría del mapa
      </div>
    )
  } else if (!geoData || !option) {
    body = (
      <div className="text-muted-foreground flex h-full items-center justify-center font-mono text-xs">
        Cargando mapa…
      </div>
    )
  } else {
    body = (
      <>
        <ReactEChartsCore
          theme={chartTheme}
          ref={chartRef}
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
          onEvents={onEvents}
          opts={{ renderer: 'canvas' }}
        />
        <MapChromeControls
          onResetZoom={resetRoam}
          labelsVisible={labelsVisible}
          onLabelsVisibleChange={setLabelsVisible}
        />
      </>
    )
  }

  const fill = height === 'fill'

  return (
    <div
      ref={wrapRef}
      className={cn(
        'relative flex w-full flex-col',
        fill && 'h-full min-h-[420px]',
        className,
      )}
      style={fill ? undefined : { height }}
    >
      <div ref={chartBoxRef} className="relative min-h-0 w-full flex-1">
        {body}
      </div>
      {chartModel?.legend ? (
        <div className="border-border shrink-0 border-t">
          <ChoroplethCompactLegend model={chartModel.legend} />
        </div>
      ) : null}
      {hasPoints && pointsLabel ? (
        <div
          className={cn(
            'pointer-events-none absolute right-2 z-10 flex items-center gap-1.5 font-mono text-[10px] leading-none',
            chartModel?.legend ? 'bottom-12' : 'bottom-2',
          )}
          style={{ color: tokens.muted }}
        >
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: pointColor ?? tokens.chart5, opacity: 0.72 }}
          />
          <span>{pointsLabel}</span>
        </div>
      ) : null}
      {selectedId || (selectedIds && selectedIds.length > 0) ? (
        <span className="sr-only">
          Unidad seleccionada:{' '}
          {selectedIds && selectedIds.length > 0 ? selectedIds.join(', ') : selectedId}
        </span>
      ) : null}
    </div>
  )
}
