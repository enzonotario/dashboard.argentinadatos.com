import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { resolveCssColor, useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import { formatCount, type RigiSectorCountRow } from '@/features/economia/lib/rigi'

interface RigiSectorCountChartProps {
  rows: RigiSectorCountRow[]
  className?: string
  labelWidth?: number
}

const FONT = 'IBM Plex Mono, monospace'

export function RigiSectorCountChart({
  rows,
  className,
  labelWidth = 128,
}: RigiSectorCountChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const height = Math.max(180, rows.length * 28 + 56)
  const hasEvaluation = rows.some((row) => row.evaluation != null)

  const option = useMemo<EChartsOption>(() => {
    const approvedColor = resolveCssColor(tokens.chart1, '#3b82f6')
    const evaluationColor = resolveCssColor(tokens.chart2, '#22c55e')
    const labels = rows.map((row) => row.label)

    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 24, top: hasEvaluation ? 28 : 8, bottom: 22 },
      legend: hasEvaluation
        ? {
            top: 0,
            textStyle: {
              color: tokens.foreground,
              fontSize: 10,
              fontFamily: FONT,
            },
          }
        : undefined,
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
          const items = Array.isArray(params) ? params : [params]
          const first = items[0] as { name?: string; dataIndex?: number }
          const row = rows[first.dataIndex ?? -1]
          if (!row) return escapeHtml(first.name ?? '')
          const lines = [`<strong>${escapeHtml(row.label)}</strong>`]
          lines.push(`Aprobados: ${escapeHtml(formatCount(row.approved))}`)
          if (row.evaluation != null) {
            lines.push(`En evaluación: ${escapeHtml(formatCount(row.evaluation))}`)
          }
          return lines.join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: {
          color: tokens.muted,
          fontSize: 9,
          fontFamily: FONT,
          formatter: (value: number) => formatCount(value),
        },
        splitLine: { lineStyle: { color: tokens.border } },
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
          fontFamily: FONT,
          width: labelWidth,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Aprobados',
          barMaxWidth: 12,
          itemStyle: { color: approvedColor },
          data: rows.map((row) => row.approved),
        },
        ...(hasEvaluation
          ? [
              {
                type: 'bar' as const,
                name: 'En evaluación',
                barMaxWidth: 12,
                itemStyle: { color: evaluationColor },
                data: rows.map((row) => row.evaluation ?? 0),
              },
            ]
          : []),
      ],
    }
  }, [hasEvaluation, labelWidth, rows, tokens])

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
