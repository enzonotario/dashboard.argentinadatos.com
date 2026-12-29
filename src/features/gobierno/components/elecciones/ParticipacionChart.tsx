import { useMemo } from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import {
  formatEleccionDate,
  formatPct,
  recuentoLabel,
  tipoLabel,
} from '@/features/gobierno/lib/elecciones'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { escapeHtml } from '@/lib/format'
import type { EleccionRecuento, EleccionTipo } from '@/types/elecciones'

export interface ParticipacionPoint {
  id: string
  anio: number
  tipo: EleccionTipo
  fecha: string | null
  participacion: number
  recuento?: EleccionRecuento | null
}

const TIPOS: EleccionTipo[] = ['paso', 'general', 'balotaje']

/** Turnout per election year, one bar series per election type. */
export function ParticipacionChart({
  points,
  height = 240,
}: {
  points: readonly ParticipacionPoint[]
  height?: number
}) {
  const tokens = useChartThemeTokens()
  const theme = useEChartsTheme(tokens)

  const option = useMemo<EChartsOption>(() => {
    const years = [...new Set(points.map((p) => p.anio))].sort((a, b) => a - b)
    const colors: Record<EleccionTipo, string> = {
      paso: tokens.chart3,
      general: tokens.chart1,
      balotaje: tokens.chart2,
    }
    const tipos = TIPOS.filter((tipo) => points.some((p) => p.tipo === tipo))
    const find = (tipo: EleccionTipo, year: number) =>
      points.find((p) => p.tipo === tipo && p.anio === year)

    return {
      animation: false,
      grid: { left: 44, right: 16, top: 32, bottom: 24 },
      legend: { top: 0, left: 0 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (params: unknown) => {
          const list = (Array.isArray(params) ? params : [params]) as Array<{
            dataIndex: number
          }>
          const year = years[list[0]?.dataIndex ?? -1]
          if (year == null) return ''
          const lines = [`<strong>${year}</strong>`]
          for (const tipo of tipos) {
            const point = find(tipo, year)
            if (!point) continue
            lines.push(
              `${escapeHtml(tipoLabel(tipo))} (${formatEleccionDate(point.fecha)}): ${formatPct(point.participacion)}${point.recuento ? ` · ${escapeHtml(recuentoLabel(point.recuento))}` : ''}`,
            )
          }
          return lines.join('<br/>')
        },
      },
      xAxis: { type: 'category', data: years.map(String) },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { formatter: (value: number) => `${value} %` },
      },
      series: tipos.map((tipo) => ({
        name: tipoLabel(tipo),
        type: 'bar' as const,
        color: colors[tipo],
        barMaxWidth: 28,
        data: years.map((year) => find(tipo, year)?.participacion ?? null),
      })),
    }
  }, [points, tokens])

  return (
    <ReactEChartsCore
      echarts={echarts}
      theme={theme}
      option={option}
      notMerge
      style={{ height, width: '100%' }}
    />
  )
}
