import { useMemo, useState } from 'react'
import { ChartBar, ChartLine } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapSelect,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SourceMetaBlock } from '@/features/sociedad/components/SourceMetaBlock'
import {
  INGRESOS_FOOTNOTE,
  INGRESOS_SOURCE_LABEL,
  INGRESOS_TIPOS,
  decilesForPeriod,
  desigualdadRow,
  formatBrecha,
  formatGini,
  formatPeriodo,
  formatPesosNominales,
  formatSharePct,
  giniSeries,
  periodoToChartDate,
  previousPeriodo,
  resolvePeriodo,
  uniquePeriodos,
} from '@/features/sociedad/lib/ingresos'
import {
  useEphIngresosDeciles,
  useEphIngresosDesigualdad,
  useEphIngresosMeta,
} from '@/hooks/sociedad/useEphIngresos'
import { formatAxisCompact } from '@/lib/format'
import { EPH_INGRESOS_SOURCES } from '@/services/eph-ingresos'
import type { EphIngresosTipo } from '@/types/eph-ingresos'

const SOURCE_DESIGUALDAD = [EPH_INGRESOS_SOURCES.desigualdad]
const SOURCE_DECILES = [EPH_INGRESOS_SOURCES.deciles]
const DECIL_LABEL_WIDTH = 72

export function DistribucionIngresoPage() {
  const metaQuery = useEphIngresosMeta()
  const desigualdadQuery = useEphIngresosDesigualdad()
  const decilesQuery = useEphIngresosDeciles()

  const [tipo, setTipo] = useState<EphIngresosTipo>('per-capita-familiar')
  const [periodo, setPeriodo] = useState<string | null>(null)

  const meta = metaQuery.data
  const desigualdad = useMemo(
    () => desigualdadQuery.data ?? [],
    [desigualdadQuery.data],
  )
  const deciles = useMemo(() => decilesQuery.data ?? [], [decilesQuery.data])

  const periodos = useMemo(
    () => uniquePeriodos(desigualdad.filter((row) => row.tipo === 'per-capita-familiar')),
    [desigualdad],
  )
  const latestPeriodo = meta?.ultimoPeriodo ?? periodos.at(-1) ?? null
  const latest = desigualdadRow(desigualdad, latestPeriodo, 'per-capita-familiar')
  const previous = previousPeriodo(periodos, latestPeriodo)
  const previousRow = desigualdadRow(desigualdad, previous, 'per-capita-familiar')
  const latestLabel = formatPeriodo(latestPeriodo)

  const decilePeriodos = useMemo(() => uniquePeriodos(deciles), [deciles])
  const selectedPeriodo = useMemo(
    () => resolvePeriodo(periodo, decilePeriodos, latestPeriodo),
    [decilePeriodos, latestPeriodo, periodo],
  )
  const selectedLabel = formatPeriodo(selectedPeriodo)
  const selectedDeciles = useMemo(
    () => decilesForPeriod(deciles, selectedPeriodo, tipo),
    [deciles, selectedPeriodo, tipo],
  )

  const giniChart = useMemo(
    () => [
      {
        id: 'gini',
        name: 'Gini',
        type: 'line' as const,
        data: giniSeries(desigualdad),
      },
    ],
    [desigualdad],
  )

  const loadingKpi = metaQuery.isLoading || desigualdadQuery.isLoading
  const errorKpi = metaQuery.isError || desigualdadQuery.isError
  const loadingDeciles = metaQuery.isLoading || decilesQuery.isLoading
  const errorDeciles = metaQuery.isError || decilesQuery.isError
  const lastDataDate = latestPeriodo ? periodoToChartDate(latestPeriodo) : null

  const tipoToggle = (
    <MapSegmentedToggle
      label="Tipo de ingreso"
      value={tipo}
      options={[...INGRESOS_TIPOS]}
      onChange={setTipo}
    />
  )
  const periodoSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Período
      <MapSelect
        value={selectedPeriodo ?? ''}
        onChange={(event) => setPeriodo(event.target.value)}
        aria-label="Período"
        className="w-40 normal-case"
        disabled={decilePeriodos.length === 0}
      >
        {[...decilePeriodos].reverse().map((item) => (
          <option key={item} value={item}>
            {formatPeriodo(item)}
          </option>
        ))}
      </MapSelect>
    </label>
  )

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Distribución del ingreso
          </h1>
          <p className="text-muted-foreground text-xs">
            Ingreso per cápita familiar e ingreso individual de la EPH. El
            último período publicado es {latestLabel}. Los montos están en pesos
            nominales.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          wrapText
          label={`Gini, ${latestLabel}`}
          loading={loadingKpi}
          displayValue={errorKpi ? 'Error al cargar' : formatGini(latest?.gini)}
          footer={
            previousRow?.gini != null && latest?.gini != null
              ? `${formatGini(previousRow.gini)} en ${formatPeriodo(previous)}`
              : 'Ingreso per cápita familiar'
          }
          sources={SOURCE_DESIGUALDAD}
          panelKey="ingresos-kpi-gini"
        />
        <MapKpi
          wrapText
          label={`Brecha decil 10/1, ${latestLabel}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : formatBrecha(latest?.brecha)
          }
          footer="Mediana del decil 10 sobre la del decil 1"
          sources={SOURCE_DESIGUALDAD}
          panelKey="ingresos-kpi-brecha"
        />
        <MapKpi
          wrapText
          label={`Ingreso medio, ${latestLabel}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : formatPesosNominales(latest?.ingresoMedio)
          }
          footer="Per cápita familiar, pesos nominales"
          sources={SOURCE_DESIGUALDAD}
          panelKey="ingresos-kpi-medio"
        />
        <MapKpi
          wrapText
          label={`Ingreso mediano, ${latestLabel}`}
          loading={loadingKpi}
          displayValue={
            errorKpi
              ? 'Error al cargar'
              : formatPesosNominales(latest?.ingresoMediano)
          }
          footer="Per cápita familiar, pesos nominales"
          sources={SOURCE_DESIGUALDAD}
          panelKey="ingresos-kpi-mediano"
        />
      </div>

      <DashboardSection
        title="Desigualdad"
        description="Coeficiente de Gini del ingreso per cápita familiar de las personas."
        icon={ChartLine}
        tone="social"
      >
        <DashboardPanel
          title="Coeficiente de Gini"
          description="Ingreso per cápita familiar, total 31 aglomerados"
          panelKey="ingresos-gini"
          loading={loadingKpi}
          error={errorKpi ? 'No se pudo cargar el coeficiente de Gini' : null}
          empty={
            !loadingKpi &&
            !errorKpi &&
            giniChart.every((series) => series.data.length === 0)
          }
          sources={SOURCE_DESIGUALDAD}
          updatedAt={lastDataDate ?? undefined}
          updatedAtPeriod="quarter"
        >
          <TimeSeriesChart
            series={giniChart}
            height={280}
            formatValue={formatGini}
            xAxisYearLabels
            dateGranularity="quarter"
          />
          <MapLegendNote>
            Un valor más alto indica mayor desigualdad. INDEC publica el Gini
            solo para el ingreso per cápita familiar.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Deciles"
        description="Participación e ingreso medio de cada decil en el período elegido."
        icon={ChartBar}
        tone="social"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <DashboardPanel
            title="Participación por decil"
            className="min-w-0"
            description={`${selectedLabel}, porcentaje del ingreso`}
            panelKey="ingresos-participacion"
            loading={loadingDeciles}
            error={
              errorDeciles ? 'No se pudo cargar la participación por decil' : null
            }
            empty={
              !loadingDeciles &&
              !errorDeciles &&
              selectedDeciles.every((row) => row.participacion == null)
            }
            sources={SOURCE_DECILES}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                {tipoToggle}
                {periodoSelector}
              </div>
            }
          >
            <HorizontalBarChart
              items={selectedDeciles.map((row) => ({
                label: `Decil ${row.decil}`,
                fullLabel: `Decil ${row.decil}, ${formatSharePct(row.participacion)}`,
                value: row.participacion ?? 0,
              }))}
              unit=""
              valueFormatter={formatSharePct}
              splitNumber={4}
              labelWidth={DECIL_LABEL_WIDTH}
              className="min-w-0"
            />
            <MapLegendNote>
              Cada barra es la parte del ingreso total que concentra ese decil.
              El decil 1 es el de menores ingresos.
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Ingreso medio por decil"
            className="min-w-0"
            description={`${selectedLabel}, pesos nominales`}
            panelKey="ingresos-medio-decil"
            loading={loadingDeciles}
            error={
              errorDeciles ? 'No se pudo cargar el ingreso medio por decil' : null
            }
            empty={
              !loadingDeciles &&
              !errorDeciles &&
              selectedDeciles.every((row) => row.ingresoMedio == null)
            }
            sources={SOURCE_DECILES}
          >
            <HorizontalBarChart
              items={selectedDeciles.map((row) => ({
                label: `Decil ${row.decil}`,
                fullLabel: `Decil ${row.decil}, ${formatPesosNominales(row.ingresoMedio)}`,
                value: row.ingresoMedio ?? 0,
              }))}
              unit=""
              valueFormatter={formatPesosNominales}
              axisFormatter={formatAxisCompact}
              splitNumber={4}
              labelWidth={DECIL_LABEL_WIDTH}
              className="min-w-0"
            />
            <MapLegendNote>
              El ingreso medio está en pesos corrientes del período. No está
              ajustado por inflación.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: INGRESOS_SOURCE_LABEL,
          url: EPH_INGRESOS_SOURCES.meta.url,
          frequency: 'Trimestral',
          unit: 'pesos nominales',
          lastDataDate,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {INGRESOS_FOOTNOTE} El último período publicado es {latestLabel}.
      </p>
    </div>
  )
}
