import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, resolveCssColor } from '@/lib/chart-theme'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface HorizontalBarItem {
  label: string
  value: number
  highlight?: boolean
  /** Full name for the tooltip when `label` is shortened. */
  fullLabel?: string
}

interface HorizontalBarChartProps {
  items: HorizontalBarItem[]
  className?: string
  height?: number
  unit?: string
  valueFormatter?: (value: number) => string
  /** Compact formatter for x-axis ticks. Defaults to `valueFormatter`. */
  axisFormatter?: (value: number) => string
  /** Suggested number of x-axis ticks. */
  splitNumber?: number
  /** Category label column width (px). */
  labelWidth?: number
}

export function HorizontalBarChart({
  items,
  className,
  height,
  unit = '%',
  valueFormatter,
  axisFormatter,
  splitNumber,
  labelWidth = 88,
}: HorizontalBarChartProps) {
  const tokens = useChartThemeTokens()
  const resolvedHeight = height ?? Math.max(180, items.length * 22 + 40)

  const option = useMemo<EChartsOption>(() => {
    const fmt = valueFormatter ?? ((n: number) => formatNumber(n))
    const axisFmt = axisFormatter ?? fmt
    const base = resolveCssColor(tokens.chart1, '#3b82f6')
    const best = resolveCssColor(tokens.chart2, '#22c55e')
    const labels = items.map((i) => i.label)
    const values = items.map((i) => i.value)

    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 56, top: 8, bottom: 22 },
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
          const rows = Array.isArray(params) ? params : [params]
          const first = rows[0] as {
            dataIndex?: number
            value?: number
            name?: string
          }
          const item = first?.dataIndex != null ? items[first.dataIndex] : undefined
          const title = item?.fullLabel ?? item?.label ?? first?.name ?? ''
          const n = typeof first?.value === 'number' ? first.value : Number(first?.value)
          const valueText = Number.isFinite(n)
            ? `${fmt(n)}${unit ? ` ${unit}` : ''}`
            : '—'
          return `${title}<br/>${valueText}`
        },
      },
      xAxis: {
        type: 'value',
        ...(splitNumber != null ? { splitNumber } : {}),
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
          formatter: (v: number) => axisFmt(v),
        },
      },
      yAxis: {
        type: 'category',
        data: labels,
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          width: labelWidth,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'bar',
          data: values.map((v, i) => ({
            value: v,
            itemStyle: {
              color: items[i]?.highlight ? best : base,
              borderRadius: [0, 2, 2, 0],
            },
          })),
          barMaxWidth: 14,
          label: {
            show: true,
            position: 'right',
            formatter: (p) => {
              const n = typeof p.value === 'number' ? p.value : Number(p.value)
              return Number.isFinite(n) ? `${fmt(n)}${unit}` : '—'
            },
            color: tokens.muted,
            fontSize: 9,
            fontFamily: 'IBM Plex Mono, monospace',
          },
        },
      ],
    }
  }, [axisFormatter, items, labelWidth, splitNumber, tokens, unit, valueFormatter])

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      className={cn('w-full min-w-0', className)}
      style={{ height: resolvedHeight }}
    />
  )
}
