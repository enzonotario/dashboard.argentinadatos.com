import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme, resolveCssColor } from '@/lib/chart-theme'
import { formatArsPrice, formatAxisCompact } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  CANASTA_CRIANZA_TRAMO_LABEL,
} from '@/features/economia/lib/canastas'
import type { CanastaCrianzaPunto } from '@/types/canastas'

export function CanastaCrianzaStackedChart({
  rows,
  className,
  height = 260,
}: {
  rows: CanastaCrianzaPunto[]
  className?: string
  height?: number
}) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)

  const option = useMemo<EChartsOption>(() => {
    const bienes = resolveCssColor(tokens.chart1, '#3b82f6')
    const cuidado = resolveCssColor(tokens.chart2, '#22c55e')
    const labels = rows.map(
      (row) =>
        CANASTA_CRIANZA_TRAMO_LABEL[row.tramo as keyof typeof CANASTA_CRIANZA_TRAMO_LABEL] ??
        row.tramo,
    )

    return {
      animation: false,
      grid: { left: 8, right: 12, top: 28, bottom: 28, containLabel: true },
      legend: {
        top: 0,
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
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
          fontFamily: 'IBM Plex Mono, monospace',
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params]
          const first = items[0] as { name?: string; dataIndex?: number }
          const row = first?.dataIndex != null ? rows[first.dataIndex] : undefined
          const lines = items.map((item) => {
            const point = item as { seriesName?: string; value?: number }
            const n = typeof point.value === 'number' ? point.value : Number(point.value)
            return `${point.seriesName ?? ''}: ${Number.isFinite(n) ? formatArsPrice(n) : '—'}`
          })
          const total = row ? `<br/>Total: ${formatArsPrice(row.total)}` : ''
          return `${first?.name ?? ''}<br/>${lines.join('<br/>')}${total}`
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisTick: { show: false },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          interval: 0,
        },
      },
      yAxis: {
        type: 'value',
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          formatter: (value: number) => formatAxisCompact(value),
        },
      },
      series: [
        {
          name: 'Bienes y servicios',
          type: 'bar',
          stack: 'crianza',
          data: rows.map((row) => row.bienesServicios),
          itemStyle: { color: bienes },
          barMaxWidth: 36,
        },
        {
          name: 'Cuidado',
          type: 'bar',
          stack: 'crianza',
          data: rows.map((row) => row.cuidado),
          itemStyle: { color: cuidado },
          barMaxWidth: 36,
        },
      ],
    }
  }, [rows, tokens])

  return (
    <ReactEChartsCore
      theme={chartTheme}
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      className={cn('w-full min-w-0', className)}
      style={{ height }}
    />
  )
}
