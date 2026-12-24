import { useCallback, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapControls,
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapYearSlider,
  comercioExteriorSearchDefaults,
  comercioExteriorSearchSchema,
  rankAmong,
  useMapSearchState,
} from '@/components/map-explorer'
import { ComercioExteriorDetalleSheet } from '@/features/economia/components/ComercioExteriorDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { WorldChoroplethMap } from '@/features/economia/components/WorldChoroplethMap'
import {
  COMERCIO_EXTERIOR_DEFAULT_PAIS,
  COMERCIO_EXTERIOR_MAP_METRIC_LABEL,
  COMERCIO_EXTERIOR_MAP_METRICS,
  COMERCIO_EXTERIOR_SOURCE_LABEL,
  anioFecha,
  annualNationalSeries,
  canCompareYtd,
  countryDisplayName,
  formatChangeVsPrevious,
  formatSharePct,
  formatYearLabel,
  latestFullYear,
  mapValuesByIso3,
  monthlySeriesForPais,
  paisBreakdownForYear,
  paisById,
  paisIdByIso3,
  pctChange,
  periodoFecha,
  rankingPaises,
  residualShare,
  resolveYear,
  stackedRubroSeries,
  totalesAnio,
  totalesMensualHasta,
  uniqueYears,
  yearMeta,
  type ComercioExteriorMapMetric,
} from '@/features/economia/lib/comercio-exterior'
import {
  useComercioExteriorCatalogo,
  useComercioExteriorPaisRubros,
  useComercioExteriorPaisesAnual,
  useComercioExteriorPaisesMensual,
  useComercioExteriorRubrosAnual,
} from '@/hooks/economia/use-comercio-exterior'
import { formatUsdTrade, formatUsdTradeAxis } from '@/lib/format'
import { COMERCIO_EXTERIOR_SOURCES } from '@/services/comercio-exterior'

const SOURCE_BADGES = [COMERCIO_EXTERIOR_SOURCES.paisesAnual]
const KPI_SOURCE = [COMERCIO_EXTERIOR_SOURCES.catalogo]
const FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Intercambio comercial argentino).'
const RUBRO_COLORS = ['#2563eb', '#0f766e', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d', '#b45309']

function asMetric(value: string | undefined): ComercioExteriorMapMetric {
  return COMERCIO_EXTERIOR_MAP_METRICS.includes(value as ComercioExteriorMapMetric)
    ? (value as ComercioExteriorMapMetric)
    : 'exportaciones'
}

export function ComercioExteriorPage() {
  const { search, setSearch } = useMapSearchState(
    comercioExteriorSearchSchema,
    comercioExteriorSearchDefaults,
  )
  const catalogoQuery = useComercioExteriorCatalogo()
  const anualQuery = useComercioExteriorPaisesAnual()
  const mensualQuery = useComercioExteriorPaisesMensual()
  const rubrosQuery = useComercioExteriorRubrosAnual()

  const catalogo = catalogoQuery.data
  const anual = useMemo(() => anualQuery.data ?? [], [anualQuery.data])
  const mensual = useMemo(() => mensualQuery.data ?? [], [mensualQuery.data])
  const rubrosAnual = useMemo(() => rubrosQuery.data ?? [], [rubrosQuery.data])
  const years = useMemo(() => uniqueYears(anual), [anual])
  const defaultYear = latestFullYear(anual)
  const anio = resolveYear(search.anio, anual)
  const meta = anio != null ? yearMeta(anual, anio) : { parcial: false, mesHasta: null }
  const yearLabel = anio != null ? formatYearLabel(anio, meta) : '—'
  const metric = asMetric(search.ind)
  const selectedPaisId = search.sel ?? COMERCIO_EXTERIOR_DEFAULT_PAIS
  const [detailOpen, setDetailOpen] = useState(false)
  const paises = useMemo(() => paisById(catalogo), [catalogo])
  const isoIndex = useMemo(() => paisIdByIso3(catalogo), [catalogo])
  const selectedPais = paises.get(selectedPaisId)
  const paisRubrosQuery = useComercioExteriorPaisRubros(selectedPaisId)

  const loading =
    catalogoQuery.isLoading || anualQuery.isLoading || mensualQuery.isLoading
  const error = catalogoQuery.isError || anualQuery.isError

  const currentTotals = useMemo(() => {
    if (anio == null) return null
    if (meta.parcial && meta.mesHasta != null) {
      return totalesMensualHasta(mensual, anio, meta.mesHasta) ?? totalesAnio(anual, anio)
    }
    return totalesAnio(anual, anio)
  }, [anio, anual, mensual, meta.mesHasta, meta.parcial])

  const previousTotals = useMemo(() => {
    if (anio == null) return null
    if (meta.parcial && meta.mesHasta != null) {
      if (!canCompareYtd(mensual, anio, meta.mesHasta)) return null
      return totalesMensualHasta(mensual, anio - 1, meta.mesHasta)
    }
    if (!years.includes(anio - 1)) return null
    return totalesAnio(anual, anio - 1)
  }, [anio, anual, mensual, meta.mesHasta, meta.parcial, years])

  const previousLabel =
    meta.parcial && meta.mesHasta != null
      ? formatYearLabel(anio! - 1, { parcial: true, mesHasta: meta.mesHasta })
      : anio != null
        ? String(anio - 1)
        : ''

  const kpiChange = (field: 'exportaciones' | 'importaciones' | 'saldo') => {
    if (!currentTotals || !previousTotals) return undefined
    return pctChange(currentTotals[field], previousTotals[field]) ?? undefined
  }

  const mapValues = useMemo(() => {
    if (anio == null) return {}
    return mapValuesByIso3({ rows: anual, catalogo, anio, metric })
  }, [anio, anual, catalogo, metric])

  const mapNames = useMemo(() => {
    const names: Record<string, string> = {}
    for (const pais of catalogo?.paises ?? []) {
      if (pais.iso3) names[pais.iso3] = countryDisplayName(pais.id, pais.nombre)
    }
    return names
  }, [catalogo])

  const exportRanking = useMemo(() => {
    if (anio == null) return []
    return rankingPaises({
      rows: anual,
      catalogo,
      anio,
      field: 'exportaciones',
      top: 15,
    })
  }, [anio, anual, catalogo])

  const importRanking = useMemo(() => {
    if (anio == null) return []
    return rankingPaises({
      rows: anual,
      catalogo,
      anio,
      field: 'importaciones',
      top: 15,
    })
  }, [anio, anual, catalogo])

  const exportResidual = useMemo(() => {
    if (anio == null) return null
    return residualShare({ rows: anual, catalogo, anio, field: 'exportaciones' })
  }, [anio, anual, catalogo])

  const importResidual = useMemo(() => {
    if (anio == null) return null
    return residualShare({ rows: anual, catalogo, anio, field: 'importaciones' })
  }, [anio, anual, catalogo])

  const nationalSeries = useMemo(() => annualNationalSeries(anual), [anual])
  const annualChart = useMemo(
    () => [
      {
        id: 'exportaciones',
        name: 'Exportaciones',
        type: 'line' as const,
        data: nationalSeries.map((row) => ({
          date: anioFecha(row.anio),
          value: row.exportaciones,
        })),
      },
      {
        id: 'importaciones',
        name: 'Importaciones',
        type: 'line' as const,
        data: nationalSeries.map((row) => ({
          date: anioFecha(row.anio),
          value: row.importaciones,
        })),
      },
      {
        id: 'saldo',
        name: 'Saldo',
        type: 'line' as const,
        data: nationalSeries.map((row) => ({
          date: anioFecha(row.anio),
          value: row.saldo,
        })),
      },
    ],
    [nationalSeries],
  )

  const exportRubroSeries = useMemo(
    () =>
      stackedRubroSeries({
        rows: rubrosAnual,
        catalogo,
        tipo: 'exportacion',
      }).map((series, index) => ({
        id: `exp-${series.id}`,
        name: series.name,
        type: 'bar' as const,
        stack: 'exportaciones',
        color: RUBRO_COLORS[index % RUBRO_COLORS.length],
        data: series.points.map((point) => ({
          date: anioFecha(point.anio),
          value: point.value,
        })),
      })),
    [catalogo, rubrosAnual],
  )

  const importUsoSeries = useMemo(
    () =>
      stackedRubroSeries({
        rows: rubrosAnual,
        catalogo,
        tipo: 'importacion',
      }).map((series, index) => ({
        id: `imp-${series.id}`,
        name: series.name,
        type: 'bar' as const,
        stack: 'importaciones',
        color: RUBRO_COLORS[index % RUBRO_COLORS.length],
        data: series.points.map((point) => ({
          date: anioFecha(point.anio),
          value: point.value,
        })),
      })),
    [catalogo, rubrosAnual],
  )

  const countryMonthly = useMemo(
    () => monthlySeriesForPais(mensual, selectedPaisId),
    [mensual, selectedPaisId],
  )
  const countryMonthlyChart = useMemo(
    () => [
      {
        id: 'pais-exportaciones',
        name: 'Exportaciones',
        data: countryMonthly.map((row) => ({
          date: periodoFecha(row.periodo),
          value: row.exportaciones,
        })),
      },
      {
        id: 'pais-importaciones',
        name: 'Importaciones',
        data: countryMonthly.map((row) => ({
          date: periodoFecha(row.periodo),
          value: row.importaciones,
        })),
      },
    ],
    [countryMonthly],
  )

  const countryYear = anio ?? defaultYear
  const countryTotals =
    countryYear != null ? totalesAnio(anual, countryYear, selectedPaisId) : null
  const countryBreakdown = paisBreakdownForYear(
    paisRubrosQuery.data,
    countryYear ?? 0,
    catalogo,
  )

  const lastFecha = catalogo?.ultimo.periodo
    ? `${catalogo.ultimo.periodo}-01`
    : catalogo?.actualizado ?? null

  const onYearChange = useCallback(
    (year: number) => {
      setSearch({ anio: year === defaultYear ? undefined : year })
    },
    [defaultYear, setSearch],
  )

  const onSelectIso3 = useCallback(
    (iso3: string) => {
      const paisId = isoIndex.get(iso3)
      if (!paisId) return
      setSearch({ sel: paisId === COMERCIO_EXTERIOR_DEFAULT_PAIS ? undefined : paisId })
      setDetailOpen(true)
    },
    [isoIndex, setSearch],
  )

  const onSelectPais = useCallback(
    (paisId: string) => {
      setSearch({ sel: paisId === COMERCIO_EXTERIOR_DEFAULT_PAIS ? undefined : paisId })
    },
    [setSearch],
  )

  const minYear = years[0] ?? 1986
  const maxYear = years.at(-1) ?? 2026

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Comercio exterior</h1>
          <p className="text-muted-foreground text-xs">
            Exportaciones FOB e importaciones CIF de bienes, por país, rubro y uso
            económico. Valores en dólares corrientes.{' '}
            <Link
              to="/economia/exportaciones-provincias"
              className="underline-offset-2 hover:underline"
            >
              Ver exportaciones por provincia
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            ['exportaciones', 'ce-kpi-exportaciones'],
            ['importaciones', 'ce-kpi-importaciones'],
            ['saldo', 'ce-kpi-saldo'],
          ] as const
        ).map(([field, panelKey]) => (
          <MapKpi
            key={field}
            label={`${COMERCIO_EXTERIOR_MAP_METRIC_LABEL[field]} · ${yearLabel}`}
            loading={loading}
            displayValue={
              error
                ? 'Error al cargar'
                : currentTotals
                  ? formatUsdTrade(currentTotals[field])
                  : '—'
            }
            footer={
              formatChangeVsPrevious(kpiChange(field) ?? null, previousLabel) ??
              (meta.parcial ? 'Acumulado del año en curso' : `Año ${yearLabel}`)
            }
            sources={KPI_SOURCE}
            panelKey={panelKey}
          />
        ))}
      </div>

      <DashboardPanel
        title="Mapa por país"
        description={`${COMERCIO_EXTERIOR_MAP_METRIC_LABEL[metric]} · ${yearLabel}`}
        panelKey="ce-mapa-paises"
        loading={loading}
        error={error ? 'No se pudo cargar el comercio exterior' : null}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={countryMonthly.map((p) => periodoFecha(p.periodo))}
        contentClassName="min-w-0"
        actions={<MapCopyLinkButton />}
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <MapControls className="min-w-0 max-w-full">
            <MapSegmentedToggle
              label="Indicador"
              value={metric}
              options={COMERCIO_EXTERIOR_MAP_METRICS.map((id) => ({
                id,
                label: COMERCIO_EXTERIOR_MAP_METRIC_LABEL[id],
              }))}
              onChange={(id) =>
                setSearch({ ind: id === 'exportaciones' ? undefined : id })
              }
            />
            <MapYearSlider
              value={anio}
              min={minYear}
              max={maxYear}
              disabled={years.length === 0}
              onChange={onYearChange}
              hint={meta.parcial ? yearLabel : undefined}
            />
          </MapControls>
          <div className="min-w-0 w-full max-w-full overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
            <WorldChoroplethMap
              values={mapValues}
              names={mapNames}
              valueFormatter={formatUsdTrade}
              selectedIso3={selectedPais?.iso3}
              onSelect={onSelectIso3}
              palette="blues"
              diverging={metric === 'saldo'}
              height="fill"
            />
          </div>
        </div>
        <MapLegendNote>
          {FOOTNOTE} El clic en un país abre el detalle. Los agrupamientos sin código
          ISO (indeterminado, resto, zonas francas) no se colorean.
        </MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        <DashboardPanel
          title="Principales destinos"
          description={`Top 15 de exportaciones · ${yearLabel}`}
          panelKey="ce-ranking-destinos"
          loading={loading}
          error={error ? 'No se pudo cargar el ranking de destinos' : null}
          empty={!loading && !error && exportRanking.length === 0}
          sources={SOURCE_BADGES}
        >
          <HorizontalBarChart
            items={exportRanking.map((row) => ({
              label: countryDisplayName(row.id, row.nombre),
              fullLabel: row.nombre,
              value: row.value,
              highlight: row.id === selectedPaisId,
            }))}
            unit=""
            valueFormatter={formatUsdTrade}
            axisFormatter={formatUsdTradeAxis}
            splitNumber={4}
            labelWidth={120}
          />
          <MapLegendNote>
            Indeterminado y otros agrupamientos sin ISO:{' '}
            {formatUsdTrade(exportResidual?.residual ?? 0)} (
            {formatSharePct(exportResidual?.share ?? null)} de las exportaciones).
          </MapLegendNote>
        </DashboardPanel>
        <DashboardPanel
          title="Principales orígenes"
          description={`Top 15 de importaciones · ${yearLabel}`}
          panelKey="ce-ranking-origenes"
          loading={loading}
          error={error ? 'No se pudo cargar el ranking de orígenes' : null}
          empty={!loading && !error && importRanking.length === 0}
          sources={[COMERCIO_EXTERIOR_SOURCES.paisesAnual]}
        >
          <HorizontalBarChart
            items={importRanking.map((row) => ({
              label: countryDisplayName(row.id, row.nombre),
              fullLabel: row.nombre,
              value: row.value,
              highlight: row.id === selectedPaisId,
            }))}
            unit=""
            valueFormatter={formatUsdTrade}
            axisFormatter={formatUsdTradeAxis}
            splitNumber={4}
            labelWidth={120}
          />
          <MapLegendNote>
            Indeterminado y otros agrupamientos sin ISO:{' '}
            {formatUsdTrade(importResidual?.residual ?? 0)} (
            {formatSharePct(importResidual?.share ?? null)} de las importaciones).
          </MapLegendNote>
        </DashboardPanel>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <MapKpi
          label="País seleccionado"
          displayValue={
            selectedPais
              ? countryDisplayName(selectedPais.id, selectedPais.nombre)
              : selectedPaisId
          }
          footer={yearLabel}
          sources={SOURCE_BADGES}
          panelKey="ce-pais-seleccion"
        />
        <MapKpi
          label={`Exportaciones a ${
            selectedPais
              ? countryDisplayName(selectedPais.id, selectedPais.nombre)
              : selectedPaisId
          }`}
          displayValue={
            countryTotals ? formatUsdTrade(countryTotals.exportaciones) : '—'
          }
          footer={yearLabel}
          sources={SOURCE_BADGES}
          panelKey="ce-pais-exportaciones"
        />
        <MapKpi
          label={`Importaciones desde ${
            selectedPais
              ? countryDisplayName(selectedPais.id, selectedPais.nombre)
              : selectedPaisId
          }`}
          displayValue={
            countryTotals ? formatUsdTrade(countryTotals.importaciones) : '—'
          }
          footer={
            countryTotals ? `Saldo ${formatUsdTrade(countryTotals.saldo)}` : yearLabel
          }
          sources={SOURCE_BADGES}
          panelKey="ce-pais-importaciones"
        />
      </div>

      <DashboardPanel
        title="Serie anual"
        description="Totales nacionales de exportaciones, importaciones y saldo. El último año puede ser parcial."
        panelKey="ce-serie-anual"
        loading={anualQuery.isLoading}
        error={anualQuery.isError ? 'No se pudo cargar la serie anual' : null}
        empty={!anualQuery.isLoading && !anualQuery.isError && annualChart[0]!.data.length === 0}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={countryMonthly.map((p) => periodoFecha(p.periodo))}
      >
        <TimeSeriesChart
          series={annualChart}
          height={320}
          formatValue={formatUsdTrade}
          xAxisYearLabels
        />
        {nationalSeries.at(-1)?.parcial ? (
          <MapLegendNote>
            {formatYearLabel(nationalSeries.at(-1)!.anio, {
              parcial: true,
              mesHasta: nationalSeries.at(-1)!.mesHasta,
            })}{' '}
            es acumulado del año en curso, no un año cerrado.
          </MapLegendNote>
        ) : null}
      </DashboardPanel>

      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardPanel
          title="Exportaciones por rubro"
          description="Grandes rubros de exportación a lo largo del tiempo"
          panelKey="ce-rubros-exportacion"
          loading={rubrosQuery.isLoading || catalogoQuery.isLoading}
          error={
            rubrosQuery.isError ? 'No se pudieron cargar los rubros de exportación' : null
          }
          empty={!rubrosQuery.isLoading && exportRubroSeries.length === 0}
          sources={[COMERCIO_EXTERIOR_SOURCES.rubrosAnual]}
        >
          <TimeSeriesChart
            series={exportRubroSeries}
            height={300}
            formatValue={formatUsdTrade}
            xAxisYearLabels
          />
        </DashboardPanel>
        <DashboardPanel
          title="Importaciones por uso económico"
          description="Usos económicos de las importaciones a lo largo del tiempo"
          panelKey="ce-usos-importacion"
          loading={rubrosQuery.isLoading || catalogoQuery.isLoading}
          error={
            rubrosQuery.isError
              ? 'No se pudieron cargar los usos de importación'
              : null
          }
          empty={!rubrosQuery.isLoading && importUsoSeries.length === 0}
          sources={[COMERCIO_EXTERIOR_SOURCES.rubrosAnual]}
        >
          <TimeSeriesChart
            series={importUsoSeries}
            height={300}
            formatValue={formatUsdTrade}
            xAxisYearLabels
          />
        </DashboardPanel>
      </div>

      <DashboardPanel
        title={`Detalle · ${
          selectedPais
            ? countryDisplayName(selectedPais.id, selectedPais.nombre)
            : selectedPaisId
        }`}
        description="Últimos 36 meses y apertura por rubro o uso en el año seleccionado"
        panelKey="ce-detalle-pais"
        loading={mensualQuery.isLoading || paisRubrosQuery.isLoading}
        error={
          mensualQuery.isError || paisRubrosQuery.isError
            ? 'No se pudo cargar el detalle del país'
            : null
        }
        sources={[COMERCIO_EXTERIOR_SOURCES.paisesMensual]}
        actions={
          <select
            value={selectedPaisId}
            onChange={(e) => onSelectPais(e.target.value)}
            className="border-border bg-background text-foreground h-6 max-w-56 rounded-sm border px-1.5 font-mono text-[11px]"
            aria-label="País"
          >
            {(catalogo?.paises ?? [])
              .filter((pais) => pais.iso3)
              .slice()
              .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
              .map((pais) => (
                <option key={pais.id} value={pais.id}>
                  {countryDisplayName(pais.id, pais.nombre)}
                </option>
              ))}
          </select>
        }
      >
        <TimeSeriesChart
          series={countryMonthlyChart}
          height={260}
          formatValue={formatUsdTrade}
        />
        {paisRubrosQuery.data == null && !paisRubrosQuery.isLoading ? (
          <p className="text-muted-foreground mt-3 font-mono text-[11px]">
            No hay apertura por rubro para este país.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <div>
              <p className="text-muted-foreground mb-1 font-mono text-[10px] uppercase">
                Exportaciones por rubro · {yearLabel}
              </p>
              <HorizontalBarChart
                items={countryBreakdown.exportaciones.map((row) => ({
                  label: row.label,
                  fullLabel: row.fullLabel,
                  value: row.value,
                }))}
                unit=""
                valueFormatter={formatUsdTrade}
                axisFormatter={formatUsdTradeAxis}
                splitNumber={4}
                labelWidth={156}
              />
            </div>
            <div>
              <p className="text-muted-foreground mb-1 font-mono text-[10px] uppercase">
                Importaciones por uso · {yearLabel}
              </p>
              <HorizontalBarChart
                items={countryBreakdown.importaciones.map((row) => ({
                  label: row.label,
                  fullLabel: row.fullLabel,
                  value: row.value,
                }))}
                unit=""
                valueFormatter={formatUsdTrade}
                axisFormatter={formatUsdTradeAxis}
                splitNumber={4}
                labelWidth={168}
              />
            </div>
          </div>
        )}
        <MapLegendNote>{FOOTNOTE}</MapLegendNote>
      </DashboardPanel>

      <SourceMetaBlock
        meta={{
          agency: COMERCIO_EXTERIOR_SOURCE_LABEL,
          url: COMERCIO_EXTERIOR_SOURCES.catalogo.url,
          frequency: 'Mensual',
          unit: 'dólares estadounidenses',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">{FOOTNOTE}</p>
      <ComercioExteriorDetalleSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        paisName={
          selectedPais
            ? countryDisplayName(selectedPais.id, selectedPais.nombre)
            : selectedPaisId
        }
        yearLabel={yearLabel}
        metric={metric}
        exportaciones={countryTotals?.exportaciones ?? null}
        importaciones={countryTotals?.importaciones ?? null}
        saldo={countryTotals?.saldo ?? null}
        rank={rankAmong(
          metric === 'saldo'
            ? (anio == null
                ? []
                : anual
                    .filter((row) => row.anio === anio)
                    .flatMap((row) => {
                      const pais = paises.get(row.paisId)
                      if (!pais?.iso3) return []
                      const value =
                        row.saldo != null && Number.isFinite(row.saldo)
                          ? row.saldo
                          : (row.exportaciones ?? 0) - (row.importaciones ?? 0)
                      return [{ id: pais.id, value }]
                    })
                    .sort((a, b) => b.value - a.value))
            : rankingPaises({
                rows: anual,
                catalogo,
                anio: anio ?? 0,
                field: metric === 'importaciones' ? 'importaciones' : 'exportaciones',
              }),
          selectedPaisId,
        )}
        monthly={countryMonthly}
        exportacionesRubros={countryBreakdown.exportaciones}
        importacionesUsos={countryBreakdown.importaciones}
        rubrosLoading={paisRubrosQuery.isLoading}
      />
    </div>
  )
}
