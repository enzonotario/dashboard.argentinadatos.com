import {
  embalseEstadoOf,
  embalseEstadoToneClass,
  embalseGaugeModel,
  formatMsnm,
  type EnergiaEmbalseGaugeBand,
} from '@/features/economia/lib/energia'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { EnergiaEmbalseSnapshot } from '@/types/energia'

const BAND_CLASS: Record<EnergiaEmbalseGaugeBand['tone'], string> = {
  below: 'bg-negative/35',
  normal: 'bg-chart-1/40',
  above: 'bg-chart-3/45',
  outside: 'bg-muted-foreground/20',
}

export function EnergiaEmbalseGauge({ row }: { row: EnergiaEmbalseSnapshot }) {
  const model = embalseGaugeModel(row)
  if (!model) return null
  const estado = embalseEstadoOf(row)
  const markerClass = embalseEstadoToneClass(estado)

  return (
    <div className="min-w-0">
      <div
        className="bg-muted relative h-2.5 rounded-sm"
        role="img"
        aria-label={`${row.nombre}: ${formatMsnm(row.nivelActual)}`}
      >
        {model.bands.map((band) => (
          <span
            key={band.key}
            className={cn('absolute inset-y-0', BAND_CLASS[band.tone])}
            style={{
              left: `${band.fromPct}%`,
              width: `${Math.max(0, band.toPct - band.fromPct)}%`,
            }}
          />
        ))}
        {model.ticks.map((tick) => (
          <span
            key={tick.key}
            className="bg-foreground/35 absolute inset-y-0 w-px"
            style={{ left: `${tick.pct}%` }}
            title={`${tick.label} ${formatMsnm(tick.value)}`}
          />
        ))}
        {model.actualPct != null ? (
          <span
            className={cn(
              'border-background absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border',
              markerClass,
            )}
            style={{ left: `${model.actualPct}%` }}
          />
        ) : null}
      </div>
      <p className="text-muted-foreground mt-0.5 flex flex-wrap gap-x-2 font-mono text-[9px] leading-snug">
        {model.ticks.map((tick) => (
          <span key={tick.key}>
            {tick.label} {formatNumber(tick.value, { maximumFractionDigits: 2 })}
          </span>
        ))}
      </p>
    </div>
  )
}
