import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  PBG_PROVINCIAS_SECTOR_COLOR,
  PBG_PROVINCIAS_SECTOR_SHORT,
  formatSharePct,
  type PbgProvinciasSectorSeriesId,
  type ProvinciaSectorShareRow,
} from '@/features/economia/lib/pbg-provincias'

interface ProvinceSectorStackedChartProps {
  rows: ProvinciaSectorShareRow[]
  seriesIds: readonly PbgProvinciasSectorSeriesId[]
  selectedId?: string | null
  className?: string
  labelWidth?: number
}

const FONT = 'IBM Plex Mono, monospace'

export function ProvinceSectorStackedChart({
  rows,
  seriesIds,
  selectedId,
  className,
  labelWidth = 118,
}: ProvinceSectorStackedChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)
  const height = Math.max(220, rows.length * 22 + 72)

  const option = useMemo<EChartsOption>(() => {
    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 16, top: 36, bottom: 24 },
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
          const lines = seriesIds.map((seriesId) => {
            const share = row.shares[seriesId] ?? 0
            return `${PBG_PROVINCIAS_SECTOR_SHORT[seriesId]}: ${formatSharePct(share)}`
          })
          return [
            `<strong>${escapeHtml(row.fullLabel)}</strong>`,
            ...lines.map((line) => escapeHtml(line)),
          ].join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        splitNumber: 4,
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: FONT,
          hideOverlap: true,
          formatter: (value: number) => `${value} %`,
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
      color: seriesIds.map((seriesId) => PBG_PROVINCIAS_SECTOR_COLOR[seriesId]),
      series: seriesIds.map((seriesId) => ({
        type: 'bar' as const,
        name: PBG_PROVINCIAS_SECTOR_SHORT[seriesId],
        stack: 'sectores',
        barMaxWidth: 14,
        itemStyle: {
          color: PBG_PROVINCIAS_SECTOR_COLOR[seriesId],
          opacity: 1,
        },
        data: rows.map((row) => ({
          value: row.shares[seriesId] ?? 0,
          itemStyle: {
            color: PBG_PROVINCIAS_SECTOR_COLOR[seriesId],
            opacity: 1,
            borderColor:
              selectedId && row.id === selectedId ? tokens.foreground : undefined,
            borderWidth: selectedId && row.id === selectedId ? 1 : 0,
          },
        })),
        emphasis: { focus: 'series' as const },
      })),
    }
  }, [labelWidth, rows, selectedId, seriesIds, tokens])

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
