import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { Toggle } from '@/components/ui/toggle'
import { formatSignedPct, periodoLabel } from '@/features/economia/lib/alimentos'
import { IPC_REGION_LABEL, type IpcIndex } from '@/features/economia/lib/ipc'
import {
  PRECIOS_COMPARACION_NOTE,
  PRECIOS_DEFAULT_PRODUCTO,
  PRECIOS_FOOTNOTE,
  PRECIOS_NACIONAL_NOTE,
  formatPrecio,
  indexPrecios,
  matchesProducto,
  precioRegionId,
  preciosPorRegion,
  rankingVia,
  resolveProductoId,
  seriePrecio,
  seriePrecioReal,
  tablaPrecios,
  type PrecioTablaRow,
} from '@/features/economia/lib/precios-promedio'
import { filterByRange } from '@/features/economia/lib/range'
import {
  usePreciosPromedioMeta,
  usePreciosPromedioSeries,
} from '@/hooks/economia/use-precios-promedio'
import { formatNumber } from '@/lib/format'
import { PRECIOS_PROMEDIO_SOURCES } from '@/services/precios-promedio'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import type { IpcApertura, IpcRegionId } from '@/types/ipc'

const SOURCE_SERIES = [PRECIOS_PROMEDIO_SOURCES.series]

const selectClassName =
  'border-border bg-background text-foreground h-7 min-w-0 max-w-full rounded-sm border px-1.5 font-mono text-[11px]'

const inputClassName =
  'border-border bg-background text-foreground h-7 min-w-0 max-w-full rounded-sm border px-1.5 text-[11px]'

function pct(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : `${formatNumber(value)} %`
}

interface AlimentosPreciosPanelsProps {
  regionId: IpcRegionId
  periodo: string | null
  lastFecha: string | null
  aperturas: readonly IpcApertura[]
  ipcIndex: IpcIndex
  selectedProducto: string | undefined
  onSelectProducto: (productoId: string | undefined) => void
}

export function AlimentosPreciosPanels({
  regionId,
  periodo,
  lastFecha,
  aperturas,
  ipcIndex,
  selectedProducto,
  onSelectProducto,
}: AlimentosPreciosPanelsProps) {
  const metaQuery = usePreciosPromedioMeta()
  const seriesQuery = usePreciosPromedioSeries()
  const [query, setQuery] = useState('')
  const [rubroFilter, setRubroFilter] = useState('')
  const [real, setReal] = useState(false)
  const [range, setRange] = useState<ChartRange>('5A')

  const productos = useMemo(
    () => metaQuery.data?.productos ?? [],
    [metaQuery.data],
  )
  const index = useMemo(
    () => indexPrecios(seriesQuery.data ?? []),
    [seriesQuery.data],
  )

  const precioRegion = precioRegionId(regionId)
  const regionText = IPC_REGION_LABEL[precioRegion]
  const periodText = periodoLabel(periodo)
  const loading = metaQuery.isLoading || seriesQuery.isLoading
  const error = metaQuery.isError || seriesQuery.isError
  const nacional = regionId === 'nacional'

  const rows = periodo
    ? tablaPrecios({
        productos,
        index,
        periodo,
        regionId: precioRegion,
        aperturas,
      })
    : []

  const rubroSeen = new Map<string, string>()
  for (const row of rows) {
    if (row.rubro && !rubroSeen.has(row.rubro)) {
      rubroSeen.set(row.rubro, row.rubroLabel)
    }
  }
  const rubroOptions = [...rubroSeen.entries()].sort((a, b) =>
    a[1].localeCompare(b[1], 'es'),
  )

  const filtered = rows.filter((row) => {
    if (rubroFilter && row.rubro !== rubroFilter) return false
    return matchesProducto(row, query)
  })

  const ranking = rankingVia(rows)
  const productoId = resolveProductoId(selectedProducto, productos, precioRegion)
  const producto = productos.find((item) => item.id === productoId) ?? null
  const productoRow = rows.find((row) => row.productoId === productoId) ?? null

  const productoOptions = productos
    .filter((item) => item.regiones.includes(precioRegion))
    .slice()
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  const chartPoints = !productoId
    ? []
    : real
      ? seriePrecioReal({
          precios: index,
          ipc: ipcIndex,
          productoId,
          regionId: precioRegion,
        })
      : seriePrecio({ index, productoId, regionId: precioRegion })
  const chartSeries = !productoId
    ? []
    : [
        {
          id: productoId,
          name: real
            ? `${producto?.nombre ?? productoId} · real`
            : (producto?.nombre ?? productoId),
          type: 'line' as const,
          color: '#2563eb',
          data: filterByRange(chartPoints, range).map((point) => ({
            date: point.fecha,
            value: point.value,
          })),
        },
      ]

  const comparacion = periodo && productoId
    ? preciosPorRegion({ productos, index, periodo, productoId })
    : []
  const comparacionBars = comparacion.map((item) => ({
    label: IPC_REGION_LABEL[item.regionId],
    fullLabel: IPC_REGION_LABEL[item.regionId],
    value: item.precio,
  }))

  const columns = useMemo<ColumnDef<PrecioTablaRow>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Producto',
        cell: ({ row }) => (
          <button
            type="button"
            className="hover:underline"
            onClick={() =>
              onSelectProducto(
                row.original.productoId === PRECIOS_DEFAULT_PRODUCTO
                  ? undefined
                  : row.original.productoId,
              )
            }
          >
            {row.original.nombre}
          </button>
        ),
      },
      {
        accessorKey: 'unidad',
        header: 'Unidad',
        meta: { className: 'hidden sm:table-cell' },
        cell: ({ getValue }) => getValue<string>(),
      },
      {
        accessorKey: 'rubroLabel',
        header: 'Rubro',
        meta: { className: 'hidden md:table-cell' },
        cell: ({ getValue }) => getValue<string>(),
      },
      {
        accessorKey: 'precio',
        header: 'Precio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPrecio(getValue<number | null>()),
      },
      {
        accessorKey: 'vm',
        header: 'Mensual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pct(getValue<number | null>()),
      },
      {
        accessorKey: 'via',
        header: 'Interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pct(getValue<number | null>()),
      },
    ],
    [onSelectProducto],
  )

  const top = ranking.top[0]
  const bottom = ranking.bottom[0]
  const emptyPrices = !loading && !error && rows.length === 0

  return (
    <div className="min-w-0 space-y-3">
      {nacional ? <MapLegendNote>{PRECIOS_NACIONAL_NOTE}</MapLegendNote> : null}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <MapKpi
          label="Los que más subieron en 12 meses"
          loading={loading}
          displayValue={error ? 'Error al cargar' : (top?.nombre ?? '—')}
          footer={
            top
              ? `${formatSignedPct(top.via)} · ${regionText} · ${periodText}`
              : 'Sin variación interanual'
          }
          footerTitle={top?.nombre}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-precios-top"
        />
        <MapKpi
          label="Los que menos subieron en 12 meses"
          loading={loading}
          displayValue={error ? 'Error al cargar' : (bottom?.nombre ?? '—')}
          footer={
            bottom
              ? `${formatSignedPct(bottom.via)} · ${regionText} · ${periodText}`
              : 'Sin variación interanual'
          }
          footerTitle={bottom?.nombre}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-precios-bottom"
        />
      </div>

      <DashboardPanel
        title="Ranking: los que más subieron / menos subieron en 12 meses"
        description={`Variación interanual del precio medio · ${regionText} · ${periodText}`}
        className="min-w-0"
        panelKey="alimentos-precios-ranking"
        loading={loading}
        error={error ? 'No se pudo cargar el ranking de precios' : null}
        empty={emptyPrices}
        emptyMessage="Sin precios para esta región"
        sources={SOURCE_SERIES}
        updatedAt={lastFecha ?? undefined}
        updatedAtPeriod="month"
      >
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
          <RankingList title="Más subieron" rows={ranking.top} />
          <RankingList title="Menos subieron" rows={ranking.bottom} />
        </div>
        <MapLegendNote>{PRECIOS_FOOTNOTE}</MapLegendNote>
      </DashboardPanel>

      <DashboardPanel
        title="Precios promedio"
        description={`${regionText} · ${periodText} · ${precioRegion === 'gba' ? 'listado GBA' : '14 productos regionales'}`}
        className="min-w-0"
        panelKey="alimentos-precios-tabla"
        loading={loading}
        error={error ? 'No se pudieron cargar los precios promedio' : null}
        empty={emptyPrices}
        emptyMessage="Sin precios para esta región"
        sources={SOURCE_SERIES}
        updatedAt={lastFecha ?? undefined}
        updatedAtPeriod="month"
        contentClassName="min-w-0"
      >
        <div className="mb-2 flex min-w-0 flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar producto"
            aria-label="Buscar producto"
            className={inputClassName}
          />
          <select
            value={rubroFilter}
            onChange={(e) => setRubroFilter(e.target.value)}
            aria-label="Filtrar por rubro"
            className={selectClassName}
          >
            <option value="">Todos los rubros</option>
            {rubroOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0 overflow-x-auto">
          <HistorialTable
            data={filtered}
            columns={columns}
            initialSorting={[{ id: 'via', desc: true }]}
            pageSize={15}
          />
        </div>
        <MapLegendNote>
          {PRECIOS_FOOTNOTE} La variación se calcula con el precio del mes
          anterior y del mismo mes del año previo.
        </MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Detalle de producto"
          description={
            producto
              ? `${producto.nombre} · ${producto.unidad} · ${regionText}${
                  productoRow?.precio != null
                    ? ` · ${formatPrecio(productoRow.precio)}`
                    : ''
                }`
              : regionText
          }
          className="min-w-0"
          panelKey="alimentos-precios-detalle"
          loading={loading}
          error={error ? 'No se pudo cargar la serie del producto' : null}
          empty={!loading && !error && chartSeries.every((series) => series.data.length === 0)}
          emptyMessage="Sin serie de precios para este producto"
          sources={SOURCE_SERIES}
          updatedAt={lastFecha ?? undefined}
          updatedAtPeriod="month"
        >
          <div className="mb-2 flex min-w-0 flex-wrap items-center gap-2">
            <select
              value={productoId ?? ''}
              onChange={(e) => {
                const next = e.target.value
                onSelectProducto(
                  !next || next === PRECIOS_DEFAULT_PRODUCTO ? undefined : next,
                )
              }}
              aria-label="Producto"
              className={selectClassName}
            >
              {productoOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <Toggle
              pressed={real}
              onPressedChange={setReal}
              variant="outline"
              size="sm"
              className="h-6 max-w-full rounded-sm px-1.5 font-mono text-[10px]"
            >
              Real (deflactado por IPC de la región)
            </Toggle>
            <SegmentedTabs
              tabs={INFLATION_RANGES}
              value={range}
              onChange={(id) => setRange(id as ChartRange)}
              aria-label="Rango"
            />
          </div>
          <TimeSeriesChart
            series={chartSeries}
            height={280}
            formatValue={formatPrecio}
          />
          {real ? (
            <MapLegendNote>
              Precio real: precio nominal dividido por el índice del nivel
              general de la región, rebasado al primer mes de la serie.
            </MapLegendNote>
          ) : null}
        </DashboardPanel>

        <DashboardPanel
          title="Comparación entre regiones"
          description={
            producto
              ? `${producto.nombre} · ${periodText}`
              : periodText
          }
          className="min-w-0"
          panelKey="alimentos-precios-regiones"
          loading={loading}
          error={error ? 'No se pudo cargar la comparación regional' : null}
          empty={!loading && !error && comparacionBars.length < 2}
          emptyMessage={
            producto && producto.regiones.length <= 1
              ? 'Este producto solo se publica para Gran Buenos Aires'
              : 'Sin precios regionales para este producto'
          }
          sources={SOURCE_SERIES}
          updatedAt={lastFecha ?? undefined}
          updatedAtPeriod="month"
        >
          <HorizontalBarChart
            items={comparacionBars}
            unit=""
            valueFormatter={formatPrecio}
            splitNumber={4}
            labelWidth={108}
          />
          <MapLegendNote>{PRECIOS_COMPARACION_NOTE}</MapLegendNote>
        </DashboardPanel>
      </div>
    </div>
  )
}

function RankingList({
  title,
  rows,
}: {
  title: string
  rows: PrecioTablaRow[]
}) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground mb-1 font-mono text-[10px] uppercase">
        {title}
      </p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-xs">Sin datos</p>
      ) : (
        <ol className="space-y-1">
          {rows.map((row, index) => (
            <li
              key={row.productoId}
              className="flex min-w-0 items-baseline justify-between gap-2 text-xs"
            >
              <span className="min-w-0 truncate" title={`${row.nombre} · ${row.unidad}`}>
                {index + 1}. {row.nombre}
              </span>
              <span className="shrink-0 font-mono tabular-nums">
                {formatSignedPct(row.via)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
