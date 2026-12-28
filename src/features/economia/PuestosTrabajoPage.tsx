import { useMemo, useState } from 'react'
import { ChartBar, ChartLine, Table } from '@phosphor-icons/react'
import { GapBarChart } from '@/components/charts/GapBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { Button } from '@/components/ui/button'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import {
  PuestosHistorialTable,
  PuestosSectoresTable,
} from '@/features/economia/components/PuestosSectoresTable'
import {
  buildLaborIndex,
  incomeAt,
  jobsAt,
  RANKING_METRICS,
  rankingItems,
  rankingSectors,
  sectorHistory,
  sectorRow,
  sectorShortName,
  stackedJobSeries,
  statusMarker,
  toCsvRow,
  TOTAL_SECTOR,
  wageShare,
  wageShareSeries,
  type RankingMetric,
} from '@/features/economia/lib/puestos-trabajo'
import { rangeCutoff } from '@/features/economia/lib/range'
import {
  formatAxisRate,
  formatAxisThousands,
  formatPctChange,
  formatQuarter,
  formatRate,
  formatThousands,
  pctChange,
  ppChange,
  quarterDate,
  quarterTooltip,
  sortedPeriods,
  yearAgo,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import {
  LaborCrossLink,
  LaborFootnote,
  LaborNote,
  LaborSelect,
  LaborSourceNotes,
  ProvisionalNote,
  QuarterKpi,
} from '@/features/shared/QuarterlyLaborUi'
import {
  useGeneracionIngresoIngresos,
  useGeneracionIngresoMeta,
  useGeneracionIngresoPuestos,
} from '@/hooks/economia/use-generacion-ingreso'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { GENERACION_INGRESO_SOURCES } from '@/services/generacion-ingreso'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'

const SOURCE_JOBS = [GENERACION_INGRESO_SOURCES.puestos]
const SOURCE_INCOME = [GENERACION_INGRESO_SOURCES.ingresos]
const SOURCE_META = [GENERACION_INGRESO_SOURCES.meta]
const PANEL_CONTENT = 'flex min-w-0 flex-col gap-3'
const DEFAULT_SECTOR = 'D'

const METRIC_NOTES: Record<RankingMetric, string> = {
  puestos: 'Cantidad de puestos de trabajo por sector.',
  variacion: `Variación de los puestos de trabajo ${YOY_LABEL}.`,
  noRegistrados:
    'Porcentaje de puestos asalariados no registrados sobre el total de puestos asalariados del sector.',
  salarios:
    'Remuneración al trabajo asalariado como porcentaje del valor agregado bruto del sector.',
}

function panelState(loading: boolean, error: boolean, empty: boolean, message: string) {
  return {
    loading,
    error: error ? message : null,
    empty: !loading && !error && empty,
  }
}

export function PuestosTrabajoPage() {
  const metaQuery = useGeneracionIngresoMeta()
  const jobsQuery = useGeneracionIngresoPuestos()
  const incomeQuery = useGeneracionIngresoIngresos()
  const [range, setRange] = useState<ChartRange>('MAX')
  const [metric, setMetric] = useState<RankingMetric>('puestos')
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_SECTOR)

  const meta = metaQuery.data
  const jobs = useMemo(() => jobsQuery.data ?? [], [jobsQuery.data])
  const income = useMemo(() => incomeQuery.data ?? [], [incomeQuery.data])
  const index = useMemo(() => buildLaborIndex(jobs, income), [jobs, income])
  const marker = useMemo(() => statusMarker(meta), [meta])
  const periods = useMemo(() => sortedPeriods(jobs), [jobs])
  const period =
    meta?.ultimoPeriodo && periods.includes(meta.ultimoPeriodo)
      ? meta.ultimoPeriodo
      : (periods.at(-1) ?? null)
  const periodLabel = marker.label(period)
  const prior = period ? yearAgo(period) : null

  const cutoff = useMemo(
    () => rangeCutoff(range)?.toISOString().slice(0, 10) ?? null,
    [range],
  )
  const provisionalDates = useMemo(
    () => periods.filter((item) => marker.statusOf(item)).map(quarterDate),
    [periods, marker],
  )
  const statusNote = marker.summary ? `Datos no definitivos · ${marker.summary}.` : null

  const sectors = useMemo(() => rankingSectors(meta), [meta])
  const totalSector = meta?.sectores.find((sector) => sector.id === TOTAL_SECTOR)
  const selected = sectors.find((sector) => sector.id === selectedId) ?? sectors[0]
  const sectorOptions = useMemo(
    () => sectors.map((sector) => ({ id: sector.id, label: sectorShortName(sector) })),
    [sectors],
  )

  const now = period ? jobsAt(index, TOTAL_SECTOR, period) : undefined
  const before = prior ? jobsAt(index, TOTAL_SECTOR, prior) : undefined
  const shareNow = period ? wageShare(incomeAt(index, TOTAL_SECTOR, period)) : null
  const shareBefore = prior ? wageShare(incomeAt(index, TOTAL_SECTOR, prior)) : null

  const rows = useMemo(
    () => (period ? sectors.map((sector) => sectorRow(index, sector, period)) : []),
    [index, period, sectors],
  )
  const ranking = useMemo(() => rankingItems(rows, metric), [rows, metric])

  const stacked = useMemo(() => stackedJobSeries(jobs, cutoff), [jobs, cutoff])
  const shareChart = useMemo(
    () =>
      wageShareSeries(
        income,
        [totalSector, selected].filter((sector) => sector != null),
        cutoff,
      ),
    [income, totalSector, selected, cutoff],
  )
  const jobsTooltip = useMemo(
    () => quarterTooltip(formatThousands, marker.statusOf, true),
    [marker],
  )
  const shareTooltip = useMemo(
    () => quarterTooltip(formatRate, marker.statusOf),
    [marker],
  )

  const history = useMemo(
    () => (selected ? sectorHistory(index, selected, periods) : []),
    [index, selected, periods],
  )
  const historyCsv = useMemo(
    () => history.map((row) => toCsvRow(row, marker.stateOf(row.periodo))),
    [history, marker],
  )
  const totalHistory = useMemo(
    () => (totalSector ? sectorHistory(index, totalSector, periods) : []),
    [index, totalSector, periods],
  )
  const totalCsv = useMemo(
    () => totalHistory.map((row) => toCsvRow(row, marker.stateOf(row.periodo))),
    [totalHistory, marker],
  )
  const snapshotCsv = useMemo(
    () => rows.map((row) => toCsvRow(row, marker.stateOf(row.periodo))),
    [rows, marker],
  )

  const jobsLoading = jobsQuery.isLoading
  const jobsError = jobsQuery.isError
  const incomeLoading = jobsLoading || incomeQuery.isLoading
  const incomeError = jobsError || incomeQuery.isError
  const allLoading = metaQuery.isLoading || incomeLoading
  const allError = metaQuery.isError || incomeError

  const rankingFormatter =
    metric === 'puestos'
      ? formatThousands
      : metric === 'variacion'
        ? formatPctChange
        : formatRate

  const shareOfJobs = (value: number | null | undefined) =>
    value != null && now?.puestos
      ? `${formatRate((value / now.puestos) * 100)} del total`
      : undefined

  const sectorSelect = selected ? (
    <LaborSelect
      label="Sector"
      value={selected.id}
      onChange={setSelectedId}
      options={sectorOptions}
    />
  ) : null

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div>
        <h1 className="text-sm font-semibold tracking-tight">Puestos de trabajo</h1>
        <p className="text-muted-foreground text-xs">
          Puestos de trabajo y participación de los salarios en el valor agregado, con
          cobertura nacional
          {meta?.cobertura
            ? ` desde ${formatQuarter(meta.cobertura.desde)} hasta ${formatQuarter(meta.cobertura.hasta)}`
            : ''}
          . Un puesto no equivale a una persona: una misma persona puede tener varios
          puestos.
        </p>
      </div>

      <LaborCrossLink to="/sociedad/empleo" label="Ver empleo">
        Empleo mide personas ocupadas y desocupadas en 31 aglomerados urbanos (EPH). Esta
        página cubre todo el país y cuenta puestos de trabajo.
      </LaborCrossLink>

      <div className="flex min-w-0 flex-col gap-3">
        <LaborNote>
          {period ? `${periodLabel}. ` : ''}
          Las variaciones se calculan {YOY_LABEL} porque la serie no está
          desestacionalizada.
        </LaborNote>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 [&>*]:min-w-0">
          <QuarterKpi
            label="Puestos de trabajo"
            panelKey="puestos-kpi-total"
            kind="thousands"
            value={now?.puestos}
            change={pctChange(now?.puestos, before?.puestos)}
            footer="Total del país"
            sources={SOURCE_JOBS}
            loading={jobsLoading}
            error={jobsError}
          />
          <QuarterKpi
            label="Asalariados registrados"
            panelKey="puestos-kpi-registrados"
            kind="thousands"
            value={now?.asalariadosRegistrados}
            change={pctChange(
              now?.asalariadosRegistrados,
              before?.asalariadosRegistrados,
            )}
            footer={shareOfJobs(now?.asalariadosRegistrados)}
            sources={SOURCE_JOBS}
            loading={jobsLoading}
            error={jobsError}
          />
          <QuarterKpi
            label="Asalariados no registrados"
            panelKey="puestos-kpi-no-registrados"
            kind="thousands"
            value={now?.asalariadosNoRegistrados}
            change={pctChange(
              now?.asalariadosNoRegistrados,
              before?.asalariadosNoRegistrados,
            )}
            invert
            footer={shareOfJobs(now?.asalariadosNoRegistrados)}
            sources={SOURCE_JOBS}
            loading={jobsLoading}
            error={jobsError}
          />
          <QuarterKpi
            label="No asalariados"
            panelKey="puestos-kpi-no-asalariados"
            kind="thousands"
            value={now?.noAsalariados}
            change={pctChange(now?.noAsalariados, before?.noAsalariados)}
            footer={shareOfJobs(now?.noAsalariados)}
            sources={SOURCE_JOBS}
            loading={jobsLoading}
            error={jobsError}
          />
          <QuarterKpi
            label="Participación salarial en el valor agregado"
            panelKey="puestos-kpi-participacion-salarial"
            kind="rate"
            value={shareNow}
            change={ppChange(shareNow, shareBefore)}
            footer="Remuneración al trabajo asalariado sobre el valor agregado bruto"
            sources={SOURCE_INCOME}
            loading={incomeLoading}
            error={incomeError}
          />
        </div>
        <LaborFootnote />
      </div>

      <DashboardSection
        title="Evolución"
        description="Puestos de trabajo por tipo y participación salarial a lo largo del tiempo."
        icon={ChartLine}
        tone="activity"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground font-mono text-[10px] uppercase">
              Rango
            </span>
            <SegmentedTabs
              tabs={INFLATION_RANGES}
              value={range}
              onChange={(id) => setRange(id as ChartRange)}
              aria-label="Rango"
            />
          </div>
          <div className="grid min-w-0 gap-3 xl:grid-cols-2 [&>*]:min-w-0">
            <DashboardPanel
              title="Puestos de trabajo por tipo"
              description="Miles de puestos por trimestre"
              panelKey="puestos-serie-tipo"
              contentClassName={PANEL_CONTENT}
              sources={SOURCE_JOBS}
              actions={
                totalHistory.length > 0 ? (
                  <HistorialDialog
                    title="Puestos de trabajo · historial"
                    csvFilename="puestos-trabajo-total.csv"
                    csvRows={totalCsv}
                    sources={SOURCE_JOBS}
                  >
                    <PuestosHistorialTable
                      rows={totalHistory}
                      periodLabel={marker.label}
                    />
                  </HistorialDialog>
                ) : undefined
              }
              {...panelState(
                jobsLoading,
                jobsError,
                stacked.every((series) => series.data.length === 0),
                'No se pudo cargar la serie de puestos de trabajo',
              )}
            >
              <TimeSeriesChart
                series={stacked}
                height={320}
                unionDates
                yMin={0}
                dateGranularity="quarter"
                spacedQuarterLabels
                formatValue={formatThousands}
                yAxisFormatter={formatAxisThousands}
                tooltipFormatter={jobsTooltip}
                provisionalDates={provisionalDates}
              />
              {statusNote ? <ProvisionalNote>{statusNote}</ProvisionalNote> : null}
              <LaborFootnote />
            </DashboardPanel>

            <DashboardPanel
              title="Participación salarial"
              description="% del valor agregado bruto"
              panelKey="puestos-participacion-salarial"
              contentClassName={PANEL_CONTENT}
              sources={SOURCE_INCOME}
              {...panelState(
                allLoading,
                allError,
                shareChart.every((series) => series.data.length === 0),
                'No se pudo cargar la participación salarial',
              )}
            >
              {sectorSelect}
              <TimeSeriesChart
                series={shareChart}
                height={280}
                unionDates
                dateGranularity="quarter"
                spacedQuarterLabels
                formatValue={formatRate}
                yAxisFormatter={formatAxisRate}
                tooltipFormatter={shareTooltip}
                provisionalDates={provisionalDates}
              />
              <LaborNote>
                Remuneración al trabajo asalariado como porcentaje del valor agregado
                bruto.
              </LaborNote>
              {statusNote ? <ProvisionalNote>{statusNote}</ProvisionalNote> : null}
              <LaborFootnote />
            </DashboardPanel>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Sectores"
        description="Comparación entre sectores de actividad económica."
        icon={ChartBar}
        tone="activity"
      >
        <DashboardPanel
          title="Ranking de sectores"
          description={period ? periodLabel : undefined}
          panelKey="puestos-ranking-sectores"
          contentClassName={PANEL_CONTENT}
          sources={metric === 'salarios' ? SOURCE_INCOME : SOURCE_JOBS}
          {...panelState(
            allLoading,
            allError,
            ranking.length === 0,
            'No se pudo cargar el ranking de sectores',
          )}
        >
          <div
            role="group"
            aria-label="Métrica del ranking"
            className="flex flex-wrap gap-1.5"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            {RANKING_METRICS.map((option) => (
              <Button
                key={option.id}
                type="button"
                size="xs"
                variant={metric === option.id ? 'default' : 'outline'}
                aria-pressed={metric === option.id}
                className="font-mono text-[10px] uppercase"
                onClick={() => setMetric(option.id)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <LaborNote>
            {METRIC_NOTES[metric]}
            {metric !== 'variacion' && prior
              ? ` La marca vertical indica ${formatQuarter(prior)} y la variación es ${YOY_LABEL}.`
              : ''}{' '}
            Se excluyen los agregados y las aperturas pública y privada de enseñanza y
            salud para no contar puestos dos veces.
          </LaborNote>
          <GapBarChart
            layout="stacked"
            items={ranking}
            valueFormatter={rankingFormatter}
            axisFormatter={metric === 'puestos' ? formatAxisThousands : formatAxisRate}
            diverging={metric === 'variacion'}
          />
          <LaborFootnote />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Detalle por sector"
        description="Valores del último trimestre e historial del sector seleccionado."
        icon={Table}
        tone="activity"
      >
        <DashboardPanel
          title="Detalle de sectores"
          description={period ? periodLabel : undefined}
          panelKey="puestos-detalle-sectores"
          contentClassName={PANEL_CONTENT}
          sources={SOURCE_META}
          actions={
            selected && history.length > 0 ? (
              <HistorialDialog
                title={`${sectorShortName(selected)} · historial`}
                csvFilename={`puestos-trabajo-${selected.id}.csv`}
                csvRows={historyCsv}
                sources={SOURCE_META}
              >
                <PuestosHistorialTable rows={history} periodLabel={marker.label} />
              </HistorialDialog>
            ) : undefined
          }
          {...panelState(
            allLoading,
            allError,
            rows.length === 0,
            'No se pudo cargar el detalle por sector',
          )}
        >
          <div
            className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            {sectorSelect}
            <div>
              <DownloadCsvButton
                filename={`puestos-trabajo-sectores-${period ?? ''}.csv`}
                rows={snapshotCsv}
              />
            </div>
          </div>
          <LaborNote>
            Puestos en miles. La variación interanual es {YOY_LABEL}. El historial
            corresponde al sector seleccionado. &quot;no aplica&quot; indica que INDEC no
            registra esa categoría para el sector.
          </LaborNote>
          <PuestosSectoresTable
            rows={rows}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
          />
          <LaborFootnote />
        </DashboardPanel>
      </DashboardSection>

      <div className="flex flex-col gap-3">
        {statusNote ? <LaborNote>{statusNote}</LaborNote> : null}
        <LaborSourceNotes notes={meta?.notas ?? []} />
        <LaborFootnote />
      </div>
    </div>
  )
}
