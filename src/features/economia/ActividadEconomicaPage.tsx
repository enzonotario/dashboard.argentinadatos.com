import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell } from '@/components/tables/DashboardTable'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import { EmaeSectorSection } from '@/features/economia/components/EmaeSectorSection'
import {
  EMAE_FOOTNOTE,
  EMAE_SOURCE_META,
  emaeDesestacionalizadaPoints,
  emaeOriginalPoints,
} from '@/features/economia/lib/actividad-emae'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useActividadEmae } from '@/hooks/economia'
import { formatSeriesDate } from '@/lib/date-granularity'
import { formatNumber } from '@/lib/format'
import { ACTIVIDAD_EMAE_SOURCES } from '@/services/actividad-emae'
import { emaeYoySeries } from '@/services/economia'
import type { ChartRange } from '@/types/economia'

interface EmaeRow {
  date: string
  value: number
  yoy: number | null
}

export function ActividadEconomicaPage() {
  const [range, setRange] = useState<ChartRange>('5A')
  const emae = useActividadEmae()
  const rows = emae.data

  const points = useMemo(() => emaeDesestacionalizadaPoints(rows ?? []), [rows])
  const original = useMemo(() => emaeOriginalPoints(rows ?? []), [rows])
  const yoy = useMemo(() => emaeYoySeries(original), [original])
  const yoyByDate = useMemo(() => new Map(yoy.map((p) => [p.date, p.value])), [yoy])

  const filtered = useMemo(() => filterByRange(points, range), [points, range])
  const yoyFiltered = useMemo(() => filterByRange(yoy, range), [yoy, range])

  const stats = useMemo(() => computeSeriesStats(toDatedValues(filtered)), [filtered])

  const levelSeries = useMemo(
    () => [
      {
        id: 'emae',
        name: 'EMAE desestacionalizado',
        type: 'line' as const,
        data: filtered,
      },
    ],
    [filtered],
  )

  const yoySeries = useMemo(
    () => [
      {
        id: 'emae-yoy',
        name: 'EMAE YoY (serie original)',
        type: 'bar' as const,
        diverging: true,
        data: yoyFiltered,
      },
    ],
    [yoyFiltered],
  )

  const tableRows = useMemo<EmaeRow[]>(
    () =>
      [...points].reverse().map((p) => ({
        date: p.date,
        value: p.value,
        yoy: yoyByDate.get(p.date) ?? null,
      })),
    [points, yoyByDate],
  )

  const fechaDates = useMemo(() => points.map((p) => p.date), [points])

  const columns = useMemo<ColumnDef<EmaeRow>[]>(
    () => [
      {
        accessorKey: 'date',
        header: 'Fecha',
        cell: ({ getValue }) => formatSeriesDate(getValue<string>(), fechaDates),
      },
      {
        accessorKey: 'value',
        header: 'Índice desest.',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'yoy',
        header: 'YoY original %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent={false} />
        },
      },
    ],
    [fechaDates],
  )

  const last = points[points.length - 1]
  const lastYoy = yoy[yoy.length - 1]

  return (
    <DetailPageShell
      title="Actividad económica"
      description="Nivel desestacionalizado + YoY de la serie original (base 2004)"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      meta={{
        ...EMAE_SOURCE_META,
        url: ACTIVIDAD_EMAE_SOURCES.serie.url,
        lastDataDate: last?.date ?? lastYoy?.date ?? null,
      }}
      csvFilename="emae.csv"
      csvRows={tableRows.map((r) => ({
        fecha: r.date,
        indice_desest: r.value,
        yoy_original_pct: r.yoy,
      }))}
      chartLoading={emae.isLoading}
      chartError={emae.isError ? 'No se pudo cargar EMAE' : null}
      chartEmpty={!emae.isLoading && !emae.isError && filtered.length === 0}
      chart={
        <div className="space-y-3">
          <TimeSeriesChart series={levelSeries} height={260} showLegend={false} />
          <p className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
            Nivel · desestacionalizado
          </p>
        </div>
      }
      historial={
        <HistorialTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'date', desc: true }]}
        />
      }
      extra={
        <>
          <DashboardPanel
            title="EMAE YoY"
            description="Variación interanual sobre serie original (no desestacionalizada)"
            loading={emae.isLoading}
            error={emae.isError ? 'No se pudo cargar EMAE original' : null}
            empty={!emae.isLoading && !emae.isError && yoyFiltered.length === 0}
            sourceName={ACTIVIDAD_EMAE_SOURCES.serie.name}
            sourceUrl={ACTIVIDAD_EMAE_SOURCES.serie.url}
            updatedAt={lastYoy?.date}
            updatedAtDates={fechaDates}
          >
            <TimeSeriesChart series={yoySeries} height={220} showLegend={false} />
          </DashboardPanel>
          <EmaeSectorSection />
          <p className="text-muted-foreground font-mono text-[10px]">{EMAE_FOOTNOTE}</p>
        </>
      }
    />
  )
}
