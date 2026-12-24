import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml, formatUsdTrade, formatUsdTradeAxis } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  EXPORTACIONES_PROVINCIAS_RUBRO_COLOR,
  EXPORTACIONES_PROVINCIAS_RUBRO_LABEL,
  EXPORTACIONES_PROVINCIAS_RUBROS,
  type ProvinciaRubroRow,
} from '@/features/economia/lib/exportaciones-provincias'

interface ProvinceRubroStackedChartProps {
  rows: ProvinciaRubroRow[]
  selectedId?: string | null
  className?: string
  labelWidth?: number
}

const FONT = 'IBM Plex Mono, monospace'

export function ProvinceRubroStackedChart({
  rows,
  selectedId,
  className,
  labelWidth = 118,
}: ProvinceRubroStackedChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const height = Math.max(220, rows.length * 22 + 56)

  const option = useMemo<EChartsOption>(() => {
    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 16, top: 28, bottom: 24 },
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
          const lines = EXPORTACIONES_PROVINCIAS_RUBROS.map((rubro) => {
            const value = row[rubro]
            const share = row.total > 0 ? (value / row.total) * 100 : 0
            return `${EXPORTACIONES_PROVINCIAS_RUBRO_LABEL[rubro]}: ${formatUsdTrade(value)} (${share.toLocaleString('es-AR', { maximumFractionDigits: 1 })} %)`
          })
          return [
            `<strong>${escapeHtml(row.fullLabel)}</strong> · ${escapeHtml(formatUsdTrade(row.total))}`,
            ...lines.map((line) => escapeHtml(line)),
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
          formatter: (value: number) => formatUsdTradeAxis(value),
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
      color: EXPORTACIONES_PROVINCIAS_RUBROS.map(
        (rubro) => EXPORTACIONES_PROVINCIAS_RUBRO_COLOR[rubro],
      ),
      series: EXPORTACIONES_PROVINCIAS_RUBROS.map((rubro) => ({
        type: 'bar' as const,
        name: EXPORTACIONES_PROVINCIAS_RUBRO_LABEL[rubro],
        stack: 'rubros',
        barMaxWidth: 14,
        itemStyle: {
          color: EXPORTACIONES_PROVINCIAS_RUBRO_COLOR[rubro],
          opacity: 1,
        },
        data: rows.map((row) => ({
          value: row[rubro],
          itemStyle: {
            color: EXPORTACIONES_PROVINCIAS_RUBRO_COLOR[rubro],
            opacity: 1,
            borderColor:
              selectedId && row.id === selectedId ? tokens.foreground : undefined,
            borderWidth: selectedId && row.id === selectedId ? 1 : 0,
          },
        })),
        emphasis: { focus: 'series' as const },
      })),
    }
  }, [labelWidth, rows, selectedId, tokens])

  return (
    <ReactEChartsCore
      theme={chartTheme}
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      className={cn('w-full min-w-0', className)}
      style={{ height }}
      opts={{ renderer: 'canvas' }}
    />
  )
}
