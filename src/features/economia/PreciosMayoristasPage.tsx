import { useMemo, useState } from 'react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { MapKpi } from '@/components/map-explorer/MapKpi'
import { MapSelect } from '@/components/map-explorer/MapControls'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { EmaeSectorHeatmap } from '@/features/economia/components/EmaeSectorHeatmap'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  ICC_GASTOS_ID,
  ICC_GENERAL_ID,
  ICC_MANO_OBRA_ID,
  ICC_MATERIALES_ID,
  PRECIOS_FOOTNOTE,
  PRECIOS_NULL_LABEL,
  PRECIOS_RANGES,
  PRECIOS_SOURCE_LABEL,
  SIPM_DIVISION_DEFAULT_IDS,
  SIPM_DIVISION_MAX_SELECTED,
  SIPM_HEATMAP_MONTHS,
  SIPM_INDEX_TABS,
  VARIACION_TABS,
  fechaToChartDate,
  formatEmaeMes,
  formatNullablePct,
  formatSignedPct,
  heatmapSipmDivisionMm,
  iccCapitulosEItems,
  iccMetricSeries,
  inflacionForMes,
  ipcYoySeries,
  isProvisional,
  lastNMeses,
  latestIccPoint,
  latestSipmPoint,
  monthIccCapituloRows,
  monthSipmDivisionRows,
  rankingByValor,
  resolveMes,
  sipmAperturaYoySeries,
  sipmDivisiones,
  sipmYoySeries,
  toggleSectorSelection,
  uniqueIccMeses,
  uniqueSipmMeses,
  type PreciosRange,
  type VariacionMetric,
} from '@/features/economia/lib/precios-mayoristas'
import { useInflacionInteranual, useInflacionMensual } from '@/hooks/economia'
import {
  useIcc,
  useIccMeta,
  useSipm,
  useSipmAperturas,
  useSipmAperturasRecientes,
  useSipmMeta,
} from '@/hooks/economia/use-precios-mayoristas'
import { cn } from '@/lib/utils'
import { PRECIOS_MAYORISTAS_SOURCES } from '@/services/precios-mayoristas'
import type { SipmIndexId } from '@/types/precios-mayoristas'

const SOURCE_SIPM = [PRECIOS_MAYORISTAS_SOURCES.sipm]
const SOURCE_RECIENTES = [PRECIOS_MAYORISTAS_SOURCES.sipmRecientes]
const SOURCE_APERTURA = [PRECIOS_MAYORISTAS_SOURCES.sipmApertura]
const SOURCE_ICC = [PRECIOS_MAYORISTAS_SOURCES.icc]
const SOURCE_IPC = [
  {
    name: 'ArgentinaDatos' as const,
    url: 'https://api.argentinadatos.com/v1/finanzas/indices/inflacion',
  },
]

// Division names are long; give them room on wide screens.
const RUBRO_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 260 : 148

export function PreciosMayoristasPage() {
  const sipmQuery = useSipm()
  const sipmMetaQuery = useSipmMeta()
  const recientesQuery = useSipmAperturasRecientes()
  const iccQuery = useIcc()
  const iccMetaQuery = useIccMeta()
  const ipcMensualQuery = useInflacionMensual()
  const ipcYoyQuery = useInflacionInteranual()

  const [indice, setIndice] = useState<SipmIndexId>('ipim')
  const [mes, setMes] = useState<string | null>(null)
  const [rubroMetric, setRubroMetric] = useState<VariacionMetric>('mm')
  const [iccMetric, setIccMetric] = useState<VariacionMetric>('mm')
  const [capituloMetric, setCapituloMetric] = useState<VariacionMetric>('yoy')
  const [vsRange, setVsRange] = useState<PreciosRange>('5A')
  const [iccRange, setIccRange] = useState<PreciosRange>('5A')
  const [evoRange, setEvoRange] = useState<PreciosRange>('5A')
  const [selectedIds, setSelectedIds] = useState<string[]>([...SIPM_DIVISION_DEFAULT_IDS])

  const aperturaQueries = useSipmAperturas(selectedIds)

  const sipm = useMemo(() => sipmQuery.data ?? [], [sipmQuery.data])
  const recientes = useMemo(() => recientesQuery.data ?? [], [recientesQuery.data])
  const icc = useMemo(() => iccQuery.data ?? [], [iccQuery.data])
  const sipmCatalogo = useMemo(
    () => sipmDivisiones(sipmMetaQuery.data?.catalogo),
    [sipmMetaQuery.data],
  )
  const iccCatalogo = useMemo(
    () => iccCapitulosEItems(iccMetaQuery.data?.catalogo),
    [iccMetaQuery.data],
  )

  const lastIpim = latestSipmPoint(sipm, 'ipim')
  const lastIcc = latestIccPoint(icc, ICC_GENERAL_ID)
  const lastMano = latestIccPoint(icc, ICC_MANO_OBRA_ID)
  const lastMateriales = latestIccPoint(icc, ICC_MATERIALES_ID)
  const latestMes = useMemo(
    () => lastIpim?.fecha ?? sipmMetaQuery.data?.ultimoMes ?? null,
    [lastIpim, sipmMetaQuery.data],
  )
  const mesLabel = formatEmaeMes(latestMes)
  const ipcMes = inflacionForMes(ipcMensualQuery.data, latestMes)
  const provisional =
    isProvisional(lastIpim) ||
    isProvisional(lastIcc) ||
    isProvisional(sipmMetaQuery.data) ||
    isProvisional(iccMetaQuery.data)
  const provisionalFooter = provisional ? 'Dato provisorio' : undefined

  const sipmMeses = useMemo(() => uniqueSipmMeses(recientes, indice), [indice, recientes])
  const iccMeses = useMemo(() => uniqueIccMeses(icc), [icc])
  const selectedMes = useMemo(
    () => resolveMes(mes, sipmMeses, latestMes),
    [latestMes, mes, sipmMeses],
  )
  const selectedCapituloMes = useMemo(
    () => resolveMes(mes, iccMeses, iccMetaQuery.data?.ultimoMes ?? latestMes),
    [iccMeses, iccMetaQuery.data, latestMes, mes],
  )
  const selectedMesLabel = formatEmaeMes(selectedMes)
  const selectedCapituloMesLabel = formatEmaeMes(selectedCapituloMes)

  const rubroRows = useMemo(
    () =>
      rankingByValor(
        monthSipmDivisionRows({
          rows: recientes,
          catalogo: sipmCatalogo,
          fecha: selectedMes,
          indice,
          metric: rubroMetric,
        }),
      ),
    [indice, recientes, rubroMetric, selectedMes, sipmCatalogo],
  )
  const rubroNulls = rubroRows.filter((row) => row.valor == null)
  const rubroBars = rubroRows.filter((row) => row.valor != null)

  const heatMeses = useMemo(
    () => lastNMeses(sipmMeses, SIPM_HEATMAP_MONTHS, selectedMes),
    [selectedMes, sipmMeses],
  )
  const heatSectores = useMemo(
    () =>
      sipmCatalogo.map((item) => ({
        id: item.id,
        label: item.nombreCorto,
        nombre: item.nombre,
      })),
    [sipmCatalogo],
  )
  const heatCells = useMemo(
    () =>
      heatmapSipmDivisionMm({
        rows: recientes,
        ids: heatSectores.map((item) => item.id),
        meses: heatMeses,
        indice,
      }),
    [heatMeses, heatSectores, indice, recientes],
  )

  const capituloRows = useMemo(
    () =>
      rankingByValor(
        monthIccCapituloRows({
          rows: icc,
          catalogo: iccCatalogo,
          fecha: selectedCapituloMes,
          metric: capituloMetric,
        }),
      ),
    [capituloMetric, icc, iccCatalogo, selectedCapituloMes],
  )
  const capituloNulls = capituloRows.filter((row) => row.valor == null)
  const capituloBars = capituloRows.filter((row) => row.valor != null)

  const vsSeries = useMemo(
    () => [
      {
        id: 'ipim-yoy',
        name: 'IPIM',
        type: 'line' as const,
        data: sipmYoySeries(sipm, 'ipim', vsRange),
      },
      {
        id: 'ipp-yoy',
        name: 'IPP',
        type: 'line' as const,
        data: sipmYoySeries(sipm, 'ipp', vsRange),
      },
      {
        id: 'ipc-yoy',
        name: 'IPC nivel general',
        type: 'line' as const,
        data: ipcYoySeries(ipcYoyQuery.data ?? [], vsRange),
      },
    ],
    [ipcYoyQuery.data, sipm, vsRange],
  )

  const iccSeries = useMemo(
    () => [
      {
        id: 'icc-general',
        name: 'ICC nivel general',
        type: 'bar' as const,
        diverging: true,
        data: iccMetricSeries(icc, ICC_GENERAL_ID, iccMetric, iccRange),
      },
      {
        id: 'icc-materiales',
        name: 'Materiales',
        type: 'line' as const,
        data: iccMetricSeries(icc, ICC_MATERIALES_ID, iccMetric, iccRange),
      },
      {
        id: 'icc-mano',
        name: 'Mano de obra',
        type: 'line' as const,
        data: iccMetricSeries(icc, ICC_MANO_OBRA_ID, iccMetric, iccRange),
      },
      {
        id: 'icc-gastos',
        name: 'Gastos generales',
        type: 'line' as const,
        data: iccMetricSeries(icc, ICC_GASTOS_ID, iccMetric, iccRange),
      },
    ],
    [icc, iccMetric, iccRange],
  )

  const evolutionSeries = useMemo(() => {
    return selectedIds.flatMap((divisionId, index) => {
      const labels = sipmCatalogo.find((item) => item.id === divisionId)
      const rows = aperturaQueries[index]?.data ?? []
      return [
        {
          id: divisionId,
          name: labels?.nombreCorto ?? divisionId,
          type: 'line' as const,
          data: sipmAperturaYoySeries(rows, indice, evoRange),
        },
      ]
    })
  }, [aperturaQueries, evoRange, indice, selectedIds, sipmCatalogo])

  const loadingVs = sipmQuery.isLoading || ipcYoyQuery.isLoading
  const errorVs = sipmQuery.isError || ipcYoyQuery.isError
  const loadingRubro = sipmMetaQuery.isLoading || recientesQuery.isLoading
  const errorRubro = sipmMetaQuery.isError || recientesQuery.isError
  const loadingIcc = iccQuery.isLoading
  const errorIcc = iccQuery.isError
  const loadingCap = iccMetaQuery.isLoading || iccQuery.isLoading
  const errorCap = iccMetaQuery.isError || iccQuery.isError
  const loadingEvo =
    sipmMetaQuery.isLoading || aperturaQueries.some((query) => query.isLoading)
  const errorEvo = sipmMetaQuery.isError || aperturaQueries.some((query) => query.isError)
  const lastFecha = latestMes ? fechaToChartDate(latestMes) : null
  const fechaDates = sipmMeses.map((mes) => fechaToChartDate(mes))
  const selectedFecha = selectedMes ? fechaToChartDate(selectedMes) : lastFecha
  const selectedCapFecha = selectedCapituloMes
    ? fechaToChartDate(selectedCapituloMes)
    : lastFecha

  const mesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes"
        className="w-28"
        disabled={sipmMeses.length === 0}
      >
        {[...sipmMeses].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatEmaeMes(fecha)}
          </option>
        ))}
      </MapSelect>
    </label>
  )

  const capituloMesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedCapituloMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes de construcción"
        className="w-28"
        disabled={iccMeses.length === 0}
      >
        {[...iccMeses].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatEmaeMes(fecha)}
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
            Precios mayoristas y construcción
          </h1>
          <p className="text-muted-foreground text-xs">
            Índices de precios mayoristas (IPIM, IPIB e IPP) y costo de la construcción en
            el Gran Buenos Aires. El SIPM usa diciembre 2015 = 100; el ICC se reexpresa
            con enero 2022 = 100.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <MapKpi
          label={`IPIM mensual · ${mesLabel}`}
          loading={sipmQuery.isLoading}
          displayValue={
            sipmQuery.isError
              ? 'Error al cargar'
              : formatNullablePct(lastIpim?.variacionMensual)
          }
          footer={provisionalFooter ?? 'Variación mensual'}
          sources={SOURCE_SIPM}
          panelKey="sipm-kpi-ipim-mm"
        />
        <MapKpi
          label={`IPIM interanual · ${mesLabel}`}
          loading={sipmQuery.isLoading}
          displayValue={
            sipmQuery.isError
              ? 'Error al cargar'
              : formatNullablePct(lastIpim?.variacionInteranual)
          }
          footer={provisionalFooter ?? 'Variación interanual'}
          sources={SOURCE_SIPM}
          panelKey="sipm-kpi-ipim-yoy"
        />
        <MapKpi
          label={`ICC mensual · ${mesLabel}`}
          loading={iccQuery.isLoading}
          displayValue={
            iccQuery.isError
              ? 'Error al cargar'
              : formatNullablePct(lastIcc?.variacionMensual)
          }
          footer={provisionalFooter ?? 'Nivel general'}
          sources={SOURCE_ICC}
          panelKey="sipm-kpi-icc-mm"
        />
        <MapKpi
          label={`ICC interanual · ${mesLabel}`}
          loading={iccQuery.isLoading}
          displayValue={
            iccQuery.isError
              ? 'Error al cargar'
              : formatNullablePct(lastIcc?.variacionInteranual)
          }
          footer={provisionalFooter ?? 'Nivel general'}
          sources={SOURCE_ICC}
          panelKey="sipm-kpi-icc-yoy"
        />
        <MapKpi
          label={`ICC mano de obra vs materiales · ${mesLabel}`}
          loading={iccQuery.isLoading}
          displayValue={
            iccQuery.isError
              ? 'Error al cargar'
              : `${formatNullablePct(lastMano?.variacionMensual)} vs ${formatNullablePct(lastMateriales?.variacionMensual)}`
          }
          footer="Variación mensual de cada capítulo"
          sources={SOURCE_ICC}
          panelKey="sipm-kpi-icc-mo-mat"
        />
        <MapKpi
          label={`IPC del mismo mes · ${mesLabel}`}
          loading={ipcMensualQuery.isLoading}
          displayValue={
            ipcMensualQuery.isError ? 'Error al cargar' : formatNullablePct(ipcMes)
          }
          footer="IPC nivel general, variación mensual"
          sources={SOURCE_IPC}
          panelKey="sipm-kpi-ipc-mm"
        />
      </div>

      <DashboardPanel
        title="Mayoristas vs. consumidor"
        description="Variación interanual del IPIM, el IPP y el IPC nivel general"
        panelKey="sipm-mayoristas-vs-ipc"
        loading={loadingVs}
        error={errorVs ? 'No se pudo cargar la comparación de precios' : null}
        empty={
          !loadingVs && !errorVs && vsSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_SIPM}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <SegmentedTabs
            tabs={[...PRECIOS_RANGES]}
            value={vsRange}
            onChange={(id) => setVsRange(id as PreciosRange)}
            aria-label="Rango de mayoristas vs consumidor"
          />
        }
      >
        <TimeSeriesChart series={vsSeries} height={280} formatValue={formatSignedPct} />
      </DashboardPanel>

      <DashboardPanel
        title="Precios mayoristas por rubro"
        description={`${selectedMesLabel} · ${rubroMetric === 'mm' ? 'variación mensual' : 'variación interanual'} de las divisiones`}
        panelKey="sipm-rubro"
        loading={loadingRubro}
        error={errorRubro ? 'No se pudo cargar los precios mayoristas por rubro' : null}
        empty={!loadingRubro && !errorRubro && rubroRows.length === 0}
        sources={SOURCE_RECIENTES}
        updatedAt={selectedFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[...SIPM_INDEX_TABS]}
              value={indice}
              onChange={(id) => setIndice(id as SipmIndexId)}
              aria-label="Índice mayorista"
            />
            <SegmentedTabs
              tabs={[...VARIACION_TABS]}
              value={rubroMetric}
              onChange={(id) => setRubroMetric(id as VariacionMetric)}
              aria-label="Métrica por rubro"
            />
          </div>
        }
      >
        <div className="min-w-0 space-y-2">
          <div className="flex justify-end">{mesSelector}</div>
          <HorizontalBarChart
            items={rubroBars.map((row) => ({
              label: row.nombreCorto,
              fullLabel: row.nombre,
              value: row.valor ?? 0,
            }))}
            unit=""
            diverging
            valueFormatter={formatSignedPct}
            splitNumber={4}
            labelWidth={RUBRO_LABEL_WIDTH}
            className="min-w-0"
          />
          {rubroNulls.length > 0 ? (
            <p className="text-muted-foreground font-mono text-[10px]">
              Sin dato ({PRECIOS_NULL_LABEL}):{' '}
              {rubroNulls.map((row) => row.nombreCorto).join(', ')}
            </p>
          ) : null}
        </div>
      </DashboardPanel>

      <DashboardPanel
        title="Mapa de calor mayorista"
        description={`Variación mensual de cada división en los últimos 24 meses · ${indice.toUpperCase()}`}
        panelKey="sipm-heatmap"
        loading={loadingRubro}
        error={errorRubro ? 'No se pudo cargar el mapa de calor' : null}
        empty={
          !loadingRubro && !errorRubro && heatCells.every((cell) => cell.value == null)
        }
        sources={SOURCE_RECIENTES}
        updatedAt={selectedFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <SegmentedTabs
            tabs={[...SIPM_INDEX_TABS]}
            value={indice}
            onChange={(id) => setIndice(id as SipmIndexId)}
            aria-label="Índice del mapa de calor"
          />
        }
      >
        <EmaeSectorHeatmap
          cells={heatCells}
          meses={heatMeses}
          sectores={heatSectores}
          rowHeader="División"
        />
      </DashboardPanel>

      <DashboardPanel
        title="Costo de la construcción"
        description={
          iccMetric === 'mm'
            ? 'Variación mensual del ICC nivel general y de sus capítulos'
            : 'Variación interanual del ICC nivel general y de sus capítulos'
        }
        panelKey="sipm-icc-costo"
        loading={loadingIcc}
        error={errorIcc ? 'No se pudo cargar el costo de la construcción' : null}
        empty={
          !loadingIcc &&
          !errorIcc &&
          iccSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_ICC}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[...VARIACION_TABS]}
              value={iccMetric}
              onChange={(id) => setIccMetric(id as VariacionMetric)}
              aria-label="Métrica del ICC"
            />
            <SegmentedTabs
              tabs={[...PRECIOS_RANGES]}
              value={iccRange}
              onChange={(id) => setIccRange(id as PreciosRange)}
              aria-label="Rango del ICC"
            />
          </div>
        }
      >
        <TimeSeriesChart series={iccSeries} height={280} formatValue={formatSignedPct} />
      </DashboardPanel>

      <DashboardPanel
        title="Construcción por capítulo"
        description={`${selectedCapituloMesLabel} · ${capituloMetric === 'mm' ? 'variación mensual' : 'variación interanual'} de capítulos e ítems`}
        panelKey="sipm-icc-capitulo"
        loading={loadingCap}
        error={errorCap ? 'No se pudo cargar la construcción por capítulo' : null}
        empty={!loadingCap && !errorCap && capituloRows.length === 0}
        sources={SOURCE_ICC}
        updatedAt={selectedCapFecha ?? undefined}
        updatedAtDates={iccMeses.map((mes) => fechaToChartDate(mes))}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[...VARIACION_TABS]}
              value={capituloMetric}
              onChange={(id) => setCapituloMetric(id as VariacionMetric)}
              aria-label="Métrica de capítulos"
            />
            {capituloMesSelector}
          </div>
        }
      >
        <div className="min-w-0 space-y-2">
          {capituloBars.length > 0 ? (
            <HorizontalBarChart
              items={capituloBars.map((row) => ({
                label: row.nombreCorto,
                fullLabel: row.nombre,
                value: row.valor ?? 0,
              }))}
              unit=""
              diverging
              valueFormatter={formatSignedPct}
              splitNumber={4}
              labelWidth={148}
              className="min-w-0"
            />
          ) : null}
          {capituloNulls.length > 0 ? (
            <ul className="text-muted-foreground space-y-0.5 font-mono text-[10px]">
              {capituloNulls.map((row) => (
                <li key={row.id}>
                  {row.nombreCorto}: {PRECIOS_NULL_LABEL}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </DashboardPanel>

      <DashboardPanel
        title="Evolución por rubro"
        description={`Variación interanual · hasta ${SIPM_DIVISION_MAX_SELECTED} aperturas · ${indice.toUpperCase()}`}
        panelKey="sipm-evolucion-rubro"
        loading={loadingEvo}
        error={errorEvo ? 'No se pudo cargar la evolución por rubro' : null}
        empty={
          !loadingEvo &&
          !errorEvo &&
          evolutionSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_APERTURA}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[...SIPM_INDEX_TABS]}
              value={indice}
              onChange={(id) => setIndice(id as SipmIndexId)}
              aria-label="Índice de evolución"
            />
            <SegmentedTabs
              tabs={[...PRECIOS_RANGES]}
              value={evoRange}
              onChange={(id) => setEvoRange(id as PreciosRange)}
              aria-label="Rango de evolución"
            />
          </div>
        }
      >
        <div className="mb-2 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
          {sipmCatalogo.map((item) => {
            const active = selectedIds.includes(item.id)
            const locked = !active && selectedIds.length >= SIPM_DIVISION_MAX_SELECTED
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                aria-pressed={active}
                onClick={() =>
                  setSelectedIds((current) =>
                    toggleSectorSelection(current, item.id, SIPM_DIVISION_MAX_SELECTED),
                  )
                }
                className={cn(
                  'rounded-sm border px-1.5 py-0.5 font-mono text-[10px]',
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border text-muted-foreground hover:text-foreground',
                  locked && 'cursor-not-allowed opacity-40',
                )}
                title={item.nombre}
              >
                {item.nombreCorto}
              </button>
            )
          })}
        </div>
        <TimeSeriesChart
          series={evolutionSeries}
          height={280}
          formatValue={formatSignedPct}
        />
      </DashboardPanel>

      <SourceMetaBlock
        meta={{
          agency: PRECIOS_SOURCE_LABEL,
          url: PRECIOS_MAYORISTAS_SOURCES.sipm.url,
          frequency: 'Mensual',
          unit: 'índice',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">{PRECIOS_FOOTNOTE}</p>
    </div>
  )
}
