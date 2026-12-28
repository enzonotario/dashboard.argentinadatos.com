import { useCallback, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapControls,
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapYearSlider,
  exportacionesProvinciasSearchDefaults,
  exportacionesProvinciasSearchSchema,
  rankAmong,
  useMapSearchState,
} from '@/components/map-explorer'
import { ExportacionesDetalleSheet } from '@/features/economia/components/ExportacionesDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ProvinceRubroStackedChart } from '@/features/economia/components/ProvinceRubroStackedChart'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  EXPORTACIONES_PROVINCIAS_DEFAULT_PROVINCIA,
  EXPORTACIONES_PROVINCIAS_FOOTNOTE,
  EXPORTACIONES_PROVINCIAS_METRIC_LABEL,
  EXPORTACIONES_PROVINCIAS_METRICS,
  EXPORTACIONES_PROVINCIAS_RUBRO_COLOR,
  EXPORTACIONES_PROVINCIAS_RUBRO_LABEL,
  EXPORTACIONES_PROVINCIAS_RUBROS,
  EXPORTACIONES_PROVINCIAS_SOURCE_LABEL,
  anioFecha,
  destinosHaveSecrecy,
  finiteUsd,
  formatChangeVsPrevious,
  formatSemesterLabel,
  formatSharePct,
  formatSignedPct,
  formatYearLabel,
  latestAnualYear,
  latestDestinoPeriodo,
  latestProductosYear,
  latestSemesterPeriodo,
  mapValuesByProvincia,
  metricValue,
  nationalAnual,
  nationalSemester,
  pctChange,
  previousSemesterPeriodo,
  productosHaveSecrecy,
  provinceAnnualSeries,
  provinciaDisplayName,
  provinciaChartLabel,
  rankingProvincias,
  residualAnualRows,
  resolveAnualYear,
  rubroComposition,
  shareOf,
  topDestinos,
  topProductos,
  uniqueAnualYears,
  yearIsProvisional,
  type ExportacionesProvinciasMetric,
} from '@/features/economia/lib/exportaciones-provincias'
import {
  useComercioExteriorProvinciaProductos,
  useComercioExteriorProvinciasAnual,
  useComercioExteriorProvinciasCatalogo,
  useComercioExteriorProvinciasDestinos,
  useComercioExteriorProvinciasSemestral,
} from '@/hooks/economia/use-comercio-exterior-provincias'
import { formatUsdTrade, formatUsdTradeAxis } from '@/lib/format'
import { COMERCIO_EXTERIOR_PROVINCIAS_SOURCES } from '@/services/comercio-exterior-provincias'

const SOURCE_ANUAL = [COMERCIO_EXTERIOR_PROVINCIAS_SOURCES.anual]
const SOURCE_SEMESTRAL = [COMERCIO_EXTERIOR_PROVINCIAS_SOURCES.semestral]
const SOURCE_DESTINOS = [COMERCIO_EXTERIOR_PROVINCIAS_SOURCES.destinos]

function asMetric(value: string | undefined): ExportacionesProvinciasMetric {
  return EXPORTACIONES_PROVINCIAS_METRICS.includes(
    value as ExportacionesProvinciasMetric,
  )
    ? (value as ExportacionesProvinciasMetric)
    : 'total'
}

export function ExportacionesProvinciasPage() {
  const { search, setSearch } = useMapSearchState(
    exportacionesProvinciasSearchSchema,
    exportacionesProvinciasSearchDefaults,
  )
  const catalogoQuery = useComercioExteriorProvinciasCatalogo()
  const anualQuery = useComercioExteriorProvinciasAnual()
  const semestralQuery = useComercioExteriorProvinciasSemestral()
  const destinosQuery = useComercioExteriorProvinciasDestinos()

  const catalogo = catalogoQuery.data
  const anual = useMemo(() => anualQuery.data ?? [], [anualQuery.data])
  const semestral = useMemo(() => semestralQuery.data ?? [], [semestralQuery.data])
  const destinos = useMemo(() => destinosQuery.data ?? [], [destinosQuery.data])

  const years = useMemo(() => uniqueAnualYears(anual), [anual])
  const defaultYear = latestAnualYear(anual, catalogo)
  const anio = resolveAnualYear(search.anio, anual, catalogo)
  const metric = asMetric(search.ind)
  const ranking = useMemo(() => {
    if (anio == null) return []
    return rankingProvincias({ rows: anual, catalogo, anio, metric })
  }, [anio, anual, catalogo, metric])
  const selectedId = search.sel ?? EXPORTACIONES_PROVINCIAS_DEFAULT_PROVINCIA
  const productosQuery = useComercioExteriorProvinciaProductos(selectedId)
  const [detailOpen, setDetailOpen] = useState(false)

  const yearProvisional = anio != null ? yearIsProvisional(anual, anio) : false
  const yearLabel = anio != null ? formatYearLabel(anio, yearProvisional) : '—'
  const previousYear = anio != null && years.includes(anio - 1) ? anio - 1 : null
  const previousYearLabel =
    previousYear != null
      ? formatYearLabel(previousYear, yearIsProvisional(anual, previousYear))
      : ''

  const loading =
    catalogoQuery.isLoading || anualQuery.isLoading || semestralQuery.isLoading
  const error = catalogoQuery.isError || anualQuery.isError

  const national = anio != null ? nationalAnual(anual, anio) : undefined
  const previousNational =
    previousYear != null ? nationalAnual(anual, previousYear) : undefined
  const nationalValue = national ? metricValue(national, metric) : null
  const previousNationalValue = previousNational
    ? metricValue(previousNational, metric)
    : null
  const nationalYoy =
    nationalValue != null && previousNationalValue != null
      ? pctChange(nationalValue, previousNationalValue)
      : null

  const topProvince = ranking[0] ?? null
  const topShare = shareOf(topProvince?.value ?? null, nationalValue)

  const latestH1 = latestSemesterPeriodo(semestral, catalogo)
  const previousH1 = latestH1 ? previousSemesterPeriodo(latestH1) : null
  const currentH1 = latestH1 ? nationalSemester(semestral, latestH1) : undefined
  const priorH1 = previousH1 ? nationalSemester(semestral, previousH1) : undefined
  const h1Value = finiteUsd(currentH1?.total)
  const h1PrevValue = finiteUsd(priorH1?.total)
  const h1Yoy =
    h1Value != null && h1PrevValue != null ? pctChange(h1Value, h1PrevValue) : null
  const h1Label = latestH1
    ? formatSemesterLabel(latestH1, currentH1?.provisorio === true)
    : '—'
  const h1PrevLabel = previousH1
    ? formatSemesterLabel(previousH1, priorH1?.provisorio === true)
    : ''

  const mapValues = useMemo(() => {
    if (anio == null) return {}
    return mapValuesByProvincia({ rows: anual, anio, metric })
  }, [anio, anual, metric])

  const residuals = anio != null ? residualAnualRows(anual, anio) : []
  const composition = useMemo(() => {
    if (anio == null) return []
    return rubroComposition({ rows: anual, catalogo, anio })
  }, [anio, anual, catalogo])

  const selectedName = provinciaDisplayName(selectedId, catalogo)
  const selectedSeries = useMemo(
    () => provinceAnnualSeries(anual, selectedId),
    [anual, selectedId],
  )
  const selectedChart = useMemo(
    () =>
      EXPORTACIONES_PROVINCIAS_RUBROS.map((rubro) => ({
        id: `prov-${rubro}`,
        name: EXPORTACIONES_PROVINCIAS_RUBRO_LABEL[rubro],
        type: 'bar' as const,
        stack: 'rubros',
        color: EXPORTACIONES_PROVINCIAS_RUBRO_COLOR[rubro],
        data: selectedSeries.flatMap((row) => {
          const value = finiteUsd(row[rubro])
          if (value == null) return []
          return [{ date: anioFecha(row.anio), value }]
        }),
      })),
    [selectedSeries],
  )

  const productosYear = latestProductosYear(productosQuery.data)
  const productos = topProductos(productosQuery.data, productosYear)
  const productosProvisional =
    productosQuery.data?.productos.some(
      (row) => row.anio === productosYear && row.provisorio === true,
    ) === true
  const destinoPeriodo = latestDestinoPeriodo(destinos, catalogo)
  const destinosRanking = topDestinos({
    rows: destinos,
    provinciaId: selectedId,
    periodo: destinoPeriodo,
  })
  const destinoProvisional =
    destinos.find(
      (row) =>
        row.provinciaId === selectedId &&
        row.periodo === destinoPeriodo &&
        row.provisorio === true,
    ) != null

  const lastFecha = catalogo?.actualizado ?? (anio != null ? `${anio}-12-31` : null)
  const minYear = years[0] ?? 1993
  const maxYear = years.at(-1) ?? 2025

  const onYearChange = useCallback(
    (year: number) => {
      setSearch({ anio: year === defaultYear ? undefined : year })
    },
    [defaultYear, setSearch],
  )

  const onSelectProvincia = useCallback(
    (id: string) => {
      setSearch({
        sel: id === EXPORTACIONES_PROVINCIAS_DEFAULT_PROVINCIA ? undefined : id,
      })
    },
    [setSearch],
  )
  const onMapSelect = useCallback(
    (id: string) => {
      onSelectProvincia(id)
      setDetailOpen(true)
    },
    [onSelectProvincia],
  )

  const provinceSelect = (
    <select
      value={selectedId}
      onChange={(e) => onSelectProvincia(e.target.value)}
      className="border-border bg-background text-foreground h-6 max-w-56 rounded-sm border px-1.5 font-mono text-[11px]"
      aria-label="Provincia"
    >
      {(catalogo?.provincias ?? [])
        .slice()
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        .map((provincia) => (
          <option key={provincia.id} value={provincia.id}>
            {provincia.nombre}
          </option>
        ))}
    </select>
  )

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Exportaciones por provincia
          </h1>
          <p className="text-muted-foreground text-xs">
            Origen provincial de las exportaciones de bienes, en dólares FOB
            corrientes. El origen se asigna por el proceso productivo.{' '}
            <Link
              to="/economia/comercio-exterior"
              className="underline-offset-2 hover:underline"
            >
              Ver comercio exterior por país
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MapKpi
          label={`${EXPORTACIONES_PROVINCIAS_METRIC_LABEL[metric]} nacional · ${yearLabel}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : nationalValue != null
                ? formatUsdTrade(nationalValue)
                : '—'
          }
          footer={
            formatChangeVsPrevious(nationalYoy, previousYearLabel) ??
            `Año ${yearLabel}`
          }
          sources={SOURCE_ANUAL}
          panelKey="opex-kpi-nacional"
        />
        <MapKpi
          label={`Principal provincia · ${yearLabel}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : (topProvince?.nombre ?? '—')}
          footer={
            topProvince
              ? `${formatUsdTrade(topProvince.value)} · ${formatSharePct(topShare)} del total`
              : `Año ${yearLabel}`
          }
          sources={SOURCE_ANUAL}
          panelKey="opex-kpi-principal"
        />
        <MapKpi
          wrapText
          label={`Total · ${h1Label}`}
          loading={semestralQuery.isLoading}
          displayValue={
            semestralQuery.isError
              ? 'Error al cargar'
              : h1Value != null
                ? formatUsdTrade(h1Value)
                : '—'
          }
          footer={
            formatChangeVsPrevious(h1Yoy, h1PrevLabel) ??
            'Primer semestre, total nacional'
          }
          sources={SOURCE_SEMESTRAL}
          panelKey="opex-kpi-semestre"
        />
      </div>

      <DashboardPanel
        title="Mapa por provincia"
        description={`${EXPORTACIONES_PROVINCIAS_METRIC_LABEL[metric]} · ${yearLabel}`}
        panelKey="opex-mapa-provincias"
        loading={loading}
        error={error ? 'No se pudieron cargar las exportaciones provinciales' : null}
        sources={SOURCE_ANUAL}
        updatedAt={lastFecha ?? undefined}
        contentClassName="min-w-0"
        actions={<MapCopyLinkButton />}
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <MapControls className="min-w-0 max-w-full">
            <MapSegmentedToggle
              label="Indicador"
              value={metric}
              options={EXPORTACIONES_PROVINCIAS_METRICS.map((id) => ({
                id,
                label: EXPORTACIONES_PROVINCIAS_METRIC_LABEL[id],
              }))}
              onChange={(id) =>
                setSearch({ ind: id === 'total' ? undefined : id })
              }
            />
            <MapYearSlider
              value={anio}
              min={minYear}
              max={maxYear}
              disabled={years.length === 0}
              onChange={onYearChange}
              hint={yearProvisional ? 'Dato provisorio' : undefined}
            />
          </MapControls>
          <div className="min-w-0 w-full max-w-full overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
            <ChoroplethMap
              level="provincias"
              values={mapValues}
              valueFormatter={formatUsdTrade}
              selectedId={selectedId}
              onSelect={onMapSelect}
              palette="blues"
              scale="quantile"
              legend="piecewise"
              height="fill"
              tooltipExtra={({ id, value }) => {
                const share = shareOf(value, nationalValue)
                const current = anual.find(
                  (row) =>
                    row.anio === anio &&
                    row.tipo === 'provincia' &&
                    row.provinciaId === id,
                )
                const previous =
                  previousYear != null
                    ? anual.find(
                        (row) =>
                          row.anio === previousYear &&
                          row.tipo === 'provincia' &&
                          row.provinciaId === id,
                      )
                    : undefined
                const currentValue = current ? metricValue(current, metric) : null
                const previousValue = previous
                  ? metricValue(previous, metric)
                  : null
                const yoy =
                  currentValue != null && previousValue != null
                    ? pctChange(currentValue, previousValue)
                    : null
                const lines = [`Participación: ${formatSharePct(share)}`]
                if (yoy != null) {
                  lines.push(
                    `Variación: ${formatSignedPct(yoy)} vs ${previousYearLabel}`,
                  )
                }
                return lines
              }}
            />
          </div>
        </div>
        <MapLegendNote>
          El color usa cuantiles: cada tramo agrupa una cantidad similar de
          provincias, para que no todas queden del mismo tono cuando Buenos Aires
          domina el total. El clic en una provincia abre el detalle.
          {residuals.length
            ? ` ${residuals
                .map((row) => {
                  const value = metricValue(row, metric)
                  return `${row.provincia}: ${
                    value == null ? 'sin dato' : formatUsdTrade(value)
                  }`
                })
                .join('. ')}.`
            : ''}
        </MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Ranking de provincias"
          className="min-w-0"
          description={`${EXPORTACIONES_PROVINCIAS_METRIC_LABEL[metric]} · ${yearLabel}`}
          panelKey="opex-ranking-provincias"
          loading={loading}
          error={error ? 'No se pudo cargar el ranking provincial' : null}
          empty={!loading && !error && ranking.length === 0}
          sources={SOURCE_ANUAL}
        >
          <HorizontalBarChart
            items={ranking.map((row) => ({
              label: provinciaChartLabel(row.id, catalogo, row.nombre),
              fullLabel: row.nombre,
              value: row.value,
              highlight: row.id === selectedId,
            }))}
            unit=""
            valueFormatter={formatUsdTrade}
            axisFormatter={formatUsdTradeAxis}
            splitNumber={4}
            labelWidth={118}
            className="min-w-0"
          />
        </DashboardPanel>
        <DashboardPanel
          title="Composición por rubro"
          className="min-w-0"
          description={`Primarios, MOA, MOI y combustibles · ${yearLabel}`}
          panelKey="opex-composicion-rubros"
          loading={loading}
          error={error ? 'No se pudo cargar la composición por rubro' : null}
          empty={!loading && !error && composition.length === 0}
          sources={SOURCE_ANUAL}
        >
          <ProvinceRubroStackedChart rows={composition} selectedId={selectedId} />
        </DashboardPanel>
      </div>

      <DashboardPanel
        title={`Serie anual · ${selectedName}`}
        description="Exportaciones por rubro, 1993 en adelante"
        panelKey="opex-serie-provincia"
        loading={anualQuery.isLoading}
        error={anualQuery.isError ? 'No se pudo cargar la serie provincial' : null}
        empty={!anualQuery.isLoading && selectedChart.every((s) => s.data.length === 0)}
        sources={SOURCE_ANUAL}
        actions={provinceSelect}
      >
        <TimeSeriesChart
          series={selectedChart}
          height={280}
          formatValue={formatUsdTrade}
          xAxisYearLabels
        />
        {selectedSeries.at(-1)?.provisorio ? (
          <MapLegendNote>
            El año {selectedSeries.at(-1)!.anio} es provisorio.
          </MapLegendNote>
        ) : null}
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Principales productos"
          className="min-w-0"
          description={`${selectedName} · ${
            productosYear != null
              ? formatYearLabel(productosYear, productosProvisional)
              : 'último año'
          }`}
          panelKey="opex-productos-provincia"
          loading={productosQuery.isLoading}
          error={
            productosQuery.isError ? 'No se pudieron cargar los productos' : null
          }
          empty={
            !productosQuery.isLoading &&
            !productosQuery.isError &&
            productos.length === 0
          }
          sources={[COMERCIO_EXTERIOR_PROVINCIAS_SOURCES.productos(selectedId)]}
        >
          <HorizontalBarChart
            items={productos.map((row) => ({
              label: row.nombre,
              fullLabel: row.nombre,
              value: row.value,
            }))}
            unit=""
            valueFormatter={formatUsdTrade}
            axisFormatter={formatUsdTradeAxis}
            splitNumber={4}
            labelWidth={148}
          />
          {productosHaveSecrecy(
            productosQuery.data?.productos ?? [],
            productosYear,
          ) ? (
            <MapLegendNote>
              Algunos productos figuran sin valor por secreto estadístico.
            </MapLegendNote>
          ) : null}
        </DashboardPanel>
        <DashboardPanel
          title="Principales destinos"
          className="min-w-0"
          description={`${selectedName} · ${
            destinoPeriodo
              ? formatSemesterLabel(destinoPeriodo, destinoProvisional)
              : 'último semestre'
          }`}
          panelKey="opex-destinos-provincia"
          loading={destinosQuery.isLoading}
          error={
            destinosQuery.isError ? 'No se pudieron cargar los destinos' : null
          }
          empty={
            !destinosQuery.isLoading &&
            !destinosQuery.isError &&
            destinosRanking.length === 0
          }
          sources={SOURCE_DESTINOS}
        >
          <HorizontalBarChart
            items={destinosRanking.map((row) => ({
              label: row.nombre,
              fullLabel: row.nombre,
              value: row.value,
            }))}
            unit=""
            valueFormatter={formatUsdTrade}
            axisFormatter={formatUsdTradeAxis}
            splitNumber={4}
            labelWidth={120}
          />
          <MapLegendNote>
            Mercosur, ASEAN y USMCA se omiten porque incluyen países que también
            figuran por separado. No se suman con esos países.
          </MapLegendNote>
          {destinosHaveSecrecy({
            rows: destinos,
            provinciaId: selectedId,
            periodo: destinoPeriodo,
          }) ? (
            <MapLegendNote>
              Algunos destinos figuran sin valor por secreto estadístico.
            </MapLegendNote>
          ) : null}
        </DashboardPanel>
      </div>

      <SourceMetaBlock
        meta={{
          agency: EXPORTACIONES_PROVINCIAS_SOURCE_LABEL,
          url: COMERCIO_EXTERIOR_PROVINCIAS_SOURCES.catalogo.url,
          frequency: 'Anual y semestral',
          unit: catalogo?.unidad ?? 'dólares estadounidenses',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {EXPORTACIONES_PROVINCIAS_FOOTNOTE}
      </p>
      <ExportacionesDetalleSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        provinciaId={selectedId}
        provinciaName={selectedName}
        yearLabel={yearLabel}
        metric={metric}
        rank={rankAmong(ranking, selectedId)}
        current={
          anio == null
            ? undefined
            : anual.find(
                (row) =>
                  row.anio === anio &&
                  row.tipo === 'provincia' &&
                  row.provinciaId === selectedId,
              )
        }
        previous={
          previousYear == null
            ? undefined
            : anual.find(
                (row) =>
                  row.anio === previousYear &&
                  row.tipo === 'provincia' &&
                  row.provinciaId === selectedId,
              )
        }
        previousYearLabel={previousYearLabel}
        nationalValue={nationalValue}
        series={selectedSeries}
        productos={productos}
        productosLoading={productosQuery.isLoading}
        destinos={destinosRanking}
      />
    </div>
  )
}
