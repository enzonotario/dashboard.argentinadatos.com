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
  demografiaSearchDefaults,
  demografiaSearchSchema,
  useMapSearchState,
  useMapSelection,
  type MapRankingRow,
  MapRangeInput,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { DemografiaDetalleSheet } from '@/features/territorio/components/DemografiaDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  CRECIMIENTO_SIN_DATO_NOTE,
  DEMOGRAFIA_INDICADOR_OPTIONS,
  FUENTE_DEMOGRAFIA_FALLBACK,
  camposToVista,
  defaultIndicadorParam,
  departamentoToVista,
  formatDemografiaMapValue,
  formatDemografiaValue,
  formatPoblacionCount,
  indicadorAtIndex,
  indicadorIndex,
  indicadorOption,
  legendNote,
  metodologiaPoblacion,
  provinciaToVista,
  rankingSortValue,
  resolveIndicadorId,
  unitIndicadorValue,
  unitLabel,
  valuesByUnitId,
  type CensoPoblacionUnidadVista,
} from '@/features/territorio/lib/censo-poblacion'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  useCensoPoblacion,
  useCensoPoblacionDepartamentos,
} from '@/hooks/territorio/useCensoPoblacion'
import { CENSO_POBLACION_SOURCES } from '@/services/censo-poblacion'
import type { CensoPoblacionNivel } from '@/types/censo-poblacion'

const SOURCE_BADGES = [CENSO_POBLACION_SOURCES.departamentos]

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
  poblacion: number | null
}

export function DemografiaPage() {
  const { search, setSearch } = useMapSearchState(
    demografiaSearchSchema,
    demografiaSearchDefaults,
  )
  const nivel = search.nivel
  const nacionalQuery = useCensoPoblacion()
  const departamentosQuery = useCensoPoblacionDepartamentos(nivel === 'departamentos')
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

  const unidades = useMemo<CensoPoblacionUnidadVista[]>(() => {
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
        poblacion: unidad.poblacion,
      }))
      .sort((a, b) => rankingSortValue(b.value) - rankingSortValue(a.value))
  }, [indicadorId, nivel, unidades])

  const pais = nacionalQuery.data?.pais
  const paisVista = pais ? camposToVista(pais) : null
  const paisValue = paisVista ? unitIndicadorValue(paisVista, indicadorId) : null
  const poblacionPais = pais?.poblacion ?? null

  const selected = selectedId
    ? (unidades.find((unidad) => unidad.id === selectedId) ?? null)
    : null

  const loading =
    nacionalQuery.isLoading || (nivel === 'departamentos' && departamentosQuery.isLoading)
  const error =
    nacionalQuery.isError || (nivel === 'departamentos' && departamentosQuery.isError)
      ? 'No se pudo cargar el mapa demográfico'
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
              poblacion: null,
              poblacion2010: null,
              varones: null,
              mujeres: null,
              poblacion0a14: null,
              poblacion15a64: null,
              poblacion65ymas: null,
              superficieKm2: null,
              densidad: null,
              viviendas: null,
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
        header: 'Valor',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatDemografiaValue(indicadorId, getValue<number | null>()),
      },
      {
        accessorKey: 'poblacion',
        header: 'Población',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPoblacionCount(getValue<number | null>()),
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
      poblacion: row.poblacion,
      indicador: indicador.nombre,
    }))

  const metodologia = metodologiaPoblacion(
    nacionalQuery.data?.metodologia ?? departamentosQuery.data?.metodologia,
  )
  const valueFormatter = useCallback(
    (value: number) => formatDemografiaMapValue(indicadorId, value),
    [indicadorId],
  )

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">Mapa demográfico</h1>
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
                ? `${indicadorPos + 1}/${DEMOGRAFIA_INDICADOR_OPTIONS.length}`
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
                max={Math.max(0, DEMOGRAFIA_INDICADOR_OPTIONS.length - 1)}
                value={Math.max(0, indicadorPos)}
                aria-label="Seleccionar indicador demográfico"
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
                  indicadorPos < 0 ||
                  indicadorPos >= DEMOGRAFIA_INDICADOR_OPTIONS.length - 1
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
              {DEMOGRAFIA_INDICADOR_OPTIONS.map((item) => (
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
            onChange={(next: CensoPoblacionNivel) => {
              setSearch({ nivel: next, sel: undefined })
            }}
          />
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="País"
            displayValue={formatDemografiaValue(indicadorId, paisValue)}
            footer={indicador.nombre}
            sources={SOURCE_BADGES}
            panelKey="promedio-pais-demografia"
            loading={loading}
          />
          <MapKpi
            label="Población"
            value={poblacionPais}
            format="number"
            unit="hab."
            footer="Censo 2022"
            sources={SOURCE_BADGES}
            panelKey="poblacion-demografia"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa demográfico"
          description={`${indicador.nombre} · ${
            nivel === 'provincias' ? 'provincias' : 'departamentos'
          }`}
          panelKey="mapa-demografia"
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
              legend={indicador.centerZero ? 'continuous' : 'piecewise'}
              palette={indicador.palette}
              centerZero={indicador.centerZero}
              legendEnds={indicador.legendEnds}
              valueFormatter={valueFormatter}
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              showLabels={nivel === 'provincias'}
              tooltipExtra={(ctx) => {
                const unidad = unidades.find((row) => row.id === ctx.id)
                if (!unidad) return [`ID ${ctx.id}`]
                const extra = [
                  `${formatPoblacionCount(unidad.poblacion)} hab.`,
                  `ID ${ctx.id}`,
                ]
                if (
                  indicadorId === 'crecimiento' &&
                  unitIndicadorValue(unidad, indicadorId) == null
                ) {
                  extra.unshift('sin dato comparable')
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
          title="Ranking demográfico"
          description="Ordenable · buscar unidad"
          panelKey="ranking-demografia"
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
              onClick={() => downloadCsv('demografia-ranking.csv', csvFromRows(ranking))}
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
            formatValue={(value) => formatDemografiaValue(indicadorId, value)}
            topN={8}
            searchable
            searchPlaceholder="Buscar departamento o provincia"
            dialogTitle="Ranking demográfico"
            dialogColumns={columns}
            csvFilename="demografia-ranking.csv"
            csvFromRows={csvFromRows}
            sources={SOURCE_BADGES}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: {FUENTE_DEMOGRAFIA_FALLBACK}. {legendNote(indicadorId)}{' '}
          {indicadorId === 'crecimiento' ? `${CRECIMIENTO_SIN_DATO_NOTE} ` : null}
          {metodologia}
        </MapLegendNote>
      }
      detail={
        <DemografiaDetalleSheet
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
