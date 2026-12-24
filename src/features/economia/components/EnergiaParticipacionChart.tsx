import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, useEChartsTheme } from '@/lib/chart-theme'
import { formatMw, formatShare } from '@/features/economia/lib/energia'
import { cn } from '@/lib/utils'

export interface EnergiaParticipacionSlice {
  name: string
  mw: number
  pct: number
  color: string
}

interface EnergiaParticipacionChartProps {
  slices: EnergiaParticipacionSlice[]
  className?: string
  height?: number
}

export function EnergiaParticipacionChart({
  slices,
  className,
  height = 240,
}: EnergiaParticipacionChartProps) {
  const tokens = useChartThemeTokens()
  const chartTheme = useEChartsTheme(tokens)

  const option = useMemo<EChartsOption>(() => {
    return {
      animation: false,
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        formatter: (params: unknown) => {
          const item = params as {
            name?: string
            data?: { mw?: number; pct?: number }
          }
          const mw = item.data?.mw
          const pct = item.data?.pct
          return `${item.name ?? ''}<br/>${formatMw(mw)} · ${formatShare(pct)}`
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['52%', '78%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          label: {
            color: tokens.foreground,
            fontSize: 10,
            fontFamily: 'IBM Plex Mono, monospace',
            formatter: (params: unknown) => {
              const item = params as { name?: string; data?: { pct?: number } }
              return `${item.name ?? ''} ${formatShare(item.data?.pct)}`
            },
          },
          labelLine: { length: 8, length2: 6 },
          data: slices.map((slice) => ({
            name: slice.name,
            value: slice.mw,
            mw: slice.mw,
            pct: slice.pct,
            itemStyle: { color: slice.color },
          })),
        },
      ],
    }
  }, [slices, tokens])

  const summary = slices
    .map((slice) => `${slice.name} ${formatMw(slice.mw)} ${formatShare(slice.pct)}`)
    .join('; ')

  return (
    <div
      role="img"
      aria-label={summary ? `Participación de generación. ${summary}` : undefined}
    >
      <ReactEChartsCore
        theme={chartTheme}
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        className={cn('w-full', className)}
        style={{ height }}
      />
    </div>
  )
}
