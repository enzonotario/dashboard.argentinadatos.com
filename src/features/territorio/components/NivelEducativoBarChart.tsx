import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml, formatNumber } from '@/lib/format'
import {
  formatEducacionPercent,
  type CensoEducacionDistribucionRow,
} from '@/features/territorio/lib/censo-educacion'

interface NivelEducativoBarChartProps {
  rows: CensoEducacionDistribucionRow[]
  selectedId: string | null
  height?: number
}

export function NivelEducativoBarChart({
  rows,
  selectedId,
  height = 320,
}: NivelEducativoBarChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const chartHeight = Math.max(height, rows.length * 18 + 24)

  const option = useMemo<EChartsOption>(() => {
    const ordered = [...rows].reverse()
    return {
      animation: false,
      grid: { left: 4, right: 16, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Sans, sans-serif',
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params]
          const first = items[0] as { dataIndex?: number; value?: number } | undefined
          const row = first?.dataIndex != null ? ordered[first.dataIndex] : undefined
          if (!row) return ''
          return `<strong>${escapeHtml(row.nombre)}</strong><br/>${escapeHtml(
            formatEducacionPercent(row.porcentaje),
          )} · ${escapeHtml(formatNumber(row.personas, { maximumFractionDigits: 0 }))} personas`
        },
      },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          formatter: (value: number) =>
            `${formatNumber(value, { maximumFractionDigits: 0 })} %`,
        },
        splitLine: { lineStyle: { color: tokens.border } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((row) => row.nombre),
        axisLabel: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: 'IBM Plex Sans, sans-serif',
          width: 188,
          overflow: 'truncate',
        },
        axisTick: { show: false },
        axisLine: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: ordered.map((row) => ({
            value: row.porcentaje ?? 0,
            itemStyle: {
              color: row.id === selectedId ? tokens.chart1 : tokens.chart2,
              borderRadius: [0, 2, 2, 0],
            },
          })),
          barMaxWidth: 14,
        },
      ],
    }
  }, [rows, selectedId, tokens])

  return (
    <ReactEChartsCore
      theme={chartTheme}
      echarts={echarts}
      option={option}
      style={{ height: chartHeight, width: '100%' }}
      notMerge
      opts={{ renderer: 'canvas' }}
    />
  )
}
