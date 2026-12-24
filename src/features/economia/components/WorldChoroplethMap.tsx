import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapChromeControls } from '@/components/charts/MapChromeControls'
import { useDenseMapLabelCull } from '@/components/charts/useDenseMapLabelCull'
import { useMapIsMobile } from '@/components/map-explorer/use-map-is-mobile'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import {
  choroplethPaletteColors,
  colorDomain,
  robustColorScale,
  type ChoroplethPalette,
} from '@/lib/choropleth'
import { escapeHtml } from '@/lib/format'
import {
  choroplethFillColor,
  denseLabelRank,
  featureCentroid,
  formatMapUnitLabel,
  isLabelableMapValue,
  isNameOnlyMapWidth,
  mapLabelPaintForBackground,
  mapLabelPaintForFill,
  mapLabelStateStyle,
  mapLabelTextStyle,
  type DenseLabelCandidate,
} from '@/lib/map-labels'
import { cn } from '@/lib/utils'

const MAP_KEY = 'ad-geo-world-110m'
const GEO_URL = '/geo/world-countries-110m.geojson'

interface WorldFeature {
  type: 'Feature'
  properties: { name: string; id: string; iso3: string; nombre: string }
  geometry: { type: string; coordinates: unknown }
}

interface WorldGeo {
  type: 'FeatureCollection'
  features: WorldFeature[]
}

let registered = false

async function fetchWorldGeo(): Promise<WorldGeo> {
  const response = await fetch(GEO_URL)
  if (!response.ok) {
    throw new Error(`World geojson failed (${response.status})`)
  }
  return response.json() as Promise<WorldGeo>
}

function ensureRegistered(geo: WorldGeo): void {
  if (registered) return
  const cloned = JSON.parse(JSON.stringify(geo)) as WorldGeo
  echarts.registerMap(MAP_KEY, cloned as Parameters<typeof echarts.registerMap>[1])
  registered = true
}

export function WorldChoroplethMap({
  values,
  names,
  valueFormatter,
  selectedIso3,
  onSelect,
  palette = 'blues',
  diverging = false,
  className,
  height = 'fill',
  showLabels = true,
}: {
  values: Record<string, number | null>
  names?: Record<string, string>
  valueFormatter: (value: number) => string
  selectedIso3?: string | null
  onSelect?: (iso3: string) => void
  palette?: ChoroplethPalette
  diverging?: boolean
  className?: string
  height?: number | 'fill'
  /** Initial visibility of on-map labels. Default true. */
  showLabels?: boolean
}) {
  const geoQuery = useQuery({
    queryKey: ['geo', 'world', '110m'],
    queryFn: fetchWorldGeo,
    staleTime: 7 * 24 * 60 * 60 * 1000,
  })
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const [labelsVisible, setLabelsVisible] = useState(showLabels)
  const mobile = useMapIsMobile()
  const nameOnlyLabels = isNameOnlyMapWidth(mapWidth)
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  const ramp = useMemo(
    () =>
      choroplethPaletteColors(diverging ? 'deficitSurplus' : palette, isDark),
    [diverging, isDark, palette],
  )

  useEffect(() => {
    if (!geoQuery.data) return
    ensureRegistered(geoQuery.data)
  }, [geoQuery.data])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => {
      setMapWidth(wrap.clientWidth)
      chartRef.current?.getEchartsInstance()?.resize()
    })
    observer.observe(wrap)
    setMapWidth(wrap.clientWidth)
    return () => observer.disconnect()
  }, [geoQuery.data])

  const option = useMemo<EChartsMapOption | null>(() => {
    if (!geoQuery.data) return null
    ensureRegistered(geoQuery.data)
    const emptyColor = isDark ? '#334155' : '#e5e7eb'
    const rawValues = geoQuery.data.features.map(
      (feature) => values[feature.properties.iso3] ?? null,
    )
    const domain = colorDomain(rawValues)
    const robust = robustColorScale(rawValues, { diverging })
    let scaledMin = domain.finite.length ? Math.min(...domain.finite) : 0
    let scaledMax = domain.finite.length ? Math.max(...domain.finite) : 1
    if (robust) {
      scaledMin = robust.min
      scaledMax = robust.max
    }

    const fillMax = scaledMax === scaledMin ? scaledMin + 1 : scaledMax
    const highlightPaint = mapLabelPaintForFill(tokens.chart3)
    const data = geoQuery.data.features.map((feature) => {
      const iso3 = feature.properties.iso3
      const raw = values[iso3]
      const hasValue = raw != null && Number.isFinite(raw)
      const painted = robust ? (robust.transform(raw) ?? undefined) : hasValue ? raw : undefined
      const selected = selectedIso3 === iso3
      const fill = selected
        ? tokens.chart3
        : choroplethFillColor({
            painted,
            hasValue,
            emptyColor,
            ramp,
            piecewise: false,
            min: scaledMin,
            max: fillMax,
          })
      const paint = mapLabelPaintForFill(fill)
      return {
        name: iso3,
        id: iso3,
        value: painted,
        raw: hasValue ? raw : null,
        selected,
        itemStyle: selected
          ? { areaColor: tokens.chart3 }
          : hasValue
            ? undefined
            : { areaColor: emptyColor },
        label: { show: false, ...paint },
        emphasis: { label: { ...highlightPaint } },
        select: { label: { ...highlightPaint } },
      }
    })

    return {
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
          const p = params as { data?: { id?: string; raw?: number | null }; name?: string }
          const iso3 = p.data?.id ?? p.name ?? ''
          const nombre = names?.[iso3] ?? iso3
          const raw = p.data?.raw
          const lines = [`<strong>${escapeHtml(nombre)}</strong>`]
          if (raw == null || !Number.isFinite(raw)) lines.push('Sin dato')
          else lines.push(escapeHtml(valueFormatter(raw)))
          return lines.join('<br/>')
        },
      },
      visualMap: {
        type: 'continuous',
        show: !mobile,
        min: scaledMin,
        max: scaledMax === scaledMin ? scaledMin + 1 : scaledMax,
        left: 8,
        bottom: 8,
        text: diverging ? ['Superávit', 'Déficit'] : ['Mayor', 'Menor'],
        calculable: false,
        itemWidth: 10,
        itemHeight: 80,
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        inRange: { color: ramp },
        outOfRange: { color: emptyColor },
        formatter: (value: number | string) => {
          const n = typeof value === 'number' ? value : Number(value)
          if (!Number.isFinite(n)) return '—'
          if (!robust) return valueFormatter(n)
          if (robust.diverging) {
            if (n >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
            if (n <= -1 + 1e-9) return `≤ ${valueFormatter(-robust.cap)}`
            const raw = Math.sign(n) * robust.cap * n * n
            return valueFormatter(raw)
          }
          return valueFormatter(n)
        },
      },
      series: [
        {
          id: 'world-choropleth',
          type: 'map',
          map: MAP_KEY,
          nameProperty: 'name',
          roam: true,
          zoom: 1,
          layoutCenter: ['50%', '50%'],
          layoutSize: '100%',
          scaleLimit: { min: 0.7, max: 12 },
          selectedMode: 'single',
          data,
          itemStyle: {
            borderColor: isDark ? '#0f172a' : '#ffffff',
            borderWidth: 0.4,
            areaColor: emptyColor,
          },
          emphasis: {
            label: {
              ...mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
              ...highlightPaint,
            },
            itemStyle: { areaColor: tokens.chart3, borderWidth: 1 },
          },
          select: {
            label: {
              ...mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
              ...highlightPaint,
            },
            itemStyle: {
              areaColor: tokens.chart3,
              borderColor: tokens.foreground,
              borderWidth: 1.2,
            },
          },
          label: {
            show: labelsVisible,
            ...mapLabelTextStyle(isDark, nameOnlyLabels),
            ...mapLabelPaintForBackground(isDark),
            formatter: (params: unknown) => {
              const p = params as {
                data?: { id?: string; raw?: number | null }
                name?: string
              }
              const iso3 = p.data?.id ?? p.name ?? ''
              const nombre = names?.[iso3] ?? iso3
              return formatMapUnitLabel(
                nombre,
                p.data?.raw,
                valueFormatter,
                nameOnlyLabels,
              )
            },
          },
          labelLayout: undefined,
        },
      ],
    } as EChartsMapOption
  }, [
    diverging,
    geoQuery.data,
    isDark,
    mobile,
    names,
    ramp,
    selectedIso3,
    tokens,
    valueFormatter,
    values,
    labelsVisible,
    nameOnlyLabels,
  ])

  const denseCandidates = useMemo<DenseLabelCandidate[]>(() => {
    if (!geoQuery.data) return []
    const out: DenseLabelCandidate[] = []
    for (const feature of geoQuery.data.features) {
      const iso3 = feature.properties.iso3
      const raw = values[iso3]
      if (!isLabelableMapValue(raw)) continue
      const centroid = featureCentroid(feature.geometry)
      if (!centroid) continue
      const nombre = names?.[iso3] ?? feature.properties.nombre ?? iso3
      out.push({
        id: iso3,
        lon: centroid[0],
        lat: centroid[1],
        text: formatMapUnitLabel(nombre, raw, valueFormatter, nameOnlyLabels),
        rank: denseLabelRank(raw),
      })
    }
    return out
  }, [geoQuery.data, names, nameOnlyLabels, valueFormatter, values])

  const denseFinder = useMemo(() => ({ seriesIndex: 0 }), [])

  useDenseMapLabelCull({
    chartRef,
    enabled: Boolean(option),
    labelsVisible,
    candidates: denseCandidates,
    seriesId: 'world-choropleth',
    finder: denseFinder,
    isDark,
    compact: nameOnlyLabels,
    revision: option,
  })

  const resetRoam = useCallback(() => {
    chartRef.current?.getEchartsInstance()?.setOption({
      series: [{ id: 'world-choropleth', zoom: 1, center: null }],
    })
  }, [])

  const onEvents = useMemo(
    () => ({
      click: (params: { data?: { id?: string }; name?: string }) => {
        const iso3 = params.data?.id ?? params.name
        if (iso3 && onSelect) onSelect(iso3)
      },
    }),
    [onSelect],
  )

  const fill = height === 'fill'
  let body
  if (geoQuery.isError) {
    body = (
      <div className="text-destructive flex h-full items-center justify-center font-mono text-xs">
        No se pudo cargar el mapa mundial
      </div>
    )
  } else if (!geoQuery.data || !option) {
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

  const legendLow = diverging ? 'Déficit' : 'Menor'
  const legendHigh = diverging ? 'Superávit' : 'Mayor'

  return (
    <div
      ref={wrapRef}
      className={cn(
        'relative flex w-full min-w-0 max-w-full flex-col overflow-hidden',
        fill && (mobile ? 'min-h-0' : 'h-full min-h-[360px]'),
        className,
      )}
      style={fill ? undefined : { height }}
      data-map-width={mapWidth || undefined}
    >
      <div
        className={cn(
          'relative min-h-0 min-w-0 w-full overflow-hidden',
          mobile ? 'aspect-[2/1] min-h-[240px]' : 'flex-1',
        )}
      >
        {body}
      </div>
      {mobile && geoQuery.data ? (
        <div
          className="flex min-w-0 items-center gap-2 px-1 pt-1.5 font-mono text-[10px] leading-none"
          style={{ color: tokens.muted }}
          role="img"
          aria-label={`Leyenda del mapa: ${legendLow} a ${legendHigh}`}
        >
          <span className="shrink-0">{legendLow}</span>
          <span
            className="h-2 min-w-0 flex-1 rounded-sm"
            style={{
              background: `linear-gradient(to right, ${ramp.join(', ')})`,
            }}
          />
          <span className="shrink-0">{legendHigh}</span>
        </div>
      ) : null}
    </div>
  )
}
