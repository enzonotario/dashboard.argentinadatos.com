import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapChromeControls } from '@/components/charts/MapChromeControls'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import {
  choroplethFillColor,
  formatMapUnitLabel,
  isNameOnlyMapWidth,
  mapLabelPaintForFill,
  mapLabelStateStyle,
  mapLabelTextStyle,
  provinceMapShortName,
} from '@/lib/map-labels'
import type { ProvinciaRankingRow } from '@/types/territorio'
import { cn } from '@/lib/utils'

const MAP_NAME = 'argentina-provincias'

/** Source/license: see src/features/territorio/data/SOURCE.txt */
const GEOJSON_URL = new URL('../data/provincias.json', import.meta.url).href

interface ProvinciasMapProps {
  rows: ProvinciaRankingRow[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  className?: string
  height?: number
  /** Initial visibility of on-map labels. Default true. */
  showLabels?: boolean
}

export function ProvinciasMap({
  rows,
  selectedId,
  onSelect,
  className,
  height = 420,
  showLabels = true,
}: ProvinciasMapProps) {
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const [labelsVisible, setLabelsVisible] = useState(showLabels)
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  const nameOnlyLabels = isNameOnlyMapWidth(mapWidth)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(GEOJSON_URL)
        if (!res.ok) throw new Error(`GeoJSON HTTP ${res.status}`)
        const geo = await res.json()
        echarts.registerMap(MAP_NAME, geo)
        if (!cancelled) setReady(true)
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Error al cargar mapa')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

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
  }, [ready])

  const formatPoblacion = useCallback(
    (value: number) => Math.round(value).toLocaleString('es-AR'),
    [],
  )

  const option = useMemo<EChartsMapOption>(() => {
    const finite = rows
      .map((r) => r.poblacion)
      .filter((value): value is number => value != null && Number.isFinite(value))
    const fillMin = finite.length ? Math.min(...finite) : 0
    const fillMax = finite.length ? Math.max(...finite) : 1
    const ramp = ['#e8eefc', tokens.chart1]
    const highlightPaint = mapLabelPaintForFill(tokens.chart3)
    const data = rows.map((r) => {
      const hasValue = r.poblacion != null && Number.isFinite(r.poblacion)
      const selected = selectedId === r.id
      const fill = selected
        ? tokens.chart3
        : choroplethFillColor({
            painted: hasValue ? (r.poblacion as number) : undefined,
            hasValue,
            emptyColor: tokens.border,
            ramp,
            piecewise: false,
            min: fillMin,
            max: fillMax === fillMin ? fillMin + 1 : fillMax,
          })
      const paint = mapLabelPaintForFill(fill)
      return {
        name: r.nombre,
        value: hasValue ? (r.poblacion as number) : undefined,
        id: r.id,
        raw: hasValue ? r.poblacion : null,
        selected,
        label: { show: labelsVisible && hasValue, ...paint },
        emphasis: { label: { ...highlightPaint } },
        select: { label: { ...highlightPaint } },
      }
    })

    return {
      animation: false,
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { name?: string; data?: { raw?: number | null } }
          const raw = p.data?.raw
          if (raw == null || !Number.isFinite(raw)) {
            return `${p.name ?? ''}: sin dato`
          }
          return `${p.name}<br/>Población: ${formatPoblacion(raw)}`
        },
      },
      visualMap: {
        min: finite.length ? Math.min(...finite) : 0,
        max: finite.length ? Math.max(...finite) : 1,
        left: 8,
        bottom: 8,
        text: ['Mayor', 'Menor'],
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        inRange: {
          color: ['#e8eefc', tokens.chart1],
        },
        calculable: false,
        itemWidth: 10,
        itemHeight: 80,
      },
      series: [
        {
          id: 'provincias',
          name: 'Población',
          type: 'map',
          map: MAP_NAME,
          roam: true,
          scaleLimit: { min: 0.8, max: 8 },
          selectedMode: 'single',
          nameProperty: 'nombre',
          data,
          itemStyle: {
            borderColor: tokens.border,
            borderWidth: 0.6,
          },
          label: {
            show: labelsVisible,
            ...mapLabelTextStyle(isDark, nameOnlyLabels),
            formatter: (params: unknown) => {
              const p = params as {
                name?: string
                data?: { id?: string; raw?: number | null }
              }
              const short = provinceMapShortName(p.data?.id ?? '', p.name)
              return formatMapUnitLabel(
                short,
                p.data?.raw,
                formatPoblacion,
                nameOnlyLabels,
              )
            },
          },
          labelLayout: labelsVisible ? { hideOverlap: false } : undefined,
          emphasis: {
            label: mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
            itemStyle: { areaColor: tokens.chart3 },
          },
          select: {
            itemStyle: { areaColor: tokens.chart3 },
            label: mapLabelStateStyle(isDark, nameOnlyLabels, labelsVisible),
          },
        },
      ],
    }
  }, [
    rows,
    tokens,
    labelsVisible,
    selectedId,
    isDark,
    nameOnlyLabels,
    formatPoblacion,
  ])

  const resetRoam = useCallback(() => {
    chartRef.current?.getEchartsInstance()?.setOption({
      series: [{ id: 'provincias', zoom: 1, center: null }],
    })
  }, [])

  const onEvents = useMemo(
    () => ({
      click: (params: { data?: { id?: string }; name?: string }) => {
        const id =
          params.data?.id ?? rows.find((r) => r.nombre === params.name)?.id
        if (id && onSelect) onSelect(id)
      },
    }),
    [onSelect, rows],
  )

  if (loadError) {
    return (
      <div
        className={cn('text-destructive flex items-center justify-center font-mono text-xs', className)}
        style={{ height }}
      >
        {loadError}
      </div>
    )
  }

  if (!ready) {
    return (
      <div
        className={cn('text-muted-foreground flex items-center justify-center font-mono text-xs', className)}
        style={{ height }}
      >
        Cargando mapa…
      </div>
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
      {selectedId ? (
        <span className="sr-only">Provincia seleccionada: {selectedId}</span>
      ) : null}
    </div>
  )
}
