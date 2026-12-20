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
  MapRangeInput,
  MapSelect,
  ephSearchDefaults,
  ephSearchSchema,
  useMapSearchState,
  useMapSelection,
  type MapRankingRow,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { PobrezaDetalleSheet } from '@/features/territorio/components/PobrezaDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  EPH_COBERTURA_NOTE,
  EPH_FUERA_LABEL,
  EPH_INDICADOR_OPTIONS,
  EPH_TOTAL_ID,
  aglomeradosFromSnapshot,
  defaultIndicadorParam,
  defaultPeriodoParam,
  departamentoToAglomeradoId,
  departamentosDeAglomerado,
  formatEphPercent,
  formatPeriodo,
  fuenteEph,
  indexSeriesByUnidadPeriodo,
  indicadorAtIndex,
  indicadorIndex,
  indicadorOption,
  latestPeriodo,
  legendNote,
  metodologiaEph,
  periodoHint,
  rankingSortValue,
  resolveIndicadorId,
  resolvePeriodo,
  uniquePeriodos,
  valorEnPeriodo,
  valuesByDepartamento,
} from '@/features/territorio/lib/eph-mapa'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  useEphPobreza,
  useEphPobrezaSeries,
  useEphTrabajo,
  useEphTrabajoSeries,
} from '@/hooks/territorio/useEph'
import { EPH_SOURCES } from '@/services/eph'
import type { EphPobrezaSeriePunto, EphTrabajoSeriePunto } from '@/types/eph'

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
}

export function PobrezaPage() {
  const { search, setSearch } = useMapSearchState(ephSearchSchema, ephSearchDefaults)
  const pobrezaQuery = useEphPobreza()
  const pobrezaSeriesQuery = useEphPobrezaSeries()
  const trabajoQuery = useEphTrabajo()
  const trabajoSeriesQuery = useEphTrabajoSeries()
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

  const pobrezaSeries = useMemo(
    () => pobrezaSeriesQuery.data ?? [],
    [pobrezaSeriesQuery.data],
  )
  const trabajoSeries = useMemo(
    () => trabajoSeriesQuery.data ?? [],
    [trabajoSeriesQuery.data],
  )
  const periodosPobreza = useMemo(() => uniquePeriodos(pobrezaSeries), [pobrezaSeries])
  const periodosTrabajo = useMemo(() => uniquePeriodos(trabajoSeries), [trabajoSeries])
  const periodos = indicador.familia === 'pobreza' ? periodosPobreza : periodosTrabajo
  const latest = latestPeriodo(periodos)
  const periodo = resolvePeriodo(search.periodo, periodos)
  const periodoPobreza = resolvePeriodo(
    indicador.familia === 'pobreza' ? (periodo ?? undefined) : undefined,
    periodosPobreza,
  )
  const periodoTrabajo = resolvePeriodo(
    indicador.familia === 'trabajo' ? (periodo ?? undefined) : undefined,
    periodosTrabajo,
  )

  const aglomerados = useMemo(
    () =>
      aglomeradosFromSnapshot(
        pobrezaQuery.data?.aglomerados ?? trabajoQuery.data?.aglomerados ?? [],
      ),
    [pobrezaQuery.data, trabajoQuery.data],
  )
  const deptoIndex = useMemo(
    () => departamentoToAglomeradoId(aglomerados),
    [aglomerados],
  )
  const pobrezaIndex = useMemo(
    () => indexSeriesByUnidadPeriodo(pobrezaSeries),
    [pobrezaSeries],
  )
  const trabajoIndex = useMemo(
    () => indexSeriesByUnidadPeriodo(trabajoSeries),
    [trabajoSeries],
  )

  const valorDe = useCallback(
    (unidadId: string) =>
      valorEnPeriodo(unidadId, periodo, indicador, pobrezaIndex, trabajoIndex),
    [indicador, periodo, pobrezaIndex, trabajoIndex],
  )

  const values = useMemo(
    () => valuesByDepartamento(aglomerados, valorDe),
    [aglomerados, valorDe],
  )

  const ranking = useMemo<RankingRow[]>(() => {
    return aglomerados
      .map((unidad) => ({
        id: unidad.id,
        nombre: unidad.nombre,
        label: unidad.nombre,
        provinciaNombre: unidad.provinciaNombre,
        sublabel: unidad.provinciaNombre || undefined,
        value: valorDe(unidad.id),
      }))
      .sort((a, b) => rankingSortValue(b.value) - rankingSortValue(a.value))
  }, [aglomerados, valorDe])

  const totalValue = valorDe(EPH_TOTAL_ID)
  const selected = selectedId
    ? (aglomerados.find((unidad) => unidad.id === selectedId) ?? null)
    : null
  const selectedDeptos = departamentosDeAglomerado(aglomerados, selectedId)

  const loading =
    pobrezaQuery.isLoading ||
    pobrezaSeriesQuery.isLoading ||
    trabajoQuery.isLoading ||
    trabajoSeriesQuery.isLoading
  const error =
    pobrezaQuery.isError ||
    pobrezaSeriesQuery.isError ||
    trabajoQuery.isError ||
    trabajoSeriesQuery.isError
      ? 'No se pudo cargar el mapa de pobreza y trabajo'
      : null

  const setIndicador = (nextId: string) => {
    const next = indicadorOption(resolveIndicadorId(nextId))
    const nextPeriodos = next.familia === 'pobreza' ? periodosPobreza : periodosTrabajo
    const nextLatest = latestPeriodo(nextPeriodos)
    const keepPeriodo =
      periodo && nextPeriodos.includes(periodo) ? periodo : nextLatest
    setSearch({
      ind: defaultIndicadorParam(next.id),
      periodo: defaultPeriodoParam(keepPeriodo, nextLatest),
    })
  }

  const setPeriodo = (next: string) => {
    setSearch({ periodo: defaultPeriodoParam(next, latest) })
  }

  const selectDepartamento = useCallback(
    (departamentoId: string) => {
      const aglomeradoId = deptoIndex.get(departamentoId)
      if (aglomeradoId) select(aglomeradoId)
    },
    [deptoIndex, select],
  )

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
        header: 'Aglomerado',
        cell: ({ row, getValue }) => {
          const province = row.original.provinciaNombre
          return (
            <button
              type="button"
              className="hover:text-foreground max-w-[16rem] text-left underline-offset-2 hover:underline"
              title={
                province ? `${getValue<string>()} · ${province}` : getValue<string>()
              }
              onClick={(event) => {
                event.stopPropagation()
                select(row.original.id)
              }}
            >
              <span className="block truncate">{getValue<string>()}</span>
              {province ? (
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
        cell: ({ getValue }) => formatEphPercent(getValue<number | null>()),
      },
    ],
    [select],
  )

  const csvFromRows = (rows: RankingRow[]) =>
    rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      nombre: row.nombre,
      provincia: row.provinciaNombre,
      valor: row.value,
      indicador: indicador.nombre,
      periodo: periodo,
    }))

  const metodologia = metodologiaEph(
    indicador.familia === 'pobreza'
      ? (pobrezaQuery.data?.metodologia ?? trabajoQuery.data?.metodologia)
      : (trabajoQuery.data?.metodologia ?? pobrezaQuery.data?.metodologia),
  )
  const fuente = fuenteEph(
    indicador.familia === 'pobreza'
      ? (pobrezaQuery.data?.fuente ?? trabajoQuery.data?.fuente)
      : (trabajoQuery.data?.fuente ?? pobrezaQuery.data?.fuente),
  )
  const sourceBadges = [
    indicador.familia === 'pobreza' ? EPH_SOURCES.pobreza : EPH_SOURCES.trabajo,
  ]
  const valueFormatter = useCallback((value: number) => formatEphPercent(value), [])
  const periodoPos = periodo ? periodos.indexOf(periodo) : -1

  const points = useMemo(
    () =>
      aglomerados.flatMap((unidad) => {
        if (unidad.lat == null || unidad.lon == null) return []
        return [
          {
            id: unidad.id,
            name: unidad.nombre,
            lon: unidad.lon,
            lat: unidad.lat,
            value: valorDe(unidad.id) ?? undefined,
          },
        ]
      }),
    [aglomerados, valorDe],
  )

  const selectedPobrezaPoint: EphPobrezaSeriePunto | null =
    selected && periodoPobreza
      ? (pobrezaIndex.get(`${selected.id}::${periodoPobreza}`) ?? null)
      : null
  const selectedTrabajoPoint: EphTrabajoSeriePunto | null =
    selected && periodoTrabajo
      ? (trabajoIndex.get(`${selected.id}::${periodoTrabajo}`) ?? null)
      : null

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">
              Mapa de pobreza y trabajo (EPH)
            </h1>
            <p className="text-muted-foreground text-xs">
              {indicador.nombre} · {formatPeriodo(periodo)}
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
                ? `${indicadorPos + 1}/${EPH_INDICADOR_OPTIONS.length}`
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
                max={Math.max(0, EPH_INDICADOR_OPTIONS.length - 1)}
                value={Math.max(0, indicadorPos)}
                aria-label="Seleccionar indicador EPH"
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
                  indicadorPos < 0 || indicadorPos >= EPH_INDICADOR_OPTIONS.length - 1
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
              {EPH_INDICADOR_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <MapControlField
            label={`Período ${periodoPos >= 0 ? `${periodoPos + 1}/${periodos.length}` : '—'}`}
            hint={periodoHint(indicador.familia)}
          >
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={periodoPos <= 0}
                onClick={() => {
                  const prev = periodos[periodoPos - 1]
                  if (prev) setPeriodo(prev)
                }}
              >
                ‹
              </Button>
              <MapRangeInput
                min={0}
                max={Math.max(0, periodos.length - 1)}
                value={Math.max(0, periodoPos)}
                aria-label="Seleccionar período EPH"
                disabled={periodos.length === 0}
                onValueChange={(index) => {
                  const next = periodos[index]
                  if (next) setPeriodo(next)
                }}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={periodoPos < 0 || periodoPos >= periodos.length - 1}
                onClick={() => {
                  const next = periodos[periodoPos + 1]
                  if (next) setPeriodo(next)
                }}
              >
                ›
              </Button>
            </div>
            <MapSelect
              value={periodo ?? ''}
              onChange={(event) => setPeriodo(event.target.value)}
              disabled={periodos.length === 0}
            >
              {periodos.map((item) => (
                <option key={item} value={item}>
                  {formatPeriodo(item)}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="Total 31 aglomerados"
            displayValue={formatEphPercent(totalValue)}
            footer={indicador.nombre}
            sources={sourceBadges}
            panelKey="total-eph"
            loading={loading}
          />
          <MapKpi
            label="Período"
            displayValue={formatPeriodo(periodo)}
            footer={indicador.familia === 'pobreza' ? 'Semestre EPH' : 'Trimestre EPH'}
            sources={sourceBadges}
            panelKey="periodo-eph"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa de pobreza y trabajo (EPH)"
          description={`${indicador.nombre} · ${formatPeriodo(periodo)} · departamentos`}
          panelKey="mapa-eph"
          sources={sourceBadges}
          loading={loading}
          error={error}
          empty={!loading && !error && aglomerados.length === 0}
          contentClassName="flex min-h-0 h-full flex-col p-0"
          actions={<MapCopyLinkButton />}
        >
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level="departamentos"
              values={values}
              scale={indicador.scale}
              legend="piecewise"
              palette={indicador.palette}
              valueFormatter={valueFormatter}
              selectedIds={selectedDeptos}
              onSelect={selectDepartamento}
              height="fill"
              showLabels={false}
              points={points}
              pointsLabel="Aglomerados EPH"
              pointSize={8}
              onPointClick={select}
              tooltipExtra={(ctx) => {
                const aglomeradoId = deptoIndex.get(ctx.id)
                if (!aglomeradoId) return [EPH_FUERA_LABEL, `ID ${ctx.id}`]
                const unidad = aglomerados.find((row) => row.id === aglomeradoId)
                const extra = [unidad?.nombre ?? aglomeradoId, `ID ${ctx.id}`]
                if (ctx.value == null) extra.unshift('sin dato')
                return extra
              }}
            />
          </div>
        </DashboardPanel>
      }
      aside={
        <DashboardPanel
          className="h-auto"
          title="Ranking de aglomerados"
          description="Ordenable · buscar aglomerado"
          panelKey="ranking-eph"
          sources={sourceBadges}
          loading={loading}
          error={error}
          empty={!loading && !error && ranking.length === 0}
          actions={
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={ranking.length === 0}
              onClick={() => downloadCsv('eph-ranking.csv', csvFromRows(ranking))}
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
            formatValue={(value) => formatEphPercent(value)}
            topN={8}
            searchable
            searchPlaceholder="Buscar aglomerado"
            dialogTitle="Ranking de aglomerados EPH"
            dialogColumns={columns}
            csvFilename="eph-ranking.csv"
            csvFromRows={csvFromRows}
            sources={sourceBadges}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: {fuente.trim().replace(/\.+$/, '')}. {legendNote(indicadorId)}{' '}
          {EPH_COBERTURA_NOTE}{' '}
          {metodologia}
        </MapLegendNote>
      }
      detail={
        <PobrezaDetalleSheet
          open={detailOpen}
          onOpenChange={onOpenChange}
          unit={selected}
          indicadorId={indicadorId}
          indicadorName={indicador.nombre}
          indicadorValue={selected ? valorDe(selected.id) : null}
          periodoPobreza={periodoPobreza}
          periodoTrabajo={periodoTrabajo}
          pobrezaPoint={selectedPobrezaPoint}
          trabajoPoint={selectedTrabajoPoint}
          pobrezaSeries={pobrezaSeries}
          trabajoSeries={trabajoSeries}
        />
      }
    />
  )
}
