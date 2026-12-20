import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useMapIsMobile } from '@/components/map-explorer/use-map-is-mobile'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens } from '@/lib/chart-theme'
import {
  choroplethPaletteColors,
  colorDomain,
  robustColorScale,
  type ChoroplethPalette,
} from '@/lib/choropleth'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'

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
}) {
  const geoQuery = useQuery({
    queryKey: ['geo', 'world', '110m'],
    queryFn: fetchWorldGeo,
    staleTime: 7 * 24 * 60 * 60 * 1000,
  })
  const tokens = useChartThemeTokens()
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const mobile = useMapIsMobile()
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

    const data = geoQuery.data.features.map((feature) => {
      const iso3 = feature.properties.iso3
      const raw = values[iso3]
      const hasValue = raw != null && Number.isFinite(raw)
      const painted = robust ? (robust.transform(raw) ?? undefined) : hasValue ? raw : undefined
      return {
        name: iso3,
        id: iso3,
        value: painted,
        raw: hasValue ? raw : null,
        selected: selectedIso3 === iso3,
        itemStyle: hasValue ? undefined : { areaColor: emptyColor },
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
            label: { show: false },
            itemStyle: { areaColor: undefined, borderWidth: 1 },
          },
          select: {
            label: { show: false },
            itemStyle: { borderColor: tokens.foreground, borderWidth: 1.2 },
          },
          label: { show: false },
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
  ])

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
          ref={chartRef}
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
          onEvents={onEvents}
          opts={{ renderer: 'canvas' }}
        />
        <button
          type="button"
          onClick={resetRoam}
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          className="border-border bg-background/90 text-muted-foreground hover:text-foreground absolute top-2 right-2 z-10 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase"
        >
          Restablecer zoom
        </button>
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
