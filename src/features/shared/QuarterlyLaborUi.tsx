import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from '@phosphor-icons/react'
import { MapSelect } from '@/components/map-explorer'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { MetricCard } from '@/components/metrics/MetricCard'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { Skeleton } from '@/components/ui/skeleton'
import {
  formatPctChange,
  formatPpChange,
  INDEC_FOOTNOTE,
  isNumber,
  NO_DATA,
  round1,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'

interface QuarterKpiProps {
  label: string
  panelKey: string
  value: number | null | undefined
  /** `thousands` for levels in thousands, `rate` for percentages. */
  kind: 'thousands' | 'rate'
  change: number | null
  invert?: boolean
  footer?: ReactNode
  sources: PanelSource[]
  loading?: boolean
  error?: boolean
}

/** KPI card for a quarterly labor indicator with its year-over-year change. */
export function QuarterKpi({
  label,
  panelKey,
  value,
  kind,
  change,
  invert = false,
  footer,
  sources,
  loading = false,
  error = false,
}: QuarterKpiProps) {
  if (loading || error || !isNumber(value)) {
    return (
      <div
        data-panel-key={panelKey}
        className="bg-panel border-border flex h-full min-w-0 flex-col gap-1.5 rounded-sm border p-2.5"
      >
        <div className="text-muted-foreground font-mono text-[10px] leading-snug tracking-wider uppercase">
          {label}
        </div>
        {loading ? (
          <Skeleton className="h-6 w-24" />
        ) : (
          <p
            className={cn(
              'font-mono text-[11px]',
              error ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {error ? 'Error al cargar' : NO_DATA}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-1">
          {sources.map((source) => (
            <DataSourceBadge
              key={source.name}
              name={source.name}
              url={source.url}
              size="sm"
            />
          ))}
        </div>
      </div>
    )
  }

  const rate = kind === 'rate'
  return (
    <MetricCard
      label={label}
      panelKey={panelKey}
      value={rate ? round1(value) : Math.round(value)}
      unit={rate ? '%' : 'mil'}
      change={change ?? undefined}
      changeAsPercent={!rate}
      changeInvert={invert}
      changeFormatted={
        change == null
          ? undefined
          : rate
            ? formatPpChange(change)
            : formatPctChange(change)
      }
      changeLabel={YOY_LABEL}
      footer={
        change == null ? (
          <>
            Sin comparación {YOY_LABEL}. {footer}
          </>
        ) : (
          footer
        )
      }
      sources={sources}
      wrapText
      className="min-w-0"
    />
  )
}

export function LaborNote({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p className={cn('text-muted-foreground text-[11px] leading-snug', className)}>
      {children}
    </p>
  )
}

export function ProvisionalNote({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted-foreground flex items-start gap-1.5 text-[11px] leading-snug">
      <span
        aria-hidden
        className="border-muted-foreground bg-muted-foreground/15 mt-0.5 size-3 shrink-0 border-l border-dashed"
      />
      <span>{children}</span>
    </p>
  )
}

export function LaborFootnote() {
  return (
    <p className="text-muted-foreground mt-auto font-mono text-[10px] leading-snug">
      {INDEC_FOOTNOTE}
    </p>
  )
}

export function LaborSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly { id: string; label: string }[]
  className?: string
}) {
  return (
    <label
      className={cn(
        'text-muted-foreground flex w-full min-w-0 flex-col gap-1 font-mono text-[10px] uppercase sm:w-auto sm:flex-row sm:items-center sm:gap-2',
        className,
      )}
      {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
    >
      <span className="shrink-0">{label}</span>
      <MapSelect
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="normal-case sm:w-80"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </MapSelect>
    </label>
  )
}

export function LaborCrossLink({
  to,
  label,
  children,
}: {
  to: '/sociedad/empleo' | '/economia/puestos-trabajo'
  label: string
  children: ReactNode
}) {
  return (
    <div className="bg-panel border-border flex min-w-0 flex-col gap-1 rounded-sm border px-2.5 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <p className="text-muted-foreground leading-snug">{children}</p>
      <Link
        to={to}
        className="text-foreground inline-flex shrink-0 items-center gap-1 font-mono text-[11px] underline underline-offset-2"
      >
        {label}
        <ArrowRight aria-hidden className="size-3" />
      </Link>
    </div>
  )
}

export function LaborSourceNotes({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null
  return (
    <details className="text-muted-foreground text-[11px] leading-snug">
      <summary className="cursor-pointer font-mono text-[10px] uppercase">
        Notas de INDEC
      </summary>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-4">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </details>
  )
}
