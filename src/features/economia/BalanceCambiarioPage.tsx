import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowsLeftRight,
  ChartBar,
  CurrencyDollar,
  Stack,
} from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  MapLegendNote,
  MapSelect,
  MapSegmentedToggle,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  BALANCE_CAMBIARIO_FOOTNOTE,
  BALANCE_CAMBIARIO_SOURCE_LABEL,
  BALANCE_CC_RANGES,
  balanceRow,
  conceptosForFecha,
  cuentaCorrienteChart,
  cuentaFinancieraItems,
  detailAggregateRows,
  fieldSeries,
  filterLastMonths,
  formatMes,
  formatUsdMillions,
  formatUsdMillionsAxis,
  GROSS_FLOW_VIEWS,
  grossFlowItems,
  kpiDeltaFooter,
  latestMes,
  resolveMes,
  rollingSum12m,
  seriesStatsForField,
  uniqueMeses,
  type BalanceCcRangeId,
  type GrossFlowViewId,
} from '@/features/economia/lib/balance-cambiario'
import {
  useBalanceCambiario,
  useBalanceCambiarioConceptos,
  useBalanceCambiarioMeta,
} from '@/hooks/economia/use-balance-cambiario'
import { BALANCE_CAMBIARIO_SOURCES } from '@/services/balance-cambiario'
import { cn } from '@/lib/utils'

const SOURCE_SERIE = [BALANCE_CAMBIARIO_SOURCES.serie]
const SOURCE_CONCEPTOS = [BALANCE_CAMBIARIO_SOURCES.conceptos]
const FINANCIERA_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 176 : 132

export function BalanceCambiarioPage() {
  const metaQuery = useBalanceCambiarioMeta()
  const serieQuery = useBalanceCambiario()

  const [ccRange, setCcRange] = useState<BalanceCcRangeId>('36')
  const [reservasRange, setReservasRange] = useState<BalanceCcRangeId>('36')
  const [mes, setMes] = useState<string | null>(null)
  const [showConceptos, setShowConceptos] = useState(false)
  const [billetesMode, setBilletesMode] = useState<'mensual' | 'ambos'>('ambos')
  const [grossView, setGrossView] = useState<GrossFlowViewId>('bienes')

  const conceptosQuery = useBalanceCambiarioConceptos(showConceptos)

  const meta = metaQuery.data
  const rows = useMemo(() => serieQuery.data ?? [], [serieQuery.data])
  const meses = useMemo(() => uniqueMeses(rows), [rows])
  const latestFecha = useMemo(
    () => latestMes(rows, meta?.hasta ?? null),
    [meta, rows],
  )
  const selectedMes = resolveMes(mes, meses, latestFecha)
  const latest = balanceRow(rows, latestFecha)
  const selected = balanceRow(rows, selectedMes)

  const loading = serieQuery.isLoading
  const error = serieQuery.isError

  const cuentaStats = useMemo(
    () => seriesStatsForField(rows, 'cuentaCorriente'),
    [rows],
  )
  const billetesStats = useMemo(
    () => seriesStatsForField(rows, 'compraVentaBilletesPrivado'),
    [rows],
  )
  const fmiStats = useMemo(() => seriesStatsForField(rows, 'fmi'), [rows])
  const reservasStats = useMemo(
    () => seriesStatsForField(rows, 'variacionReservas'),
    [rows],
  )

  const ccRows = useMemo(
    () => filterLastMonths(rows, ccRange),
    [ccRange, rows],
  )
  const ccSeries = useMemo(() => cuentaCorrienteChart(ccRows), [ccRows])
  const ccChart = useMemo(
    () => [
      ...ccSeries.stacked.map((series) => ({
        id: series.id,
        name: series.name,
        type: 'bar' as const,
        stack: 'cuenta-corriente',
        data: series.data,
      })),
      {
        id: 'cuenta-corriente',
        name: 'Cuenta corriente',
        type: 'line' as const,
        data: ccSeries.total,
        z: 4,
      },
    ],
    [ccSeries],
  )

  const billetesPoints = useMemo(
    () => fieldSeries(rows, 'compraVentaBilletesPrivado'),
    [rows],
  )
  const billetesRolling = useMemo(
    () => rollingSum12m(billetesPoints),
    [billetesPoints],
  )
  const billetesChart = useMemo(() => {
    const monthly = {
      id: 'billetes',
      name: 'Compra-venta de billetes',
      type: 'bar' as const,
      diverging: true,
      data: billetesPoints,
    }
    if (billetesMode === 'mensual') return [monthly]
    return [
      monthly,
      {
        id: 'billetes-12m',
        name: 'Suma móvil 12m',
        type: 'line' as const,
        data: billetesRolling,
        z: 4,
      },
    ]
  }, [billetesMode, billetesPoints, billetesRolling])

  const financieraItems = useMemo(
    () => cuentaFinancieraItems(latest),
    [latest],
  )
  const grossItems = useMemo(
    () => grossFlowItems(latest, grossView),
    [grossView, latest],
  )

  const reservasRows = useMemo(
    () => filterLastMonths(rows, reservasRange),
    [reservasRange, rows],
  )
  const reservasChart = useMemo(
    () => [
      {
        id: 'variacion-reservas',
        name: 'Variación de reservas',
        type: 'bar' as const,
        diverging: true,
        data: fieldSeries(reservasRows, 'variacionReservas'),
      },
    ],
    [reservasRows],
  )

  const detailRows = useMemo(() => detailAggregateRows(selected), [selected])
  const conceptoRows = useMemo(
    () => conceptosForFecha(conceptosQuery.data ?? [], selectedMes),
    [conceptosQuery.data, selectedMes],
  )

  const mesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes"
        className="w-28"
        disabled={meses.length === 0}
      >
        {[...meses].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatMes(fecha)}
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
            Balance cambiario
          </h1>
          <p className="text-muted-foreground text-xs">
            Balance cambiario mensual del BCRA en millones de dólares. El último
            mes publicado es {formatMes(latestFecha)}. Complementa la{' '}
            <Link
              to="/economia/balanza-pagos"
              className="underline-offset-2 hover:underline"
            >
              balanza de pagos
            </Link>{' '}
            de INDEC con la visión del mercado de cambios.{' '}
            <Link
              to="/economia/mercado-cambios"
              className="underline-offset-2 hover:underline"
            >
              Ver mercado de cambios
            </Link>
            .
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label={`Cuenta corriente · ${formatMes(latestFecha)}`}
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : formatUsdMillions(latest?.cuentaCorriente)
          }
          footer={kpiDeltaFooter(cuentaStats)}
          sources={SOURCE_SERIE}
          panelKey="bc-kpi-cuenta-corriente"
        />
        <MapKpi
          label={`Billetes sector privado · ${formatMes(latestFecha)}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : formatUsdMillions(latest?.compraVentaBilletesPrivado)
          }
          footer={
            <>
              <span className="block">{kpiDeltaFooter(billetesStats)}</span>
              <span className="text-muted-foreground/80 block">
                Negativo = compra neta de USD (dolarización)
              </span>
            </>
          }
          footerTitle="Un valor negativo indica compra neta de dólares por el sector privado no financiero"
          sources={SOURCE_SERIE}
          panelKey="bc-kpi-billetes"
        />
        <MapKpi
          label={`Operaciones con el FMI · ${formatMes(latestFecha)}`}
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : formatUsdMillions(latest?.fmi)
          }
          footer={kpiDeltaFooter(fmiStats)}
          sources={SOURCE_SERIE}
          panelKey="bc-kpi-fmi"
        />
        <MapKpi
          label={`Variación de reservas · ${formatMes(latestFecha)}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : formatUsdMillions(latest?.variacionReservas)
          }
          footer={kpiDeltaFooter(reservasStats)}
          sources={SOURCE_SERIE}
          panelKey="bc-kpi-reservas"
        />
      </div>

      <DashboardSection
        title="Cuenta corriente cambiaria"
        description="Componentes mensuales del saldo en el mercado de cambios."
        icon={CurrencyDollar}
        tone="fx"
      >
        <DashboardPanel
          title="Cuenta corriente por componente"
          description="Saldos mensuales, millones de dólares"
          panelKey="bc-cuenta-corriente"
          loading={loading}
          error={error ? 'No se pudo cargar el balance cambiario' : null}
          empty={
            !loading &&
            !error &&
            ccChart.every((series) => series.data.length === 0)
          }
          sources={SOURCE_SERIE}
          updatedAt={latestFecha ?? undefined}
          updatedAtDates={meses}
          actions={
            <SegmentedTabs
              tabs={[...BALANCE_CC_RANGES]}
              value={ccRange}
              onChange={(id) => setCcRange(id as BalanceCcRangeId)}
              aria-label="Rango cuenta corriente"
            />
          }
        >
          <TimeSeriesChart
            series={ccChart}
            height={320}
            formatValue={formatUsdMillions}
            yAxisFormatter={formatUsdMillionsAxis}
            xAxisYearLabels
            unionDates
          />
          <MapLegendNote>
            Las barras apilan bienes, servicios, ingreso primario e ingreso
            secundario. La línea es el saldo de la cuenta corriente cambiaria.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Dolarización y cuenta financiera"
        description="Compra-venta de billetes del sector privado y apertura financiera del último mes."
        icon={ArrowsLeftRight}
        tone="markets"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] [&>*]:min-w-0">
          <DashboardPanel
            title="Compra-venta de billetes (sector privado)"
            className="min-w-0"
            description="Serie completa desde 2003, millones de dólares"
            panelKey="bc-billetes"
            loading={loading}
            error={error ? 'No se pudo cargar la serie de billetes' : null}
            empty={!loading && !error && billetesPoints.length === 0}
            sources={SOURCE_SERIE}
            updatedAt={latestFecha ?? undefined}
            updatedAtDates={meses}
            actions={
              <MapSegmentedToggle
                label="Vista"
                value={billetesMode}
                options={[
                  { id: 'mensual', label: 'Mensual' },
                  { id: 'ambos', label: 'Con 12m' },
                ]}
                onChange={setBilletesMode}
              />
            }
          >
            <TimeSeriesChart
              series={billetesChart}
              height={300}
              formatValue={formatUsdMillions}
              yAxisFormatter={formatUsdMillionsAxis}
              xAxisYearLabels
              unionDates
            />
            <MapLegendNote>
              Verde: venta neta de dólares (ingreso de divisas). Rojo: compra
              neta de dólares por el sector privado. La línea es la suma móvil
              de 12 meses.
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Cuenta financiera"
            className="min-w-0"
            description={`Componentes · ${formatMes(latestFecha)}`}
            panelKey="bc-cuenta-financiera"
            loading={loading}
            error={error ? 'No se pudo cargar la cuenta financiera' : null}
            empty={!loading && !error && financieraItems.length === 0}
            sources={SOURCE_SERIE}
          >
            <HorizontalBarChart
              items={financieraItems}
              unit=""
              valueFormatter={formatUsdMillions}
              axisFormatter={formatUsdMillionsAxis}
              splitNumber={4}
              labelWidth={FINANCIERA_LABEL_WIDTH}
              diverging
              className="min-w-0"
            />
            <MapLegendNote>
              Incluye inversión, préstamos, FMI, billetes y formación de activos
              externos.
            </MapLegendNote>
          </DashboardPanel>
        </div>

        <DashboardPanel
          title="Flujos brutos"
          description={`Cobros y pagos del último mes · ${formatMes(latestFecha)}`}
          panelKey="bc-flujos-brutos"
          loading={loading}
          error={error ? 'No se pudo cargar los flujos brutos' : null}
          empty={!loading && !error && grossItems.length === 0}
          sources={SOURCE_SERIE}
          actions={
            <MapSegmentedToggle
              label="Vista"
              value={grossView}
              options={[...GROSS_FLOW_VIEWS]}
              onChange={setGrossView}
            />
          }
        >
          <HorizontalBarChart
            items={grossItems}
            unit=""
            valueFormatter={formatUsdMillions}
            axisFormatter={formatUsdMillionsAxis}
            splitNumber={4}
            labelWidth={168}
            diverging
            className="min-w-0"
          />
          <MapLegendNote>
            Los cobros y desembolsos se muestran en positivo; los pagos, en
            negativo. El detalle de ingresos y egresos del mercado está en{' '}
            <Link
              to="/economia/mercado-cambios"
              className="underline-offset-2 hover:underline"
            >
              mercado de cambios
            </Link>
            .
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Reservas"
        description="Variación de reservas internacionales por transacciones cambiarias."
        icon={ChartBar}
        tone="risk"
      >
        <DashboardPanel
          title="Variación de reservas por transacciones"
          description="Saldos mensuales, millones de dólares"
          panelKey="bc-variacion-reservas"
          loading={loading}
          error={error ? 'No se pudo cargar la variación de reservas' : null}
          empty={
            !loading &&
            !error &&
            reservasChart.every((series) => series.data.length === 0)
          }
          sources={SOURCE_SERIE}
          updatedAt={latestFecha ?? undefined}
          updatedAtDates={meses}
          actions={
            <SegmentedTabs
              tabs={[...BALANCE_CC_RANGES]}
              value={reservasRange}
              onChange={(id) => setReservasRange(id as BalanceCcRangeId)}
              aria-label="Rango variación de reservas"
            />
          }
        >
          <TimeSeriesChart
            series={reservasChart}
            height={280}
            formatValue={formatUsdMillions}
            yAxisFormatter={formatUsdMillionsAxis}
            xAxisYearLabels
            unionDates
            showLegend={false}
          />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Detalle mensual"
        description="Agregados del balance cambiario para el mes seleccionado."
        icon={Stack}
        tone="fx"
      >
        <DashboardPanel
          title={`Detalle · ${formatMes(selectedMes)}`}
          description="Agregados del endpoint amplio; el árbol de conceptos se carga a demanda"
          panelKey="bc-detalle"
          loading={loading}
          error={error ? 'No se pudo cargar el detalle' : null}
          empty={!loading && !error && detailRows.length === 0}
          sources={showConceptos ? SOURCE_CONCEPTOS : SOURCE_SERIE}
          updatedAt={selectedMes ?? undefined}
          updatedAtDates={meses}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {mesSelector}
              <button
                type="button"
                onClick={() => setShowConceptos((value) => !value)}
                className={cn(
                  'border-border h-6 rounded-sm border px-2 font-mono text-[10px] uppercase',
                  showConceptos
                    ? 'bg-foreground text-background'
                    : 'bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {showConceptos ? 'Ocultar conceptos' : 'Árbol de conceptos'}
              </button>
            </div>
          }
        >
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[22rem] border-collapse text-left">
              <thead>
                <tr>
                  <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                    Concepto
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Millones USD
                  </th>
                </tr>
              </thead>
              <tbody>
                {detailRows.map((row) => (
                  <tr key={row.name} className="border-border/60 border-t">
                    <th className="px-1.5 py-1 text-left text-[11px] font-normal">
                      {row.name}
                    </th>
                    <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                      {formatUsdMillions(row.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showConceptos ? (
            <div className="mt-3 min-w-0 overflow-x-auto">
              {conceptosQuery.isLoading ? (
                <p className="text-muted-foreground font-mono text-[11px]">
                  Cargando árbol de conceptos…
                </p>
              ) : conceptosQuery.isError ? (
                <p className="text-muted-foreground font-mono text-[11px]">
                  No se pudo cargar el árbol de conceptos
                </p>
              ) : conceptoRows.length === 0 ? (
                <p className="text-muted-foreground font-mono text-[11px]">
                  Sin conceptos para {formatMes(selectedMes)}
                </p>
              ) : (
                <table className="w-full min-w-[28rem] border-collapse text-left">
                  <thead>
                    <tr>
                      <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                        Concepto
                      </th>
                      <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                        Código
                      </th>
                      <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                        Millones USD
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {conceptoRows.map((row) => (
                      <tr
                        key={`${row.fecha}-${row.codigo}`}
                        className="border-border/60 border-t"
                      >
                        <th
                          className="max-w-[24rem] px-1.5 py-1 text-left text-[11px] font-normal"
                          title={row.concepto}
                        >
                          <span
                            className="block truncate"
                            style={{ paddingLeft: `${row.nivel * 12}px` }}
                          >
                            {row.concepto}
                          </span>
                        </th>
                        <td className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                          {row.codigo}
                        </td>
                        <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                          {formatUsdMillions(row.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: BALANCE_CAMBIARIO_SOURCE_LABEL,
          url: BALANCE_CAMBIARIO_SOURCES.serie.url,
          frequency: meta?.frecuencia ?? 'Mensual',
          unit: meta?.unidad ?? 'millones de dólares',
          lastDataDate: latestFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {BALANCE_CAMBIARIO_FOOTNOTE} Cobertura {formatMes(meta?.desde)}–
        {formatMes(meta?.hasta ?? latestFecha)}.
      </p>
    </div>
  )
}
