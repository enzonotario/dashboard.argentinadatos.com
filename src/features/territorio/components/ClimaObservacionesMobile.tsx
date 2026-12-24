import type { SortingState } from '@tanstack/react-table'
import { ArrowDown, ArrowUp } from '@phosphor-icons/react'
import { MapSelect } from '@/components/map-explorer'
import { Button } from '@/components/ui/button'
import {
  CLIMA_OBSERVATION_SORT_OPTIONS,
  climaObservationSortLabel,
  formatObservationMobileMetrics,
  formatObservationMobilePlace,
  formatTemp,
} from '@/features/territorio/lib/clima'
import { cn } from '@/lib/utils'
import type { ClimaEstadoRow } from '@/types/clima'

interface ClimaObservacionesSortControlsProps {
  sorting: SortingState
  onSortingChange: (sorting: SortingState) => void
}

export function ClimaObservacionesSortControls({
  sorting,
  onSortingChange,
}: ClimaObservacionesSortControlsProps) {
  const current = sorting[0] ?? { id: 'estacion', desc: false }
  const known = CLIMA_OBSERVATION_SORT_OPTIONS.some(
    (option) => option.id === current.id,
  )
  const options = known
    ? CLIMA_OBSERVATION_SORT_OPTIONS
    : [
        ...CLIMA_OBSERVATION_SORT_OPTIONS,
        { id: current.id, label: climaObservationSortLabel(current.id) },
      ]

  return (
    <div className="mt-2 flex items-center gap-1 sm:hidden">
      <MapSelect
        value={current.id}
        onChange={(event) =>
          onSortingChange([{ id: event.target.value, desc: current.desc }])
        }
        aria-label="Ordenar observaciones"
        className="min-w-0 flex-1"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </MapSelect>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className="rounded-sm"
        aria-label={current.desc ? 'Orden descendente' : 'Orden ascendente'}
        onClick={() =>
          onSortingChange([{ id: current.id, desc: !current.desc }])
        }
      >
        {current.desc ? <ArrowDown /> : <ArrowUp />}
      </Button>
    </div>
  )
}

interface ClimaObservacionesMobileListProps {
  rows: readonly ClimaEstadoRow[]
  selectedSlug: string
  onSelect: (slug: string) => void
}

export function ClimaObservacionesMobileList({
  rows,
  selectedSlug,
  onSelect,
}: ClimaObservacionesMobileListProps) {
  if (rows.length === 0) {
    return (
      <p className="text-muted-foreground px-1 py-3 font-mono text-[11px] sm:hidden">
        No hay estaciones para esa búsqueda.
      </p>
    )
  }

  return (
    <ul className="sm:hidden">
      {rows.map((row) => {
        const place = formatObservationMobilePlace(row)
        const metrics = formatObservationMobileMetrics(row)
        const selected = row.slug === selectedSlug
        return (
          <li key={row.slug}>
            <button
              type="button"
              className={cn(
                'hover:bg-muted/40 flex w-full min-w-0 flex-col gap-0.5 border-b border-border/60 px-1 py-1.5 text-left',
                selected && 'bg-muted/70',
              )}
              onClick={() => onSelect(row.slug)}
            >
              <span className="flex min-w-0 items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-xs">{row.estacion}</span>
                <span className="text-foreground shrink-0 font-mono text-sm font-medium tabular-nums">
                  {formatTemp(row.temperatura)}
                </span>
              </span>
              {place ? (
                <span className="text-muted-foreground min-w-0 truncate text-[11px]">
                  {place}
                </span>
              ) : null}
              {metrics ? (
                <span className="text-muted-foreground font-mono text-[10px] leading-snug tabular-nums">
                  {metrics}
                </span>
              ) : null}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
