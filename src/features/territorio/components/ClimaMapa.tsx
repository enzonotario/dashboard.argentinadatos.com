import { MapChromeControls } from '@/components/charts/MapChromeControls'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import {
  boundingCoordsFromFeatures,
  choroplethPaletteColors,
  withoutPolarFeatures,
} from '@/lib/choropleth'
import { provinceMapShortName } from '@/lib/map-labels'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useGeoMap } from '@/hooks/territorio/useGeo'
import {
  CLIMA_MAP_METRIC_LABEL,
  formatMapMetric,
  hasMapCoords,
  mapMetricValue,
  observationTooltipLines,
  type ClimaMapMetric,
} from '@/features/territorio/lib/clima'
import type { ClimaEstadoRow } from '@/types/clima'
import type { GeoFeatureCollection } from '@/types/geo'

const MAP_KEY = 'ad-geo-clima-provincias-mainland'
let mapRegistered = false

function ensureRegistered(geo: GeoFeatureCollection): void {
  if (mapRegistered) return
  const cloned = JSON.parse(JSON.stringify(geo)) as GeoFeatureCollection
  cloned.features = withoutPolarFeatures(cloned.features)
  echarts.registerMap(MAP_KEY, cloned as Parameters<typeof echarts.registerMap>[1])
  mapRegistered = true
}

function metricRamp(metric: ClimaMapMetric, isDark: boolean): string[] {
  if (metric === 'humedad') return choroplethPaletteColors('blues', isDark)
  if (metric === 'viento') {
    return isDark ? ['#1e293b', '#0f766e', '#5eead4'] : ['#ecfeff', '#0d9488', '#115e59']
  }
  return isDark ? ['#1d4ed8', '#fbbf24', '#f87171'] : ['#2563eb', '#f59e0b', '#dc2626']
}

interface ClimaMapaProps {
  rows: readonly ClimaEstadoRow[]
  metric: ClimaMapMetric
  selectedSlug?: string | null
  onSelect?: (slug: string) => void
  height?: number
  className?: string
}

export function ClimaMapa({
  rows,
  metric,
  selectedSlug,
  onSelect,
  height = 520,
  className,
}: ClimaMapaProps) {
  const geoQuery = useGeoMap('provincias')
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const [labelsVisible, setLabelsVisible] = useState(true)
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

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

  const resetRoam = useCallback(() => {
    chartRef.current?.getEchartsInstance()?.setOption({
      geo: { zoom: 1, center: null },
    })
  }, [])

  const option = useMemo<EChartsMapOption | null>(() => {
    if (!geoQuery.data) return null
    ensureRegistered(geoQuery.data)
    const features = withoutPolarFeatures(geoQuery.data.features)
    const bounds = boundingCoordsFromFeatures(features)
    const ramp = metricRamp(metric, isDark)
    const emptyColor = isDark ? '#334155' : '#e5e7eb'
    const plottable = rows.filter(
      (row) => hasMapCoords(row) && mapMetricValue(row, metric) != null,
    )
    const values = plottable
      .map((row) => mapMetricValue(row, metric))
      .filter((value): value is number => value != null)
    const min = values.length ? Math.min(...values) : 0
    const max = values.length ? Math.max(...values) : 1
    const span = max - min || 1
    const bySlug = new Map(rows.map((row) => [row.slug, row]))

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
          const p = params as {
            seriesType?: string
            data?: { slug?: string }
          }
          if (p.seriesType !== 'scatter') return ''
          const row = p.data?.slug ? bySlug.get(p.data.slug) : undefined
          if (!row) return ''
          const lines = [
            `<strong>${escapeHtml(row.estacion)}</strong>`,
            ...observationTooltipLines(row).map((line) => escapeHtml(line)),
          ]
          return lines.join('<br/>')
        },
      },
      visualMap: {
        type: 'continuous',
        min,
        max: min + span,
        dimension: 2,
        seriesIndex: 0,
        calculable: false,
        orient: mapWidth > 0 && mapWidth < 640 ? 'horizontal' : 'vertical',
        left: mapWidth > 0 && mapWidth < 640 ? 'center' : 8,
        bottom: mapWidth > 0 && mapWidth < 640 ? 8 : 24,
        itemWidth: 10,
        itemHeight: mapWidth > 0 && mapWidth < 640 ? 80 : 120,
        text: [formatMapMetric(metric, max), formatMapMetric(metric, min)],
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        inRange: { color: ramp },
      },
      geo: {
        map: MAP_KEY,
        roam: true,
        scaleLimit: { min: 0.6, max: 12 },
        boundingCoords: bounds,
        layoutCenter: ['50%', '50%'],
        layoutSize: mapWidth > 0 && mapWidth < 480 ? '100%' : '96%',
        aspectScale: 0.85,
        silent: true,
        itemStyle: {
          areaColor: emptyColor,
          borderColor: isDark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(55, 48, 40, 0.38)',
          borderWidth: 0.8,
        },
        emphasis: { disabled: true },
        label: {
          show: labelsVisible,
          color: tokens.muted,
          fontSize: mapWidth > 0 && mapWidth < 480 ? 9 : 10,
          formatter: (params: { name?: string }) => {
            const feature = features.find((item) => item.properties.id === params.name)
            return provinceMapShortName(params.name ?? '', feature?.properties.nombre)
          },
        },
      },
      series: [
        {
          type: 'scatter',
          name: CLIMA_MAP_METRIC_LABEL[metric],
          coordinateSystem: 'geo',
          data: plottable.map((row) => {
            const value = mapMetricValue(row, metric) ?? 0
            const selected = selectedSlug === row.slug
            return {
              slug: row.slug,
              name: row.estacion,
              value: [row.lon, row.lat, value] as [number, number, number],
              symbolSize: selected ? 14 : 9,
              itemStyle: {
                borderColor: selected ? tokens.foreground : 'rgba(15, 23, 42, 0.35)',
                borderWidth: selected ? 1.6 : 0.6,
              },
            }
          }),
          z: 10,
          clip: true,
        },
      ],
    }
  }, [geoQuery.data, isDark, labelsVisible, mapWidth, metric, rows, selectedSlug, tokens])

  const onEvents = useMemo(
    () => ({
      click: (params: { data?: { slug?: string } }) => {
        const slug = params.data?.slug
        if (slug) onSelect?.(slug)
      },
    }),
    [onSelect],
  )

  if (geoQuery.isError) {
    return (
      <p className="text-muted-foreground px-2 py-8 text-center font-mono text-xs">
        No se pudo cargar el mapa
      </p>
    )
  }

  if (!option) {
    return (
      <p className="text-muted-foreground px-2 py-8 text-center font-mono text-xs">
        Cargando mapa…
      </p>
    )
  }

  return (
    <div ref={wrapRef} className={cn('relative w-full', className)} style={{ height }}>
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
    </div>
  )
}
