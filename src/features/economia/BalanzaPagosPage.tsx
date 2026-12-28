import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChartLine, GlobeHemisphereWest, Stack } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote, MapSegmentedToggle } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  SECTOR_EXTERNO_FOOTNOTE,
  SECTOR_EXTERNO_SOURCE_LABEL,
  balanzaRow,
  cuentaCorrienteSeries,
  deudaSectorSeries,
  deudaShareLatest,
  deudaTotalRow,
  formatQuarter,
  formatQuarterLabel,
  formatSharePct,
  formatUsdMillions,
  formatUsdMillionsAxis,
  formatYearLabel,
  latestCompleteYear,
  latestQuarter,
  piiRow,
  piiSeries,
  previousYearQuarter,
  quarterIsProvisional,
  rankingServiciosAnual,
  yearIsProvisional,
  yoyFooter,
  type CuentaCorrientePeriod,
} from '@/features/economia/lib/sector-externo'
import {
  useBalanzaPagos,
  useBalanzaServicios,
  useDeudaExterna,
  usePosicionInversion,
  useSectorExternoMeta,
} from '@/hooks/economia/use-sector-externo'
import { SECTOR_EXTERNO_SOURCES } from '@/services/sector-externo'

const SOURCE_BOP = [SECTOR_EXTERNO_SOURCES.balanzaPagos]
const SOURCE_SERVICIOS = [SECTOR_EXTERNO_SOURCES.servicios]
const SOURCE_DEUDA = [SECTOR_EXTERNO_SOURCES.deudaExterna]
const SOURCE_PII = [SECTOR_EXTERNO_SOURCES.posicionInversion]
const SERVICIO_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 196 : 128

export function BalanzaPagosPage() {
  const metaQuery = useSectorExternoMeta()
  const bopQuery = useBalanzaPagos()
  const serviciosQuery = useBalanzaServicios()
  const deudaQuery = useDeudaExterna()
  const piiQuery = usePosicionInversion()

  const [period, setPeriod] = useState<CuentaCorrientePeriod>('trimestral')

  const meta = metaQuery.data
  const bop = useMemo(() => bopQuery.data ?? [], [bopQuery.data])
  const servicios = useMemo(() => serviciosQuery.data ?? [], [serviciosQuery.data])
  const deuda = useMemo(() => deudaQuery.data ?? [], [deudaQuery.data])
  const pii = useMemo(() => piiQuery.data ?? [], [piiQuery.data])

  const latestBopFecha = useMemo(
    () => latestQuarter(bop, meta?.ultimoTrimestre.balanzaPagos ?? null),
    [bop, meta],
  )
  const latestDeudaFecha = useMemo(
    () => latestQuarter(deuda, meta?.ultimoTrimestre.deudaExterna ?? null),
    [deuda, meta],
  )
  const latestPiiFecha = useMemo(
    () => latestQuarter(pii, meta?.ultimoTrimestre.posicionInversion ?? null),
    [pii, meta],
  )

  const latestBopProvisional = quarterIsProvisional(bop, latestBopFecha)
  const latestDeudaProvisional = quarterIsProvisional(deuda, latestDeudaFecha)
  const latestDeudaLabel = formatQuarterLabel(
    latestDeudaFecha,
    latestDeudaProvisional,
  )

  const latestBop = balanzaRow(bop, latestBopFecha)
  const previousBopFecha = latestBopFecha
    ? previousYearQuarter(latestBopFecha)
    : null
  const previousBop = balanzaRow(bop, previousBopFecha)
  const previousBopLabel = formatQuarter(previousBopFecha)

  const latestDeuda = deudaTotalRow(deuda, latestDeudaFecha)
  const previousDeudaFecha = latestDeudaFecha
    ? previousYearQuarter(latestDeudaFecha)
    : null
  const previousDeuda = deudaTotalRow(deuda, previousDeudaFecha)

  const latestPii = piiRow(pii, latestPiiFecha)
  const previousPiiFecha = latestPiiFecha
    ? previousYearQuarter(latestPiiFecha)
    : null
  const previousPii = piiRow(pii, previousPiiFecha)

  const bopLoading = bopQuery.isLoading
  const bopError = bopQuery.isError
  const serviciosLoading = serviciosQuery.isLoading
  const serviciosError = serviciosQuery.isError
  const deudaLoading = deudaQuery.isLoading
  const deudaError = deudaQuery.isError
  const piiLoading = piiQuery.isLoading
  const piiError = piiQuery.isError

  const cuentaSeries = useMemo(
    () => cuentaCorrienteSeries({ rows: bop, period }),
    [bop, period],
  )
  const cuentaChart = useMemo(
    () => [
      ...cuentaSeries.stacked.map((series) => ({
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
        data: cuentaSeries.total,
        z: 4,
      },
    ],
    [cuentaSeries],
  )

  const deudaChart = useMemo(
    () =>
      deudaSectorSeries(deuda, meta).map((series) => ({
        id: series.id,
        name: series.name,
        type: 'area' as const,
        stack: 'deuda',
        data: series.data,
      })),
    [deuda, meta],
  )
  const deudaShare = useMemo(
    () => deudaShareLatest(deuda, latestDeudaFecha, meta),
    [deuda, latestDeudaFecha, meta],
  )

  const piiChart = useMemo(
    () => [
      {
        id: 'activos',
        name: 'Activos',
        type: 'line' as const,
        data: piiSeries(pii, 'activos'),
      },
      {
        id: 'pasivos',
        name: 'Pasivos',
        type: 'line' as const,
        data: piiSeries(pii, 'pasivos'),
      },
      {
        id: 'neta',
        name: 'Posición neta',
        type: 'line' as const,
        data: piiSeries(pii, 'neta'),
      },
    ],
    [pii],
  )

  const serviciosYear = useMemo(() => latestCompleteYear(servicios), [servicios])
  const serviciosYearProvisional = yearIsProvisional(servicios, serviciosYear)
  const serviciosYearLabel = formatYearLabel(
    serviciosYear,
    serviciosYearProvisional,
  )
  const serviciosRanking = useMemo(
    () => rankingServiciosAnual(servicios, serviciosYear, meta),
    [meta, servicios, serviciosYear],
  )

  const lastDataDate = latestBopFecha
    ? `${latestBopFecha.slice(0, 4)}-${
        latestBopFecha.endsWith('Q1')
          ? '03'
          : latestBopFecha.endsWith('Q2')
            ? '06'
            : latestBopFecha.endsWith('Q3')
              ? '09'
              : '12'
      }-01`
    : null

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Balanza de pagos</h1>
          <p className="text-muted-foreground text-xs">
            Cuentas internacionales en millones de dólares. El último trimestre
            publicado es {formatQuarter(latestBopFecha)}
            {latestBopProvisional ? ', con dato provisorio' : ''}. La posición
            de inversión internacional trae saldos anuales a fin de año entre
            2006 y 2015.{' '}
            <Link
              to="/economia/balance-cambiario"
              className="underline-offset-2 hover:underline"
            >
              Ver balance cambiario del BCRA
            </Link>
            {' · '}
            <Link
              to="/economia/mercado-cambios"
              className="underline-offset-2 hover:underline"
            >
              Ver mercado de cambios
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <MapKpi
          wrapText
          label={`Cuenta corriente, ${formatQuarter(latestBopFecha)}`}
          loading={bopLoading}
          displayValue={
            bopError
              ? 'Error al cargar'
              : formatUsdMillions(latestBop?.cuentaCorriente)
          }
          footer={
            yoyFooter({
              current: latestBop?.cuentaCorriente,
              previous: previousBop?.cuentaCorriente,
              previousLabel: previousBopLabel,
              preferDelta: true,
            }) ?? 'Saldo trimestral'
          }
          sources={SOURCE_BOP}
          panelKey="balanza-kpi-cuenta-corriente"
        />
        <MapKpi
          wrapText
          label={`Bienes, ${formatQuarter(latestBopFecha)}`}
          loading={bopLoading}
          displayValue={
            bopError ? 'Error al cargar' : formatUsdMillions(latestBop?.bienes)
          }
          footer={
            yoyFooter({
              current: latestBop?.bienes,
              previous: previousBop?.bienes,
              previousLabel: previousBopLabel,
            }) ?? 'Saldo de bienes'
          }
          sources={SOURCE_BOP}
          panelKey="balanza-kpi-bienes"
        />
        <MapKpi
          wrapText
          label={`Variación de reservas, ${formatQuarter(latestBopFecha)}`}
          loading={bopLoading}
          displayValue={
            bopError
              ? 'Error al cargar'
              : formatUsdMillions(latestBop?.variacionReservas)
          }
          footer={
            yoyFooter({
              current: latestBop?.variacionReservas,
              previous: previousBop?.variacionReservas,
              previousLabel: previousBopLabel,
              preferDelta: true,
            }) ?? 'Activos de reserva'
          }
          sources={SOURCE_BOP}
          panelKey="balanza-kpi-reservas"
        />
        <MapKpi
          wrapText
          label={`Deuda externa bruta, ${formatQuarter(latestDeudaFecha)}`}
          loading={deudaLoading}
          displayValue={
            deudaError
              ? 'Error al cargar'
              : formatUsdMillions(latestDeuda?.monto)
          }
          footer={
            yoyFooter({
              current: latestDeuda?.monto,
              previous: previousDeuda?.monto,
              previousLabel: formatQuarter(previousDeudaFecha),
            }) ?? 'Valor nominal'
          }
          sources={SOURCE_DEUDA}
          panelKey="balanza-kpi-deuda"
        />
        <MapKpi
          wrapText
          label={`PII neta, ${formatQuarter(latestPiiFecha)}`}
          loading={piiLoading}
          displayValue={
            piiError ? 'Error al cargar' : formatUsdMillions(latestPii?.neta)
          }
          footer={
            yoyFooter({
              current: latestPii?.neta,
              previous: previousPii?.neta,
              previousLabel: formatQuarter(previousPiiFecha),
            }) ?? 'Activos menos pasivos'
          }
          sources={SOURCE_PII}
          panelKey="balanza-kpi-pii"
        />
      </div>

      <DashboardSection
        title="Cuenta corriente"
        description="Componentes del saldo trimestral y anual de la balanza de pagos."
        icon={GlobeHemisphereWest}
        tone="fx"
      >
        <div className="space-y-3">
          <DashboardPanel
            title="Cuenta corriente por componente"
            description={
              period === 'anual'
                ? 'Suma de cuatro trimestres, millones de dólares'
                : 'Saldos trimestrales, millones de dólares'
            }
            panelKey="balanza-cuenta-corriente"
            loading={bopLoading}
            error={
              bopError ? 'No se pudo cargar la balanza de pagos' : null
            }
            empty={
              !bopLoading &&
              !bopError &&
              cuentaChart.every((series) => series.data.length === 0)
            }
            sources={SOURCE_BOP}
            updatedAt={lastDataDate ?? undefined}
            updatedAtPeriod="quarter"
            actions={
              <MapSegmentedToggle
                label="Período"
                value={period}
                options={[
                  { id: 'trimestral', label: 'Trimestral' },
                  { id: 'anual', label: 'Anual' },
                ]}
                onChange={setPeriod}
              />
            }
          >
            <TimeSeriesChart
              series={cuentaChart}
              height={320}
              dateGranularity={period === 'anual' ? 'year' : 'quarter'}
              formatValue={formatUsdMillions}
              yAxisFormatter={formatUsdMillionsAxis}
              xAxisYearLabels
              unionDates
            />
            <MapLegendNote>
              Las barras apilan bienes, servicios, ingreso primario e ingreso
              secundario. La línea es el saldo de la cuenta corriente.
              {period === 'anual'
                ? ' Cada año suma los cuatro trimestres. El año en curso queda fuera hasta completar el cuarto trimestre.'
                : ''}
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Saldo de servicios por categoría"
            className="min-w-0"
            description={`Suma anual, ${serviciosYearLabel}`}
            panelKey="balanza-servicios"
            loading={serviciosLoading}
            error={
              serviciosError
                ? 'No se pudo cargar el desglose de servicios'
                : null
            }
            empty={
              !serviciosLoading &&
              !serviciosError &&
              serviciosRanking.length === 0
            }
            sources={SOURCE_SERVICIOS}
          >
            <HorizontalBarChart
              items={serviciosRanking.map((row) => ({
                label: row.nombre,
                fullLabel: row.fullName,
                value: row.saldo,
              }))}
              unit=""
              valueFormatter={formatUsdMillions}
              axisFormatter={formatUsdMillionsAxis}
              splitNumber={4}
              labelWidth={SERVICIO_LABEL_WIDTH}
              diverging
              className="min-w-0"
            />
            <MapLegendNote>
              El saldo es crédito menos débito. Un valor negativo indica más
              pagos al exterior que cobros.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Deuda externa bruta"
        description="Stock de deuda a valor nominal, por sector institucional."
        icon={Stack}
        tone="risk"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] [&>*]:min-w-0">
          <DashboardPanel
            title="Deuda externa por sector"
            className="min-w-0"
            description="Stock trimestral, millones de dólares"
            panelKey="balanza-deuda-sector"
            loading={deudaLoading}
            error={
              deudaError ? 'No se pudo cargar la deuda externa' : null
            }
            empty={
              !deudaLoading &&
              !deudaError &&
              deudaChart.every((series) => series.data.length === 0)
            }
            sources={SOURCE_DEUDA}
          >
            <TimeSeriesChart
              series={deudaChart}
              dateGranularity="quarter"
              height={300}
              formatValue={formatUsdMillions}
              yAxisFormatter={formatUsdMillionsAxis}
              xAxisYearLabels
              unionDates
            />
            <MapLegendNote>
              El total no se apila: el área suma gobierno general, banco
              central, sociedades de depósitos, otros sectores e inversión
              directa.
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Participación por sector"
            className="min-w-0"
            description={`Participación sobre el total, ${latestDeudaLabel}`}
            panelKey="balanza-deuda-share"
            loading={deudaLoading}
            error={
              deudaError ? 'No se pudo cargar la participación' : null
            }
            empty={!deudaLoading && !deudaError && deudaShare.length === 0}
            sources={SOURCE_DEUDA}
          >
            <HorizontalBarChart
              items={deudaShare.map((row) => ({
                label: row.nombre,
                fullLabel: `${row.nombre}, ${formatUsdMillions(row.monto)}`,
                value: row.share,
              }))}
              unit=""
              valueFormatter={formatSharePct}
              splitNumber={4}
              labelWidth={148}
            />
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Posición de inversión internacional"
        description="Activos, pasivos y posición neta a valor de mercado."
        icon={ChartLine}
        tone="markets"
      >
        <DashboardPanel
          title="Activos, pasivos y posición neta"
          description="Saldos de fin de período, millones de dólares"
          panelKey="balanza-pii"
          loading={piiLoading}
          error={
            piiError
              ? 'No se pudo cargar la posición de inversión internacional'
              : null
          }
          empty={
            !piiLoading &&
            !piiError &&
            piiChart.every((series) => series.data.length === 0)
          }
          sources={SOURCE_PII}
          updatedAtPeriod="quarter"
          updatedAt={
            latestPiiFecha
              ? `${latestPiiFecha.slice(0, 4)}-${
                  latestPiiFecha.endsWith('Q1')
                    ? '03'
                    : latestPiiFecha.endsWith('Q2')
                      ? '06'
                      : latestPiiFecha.endsWith('Q3')
                        ? '09'
                        : '12'
                }-01`
              : undefined
          }
        >
          <TimeSeriesChart
            series={piiChart}
            dateGranularity="quarter"
            height={300}
            formatValue={formatUsdMillions}
            yAxisFormatter={formatUsdMillionsAxis}
            xAxisYearLabels
            unionDates
          />
          <MapLegendNote>
            La posición neta es activos menos pasivos. Entre 2006 y 2015 INDEC
            publicó solo el saldo de fin de año.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: SECTOR_EXTERNO_SOURCE_LABEL,
          url: SECTOR_EXTERNO_SOURCES.balanzaPagos.url,
          frequency: 'Trimestral',
          unit: 'millones de dólares',
          lastDataDate,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {SECTOR_EXTERNO_FOOTNOTE} El último trimestre publicado es{' '}
        {formatQuarter(latestBopFecha)}
        {latestBopProvisional ? ', provisorio' : ''}.
      </p>
    </div>
  )
}
