import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Buildings, ChartBar, MapTrifold } from '@phosphor-icons/react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  MapLegendNote,
  rankAmong,
  useMapSelection,
} from '@/components/map-explorer'
import { RigiDetalleSheet } from '@/features/economia/components/RigiDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { RigiDescripcionCell } from '@/features/economia/components/RigiDescripcionCell'
import { RigiProvinceSectorChart } from '@/features/economia/components/RigiProvinceSectorChart'
import { RigiSectorCountChart } from '@/features/economia/components/RigiSectorCountChart'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  RIGI_FOOTNOTE,
  RIGI_MAP_SPLIT_NOTE,
  RIGI_MINISTERIO_URL,
  RIGI_SOURCE_LABEL,
  approvedTotals,
  countBySector,
  formatCount,
  formatProvincias,
  formatUsdMillions,
  formatUsdMillionsAxis,
  investmentByProvince,
  investmentBySector,
  isHttpUrl,
  mapValuesByProvincia,
  proyectosForProvincia,
  sectorInvestmentByProvince,
} from '@/features/economia/lib/rigi'
import { PROVINCIA_NOMBRE } from '@/features/territorio/lib/eph-mapa'
import { useRigiEvaluacion, useRigiProyectos } from '@/hooks/economia/use-rigi'
import { RIGI_SOURCES } from '@/services/rigi'
import type { RigiProyecto } from '@/types/rigi'

const SOURCE_PROYECTOS = [RIGI_SOURCES.proyectos]
const SOURCE_EVALUACION = [RIGI_SOURCES.evaluacion]
const SECTOR_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 148 : 112

export function RigiPage() {
  const proyectosQuery = useRigiProyectos()
  const evaluacionQuery = useRigiEvaluacion()
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection()

  const proyectos = useMemo(() => proyectosQuery.data ?? [], [proyectosQuery.data])
  const evaluacion = evaluacionQuery.data

  const totals = useMemo(() => approvedTotals(proyectos), [proyectos])
  const sectorInvestment = useMemo(() => investmentBySector(proyectos), [proyectos])
  const sectorCounts = useMemo(
    () => countBySector({ projects: proyectos, evaluacion }),
    [evaluacion, proyectos],
  )
  const provinceSplit = useMemo(() => investmentByProvince(proyectos), [proyectos])
  const provinceSectors = useMemo(
    () => sectorInvestmentByProvince(proyectos),
    [proyectos],
  )
  const mapValues = useMemo(
    () => mapValuesByProvincia(provinceSplit.byGeo),
    [provinceSplit.byGeo],
  )
  const provinceByGeo = useMemo(
    () => new Map(provinceSplit.byGeo.map((row) => [row.geoId, row])),
    [provinceSplit.byGeo],
  )

  const proyectosLoading = proyectosQuery.isLoading
  const proyectosError = proyectosQuery.isError
  const evaluacionLoading = evaluacionQuery.isLoading
  const evaluacionError = evaluacionQuery.isError

  const mapEmpty =
    !proyectosLoading &&
    !proyectosError &&
    provinceSplit.byGeo.every((row) => row.inversion <= 0)

  const columns = useMemo<ColumnDef<RigiProyecto>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Nombre',
        cell: ({ row }) => (
          <RigiDescripcionCell
            nombre={row.original.nombre}
            descripcion={row.original.descripcion}
            impactoBalanzaComercial={row.original.impactoBalanzaComercial}
          />
        ),
      },
      {
        accessorKey: 'empresa',
        header: 'Empresa',
      },
      {
        id: 'provincias',
        accessorFn: (row) => formatProvincias(row.provincias),
        header: 'Provincias',
      },
      {
        accessorKey: 'sector',
        header: 'Sector',
      },
      {
        accessorKey: 'inversion',
        header: 'Inversión',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatUsdMillions(getValue<number>()),
      },
      {
        accessorKey: 'empleos',
        header: 'Empleos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatCount(getValue<number | null>()),
      },
      {
        id: 'resolucion',
        accessorFn: (row) => row.resolucion ?? '',
        header: 'Resolución',
        enableSorting: false,
        cell: ({ row }) => {
          const url = row.original.resolucion
          if (!isHttpUrl(url)) return <span className="text-muted-foreground">—</span>
          return (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:underline"
              onClick={(event) => event.stopPropagation()}
            >
              Resolución
            </a>
          )
        },
      },
    ],
    [],
  )

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">RIGI</h1>
          <p className="text-muted-foreground text-xs">
            Régimen de Incentivo para Grandes Inversiones. Proyectos aprobados y
            expedientes en evaluación, con inversión en millones de dólares y empleo
            estimado. Fuente: Ministerio de Economía.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <MapKpi
          label="Proyectos aprobados"
          loading={proyectosLoading}
          displayValue={proyectosError ? 'Error al cargar' : formatCount(totals.cantidad)}
          footer="Adhesiones publicadas"
          sources={SOURCE_PROYECTOS}
          panelKey="rigi-kpi-aprobados"
        />
        <MapKpi
          label="Inversión aprobada"
          loading={proyectosLoading}
          displayValue={
            proyectosError ? 'Error al cargar' : formatUsdMillions(totals.inversion)
          }
          footer="Millones de dólares"
          sources={SOURCE_PROYECTOS}
          panelKey="rigi-kpi-inversion"
        />
        <MapKpi
          label="Empleos aprobados"
          loading={proyectosLoading}
          displayValue={proyectosError ? 'Error al cargar' : formatCount(totals.empleos)}
          footer={
            totals.empleosKnown > 0 && totals.empleosKnown < totals.cantidad
              ? `${formatCount(totals.empleosKnown)} proyectos con dato`
              : 'Empleo estimado'
          }
          sources={SOURCE_PROYECTOS}
          panelKey="rigi-kpi-empleos"
        />
        <MapKpi
          label="Proyectos en evaluación"
          loading={evaluacionLoading}
          displayValue={
            evaluacionError ? 'Error al cargar' : formatCount(evaluacion?.cantidad)
          }
          footer="Expedientes en trámite"
          sources={SOURCE_EVALUACION}
          panelKey="rigi-kpi-eval-cantidad"
        />
        <MapKpi
          label="Inversión en evaluación"
          loading={evaluacionLoading}
          displayValue={
            evaluacionError ? 'Error al cargar' : formatUsdMillions(evaluacion?.inversion)
          }
          footer="Millones de dólares"
          sources={SOURCE_EVALUACION}
          panelKey="rigi-kpi-eval-inversion"
        />
        <MapKpi
          label="Empleos en evaluación"
          loading={evaluacionLoading}
          displayValue={
            evaluacionError ? 'Error al cargar' : formatCount(evaluacion?.empleos)
          }
          footer="Empleo estimado"
          sources={SOURCE_EVALUACION}
          panelKey="rigi-kpi-eval-empleos"
        />
      </div>

      <DashboardSection
        title="Sectores"
        description="Inversión aprobada y cantidad de proyectos por sector."
        icon={ChartBar}
        tone="activity"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <DashboardPanel
            title="Inversión por sector"
            className="min-w-0"
            description="Proyectos aprobados, millones de dólares"
            panelKey="rigi-inversion-sector"
            loading={proyectosLoading}
            error={proyectosError ? 'No se pudo cargar la inversión por sector' : null}
            empty={!proyectosLoading && !proyectosError && sectorInvestment.length === 0}
            sources={SOURCE_PROYECTOS}
          >
            <HorizontalBarChart
              items={sectorInvestment.map((row) => ({
                label: row.label,
                fullLabel: row.label,
                value: row.inversion,
              }))}
              unit=""
              valueFormatter={formatUsdMillions}
              axisFormatter={formatUsdMillionsAxis}
              splitNumber={4}
              labelWidth={SECTOR_LABEL_WIDTH}
              className="min-w-0"
            />
            <MapLegendNote>
              El resumen en evaluación no desagrega inversión por sector.
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Proyectos por sector"
            className="min-w-0"
            description="Aprobados y, cuando hay dato, en evaluación"
            panelKey="rigi-cantidad-sector"
            loading={proyectosLoading || evaluacionLoading}
            error={
              proyectosError && evaluacionError
                ? 'No se pudo cargar el conteo por sector'
                : null
            }
            empty={
              !proyectosLoading &&
              !evaluacionLoading &&
              !(proyectosError && evaluacionError) &&
              sectorCounts.length === 0
            }
            sources={[...SOURCE_PROYECTOS, ...SOURCE_EVALUACION]}
          >
            {evaluacionError && !proyectosError ? (
              <MapLegendNote>
                No se pudo cargar el conteo en evaluación; se muestran solo los aprobados.
              </MapLegendNote>
            ) : null}
            {proyectosError && !evaluacionError ? (
              <MapLegendNote>
                No se pudieron cargar los proyectos aprobados; se muestra solo la
                evaluación.
              </MapLegendNote>
            ) : null}
            <RigiSectorCountChart rows={sectorCounts} labelWidth={SECTOR_LABEL_WIDTH} />
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Territorio"
        description="Inversión aprobada asignada a cada provincia."
        icon={MapTrifold}
        tone="territory"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <DashboardPanel
            title="Inversión aprobada por provincia"
            className="min-w-0"
            description={RIGI_MAP_SPLIT_NOTE}
            panelKey="rigi-mapa-provincias"
            loading={proyectosLoading}
            error={proyectosError ? 'No se pudo cargar el mapa de inversión' : null}
            empty={mapEmpty}
            sources={SOURCE_PROYECTOS}
            contentClassName="min-w-0"
          >
            <div className="w-full max-w-full min-w-0 overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
              <ChoroplethMap
                level="provincias"
                values={mapValues}
                valueFormatter={(value) => formatUsdMillions(value)}
                palette="blues"
                scale="quantile"
                legend="piecewise"
                height="fill"
                selectedId={selectedId}
                onSelect={select}
                tooltipExtra={({ id }) => {
                  const row = provinceByGeo.get(id)
                  if (!row || row.proyectos === 0) {
                    return ['Sin proyectos RIGI aprobados']
                  }
                  return [
                    `Proyectos: ${formatCount(row.proyectos)}`,
                    `Inversión asignada: ${formatUsdMillions(row.inversion)}`,
                  ]
                }}
              />
            </div>
            <MapLegendNote>
              {RIGI_MAP_SPLIT_NOTE} El color agrupa provincias por cuantiles.
              {provinceSplit.unmatched.length > 0
                ? ` Sin correspondencia en el mapa: ${provinceSplit.unmatched.join(', ')}.`
                : ''}
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Inversión por provincia"
            className="min-w-0"
            description={RIGI_MAP_SPLIT_NOTE}
            panelKey="rigi-inversion-provincia"
            loading={proyectosLoading}
            error={
              proyectosError ? 'No se pudo cargar la inversión por provincia' : null
            }
            empty={mapEmpty}
            sources={SOURCE_PROYECTOS}
            contentClassName="min-w-0"
          >
            <div className="w-full min-w-0 lg:h-[min(62svh,560px)]">
              <RigiProvinceSectorChart
                rows={provinceSectors.rows}
                series={provinceSectors.series}
                selectedId={selectedId}
                onSelect={select}
                labelWidth={SECTOR_LABEL_WIDTH}
                fill
              />
            </div>
            <MapLegendNote>
              {RIGI_MAP_SPLIT_NOTE} El clic en una barra abre el detalle de la
              provincia.
              {provinceSectors.unmatched.length > 0
                ? ` Sin correspondencia: ${provinceSectors.unmatched.join(', ')}.`
                : ''}
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Proyectos aprobados"
        description="Listado ordenable. La descripción y el impacto en la balanza comercial se ven al pasar el cursor sobre el nombre."
        icon={Buildings}
        tone="activity"
      >
        <DashboardPanel
          title="Proyectos RIGI aprobados"
          description="Inversión en millones de dólares. Resolución abre el Boletín Oficial."
          panelKey="rigi-tabla-proyectos"
          loading={proyectosLoading}
          error={proyectosError ? 'No se pudieron cargar los proyectos' : null}
          empty={!proyectosLoading && !proyectosError && proyectos.length === 0}
          sources={SOURCE_PROYECTOS}
        >
          <DashboardTable
            data={proyectos}
            columns={columns}
            initialSorting={[{ id: 'inversion', desc: true }]}
          />
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: RIGI_SOURCE_LABEL,
          url: RIGI_MINISTERIO_URL,
          frequency: 'Semanal',
          unit: 'millones de dólares y empleos',
          lastDataDate: null,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {RIGI_FOOTNOTE}{' '}
        <a
          href={RIGI_MINISTERIO_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          argentina.gob.ar/economia/rigi
        </a>
        .
      </p>
      <RigiDetalleSheet
        open={detailOpen}
        onOpenChange={onOpenChange}
        provinciaId={selectedId}
        provinciaName={
          selectedId ? (PROVINCIA_NOMBRE[selectedId] ?? selectedId) : 'Provincia'
        }
        inversion={selectedId ? (provinceByGeo.get(selectedId)?.inversion ?? null) : null}
        proyectosCount={
          selectedId ? (provinceByGeo.get(selectedId)?.proyectos ?? 0) : 0
        }
        rank={rankAmong(
          provinceSplit.byGeo
            .filter((row) => row.inversion > 0)
            .slice()
            .sort((a, b) => b.inversion - a.inversion)
            .map((row) => ({ id: row.geoId })),
          selectedId,
        )}
        proyectos={selectedId ? proyectosForProvincia(proyectos, selectedId) : []}
      />
    </div>
  )
}
