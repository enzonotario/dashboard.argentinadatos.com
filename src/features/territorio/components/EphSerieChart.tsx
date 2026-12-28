import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { formatEphPercent } from '@/features/territorio/lib/eph-mapa'

interface EphSerieChartProps {
  title: string
  points: Array<{ date: string; value: number }>
}

export function EphSerieChart({ title, points }: EphSerieChartProps) {
  if (points.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">Sin serie para este aglomerado.</p>
    )
  }

  return (
    <div>
      <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
        {title}
      </div>
      <TimeSeriesChart
        series={[
          {
            id: 'eph-serie',
            name: title,
            data: points,
            showSymbol: false,
          },
        ]}
        height={160}
        dateGranularity={points[0]!.date.includes('-S') ? 'semester' : 'quarter'}
        spacedQuarterLabels
        showLegend={false}
        formatValue={(value) => formatEphPercent(value)}
      />
    </div>
  )
}
