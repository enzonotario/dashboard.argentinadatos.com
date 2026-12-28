import type { ReactNode } from 'react'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { MetricCard } from '@/components/metrics/MetricCard'
import type { MetricFormat } from '@/components/metrics/MetricValue'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { cn } from '@/lib/utils'

export function MapKpi({
  label,
  value,
  displayValue,
  format = 'number',
  unit,
  footer,
  footerTitle,
  sources,
  panelKey,
  loading = false,
  className,
  wrapText = false,
}: {
  label: string
  /** Numeric value for MetricCard embeds. Ignored when `displayValue` is set and value is null. */
  value?: number | null
  /** Preformatted value (currency, percents, names). */
  displayValue?: ReactNode
  format?: MetricFormat
  unit?: string
  footer?: ReactNode
  footerTitle?: string
  sources?: PanelSource[]
  panelKey?: string
  loading?: boolean
  className?: string
  /** Wrap long labels and footers instead of truncating them. */
  wrapText?: boolean
}) {
  if (
    !loading &&
    displayValue == null &&
    typeof value === 'number' &&
    Number.isFinite(value)
  ) {
    return (
      <MetricCard
        label={label}
        value={value}
        format={format}
        unit={unit}
        footer={footer}
        footerTitle={footerTitle}
        sources={sources}
        panelKey={panelKey}
        className={cn('h-auto', className)}
        wrapText={wrapText}
      />
    )
  }

  return (
    <div
      data-panel-key={panelKey}
      className={cn(
        'bg-panel border-border flex h-auto min-h-0 flex-col gap-1 overflow-hidden rounded-sm border p-2.5',
        className,
      )}
    >
      <div
        className={cn(
          'text-muted-foreground font-mono text-[10px] tracking-wider uppercase',
          wrapText ? 'leading-snug' : 'truncate',
        )}
      >
        {label}
      </div>
      <div className="truncate font-mono text-sm tabular-nums">
        {loading ? '…' : (displayValue ?? '—')}
      </div>
      {footer ? (
        <div
          className={cn(
            'text-muted-foreground mt-auto font-mono text-[10px]',
            typeof footer === 'string'
              ? wrapText
                ? 'leading-snug'
                : 'truncate'
              : 'space-y-0.5',
          )}
          title={footerTitle ?? (typeof footer === 'string' ? footer : undefined)}
        >
          {footer}
        </div>
      ) : null}
      {sources?.length ? (
        <div className="mt-auto flex flex-wrap gap-1">
          {sources.map((source) => (
            <DataSourceBadge
              key={`${source.name}-${source.url ?? ''}`}
              name={source.name}
              url={source.url}
              size="sm"
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
