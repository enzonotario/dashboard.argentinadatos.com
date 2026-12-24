import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useEffect, useMemo, useRef, useState } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  formatCount,
  formatUsdMillions,
  formatUsdMillionsAxis,
  rigiSectorColor,
  type RigiProvinceSectorRow,
  type RigiSectorSeries,
} from '@/features/economia/lib/rigi'

interface RigiProvinceSectorChartProps {
  rows: RigiProvinceSectorRow[]
  series: RigiSectorSeries[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  className?: string
  labelWidth?: number
  /** Stretch the plot to the parent height (used beside the province map). */
  fill?: boolean
}

const FONT = 'IBM Plex Mono, monospace'

export function RigiProvinceSectorChart({
  rows,
  series,
  selectedId,
  onSelect,
  className,
  labelWidth = 118,
  fill = false,
}: RigiProvinceSectorChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const wrapRef = useRef<HTMLDivElement>(null)
  const contentHeight = Math.max(220, rows.length * 22 + 72)
  const [fillHeight, setFillHeight] = useState<number | null>(null)
  const height = fill
    ? Math.max(contentHeight, fillHeight ?? contentHeight)
    : contentHeight

  useEffect(() => {
    if (!fill) return
    const el = wrapRef.current
    if (!el) return
    const update = () => setFillHeight(el.clientHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [fill])

  const option = useMemo<EChartsOption>(() => {
    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 16, top: 48, bottom: 24 },
      legend: {
        top: 0,
        left: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: FONT,
        },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: FONT,
        },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params]
          const first = list[0] as { dataIndex?: number }
          const row = first?.dataIndex != null ? rows[first.dataIndex] : undefined
          if (!row) return ''
          const lines = row.sectors
            .filter((sector) => sector.inversion > 0)
            .map((sector) => `${sector.label}: ${formatUsdMillions(sector.inversion)}`)
          return [
            `<strong>${escapeHtml(row.fullLabel)}</strong> · ${escapeHtml(formatUsdMillions(row.inversion))}`,
            ...lines.map((line) => escapeHtml(line)),
            escapeHtml(`Proyectos: ${formatCount(row.proyectos)}`),
          ].join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        splitNumber: 4,
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: FONT,
          hideOverlap: true,
          formatter: (value: number) => formatUsdMillionsAxis(value),
        },
      },
      yAxis: {
        type: 'category',
        data: rows.map((row) => row.label),
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: FONT,
          width: labelWidth,
          overflow: 'truncate',
        },
      },
      color: series.map((item) => rigiSectorColor(item.key)),
      series: series.map((item) => ({
        type: 'bar' as const,
        name: item.label,
        stack: 'sectores',
        barMaxWidth: 14,
        itemStyle: {
          color: rigiSectorColor(item.key),
          opacity: 1,
        },
        data: rows.map((row) => {
          const amount =
            row.sectors.find((sector) => sector.key === item.key)?.inversion ?? 0
          return {
            value: amount,
            itemStyle: {
              color: rigiSectorColor(item.key),
              opacity: 1,
              borderColor:
                selectedId && row.id === selectedId ? tokens.foreground : undefined,
              borderWidth: selectedId && row.id === selectedId ? 1 : 0,
            },
          }
        }),
        emphasis: { focus: 'series' as const },
      })),
    }
  }, [labelWidth, rows, selectedId, series, tokens])

  const onEvents = useMemo(
    () =>
      onSelect
        ? {
            click: (params: { dataIndex?: number }) => {
              const row = params.dataIndex != null ? rows[params.dataIndex] : undefined
              if (row) onSelect(row.id)
            },
          }
        : undefined,
    [onSelect, rows],
  )

  return (
    <div ref={wrapRef} className={cn('w-full min-w-0', fill && 'h-full', className)}>
      <ReactEChartsCore
        theme={chartTheme}
        echarts={echarts}
        option={option}
        notMerge={false}
        lazyUpdate
        onEvents={onEvents}
        className="w-full min-w-0"
        style={{ height, cursor: onSelect ? 'pointer' : undefined }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  )
}
