import { useCallback, useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import {
  MapControlField,
  MapControls,
  MapCopyLinkButton,
  MapExplorerLayout,
  MapKpi,
  MapLegendNote,
  MapRanking,
  MapSelect,
  MapSegmentedToggle,
  trabajoSearchDefaults,
  trabajoSearchSchema,
  useMapSearchState,
  useMapSelection,
  type MapRankingRow,
  MapRangeInput,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { TrabajoDetalleSheet } from '@/features/territorio/components/TrabajoDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  EPH_DESOCUPACION_NOTE,
  FUENTE_TRABAJO_FALLBACK,
  TRABAJO_INDICADOR_OPTIONS,
  TRABAJO_SIN_DATO_NOTE,
  baseNote,
  camposToVista,
  defaultIndicadorParam,
  departamentoToVista,
  formatTrabajoCount,
  formatTrabajoPercent,
  formatTrabajoValue,
  indicadorAtIndex,
  indicadorIndex,
  indicadorOption,
  kpiBaseFooter,
  kpiBaseLabel,
  legendNote,
  metodologiaTrabajo,
  provinciaToVista,
  rankingCountHeader,
  rankingSortValue,
  resolveIndicadorId,
  unitIndicadorBase,
  unitIndicadorCount,
  unitIndicadorValue,
  unitLabel,
  valuesByUnitId,
  type CensoTrabajoUnidadVista,
} from '@/features/territorio/lib/censo-trabajo'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  useCensoTrabajo,
  useCensoTrabajoDepartamentos,
} from '@/hooks/territorio/useCensoTrabajo'
import { CENSO_TRABAJO_SOURCES } from '@/services/censo-trabajo'
import type { CensoTrabajoNivel } from '@/types/censo-trabajo'

const SOURCE_BADGES = [CENSO_TRABAJO_SOURCES.departamentos]

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
  conteo: number | null
}

export function TrabajoPage() {
  const { search, setSearch } = useMapSearchState(
    trabajoSearchSchema,
    trabajoSearchDefaults,
  )
  const nivel = search.nivel
  const nacionalQuery = useCensoTrabajo()
  const departamentosQuery = useCensoTrabajoDepartamentos(nivel === 'departamentos')
  const onSelectedIdChange = useCallback(
    (id: string | null) => setSearch({ sel: id ?? undefined }),
    [setSearch],
  )
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection({
    selectedId: search.sel ?? null,
    onSelectedIdChange,
  })

  const indicadorId = resolveIndicadorId(search.ind)
  const indicador = indicadorOption(indicadorId)
  const indicadorPos = indicadorIndex(indicadorId)

  const unidades = useMemo<CensoTrabajoUnidadVista[]>(() => {
    if (nivel === 'provincias') {
      return (nacionalQuery.data?.provincias ?? []).map(provinciaToVista)
    }
    return (departamentosQuery.data?.departamentos ?? []).map(departamentoToVista)
  }, [departamentosQuery.data, nacionalQuery.data, nivel])

  const values = useMemo(
    () => valuesByUnitId(unidades, indicadorId),
    [unidades, indicadorId],
  )

  const ranking = useMemo<RankingRow[]>(() => {
    return unidades
      .map((unidad) => ({
        id: unidad.id,
        nombre: unidad.nombre,
        label: unidad.nombre,
        provinciaNombre: unidad.provinciaNombre,
        sublabel: nivel === 'departamentos' ? unidad.provinciaNombre : undefined,
        value: unitIndicadorValue(unidad, indicadorId),
        conteo: unitIndicadorCount(unidad, indicadorId),
      }))
      .sort((a, b) => rankingSortValue(b.value) - rankingSortValue(a.value))
  }, [indicadorId, nivel, unidades])

  const pais = nacionalQuery.data?.pais
  const paisVista = pais ? camposToVista(pais) : null
  const paisValue = paisVista ? unitIndicadorValue(paisVista, indicadorId) : null
  const paisBase = paisVista ? unitIndicadorBase(paisVista, indicadorId) : null

  const selected = selectedId
    ? (unidades.find((unidad) => unidad.id === selectedId) ?? null)
    : null

  const loading =
    nacionalQuery.isLoading || (nivel === 'departamentos' && departamentosQuery.isLoading)
  const error =
    nacionalQuery.isError || (nivel === 'departamentos' && departamentosQuery.isError)
      ? 'No se pudo cargar el mapa de trabajo y previsión'
      : null

  const setIndicador = (nextId: string) => {
    setSearch({ ind: defaultIndicadorParam(resolveIndicadorId(nextId)) })
  }

  const columns = useMemo<ColumnDef<RankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'nombre',
        header: nivel === 'provincias' ? 'Provincia' : 'Departamento',
        cell: ({ row, getValue }) => {
          const province = nivel === 'departamentos' ? row.original.provinciaNombre : ''
          const title = unitLabel(
            {
              id: row.original.id,
              nombre: getValue<string>(),
              provinciaId: '',
              provinciaNombre: province,
              actividad: {
                base: null,
                ocupados: null,
                desocupados: null,
                inactivos: null,
              },
              prevision: { base: null, perciben: null, noPerciben: null },
              salud: {
                base: null,
                obraSocialPrepaga: null,
                programasEstatales: null,
                sinCobertura: null,
              },
            },
            nivel,
          )
          return (
            <button
              type="button"
              className="hover:text-foreground max-w-[16rem] text-left underline-offset-2 hover:underline"
              title={title}
              onClick={(event) => {
                event.stopPropagation()
                select(row.original.id)
              }}
            >
              <span className="block truncate">{getValue<string>()}</span>
              {province && province !== getValue<string>() ? (
                <span className="text-muted-foreground block truncate font-mono text-[10px]">
                  {province}
                </span>
              ) : null}
            </button>
          )
        },
      },
      {
        accessorKey: 'value',
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatTrabajoValue(indicadorId, getValue<number | null>()),
      },
      {
        accessorKey: 'conteo',
        header: rankingCountHeader(indicadorId),
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatTrabajoCount(getValue<number | null>()),
      },
    ],
    [indicadorId, nivel, select],
  )

  const csvFromRows = (rows: RankingRow[]) =>
    rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      nombre: row.nombre,
      provincia: row.provinciaNombre,
      valor: row.value,
      conteo: row.conteo,
      indicador: indicador.nombre,
    }))

  const metodologia = metodologiaTrabajo(
    nacionalQuery.data?.metodologia ?? departamentosQuery.data?.metodologia,
  )
  const valueFormatter = useCallback((value: number) => formatTrabajoPercent(value), [])

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">
              Mapa de trabajo y previsión
            </h1>
            <p className="text-muted-foreground text-xs">
              {indicador.nombre} · Censo 2022
            </p>
          </div>
          <TerritorioSubNav />
        </div>
      }
      controls={
        <MapControls>
          <MapControlField
            label={`Indicador ${
              indicadorPos >= 0
                ? `${indicadorPos + 1}/${TRABAJO_INDICADOR_OPTIONS.length}`
                : '—'
            }`}
            hint={indicador.descripcion}
          >
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={indicadorPos <= 0}
                onClick={() => {
                  const prev = indicadorAtIndex(indicadorPos - 1)
                  if (prev) setIndicador(prev.id)
                }}
              >
                ‹
              </Button>
              <MapRangeInput
                min={0}
                max={Math.max(0, TRABAJO_INDICADOR_OPTIONS.length - 1)}
                value={Math.max(0, indicadorPos)}
                aria-label="Seleccionar indicador de trabajo"
                onValueChange={(index) => {
                  const next = indicadorAtIndex(index)
                  if (next) setIndicador(next.id)
                }}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={
                  indicadorPos < 0 || indicadorPos >= TRABAJO_INDICADOR_OPTIONS.length - 1
                }
                onClick={() => {
                  const next = indicadorAtIndex(indicadorPos + 1)
                  if (next) setIndicador(next.id)
                }}
              >
                ›
              </Button>
            </div>
            <MapSelect
              value={indicadorId}
              onChange={(event) => setIndicador(event.target.value)}
            >
              {TRABAJO_INDICADOR_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <MapSegmentedToggle
            label="Nivel"
            value={nivel}
            options={[
              { id: 'departamentos', label: 'Departamentos' },
              { id: 'provincias', label: 'Provincias' },
            ]}
            onChange={(next: CensoTrabajoNivel) => {
              setSearch({ nivel: next, sel: undefined })
            }}
          />
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="País"
            displayValue={formatTrabajoValue(indicadorId, paisValue)}
            footer={indicador.nombre}
            sources={SOURCE_BADGES}
            panelKey="promedio-pais-trabajo"
            loading={loading}
          />
          <MapKpi
            label={kpiBaseLabel(indicadorId)}
            value={paisBase}
            format="number"
            unit="hab."
            footer={kpiBaseFooter(indicadorId)}
            sources={SOURCE_BADGES}
            panelKey="base-trabajo"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa de trabajo y previsión"
          description={`${indicador.nombre} · ${
            nivel === 'provincias' ? 'provincias' : 'departamentos'
          }`}
          panelKey="mapa-trabajo"
          sources={SOURCE_BADGES}
          loading={loading}
          error={error}
          empty={!loading && !error && unidades.length === 0}
          contentClassName="flex min-h-0 h-full flex-col p-0"
          actions={<MapCopyLinkButton />}
        >
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level={nivel}
              values={values}
              scale={indicador.scale}
              legend="piecewise"
              palette={indicador.palette}
              valueFormatter={valueFormatter}
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              showLabels={nivel === 'provincias'}
              tooltipExtra={(ctx) => {
                const unidad = unidades.find((row) => row.id === ctx.id)
                if (!unidad) return [`ID ${ctx.id}`]
                const extra = [
                  `${formatTrabajoCount(unitIndicadorCount(unidad, indicadorId))} personas`,
                  `ID ${ctx.id}`,
                ]
                if (unitIndicadorValue(unidad, indicadorId) == null) {
                  extra.unshift('sin dato')
                }
                return extra
              }}
            />
          </div>
        </DashboardPanel>
      }
      aside={
        <DashboardPanel
          className="h-auto"
          title="Ranking de trabajo"
          description="Ordenable · buscar unidad"
          panelKey="ranking-trabajo"
          sources={SOURCE_BADGES}
          loading={loading}
          error={error}
          empty={!loading && !error && ranking.length === 0}
          actions={
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={ranking.length === 0}
              onClick={() => downloadCsv('trabajo-ranking.csv', csvFromRows(ranking))}
              className="font-mono text-[10px] uppercase"
            >
              CSV
            </Button>
          }
        >
          <MapRanking
            rows={ranking}
            selectedId={selectedId}
            onSelect={select}
            formatValue={(value) => formatTrabajoValue(indicadorId, value)}
            topN={8}
            searchable
            searchPlaceholder="Buscar departamento o provincia"
            dialogTitle="Ranking de trabajo"
            dialogColumns={columns}
            csvFilename="trabajo-ranking.csv"
            csvFromRows={csvFromRows}
            sources={SOURCE_BADGES}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: {FUENTE_TRABAJO_FALLBACK}. {legendNote(indicadorId)}{' '}
          {baseNote(indicadorId)}{' '}
          {indicadorId === 'desocupacion' ? `${EPH_DESOCUPACION_NOTE} ` : null}
          {TRABAJO_SIN_DATO_NOTE} {metodologia}
        </MapLegendNote>
      }
      detail={
        <TrabajoDetalleSheet
          open={detailOpen}
          onOpenChange={onOpenChange}
          nivel={nivel}
          unit={selected}
          indicadorId={indicadorId}
          indicadorName={indicador.nombre}
        />
      }
    />
  )
}
