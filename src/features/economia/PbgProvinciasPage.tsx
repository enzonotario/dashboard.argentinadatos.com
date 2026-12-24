import { useCallback, useMemo, useState } from 'react'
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
  pbgProvinciasSearchDefaults,
  pbgProvinciasSearchSchema,
  rankAmong,
  useMapSearchState,
} from '@/components/map-explorer'
import { PbgDetalleSheet } from '@/features/economia/components/PbgDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PbgShareCartogram } from '@/features/economia/components/PbgShareCartogram'
import { ProvinceSectorStackedChart } from '@/features/economia/components/ProvinceSectorStackedChart'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  PBG_PROVINCIAS_DEFAULT_PROVINCIA,
  PBG_PROVINCIAS_FOOTNOTE,
  PBG_PROVINCIAS_METRIC_LABEL,
  PBG_PROVINCIAS_METRICS,
  PBG_PROVINCIAS_SOURCE_LABEL,
  anioFecha,
  compositionSeriesIds,
  fastestProvince,
  formatIndex,
  formatMetricValue,
  formatSharePct,
  formatSignedPctPoints,
  formatYearLabel,
  largestProvince,
  latestRamasYear,
  mapValuesByProvincia,
  metricIsDiverging,
  nationalIndexSeries,
  nationalVab,
  provinceIndexSeries,
  provinceVabRows,
  provinciaDisplayName,
  provinciaChartLabel,
  rankingProvincias,
  residualVab,
  resolveVabYear,
  sectorComposition,
  sectorGrowth,
  topRamas,
  uniqueVabYears,
  yearEstado,
  type PbgProvinciasMetric,
} from '@/features/economia/lib/pbg-provincias'
import { VAB_CARTOGRAM_FOOTNOTE } from '@/features/economia/lib/pbg-vab-cartogram'
import {
  useActividadProvinciaRamas,
  useActividadProvinciasCatalogo,
  useActividadProvinciasSectores,
  useActividadProvinciasVab,
} from '@/hooks/economia/use-actividad-provincias'
import { ACTIVIDAD_PROVINCIAS_SOURCES } from '@/services/actividad-provincias'

const SOURCE_VAB = [ACTIVIDAD_PROVINCIAS_SOURCES.vab]
const SOURCE_SECTORES = [ACTIVIDAD_PROVINCIAS_SOURCES.sectores]

function asMetric(value: string | undefined): PbgProvinciasMetric {
  return PBG_PROVINCIAS_METRICS.includes(value as PbgProvinciasMetric)
    ? (value as PbgProvinciasMetric)
    : 'participacion'
}

export function PbgProvinciasPage() {
  const { search, setSearch } = useMapSearchState(
    pbgProvinciasSearchSchema,
    pbgProvinciasSearchDefaults,
  )
  const catalogoQuery = useActividadProvinciasCatalogo()
  const vabQuery = useActividadProvinciasVab()
  const sectoresQuery = useActividadProvinciasSectores()

  const catalogo = catalogoQuery.data
  const vab = useMemo(() => vabQuery.data ?? [], [vabQuery.data])
  const sectores = useMemo(() => sectoresQuery.data ?? [], [sectoresQuery.data])

  const years = useMemo(() => uniqueVabYears(vab), [vab])
  const defaultYear = catalogo?.ultimoAnio ?? years.at(-1) ?? null
  const anio = resolveVabYear(search.anio, vab, catalogo)
  const metric = asMetric(search.ind)
  const ranking = useMemo(() => {
    if (anio == null) return []
    return rankingProvincias({ rows: vab, catalogo, anio, metric })
  }, [anio, catalogo, metric, vab])
  const selectedId = search.sel ?? PBG_PROVINCIAS_DEFAULT_PROVINCIA
  const ramasQuery = useActividadProvinciaRamas(selectedId)
  const [detailOpen, setDetailOpen] = useState(false)

  const yearLabel = anio != null ? formatYearLabel(anio, yearEstado(vab, anio)) : '—'
  const previousLatestYear =
    defaultYear != null && years.includes(defaultYear - 1) ? defaultYear - 1 : null
  const latestYearLabel =
    defaultYear != null ? formatYearLabel(defaultYear, yearEstado(vab, defaultYear)) : '—'
  const previousLatestLabel =
    previousLatestYear != null
      ? formatYearLabel(previousLatestYear, yearEstado(vab, previousLatestYear))
      : ''

  const loading = catalogoQuery.isLoading || vabQuery.isLoading
  const error = catalogoQuery.isError || vabQuery.isError

  const latestNational = defaultYear != null ? nationalVab(vab, defaultYear) : undefined
  const previousNational =
    previousLatestYear != null ? nationalVab(vab, previousLatestYear) : undefined
  const topShare = defaultYear != null ? largestProvince(vab, defaultYear, catalogo) : null
  const fastest = defaultYear != null ? fastestProvince(vab, defaultYear, catalogo) : null

  const mapValues = useMemo(() => {
    if (anio == null) return {}
    return mapValuesByProvincia({ rows: vab, anio, metric })
  }, [anio, metric, vab])

  const cartogramProvinces = useMemo(() => {
    if (anio == null) return []
    return provinceVabRows(vab, anio).flatMap((row) => {
      if (!row.provinciaId || !Number.isFinite(row.participacion)) return []
      return [
        {
          id: row.provinciaId,
          nombre: provinciaDisplayName(row.provinciaId, catalogo, row.provincia),
          share: row.participacion,
          valor: row.valor,
        },
      ]
    })
  }, [anio, catalogo, vab])

  const residual = anio != null ? residualVab(vab, anio) : undefined
  const seriesIds = useMemo(
    () => (anio != null ? compositionSeriesIds(sectores, anio) : []),
    [anio, sectores],
  )
  const composition = useMemo(() => {
    if (anio == null) return []
    return sectorComposition({ rows: sectores, catalogo, anio, seriesIds })
  }, [anio, catalogo, sectores, seriesIds])

  const selectedName = provinciaDisplayName(selectedId, catalogo)
  const provinceIndex = useMemo(
    () => provinceIndexSeries(vab, selectedId),
    [selectedId, vab],
  )
  const nationalIndex = useMemo(() => nationalIndexSeries(vab), [vab])
  const indexChart = useMemo(
    () => [
      {
        id: 'provincia',
        name: selectedName,
        type: 'line' as const,
        data: provinceIndex.map((row) => ({
          date: anioFecha(row.anio),
          value: row.value,
        })),
      },
      {
        id: 'nacional',
        name: 'Total nacional',
        type: 'line' as const,
        data: nationalIndex.map((row) => ({
          date: anioFecha(row.anio),
          value: row.value,
        })),
      },
    ],
    [nationalIndex, provinceIndex, selectedName],
  )

  const ramasYear = latestRamasYear(ramasQuery.data)
  const ramas = topRamas(ramasQuery.data, ramasYear)
  const ramasEstado =
    ramasQuery.data?.ramas.find((row) => row.anio === ramasYear)?.estado ?? null
  const growthRows = useMemo(() => {
    if (defaultYear == null) return []
    return sectorGrowth({
      rows: sectores,
      provinciaId: selectedId,
      anio: defaultYear,
    })
  }, [defaultYear, sectores, selectedId])

  const lastFecha =
    catalogo?.actualizado ?? (anio != null ? `${anio}-12-31` : null)
  const minYear = years[0] ?? 2004
  const maxYear = years.at(-1) ?? 2025
  const diverging = metricIsDiverging(metric)

  const onYearChange = useCallback(
    (year: number) => {
      setSearch({ anio: year === defaultYear ? undefined : year })
    },
    [defaultYear, setSearch],
  )

  const onSelectProvincia = useCallback(
    (id: string) => {
      setSearch({
        sel: id === PBG_PROVINCIAS_DEFAULT_PROVINCIA ? undefined : id,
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
            Valor agregado por provincia
          </h1>
          <p className="text-muted-foreground text-xs">
            Estimaciones de CEPAL del valor agregado a precios constantes de 2004.
            Muestran el crecimiento real y el peso de cada provincia en la
            economía, no montos de PBI en pesos.
            {catalogo?.actualizacion ? ` ${catalogo.actualizacion}.` : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label={`Crecimiento real nacional · ${latestYearLabel}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : formatSignedPctPoints(latestNational?.variacion)
          }
          footer="Variación real del valor agregado"
          sources={SOURCE_VAB}
          panelKey="pbg-kpi-nacional"
        />
        <MapKpi
          label={`Crecimiento real nacional · ${previousLatestLabel || 'año previo'}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : formatSignedPctPoints(previousNational?.variacion)
          }
          footer="Año anterior al último dato"
          sources={SOURCE_VAB}
          panelKey="pbg-kpi-nacional-previo"
        />
        <MapKpi
          label={`Mayor participación · ${latestYearLabel}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : (topShare?.nombre ?? '—')}
          footer={
            topShare
              ? `${formatSharePct(topShare.value)} del total nacional`
              : `Año ${latestYearLabel}`
          }
          sources={SOURCE_VAB}
          panelKey="pbg-kpi-principal"
        />
        <MapKpi
          label={`Mayor crecimiento · ${latestYearLabel}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : (fastest?.nombre ?? '—')}
          footer={
            fastest
              ? `${formatSignedPctPoints(fastest.value)} real interanual`
              : `Año ${latestYearLabel}`
          }
          sources={SOURCE_VAB}
          panelKey="pbg-kpi-crecimiento"
        />
      </div>

      <DashboardPanel
        title="Mapa por provincia"
        description={`${PBG_PROVINCIAS_METRIC_LABEL[metric]} · ${yearLabel}`}
        panelKey="pbg-mapa-provincias"
        loading={loading}
        error={error ? 'No se pudo cargar el valor agregado provincial' : null}
        sources={SOURCE_VAB}
        updatedAt={lastFecha ?? undefined}
        contentClassName="min-w-0"
        actions={<MapCopyLinkButton />}
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <MapControls className="min-w-0 max-w-full">
            <MapSegmentedToggle
              label="Indicador"
              value={metric}
              options={PBG_PROVINCIAS_METRICS.map((id) => ({
                id,
                label: PBG_PROVINCIAS_METRIC_LABEL[id],
              }))}
              onChange={(id) =>
                setSearch({ ind: id === 'participacion' ? undefined : id })
              }
            />
            <MapYearSlider
              value={anio}
              min={minYear}
              max={maxYear}
              disabled={years.length === 0}
              onChange={onYearChange}
              hint={
                anio != null && yearEstado(vab, anio)
                  ? `Dato ${yearEstado(vab, anio)}`
                  : undefined
              }
            />
          </MapControls>
          <div className="min-w-0 w-full max-w-full overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
            <ChoroplethMap
              level="provincias"
              values={mapValues}
              valueFormatter={(value) => formatMetricValue(metric, value)}
              selectedId={selectedId}
              onSelect={onMapSelect}
              palette={diverging ? 'deficitSurplus' : 'blues'}
              scale={diverging ? 'linear' : 'quantile'}
              legend={diverging ? 'continuous' : 'piecewise'}
              centerZero={diverging}
              height="fill"
              tooltipExtra={({ id }) => {
                const row = vab.find(
                  (item) =>
                    item.anio === anio &&
                    item.tipo === 'provincia' &&
                    item.provinciaId === id,
                )
                const cumul =
                  anio != null
                    ? rankingProvincias({
                        rows: vab,
                        catalogo,
                        anio,
                        metric: 'acumulado',
                      }).find((item) => item.id === id)?.value ?? null
                    : null
                return [
                  `Participación: ${formatSharePct(row?.participacion)}`,
                  `Crecimiento real: ${formatSignedPctPoints(row?.variacion)}`,
                  `Acumulado desde 2004: ${formatSignedPctPoints(cumul)}`,
                ]
              }}
            />
          </div>
        </div>
        <MapLegendNote>
          {diverging
            ? 'El color diverge alrededor de 0: verde es crecimiento y rojo es caída. El clic en una provincia abre el detalle.'
            : 'El color usa cuantiles: cada tramo agrupa una cantidad similar de provincias, para que no todas queden del mismo tono cuando Buenos Aires concentra una parte grande del total. El clic en una provincia abre el detalle.'}
          {residual
            ? ` No distribuido: ${formatSharePct(residual.participacion)} del total.`
            : ''}
        </MapLegendNote>
      </DashboardPanel>

      <DashboardPanel
        title="Peso de cada provincia en el valor agregado"
        description={`Participación en el total · ${yearLabel}`}
        panelKey="pbg-cartograma-vab"
        loading={loading}
        error={error ? 'No se pudo cargar el valor agregado provincial' : null}
        empty={!loading && !error && cartogramProvinces.length === 0}
        sources={SOURCE_VAB}
        updatedAt={lastFecha ?? undefined}
        contentClassName="min-w-0"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <MapControls className="min-w-0 max-w-full">
            <MapYearSlider
              value={anio}
              min={minYear}
              max={maxYear}
              disabled={years.length === 0}
              onChange={onYearChange}
              hint={
                anio != null && yearEstado(vab, anio)
                  ? `Dato ${yearEstado(vab, anio)}`
                  : undefined
              }
            />
          </MapControls>
          <PbgShareCartogram
            provinces={cartogramProvinces}
            selectedId={selectedId}
            onSelect={onMapSelect}
            formatValor={(value) =>
              `${Math.round(value).toLocaleString('es-AR')} millones`
            }
          />
        </div>
        <MapLegendNote>{VAB_CARTOGRAM_FOOTNOTE}</MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Ranking de provincias"
          className="min-w-0"
          description={`${PBG_PROVINCIAS_METRIC_LABEL[metric]} · ${yearLabel}`}
          panelKey="pbg-ranking-provincias"
          loading={loading}
          error={error ? 'No se pudo cargar el ranking provincial' : null}
          empty={!loading && !error && ranking.length === 0}
          sources={SOURCE_VAB}
        >
          <HorizontalBarChart
            items={ranking.map((row) => ({
              label: provinciaChartLabel(row.id, catalogo, row.nombre),
              fullLabel: row.nombre,
              value: row.value,
              highlight: row.id === selectedId,
            }))}
            unit=""
            valueFormatter={(value) => formatMetricValue(metric, value)}
            splitNumber={4}
            labelWidth={118}
            className="min-w-0"
          />
        </DashboardPanel>
        <DashboardPanel
          title="Composición por sector"
          className="min-w-0"
          description={`Participación de cada sector · ${yearLabel}`}
          panelKey="pbg-composicion-sectores"
          loading={sectoresQuery.isLoading}
          error={
            sectoresQuery.isError ? 'No se pudo cargar la composición sectorial' : null
          }
          empty={!sectoresQuery.isLoading && !sectoresQuery.isError && composition.length === 0}
          sources={SOURCE_SECTORES}
        >
          <ProvinceSectorStackedChart
            rows={composition}
            seriesIds={seriesIds}
            selectedId={selectedId}
          />
          <MapLegendNote>
            Los sectores de menor peso a nivel nacional se agrupan en Otros. El
            gráfico muestra la participación de cada sector en el valor agregado
            de la provincia.
          </MapLegendNote>
        </DashboardPanel>
      </div>

      <DashboardPanel
        title={`Índice de valor agregado · ${selectedName}`}
        description="2004 = 100, comparado con el total nacional"
        panelKey="pbg-serie-provincia"
        loading={vabQuery.isLoading}
        error={vabQuery.isError ? 'No se pudo cargar la serie provincial' : null}
        empty={!vabQuery.isLoading && indexChart.every((s) => s.data.length === 0)}
        sources={SOURCE_VAB}
        actions={provinceSelect}
      >
        <TimeSeriesChart
          series={indexChart}
          height={280}
          formatValue={formatIndex}
          xAxisYearLabels
        />
        {defaultYear != null && yearEstado(vab, defaultYear) ? (
          <MapLegendNote>
            El año {formatYearLabel(defaultYear, yearEstado(vab, defaultYear))} figura
            como {yearEstado(vab, defaultYear)} en la actualización de CEPAL.
          </MapLegendNote>
        ) : null}
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Principales ramas"
          className="min-w-0"
          description={`${selectedName} · ${
            ramasYear != null ? formatYearLabel(ramasYear, ramasEstado) : 'último año'
          }`}
          panelKey="pbg-ramas-provincia"
          loading={ramasQuery.isLoading}
          error={ramasQuery.isError ? 'No se pudieron cargar las ramas' : null}
          empty={
            !ramasQuery.isLoading && !ramasQuery.isError && ramas.length === 0
          }
          sources={[ACTIVIDAD_PROVINCIAS_SOURCES.ramas(selectedId)]}
        >
          <HorizontalBarChart
            items={ramas.map((row) => ({
              label: row.nombre,
              fullLabel: row.nombre,
              value: row.value,
            }))}
            unit=""
            valueFormatter={formatSharePct}
            splitNumber={4}
            labelWidth={148}
          />
        </DashboardPanel>
        <DashboardPanel
          title="Crecimiento por sector"
          className="min-w-0"
          description={`${selectedName} · ${
            defaultYear != null
              ? formatYearLabel(defaultYear, yearEstado(vab, defaultYear))
              : 'último año'
          }`}
          panelKey="pbg-crecimiento-sectores"
          loading={sectoresQuery.isLoading}
          error={
            sectoresQuery.isError
              ? 'No se pudo cargar el crecimiento sectorial'
              : null
          }
          empty={
            !sectoresQuery.isLoading &&
            !sectoresQuery.isError &&
            growthRows.length === 0
          }
          sources={SOURCE_SECTORES}
        >
          <HorizontalBarChart
            items={growthRows.map((row) => ({
              label: row.nombre,
              fullLabel: row.nombre,
              value: row.value,
            }))}
            unit=""
            valueFormatter={formatSignedPctPoints}
            splitNumber={4}
            labelWidth={120}
          />
        </DashboardPanel>
      </div>

      <SourceMetaBlock
        meta={{
          agency: PBG_PROVINCIAS_SOURCE_LABEL,
          url: ACTIVIDAD_PROVINCIAS_SOURCES.catalogo.url,
          frequency: 'Anual',
          unit: catalogo?.unidad ?? 'millones de pesos a precios básicos constantes de 2004',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {PBG_PROVINCIAS_FOOTNOTE}
      </p>
      <PbgDetalleSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        provinciaId={selectedId}
        provinciaName={selectedName}
        yearLabel={yearLabel}
        metric={metric}
        metricValue={ranking.find((row) => row.id === selectedId)?.value ?? null}
        rank={rankAmong(ranking, selectedId)}
        row={
          anio == null
            ? undefined
            : vab.find(
                (item) =>
                  item.anio === anio &&
                  item.tipo === 'provincia' &&
                  item.provinciaId === selectedId,
              )
        }
        acumulado={
          anio == null
            ? null
            : (rankingProvincias({
                rows: vab,
                catalogo,
                anio,
                metric: 'acumulado',
              }).find((item) => item.id === selectedId)?.value ?? null)
        }
        indexSeries={provinceIndex}
        ramas={ramas}
        ramasLoading={ramasQuery.isLoading}
        growth={growthRows}
      />
    </div>
  )
}
