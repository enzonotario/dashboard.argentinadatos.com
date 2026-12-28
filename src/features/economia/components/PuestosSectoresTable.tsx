import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { NOT_APPLICABLE, type SectorRow } from '@/features/economia/lib/puestos-trabajo'
import {
  formatPctChange,
  formatRate,
  formatThousands,
} from '@/features/shared/quarterly-labor'
import { cn } from '@/lib/utils'

const METRICS: {
  id: keyof SectorRow
  label: string
  format: (value: number | null) => string
}[] = [
  { id: 'puestos', label: 'Puestos', format: (v) => formatThousands(v, NOT_APPLICABLE) },
  {
    id: 'variacion',
    label: 'Variación interanual',
    format: (v) => (v == null ? 'no dato' : formatPctChange(v)),
  },
  {
    id: 'registrados',
    label: 'Registrados',
    format: (v) => formatThousands(v, NOT_APPLICABLE),
  },
  {
    id: 'noRegistrados',
    label: 'No registrados',
    format: (v) => formatThousands(v, NOT_APPLICABLE),
  },
  {
    id: 'noAsalariados',
    label: 'No asalariados',
    format: (v) => formatThousands(v, NOT_APPLICABLE),
  },
  {
    id: 'pctNoRegistrados',
    label: '% no registrados',
    format: (v) => formatRate(v, NOT_APPLICABLE),
  },
  {
    id: 'participacionSalarial',
    label: 'Participación salarial',
    format: (v) => formatRate(v, NOT_APPLICABLE),
  },
]

function metricColumns(): ColumnDef<SectorRow, unknown>[] {
  return METRICS.map((metric) => ({
    id: metric.id,
    // Undefined keeps missing values last when sorting.
    accessorFn: (row) => row[metric.id] ?? undefined,
    sortUndefined: 'last',
    header: metric.label,
    meta: { align: 'right', numeric: true },
    cell: ({ row }) => {
      const value = row.original[metric.id] as number | null
      return (
        <span
          className={cn('whitespace-nowrap', value == null && 'text-muted-foreground')}
        >
          {metric.format(value)}
        </span>
      )
    },
  }))
}

export function PuestosSectoresTable({
  rows,
  selectedId,
  onSelect,
}: {
  rows: SectorRow[]
  selectedId: string | null
  onSelect: (sectorId: string) => void
}) {
  const columns = useMemo<ColumnDef<SectorRow, unknown>[]>(
    () => [
      {
        accessorKey: 'nombreCorto',
        header: 'Sector',
        cell: ({ row }) => (
          <button
            type="button"
            title={row.original.nombre}
            className="text-left underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              onSelect(row.original.sectorId)
            }}
          >
            {row.original.nombreCorto}
          </button>
        ),
      },
      ...metricColumns(),
    ],
    [onSelect],
  )
  const mobileRows = useMemo(
    () => [...rows].sort((a, b) => (b.puestos ?? -1) - (a.puestos ?? -1)),
    [rows],
  )

  return (
    <>
      <div className="hidden xl:block">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'puestos', desc: true }]}
          onRowClick={(row) => onSelect(row.sectorId)}
          isRowSelected={(row) => row.sectorId === selectedId}
        />
      </div>
      <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
        {mobileRows.map((row) => (
          <li key={row.sectorId}>
            <button
              type="button"
              aria-pressed={row.sectorId === selectedId}
              onClick={() => onSelect(row.sectorId)}
              className={cn(
                'border-border flex w-full min-w-0 flex-col gap-2 rounded-sm border p-2 text-left',
                row.sectorId === selectedId && 'bg-muted/70',
              )}
            >
              <span className="text-xs font-medium">{row.nombre}</span>
              <span className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3 md:grid-cols-2">
                {METRICS.map((metric) => (
                  <span key={metric.id} className="flex min-w-0 flex-col">
                    <span className="text-muted-foreground font-mono text-[9px] uppercase">
                      {metric.label}
                    </span>
                    <span className="font-mono text-xs tabular-nums">
                      {metric.format(row[metric.id] as number | null)}
                    </span>
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function PuestosHistorialTable({
  rows,
  periodLabel,
}: {
  rows: SectorRow[]
  periodLabel: (period: string) => string
}) {
  const columns = useMemo<ColumnDef<SectorRow, unknown>[]>(
    () => [
      {
        accessorKey: 'periodo',
        header: 'Trimestre',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{periodLabel(row.original.periodo)}</span>
        ),
      },
      ...metricColumns(),
    ],
    [periodLabel],
  )
  return (
    <HistorialTable
      data={rows}
      columns={columns}
      initialSorting={[{ id: 'periodo', desc: true }]}
      mobileCards
    />
  )
}
