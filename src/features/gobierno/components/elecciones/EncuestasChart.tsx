import { useMemo, useState } from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import {
  formatPollDates,
  formatPollPct,
  formatPollSample,
  MIN_POLLS_VISIBLE,
  scenarioLabel,
  type PollRow,
  type PollSeries,
  type PollSymbol,
} from '@/features/gobierno/lib/elecciones-encuestas'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { escapeHtml, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const SYMBOL_PATHS: Record<PollSymbol, string> = {
  circle: 'M5 0a5 5 0 1 0 0 10A5 5 0 0 0 5 0Z',
  triangle: 'M5 0l5 10H0Z',
  rect: 'M0.5 0.5h9v9h-9Z',
  diamond: 'M5 0l5 5-5 5-5-5Z',
  roundRect:
    'M2.5 0.5h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z',
  pin: 'M5 10C3 7 1 5.5 1 4a4 4 0 0 1 8 0c0 1.5-2 3-4 6Z',
  arrow: 'M5 0l5 10-5-2.5L0 10Z',
}

/** Marker matching the ECharts symbol of a poll series. */
export function PollMarker({
  series,
  className,
}: {
  series: Pick<PollSeries, 'color' | 'symbol'>
  className?: string
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 10 10"
      className={cn('inline-block size-2.5 shrink-0', className)}
    >
      <path
        d={SYMBOL_PATHS[series.symbol]}
        fill={series.color}
        className="stroke-foreground/20"
        strokeWidth={0.8}
      />
    </svg>
  )
}

interface PollPoint {
  value: [number, number]
  rowIndex: number
  seriesIndex: number
}

function dayTime(date: string): number {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number)
  return new Date(y!, (m ?? 1) - 1, d ?? 1).getTime()
}

/** Individual polls as points. No average or trend is drawn on purpose. */
export function EncuestasChart({
  rows,
  series,
  height = 380,
}: {
  rows: readonly PollRow[]
  series: readonly PollSeries[]
  height?: number
}) {
  const tokens = useChartThemeTokens()
  const theme = useEChartsTheme(tokens)
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})

  const visible = useMemo(
    () =>
      new Set(
        series
          .filter((s) => overrides[s.id] ?? s.count >= MIN_POLLS_VISIBLE)
          .map((s) => s.id),
      ),
    [series, overrides],
  )

  const option = useMemo<EChartsOption>(() => {
    const times = rows.map((row) => dayTime(row.poll.hasta))
    const first = Math.min(...times)
    const last = Math.max(...times)
    const pad = Math.max((last - first) * 0.03, 7 * 86_400_000)
    return {
      animation: false,
      grid: { left: 44, right: 16, top: 12, bottom: 28 },
      tooltip: {
        trigger: 'item',
        confine: true,
        formatter: (params: unknown) => {
          const point = (params as { data?: PollPoint }).data
          if (!point) return ''
          const row = rows[point.rowIndex]
          const s = series[point.seriesIndex]
          if (!row || !s) return ''
          const result = row.results.get(s.id)
          const scenario = scenarioLabel(row)
          const lines = [
            `<strong>${escapeHtml(s.nombre)}: ${formatPollPct(point.value[1])}</strong>`,
            `Encuestadora: ${escapeHtml(row.poll.encuestadora)}`,
            `Campo: ${formatPollDates(row.poll)}`,
            `Muestra: ${formatPollSample(row.poll.muestra)}`,
          ]
          if (scenario) lines.push(scenario)
          if (result?.inhabilitado) lines.push('Inhabilitado para ser candidato')
          return lines.join('<br/>')
        },
      },
      xAxis: {
        type: 'time',
        min: first - pad,
        max: last + pad,
        axisLabel: {
          hideOverlap: true,
          formatter: (value: number) => formatDate(new Date(value), 'MMM yy'),
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        axisLabel: { formatter: (value: number) => `${value} %` },
      },
      series: series.flatMap((s, seriesIndex) =>
        !visible.has(s.id)
          ? []
          : [
              {
                id: s.id,
                name: s.nombre,
                type: 'scatter' as const,
                symbol: s.symbol,
                symbolSize: s.symbol === 'diamond' || s.symbol === 'pin' ? 11 : 9,
                itemStyle: {
                  color: s.color,
                  opacity: 0.9,
                  borderColor: tokens.popover,
                  borderWidth: 0.8,
                },
                emphasis: { focus: 'series' as const, scale: 1.4 },
                data: rows.flatMap<PollPoint>((row, rowIndex) => {
                  const result = row.results.get(s.id)
                  return result
                    ? [
                        {
                          value: [dayTime(row.poll.hasta), result.porcentaje],
                          rowIndex,
                          seriesIndex,
                        },
                      ]
                    : []
                }),
              },
            ],
      ),
    }
  }, [rows, series, visible, tokens])

  return (
    <div className="min-w-0 space-y-2">
      <ul
        aria-label="Series del gráfico"
        className="flex flex-wrap gap-x-1 gap-y-1 font-mono text-[10px]"
      >
        {series.map((s) => {
          const on = visible.has(s.id)
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={on}
                title={`${s.espacio && s.espacio !== s.nombre ? `${s.espacio} · ` : ''}${s.count} ${s.count === 1 ? 'encuesta' : 'encuestas'}`}
                onClick={() => setOverrides((prev) => ({ ...prev, [s.id]: !on }))}
                className={cn(
                  'hover:bg-muted inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5',
                  on ? 'text-foreground' : 'text-muted-foreground opacity-60',
                )}
              >
                <PollMarker series={s} className={on ? undefined : 'grayscale'} />
                <span className={on ? undefined : 'line-through'}>{s.nombre}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <ReactEChartsCore
        echarts={echarts}
        theme={theme}
        option={option}
        notMerge
        style={{ height, width: '100%' }}
      />
    </div>
  )
}
