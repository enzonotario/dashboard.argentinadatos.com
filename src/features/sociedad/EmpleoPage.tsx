import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { HistorialTable } from '@/components/tables/HistorialTable'
import {
  formatQuarter,
  INDEC_FOOTNOTE,
  quarterDate,
} from '@/features/shared/quarterly-labor'
import { ProvisionalNote } from '@/features/shared/QuarterlyLaborUi'
import { DetailPageShell } from '@/features/sociedad/components/DetailPageShell'
import { MercadoTrabajoSections } from '@/features/sociedad/components/MercadoTrabajoSections'
import { displayScale } from '@/features/sociedad/lib/display'
import { provisionalMarker } from '@/features/sociedad/lib/mercado-trabajo'
import { filterByRange, type ChartRange } from '@/features/sociedad/lib/range'
import { computeDetailStats, toDatedValues } from '@/features/sociedad/lib/stats'
import { useActividad, useDesempleo, useEmpleo } from '@/hooks/sociedad'
import { useMercadoTrabajoPerfil } from '@/hooks/sociedad/useMercadoTrabajo'
import { formatDate, formatNumber } from '@/lib/format'
import { EPH_SOURCES } from '@/services/eph'
import { LABOR_SPLICE_DATE, laborSeriesSources, numericPoints } from '@/services/sociedad'
import type { SeriesBundle } from '@/types/sociedad'

function usesEph(bundle: SeriesBundle | undefined): boolean {
  return bundle?.meta.apiUrl === EPH_SOURCES.trabajoSeries.url
}

function sourceFootnote(bundles: SeriesBundle[]): string | null {
  if (bundles.length === 0) return null
  const eph = bundles.filter(usesEph)
  if (eph.length === 0) return 'Fuente: datos.gob.ar, con datos de INDEC.'
  const spliced = eph.some((bundle) =>
    bundle.points.some((point) => point.date < LABOR_SPLICE_DATE),
  )
  return spliced
    ? `${INDEC_FOOTNOTE} Hasta 1T 2016, serie histórica de datos.gob.ar.`
    : INDEC_FOOTNOTE
}

export function EmpleoPage() {
  const [range, setRange] = useState<ChartRange>('5A')
  const desempleo = useDesempleo()
  const empleo = useEmpleo()
  const actividad = useActividad()
  const perfil = useMercadoTrabajoPerfil().data

  const scale = displayScale(desempleo.data)

  const desScaled = useMemo(
    () => toDatedValues(desempleo.data?.points ?? [], { scale }),
    [desempleo.data, scale],
  )
  const empScaled = useMemo(
    () => toDatedValues(empleo.data?.points ?? [], { scale: displayScale(empleo.data) }),
    [empleo.data],
  )
  const actScaled = useMemo(
    () =>
      toDatedValues(actividad.data?.points ?? [], {
        scale: displayScale(actividad.data),
      }),
    [actividad.data],
  )

  const desFiltered = useMemo(() => filterByRange(desScaled, range), [desScaled, range])
  const empFiltered = useMemo(() => filterByRange(empScaled, range), [empScaled, range])
  const actFiltered = useMemo(() => filterByRange(actScaled, range), [actScaled, range])

  const stats = useMemo(() => computeDetailStats(desFiltered), [desFiltered])

  const series = useMemo(
    () => [
      {
        id: 'desempleo',
        name: 'Desocupación %',
        type: 'line' as const,
        data: desFiltered,
      },
      { id: 'empleo', name: 'Empleo %', type: 'line' as const, data: empFiltered },
      { id: 'actividad', name: 'Actividad %', type: 'line' as const, data: actFiltered },
    ],
    [desFiltered, empFiltered, actFiltered],
  )

  const tableRows = useMemo(() => {
    const empMap = new Map(
      numericPoints(empleo.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    const actMap = new Map(
      numericPoints(actividad.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(desempleo.data?.points ?? [])].reverse().map((p) => ({
      fecha: p.date,
      desocupacion: p.value * 100,
      empleo: empMap.has(p.date) ? empMap.get(p.date)! * 100 : null,
      actividad: actMap.has(p.date) ? actMap.get(p.date)! * 100 : null,
    }))
  }, [desempleo.data, empleo.data, actividad.data])

  const columns = useMemo<
    ColumnDef<{
      fecha: string
      desocupacion: number
      empleo: number | null
      actividad: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'desocupacion',
        header: 'Desocupación %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'empleo',
        header: 'Empleo %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'actividad',
        header: 'Actividad %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  const lastDate = stats.lastDate

  const bundles = [desempleo.data, empleo.data, actividad.data].filter(
    (bundle): bundle is SeriesBundle => bundle != null,
  )
  const source = laborSeriesSources(...bundles)[0]!
  const footnote = sourceFootnote(bundles)
  const hasEph = bundles.some(usesEph)

  const provisionalPeriods = useMemo(() => {
    if (!hasEph) return []
    const visible = new Set(series.flatMap((s) => s.data.map((point) => point.date)))
    return provisionalMarker(perfil).periods.filter((period) =>
      visible.has(quarterDate(period)),
    )
  }, [hasEph, perfil, series])
  const provisionalDates = useMemo(
    () => provisionalPeriods.map(quarterDate),
    [provisionalPeriods],
  )

  return (
    <DetailPageShell
      title="Empleo"
      description="Tasas de desocupación, empleo y actividad — EPH continua"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="%"
      meta={{
        agency: source.name,
        url: source.url,
        frequency: 'Trimestral',
        unit: '%',
        lastDataDate: lastDate,
      }}
      csvFilename="empleo-eph.csv"
      csvRows={tableRows}
      chartLoading={desempleo.isLoading || empleo.isLoading || actividad.isLoading}
      chartError={
        desempleo.isError && empleo.isError && actividad.isError
          ? 'No se pudieron cargar las series de empleo'
          : null
      }
      chartEmpty={!desempleo.isLoading && !desempleo.isError && desFiltered.length === 0}
      chart={
        <div className="flex min-w-0 flex-col gap-2">
          <TimeSeriesChart
            series={series}
            height={320}
            dateGranularity="quarter"
            spacedQuarterLabels
            provisionalDates={provisionalDates}
          />
          {provisionalPeriods.length > 0 ? (
            <ProvisionalNote>
              Datos provisorios: {provisionalPeriods.map(formatQuarter).join(', ')}.
            </ProvisionalNote>
          ) : null}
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
      extra={<MercadoTrabajoSections range={range} />}
    />
  )
}
