import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml, formatDate } from '@/lib/format'
import {
  finiteNumber,
  forecastStamp,
  formatPrecip,
  formatTemp,
} from '@/features/territorio/lib/clima'
import type { ClimaPronosticoPunto } from '@/types/clima'
import { cn } from '@/lib/utils'

interface ClimaPronosticoChartProps {
  points: readonly ClimaPronosticoPunto[]
  height?: number
  className?: string
}

export function ClimaPronosticoChart({
  points,
  height = 280,
  className,
}: ClimaPronosticoChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)

  const option = useMemo<EChartsOption>(() => {
    const stamps = points.map((point) => forecastStamp(point))
    const temps = points.map((point) => finiteNumber(point.temperatura))
    const precip = points.map((point) => finiteNumber(point.precipitacion) ?? 0)
    return {
      animation: false,
      grid: { left: 44, right: 44, top: 28, bottom: 36 },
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
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Sans, sans-serif',
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params]
          const first = items[0] as { axisValue?: string } | undefined
          const stamp = first?.axisValue ?? ''
          const [fecha, hora] = stamp.split(' ')
          const title = fecha
            ? `${formatDate(fecha, 'dd/MM')} ${hora ?? ''}`.trim()
            : stamp
          const lines = [`<strong>${escapeHtml(title)}</strong>`]
          for (const item of items as Array<{
            seriesName?: string
            data?: number | null
          }>) {
            const name = item.seriesName ?? ''
            const value = item.data
            if (name.startsWith('Temp')) {
              lines.push(`${escapeHtml(name)}: ${escapeHtml(formatTemp(value ?? null))}`)
            } else {
              lines.push(
                `${escapeHtml(name)}: ${escapeHtml(formatPrecip(value ?? null))}`,
              )
            }
          }
          return lines.join('<br/>')
        },
      },
      xAxis: {
        type: 'category',
        data: stamps,
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
          formatter: (value: string) => {
            const [fecha, hora] = value.split(' ')
            if (!fecha) return value
            if (!hora || hora === '00:00') return formatDate(fecha, 'dd/MM')
            return ''
          },
          interval: 7,
        },
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
      },
      yAxis: [
        {
          type: 'value',
          name: '°C',
          nameTextStyle: { color: tokens.muted, fontSize: 10 },
          axisLabel: {
            color: tokens.muted,
            fontSize: 10,
            fontFamily: 'IBM Plex Mono, monospace',
          },
          splitLine: { lineStyle: { color: tokens.border, opacity: 0.6 } },
        },
        {
          type: 'value',
          name: 'mm',
          nameTextStyle: { color: tokens.muted, fontSize: 10 },
          min: 0,
          axisLabel: {
            color: tokens.muted,
            fontSize: 10,
            fontFamily: 'IBM Plex Mono, monospace',
          },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Temperatura',
          type: 'line',
          data: temps,
          yAxisIndex: 0,
          showSymbol: false,
          lineStyle: { width: 1.8, color: tokens.chart4 },
          itemStyle: { color: tokens.chart4 },
        },
        {
          name: 'Precipitación',
          type: 'bar',
          data: precip,
          yAxisIndex: 1,
          barMaxWidth: 10,
          itemStyle: { color: tokens.chart1, opacity: 0.75 },
        },
      ],
    }
  }, [points, tokens])

  return (
    <ReactEChartsCore
      theme={chartTheme}
      echarts={echarts}
      option={option}
      notMerge
      className={cn('w-full', className)}
      style={{ height }}
      opts={{ renderer: 'canvas' }}
    />
  )
}
