import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { ChangeCell } from '@/components/tables/DashboardTable'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { PeriodCell } from '@/components/tables/PeriodCell'
import { DetailPageShell } from '@/features/sociedad/components/DetailPageShell'
import { displayScale } from '@/features/sociedad/lib/display'
import { filterByRange, type ChartRange } from '@/features/sociedad/lib/range'
import { spliceFootnote } from '@/features/sociedad/lib/splice-footnote'
import { computeDetailStats, toDatedValues } from '@/features/sociedad/lib/stats'
import { useLineaIndigencia, useLineaPobreza, usePobreza } from '@/hooks/sociedad'
import { formatCurrency, formatNumber } from '@/lib/format'
import { EPH_SOURCES } from '@/services/eph'
import {
  numericPoints,
  POVERTY_SPLICE_DATE,
  povertySeriesSources,
} from '@/services/sociedad'
import type { SeriesBundle } from '@/types/sociedad'

export function PobrezaPage() {
  const [range, setRange] = useState<ChartRange>('MAX')
  const personas = usePobreza('personas')
  const hogares = usePobreza('hogares')
  const lineaPobreza = useLineaPobreza()
  const lineaIndigencia = useLineaIndigencia()

  const persScaled = useMemo(
    () =>
      toDatedValues(personas.data?.points ?? [], { scale: displayScale(personas.data) }),
    [personas.data],
  )
  const hogScaled = useMemo(
    () =>
      toDatedValues(hogares.data?.points ?? [], { scale: displayScale(hogares.data) }),
    [hogares.data],
  )

  const persFiltered = useMemo(
    () => filterByRange(persScaled, range),
    [persScaled, range],
  )
  const hogFiltered = useMemo(() => filterByRange(hogScaled, range), [hogScaled, range])
  const stats = useMemo(() => computeDetailStats(persFiltered), [persFiltered])

  const series = useMemo(
    () => [
      { id: 'personas', name: 'Personas %', type: 'area' as const, data: persFiltered },
      { id: 'hogares', name: 'Hogares %', type: 'line' as const, data: hogFiltered },
    ],
    [persFiltered, hogFiltered],
  )

  const lineasSeries = useMemo(() => {
    const lp = filterByRange(toDatedValues(lineaPobreza.data?.points ?? []), '5A')
    const li = filterByRange(toDatedValues(lineaIndigencia.data?.points ?? []), '5A')
    return [
      { id: 'pobreza', name: 'Línea pobreza ARS', type: 'line' as const, data: lp },
      { id: 'indigencia', name: 'Línea indigencia ARS', type: 'line' as const, data: li },
    ]
  }, [lineaPobreza.data, lineaIndigencia.data])

  const tableRows = useMemo(() => {
    const hogMap = new Map(
      numericPoints(hogares.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(personas.data?.points ?? [])].reverse().map((p, i, arr) => {
      const prev = arr[i + 1]
      return {
        fecha: p.date,
        personas: p.value * 100,
        hogares: hogMap.has(p.date) ? hogMap.get(p.date)! * 100 : null,
        delta: prev ? (p.value - prev.value) * 100 : null,
      }
    })
  }, [personas.data, hogares.data])

  const columns = useMemo<
    ColumnDef<{
      fecha: string
      personas: number
      hogares: number | null
      delta: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => (
          <PeriodCell value={getValue<string>()} period="semester" />
        ),
      },
      {
        accessorKey: 'personas',
        header: 'Personas %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'hogares',
        header: 'Hogares %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'delta',
        header: 'Δ pp',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent={false} invert />
        },
      },
    ],
    [],
  )

  const lineasTable = useMemo(() => {
    const indMap = new Map(
      numericPoints(lineaIndigencia.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(lineaPobreza.data?.points ?? [])].reverse().map((p) => ({
      fecha: p.date,
      pobreza: p.value,
      indigencia: indMap.get(p.date) ?? null,
    }))
  }, [lineaPobreza.data, lineaIndigencia.data])

  const lineasColumns = useMemo<
    ColumnDef<{ fecha: string; pobreza: number; indigencia: number | null }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => <PeriodCell value={getValue<string>()} period="month" />,
      },
      {
        accessorKey: 'pobreza',
        header: 'Línea pobreza',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatCurrency(getValue<number>()),
      },
      {
        accessorKey: 'indigencia',
        header: 'Línea indigencia',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatCurrency(v)
        },
      },
    ],
    [],
  )

  const bundles = [personas.data, hogares.data].filter(
    (bundle): bundle is SeriesBundle => bundle != null,
  )
  const source = povertySeriesSources(...bundles)[0]!
  const footnote = spliceFootnote(bundles, {
    url: EPH_SOURCES.pobrezaSeries.url,
    date: POVERTY_SPLICE_DATE,
    historyEnd: '1S 2016',
  })

  return (
    <DetailPageShell
      title="Pobreza"
      description="Incidencia bajo la línea de pobreza — EPH continua"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="%"
      meta={{
        agency: source.name,
        url: source.url,
        frequency: 'Semestral',
        unit: '%',
        lastDataDate: stats.lastDate,
      }}
      csvFilename="pobreza-eph.csv"
      csvRows={tableRows}
      chartLoading={personas.isLoading || hogares.isLoading}
      chartError={
        personas.isError && hogares.isError
          ? 'No se pudieron cargar las series de pobreza'
          : null
      }
      chartEmpty={!personas.isLoading && !personas.isError && persFiltered.length === 0}
      chart={
        <div className="flex min-w-0 flex-col gap-2">
          <TimeSeriesChart
            series={series}
            height={320}
            dateGranularity="semester"
            spacedQuarterLabels
            showPeriodGaps
          />
          {footnote ? (
            <p className="text-muted-foreground font-mono text-[10px] leading-snug">
              {footnote}
            </p>
          ) : null}
        </div>
      }
      historial={
        <HistorialTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'fecha', desc: true }]}
        />
      }
      extra={
        <div className="space-y-3">
          <p className="text-muted-foreground font-mono text-[10px]">
            Gap: no hay serie nacional vigente de incidencia de indigencia (%) en Series
            API; se muestran las líneas monetarias (CBA / CBT) en ARS.
          </p>
          <DashboardPanel
            title="Líneas de pobreza e indigencia"
            description="ARS por adulto equivalente — mensuales"
            sourceName="datos.gob.ar"
            sourceUrl={lineaPobreza.data?.meta.apiUrl}
            updatedAt={
              numericPoints(lineaPobreza.data?.points ?? []).at(-1)?.date ?? undefined
            }
            updatedAtPeriod="month"
            loading={lineaPobreza.isLoading || lineaIndigencia.isLoading}
            error={
              lineaPobreza.isError && lineaIndigencia.isError
                ? 'No se pudieron cargar las líneas'
                : null
            }
            empty={
              !lineaPobreza.isLoading &&
              !lineaPobreza.isError &&
              (lineaPobreza.data?.points.length ?? 0) === 0
            }
            actions={
              <HistorialDialog
                title="Líneas · historial"
                csvFilename="lineas-pobreza-indigencia.csv"
                csvRows={lineasTable.map((r) => ({
                  fecha: r.fecha,
                  pobreza: r.pobreza,
                  indigencia: r.indigencia,
                }))}
                sourceName="datos.gob.ar"
                sourceUrl={lineaPobreza.data?.meta.apiUrl}
                updatedAt={
                  numericPoints(lineaPobreza.data?.points ?? []).at(-1)?.date ?? undefined
                }
                updatedAtPeriod="month"
              >
                <HistorialTable
                  data={lineasTable}
                  columns={lineasColumns}
                  initialSorting={[{ id: 'fecha', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <TimeSeriesChart series={lineasSeries} height={220} />
          </DashboardPanel>
        </div>
      }
    />
  )
}
