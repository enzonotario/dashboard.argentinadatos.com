import { useCallback, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { Info } from '@phosphor-icons/react'
import {
  eleccionesResultadosSearchDefaults,
  eleccionesResultadosSearchSchema,
  MapControlField,
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  MapSelect,
  MapUnitDetailSheet,
  useMapIsMobile,
  useMapSearchState,
  useMapSelection,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Button } from '@/components/ui/button'
import { DepartamentosPanel } from '@/features/gobierno/components/elecciones/DepartamentosPanel'
import {
  CsvButton,
  EleccionesHeader,
  eleccionLinkClass,
  ProvinciaLink,
  RecuentoNote,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import { LeaderMap } from '@/features/gobierno/components/elecciones/LeaderMap'
import {
  ParticipacionChart,
  type ParticipacionPoint,
} from '@/features/gobierno/components/elecciones/ParticipacionChart'
import {
  PartyBars,
  PartyLabel,
  PartyList,
  PartyTable,
  ResultKpis,
  VoteBreakdown,
} from '@/features/gobierno/components/elecciones/ResultadosUi'
import { PartyColorContext } from '@/features/gobierno/components/elecciones/use-party-palette'
import { resultsPartyColors } from '@/features/gobierno/lib/elecciones-colores'
import {
  basePorcentajeLabel,
  cargoLabel,
  compareElections,
  defaultElection,
  ELECCIONES_RESULTADOS_FOOTNOTE,
  eleccionLabel,
  electionCargos,
  formatCount,
  formatEleccionDate,
  formatMargin,
  formatPct,
  hasResults,
  isPastElection,
  leaderOf,
  marginOf,
  mesasPct,
  partyName,
  provinceCsvUnits,
  recuentoLabel,
  resultCargos,
  resultsCsvRows,
  selectableElections,
  sortedParties,
  turnoutTotals,
} from '@/features/gobierno/lib/elecciones'
import {
  ELECCIONES_PATH,
  eleccionProvinciaById,
  eleccionProvinciaByMapId,
  eleccionProvinciaByParam,
  eleccionProvinciaName,
} from '@/features/gobierno/lib/elecciones-provincias'
import {
  useElecciones,
  useResultadosElectorales,
  useResultadosElectoralesList,
} from '@/hooks/gobierno'
import { ELECCIONES_SOURCES } from '@/services/elecciones'
import type {
  Eleccion,
  EleccionRecuento,
  ResultadoProvincia,
  ResultadosElectorales,
} from '@/types/elecciones'

const LIST_SOURCE = [ELECCIONES_SOURCES.list]

function emptyMessage(eleccion: Eleccion): string {
  const label = eleccionLabel(eleccion)
  if (eleccion.estado === 'suspendida') return `${label}: esta elección está suspendida.`
  if (eleccion.estado !== 'realizada') {
    return `${label}: la elección todavía no se realizó, por lo que no hay resultados.`
  }
  return `${label}: no hay resultados publicados para esta elección.`
}

function optionLabel(eleccion: Eleccion): string {
  const label = eleccionLabel(eleccion)
  return eleccion.resultados.length > 0 ? label : `${label} (sin resultados)`
}

export function EleccionesResultadosPage() {
  const { search, setSearch } = useMapSearchState(
    eleccionesResultadosSearchSchema,
    eleccionesResultadosSearchDefaults,
  )
  const eleccionesQuery = useElecciones()
  const elecciones = useMemo(() => eleccionesQuery.data ?? [], [eleccionesQuery.data])
  const options = useMemo(() => selectableElections(elecciones), [elecciones])
  const fallback = useMemo(() => defaultElection(elecciones), [elecciones])
  const eleccion = elecciones.find((e) => e.id === search.eleccion) ?? fallback

  const cargos = eleccion ? electionCargos(eleccion) : []
  const cargo = search.cargo && cargos.includes(search.cargo) ? search.cargo : cargos[0]
  const available = Boolean(eleccion && cargo && resultCargos(eleccion).includes(cargo))

  const resultadosQuery = useResultadosElectorales(
    available ? eleccion?.id : null,
    available ? cargo : null,
  )
  const data = available && hasResults(resultadosQuery.data) ? resultadosQuery.data : null

  const onSelectedIdChange = useCallback(
    (id: string | null) =>
      setSearch({ sel: id ? (eleccionProvinciaById(id)?.slug ?? id) : undefined }),
    [setSearch],
  )
  const selectedParam = eleccionProvinciaByParam(search.sel)?.id ?? null
  const selection = useMapSelection({ selectedId: selectedParam, onSelectedIdChange })

  const loading = eleccionesQuery.isLoading || (available && resultadosQuery.isLoading)
  const error = eleccionesQuery.isError
    ? 'No se pudo cargar el listado de elecciones'
    : available && resultadosQuery.isError
      ? 'No se pudieron cargar los resultados'
      : null

  const national = options.filter((e) => e.ambito === 'nacional')
  const provincial = options.filter((e) => e.ambito === 'provincial')
  const unlisted =
    eleccion && !options.some((e) => e.id === eleccion.id) ? eleccion : null
  const pending = unlisted && !isPastElection(unlisted) ? unlisted : null

  return (
    <div className="min-w-0 space-y-3">
      <EleccionesHeader
        title="Resultados electorales"
        description="Resultados de elecciones nacionales y de gobernaciones, por provincia y departamento."
        active="resultados"
      />

      <div className="border-border bg-panel flex flex-wrap items-end gap-3 rounded-sm border p-3">
        <MapControlField label="Elección" className="sm:max-w-sm lg:w-80">
          <MapSelect
            value={eleccion?.id ?? ''}
            disabled={options.length === 0}
            onChange={(event) => {
              const id = event.target.value
              setSearch({
                eleccion: id === fallback?.id ? undefined : id,
                cargo: undefined,
                sel: undefined,
              })
            }}
          >
            {unlisted ? (
              <option value={unlisted.id} disabled hidden>
                {eleccionLabel(unlisted)}
              </option>
            ) : null}
            <optgroup label="Nacionales">
              {national.map((e) => (
                <option key={e.id} value={e.id}>
                  {optionLabel(e)}
                </option>
              ))}
            </optgroup>
            {provincial.length > 0 ? (
              <optgroup label="Provinciales">
                {provincial.map((e) => (
                  <option key={e.id} value={e.id}>
                    {optionLabel(e)}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </MapSelect>
        </MapControlField>
        <MapControlField label="Cargo" className="sm:max-w-xs lg:w-64">
          <MapSelect
            value={cargo ?? ''}
            disabled={cargos.length === 0 || Boolean(pending)}
            onChange={(event) => {
              const next = event.target.value
              setSearch({ cargo: next === cargos[0] ? undefined : next })
            }}
          >
            {cargos.map((c) => (
              <option key={c} value={c}>
                {cargoLabel(c, eleccion?.provincia?.id)}
              </option>
            ))}
          </MapSelect>
        </MapControlField>
        {eleccion ? (
          <div className="text-muted-foreground min-w-0 font-mono text-[10px] leading-relaxed">
            <p>
              {formatEleccionDate(eleccion.fecha)}
              {data ? ` · ${data.cargoNombre}` : ''}
            </p>
            {data ? (
              <RecuentoNote recuento={data.recuento} base={data.basePorcentaje} />
            ) : null}
          </div>
        ) : null}
      </div>

      {data && eleccion ? (
        <ResultadosContent
          key={`${data.eleccionId}-${data.cargo}`}
          eleccion={eleccion}
          data={data}
          selectedId={selection.selectedId}
          onSelect={selection.select}
          sheetOpen={selection.detailOpen}
          onSheetOpenChange={selection.onOpenChange}
        />
      ) : (
        <DashboardPanel
          title="Resultados"
          panelKey="resultados-mapa"
          loading={loading}
          error={error}
          empty={!loading && !error && !pending}
          emptyMessage={
            eleccion ? emptyMessage(eleccion) : 'No hay elecciones disponibles.'
          }
          sources={LIST_SOURCE}
        >
          {pending ? (
            <div className="space-y-2 py-6 text-center text-xs">
              <p>{emptyMessage(pending)}</p>
              <Link to={ELECCIONES_PATH} className={eleccionLinkClass}>
                Ir a Elecciones 2027
              </Link>
            </div>
          ) : null}
        </DashboardPanel>
      )}

      <ParticipacionPresidencial elecciones={elecciones} />

      <MapLegendNote>{ELECCIONES_RESULTADOS_FOOTNOTE}</MapLegendNote>
    </div>
  )
}

function ResultadosContent({
  eleccion,
  data,
  selectedId,
  onSelect,
  sheetOpen,
  onSheetOpenChange,
}: {
  eleccion: Eleccion
  data: ResultadosElectorales & { recuento: EleccionRecuento }
  selectedId: string | null
  onSelect: (id: string) => void
  sheetOpen: boolean
  onSheetOpenChange: (open: boolean) => void
}) {
  const mobile = useMapIsMobile()
  const sources = [ELECCIONES_SOURCES.resultados(data.eleccionId, data.cargo)]
  const updatedAt = data.actualizado ?? undefined
  const description = `${recuentoLabel(data.recuento)} · % sobre ${basePorcentajeLabel(data.basePorcentaje)}`

  const provinces = useMemo(
    () =>
      [...data.resultados].sort((a, b) =>
        eleccionProvinciaName(a.provinciaId, a.provinciaNombre).localeCompare(
          eleccionProvinciaName(b.provinciaId, b.provinciaNombre),
          'es',
        ),
      ),
    [data],
  )
  const single = provinces.length === 1 ? provinces[0] : undefined
  const colorOf = useMemo(() => resultsPartyColors(data), [data])
  const selected = provinces.find((row) => row.provinciaId === selectedId)

  const [focusId, setFocusId] = useState<string | null>(null)
  // Departments stay on the page after the detail sheet is closed.
  const [drillId, setDrillId] = useState<string | null>(selectedId)
  const drilled = provinces.find((row) => row.provinciaId === (selectedId ?? drillId))
  const focus =
    provinces.find((row) => row.provinciaId === (focusId ?? selectedId)) ??
    single ??
    [...provinces].sort((a, b) => b.electores - a.electores)[0]

  // National total only when published; otherwise a single province.
  const scope = data.nacional ?? focus
  const scopeName = data.nacional
    ? 'Total nacional'
    : focus
      ? eleccionProvinciaName(focus.provinciaId, focus.provinciaNombre)
      : ''

  const kpiScope = data.nacional ?? single ?? null
  const totals = kpiScope ?? turnoutTotals(provinces)
  const leader = kpiScope ? leaderOf(kpiScope) : undefined
  const runnerUp = kpiScope ? sortedParties(kpiScope)[1] : undefined

  const units = useMemo(
    () =>
      data.resultados.flatMap((row) => {
        const entry = eleccionProvinciaById(row.provinciaId)
        return entry ? [{ mapId: entry.mapId, result: row }] : []
      }),
    [data],
  )

  const selectProvince = useCallback(
    (id: string) => {
      setFocusId(id)
      setDrillId(id)
      onSelect(id)
    },
    [onSelect],
  )
  const onMapSelect = useCallback(
    (mapId: string) => {
      const entry = eleccionProvinciaByMapId(mapId)
      if (entry && data.resultados.some((row) => row.provinciaId === entry.id)) {
        selectProvince(entry.id)
      }
    },
    [data, selectProvince],
  )

  const csv = (
    <CsvButton
      filename={`${data.eleccionId}-${data.cargo}.csv`}
      rows={() => resultsCsvRows(data, provinceCsvUnits(data))}
    />
  )

  const provinceColumns = useMemo<ColumnDef<ResultadoProvincia, unknown>[]>(() => {
    const columns: ColumnDef<ResultadoProvincia, unknown>[] = [
      {
        id: 'provincia',
        accessorFn: (row) => eleccionProvinciaName(row.provinciaId, row.provinciaNombre),
        header: 'Provincia',
        cell: ({ row, getValue }) => (
          <button
            type="button"
            className="text-left underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              selectProvince(row.original.provinciaId)
            }}
          >
            {getValue<string>()}
          </button>
        ),
      },
      {
        id: 'lider',
        accessorFn: (row) => partyName(leaderOf(row)?.nombre ?? ''),
        header: 'Primera fuerza',
        cell: ({ row }) => {
          const party = leaderOf(row.original)
          return party ? (
            <span className="block min-w-[7rem]">
              <PartyLabel party={party} colorOf={colorOf} />
            </span>
          ) : (
            '—'
          )
        },
      },
      {
        id: 'porcentaje',
        accessorFn: (row) => leaderOf(row)?.porcentaje ?? 0,
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{formatPct(getValue<number>())}</span>
        ),
      },
    ]
    if (mobile) return columns
    return [
      ...columns,
      {
        id: 'segunda',
        accessorFn: (row) => partyName(sortedParties(row)[1]?.nombre ?? ''),
        header: 'Segunda fuerza',
        cell: ({ row }) => {
          const party = sortedParties(row.original)[1]
          return party ? (
            <span className="block min-w-[7rem]">
              <PartyLabel party={party} colorOf={colorOf} />
            </span>
          ) : (
            '—'
          )
        },
      },
      {
        id: 'segundaPorcentaje',
        accessorFn: (row) => sortedParties(row)[1]?.porcentaje ?? 0,
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatPct(sortedParties(row.original)[1]?.porcentaje)}
          </span>
        ),
      },
      {
        id: 'margen',
        accessorFn: (row) => marginOf(row) ?? 0,
        header: 'Margen',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatMargin(marginOf(row.original))}
          </span>
        ),
      },
      {
        accessorKey: 'participacion',
        header: 'Participación',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatPct(row.original.participacion)}
          </span>
        ),
      },
    ]
  }, [mobile, colorOf, selectProvince])

  const leaderTitle = eleccion.tipo === 'paso' ? 'Más votada' : 'Ganador'
  const hasLists = scope?.agrupaciones.some((p) => p.listas.length > 0) ?? false

  return (
    <PartyColorContext.Provider value={colorOf}>
      {!data.nacional ? (
        <p className="text-muted-foreground flex items-start gap-1.5 text-[11px]">
          <Info aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>
            {single
              ? 'Este cargo se elige por provincia: los resultados corresponden solo a ese distrito.'
              : 'Este cargo se elige por provincia y las agrupaciones cambian en cada una, por eso no hay un total nacional.'}
          </span>
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <MapKpi
          label={kpiScope ? leaderTitle : 'Provincias'}
          panelKey="resultados-kpi-ganador"
          displayValue={
            leader ? (
              <span className="block leading-snug break-words whitespace-normal">
                {partyName(leader.nombre)}
              </span>
            ) : (
              formatCount(provinces.length)
            )
          }
          footer={
            leader
              ? `${formatPct(leader.porcentaje)} · ${formatCount(leader.votos)} votos`
              : 'Con resultados para este cargo'
          }
          sources={sources}
          wrapText
        />
        <MapKpi
          label="Margen"
          panelKey="resultados-kpi-margen"
          displayValue={kpiScope ? formatMargin(marginOf(kpiScope)) : 'Por provincia'}
          footer={
            runnerUp
              ? `Sobre ${partyName(runnerUp.nombre)}`
              : 'Ver el margen de cada provincia en la tabla'
          }
          sources={sources}
          wrapText
        />
        <MapKpi
          label="Participación"
          panelKey="resultados-kpi-participacion"
          displayValue={formatPct(totals.participacion)}
          footer={`${formatCount(totals.votantes)} de ${formatCount(totals.electores)} electores`}
          sources={sources}
          wrapText
        />
        <MapKpi
          label="Mesas escrutadas"
          panelKey="resultados-kpi-mesas"
          displayValue={formatPct(mesasPct(totals))}
          footer={`${formatCount(totals.mesasEscrutadas)} de ${formatCount(totals.mesas)} mesas`}
          sources={sources}
          wrapText
        />
      </div>

      <div className="grid min-w-0 gap-2 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Primera fuerza por provincia"
          panelKey="resultados-mapa"
          description={description}
          sources={sources}
          updatedAt={updatedAt}
          contentClassName="min-w-0 p-0"
          actions={<MapCopyLinkButton />}
        >
          <LeaderMap
            panelKey="resultados-mapa"
            level="provincias"
            units={units}
            selectedId={
              selected ? eleccionProvinciaById(selected.provinciaId)?.mapId : null
            }
            onSelect={onMapSelect}
            height={mobile ? 420 : 540}
          />
          {single && !drilled ? (
            <div className="px-2 pb-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="font-mono text-[10px] uppercase"
                onClick={() => selectProvince(single.provinciaId)}
              >
                Ver departamentos de{' '}
                {eleccionProvinciaName(single.provinciaId, single.provinciaNombre)}
              </Button>
            </div>
          ) : (
            <MapLegendNote className="px-2 pb-2">
              Un clic en una provincia abre sus resultados y sus departamentos.
            </MapLegendNote>
          )}
        </DashboardPanel>

        <DashboardPanel
          title={`Votos por agrupación · ${scopeName}`}
          panelKey="resultados-agrupaciones"
          description={description}
          sources={sources}
          updatedAt={updatedAt}
          contentClassName="min-w-0 space-y-3"
          actions={csv}
        >
          {!data.nacional && !single && focus ? (
            <MapControlField label="Provincia" className="lg:w-64">
              <MapSelect
                value={focus.provinciaId}
                onChange={(event) => setFocusId(event.target.value)}
              >
                {provinces.map((row) => (
                  <option key={row.provinciaId} value={row.provinciaId}>
                    {eleccionProvinciaName(row.provinciaId, row.provinciaNombre)}
                  </option>
                ))}
              </MapSelect>
            </MapControlField>
          ) : null}
          {scope ? (
            <>
              <PartyBars result={scope} />
              {eleccion.tipo === 'paso' ? (
                <MapLegendNote>
                  {hasLists
                    ? 'Debajo de cada agrupación se detallan sus listas internas.'
                    : 'La fuente no informa listas internas para este resultado.'}
                </MapLegendNote>
              ) : null}
              <PartyTable result={scope} />
            </>
          ) : null}
        </DashboardPanel>
      </div>

      {drilled ? (
        <DepartamentosPanel
          key={drilled.provinciaId}
          eleccionId={data.eleccionId}
          cargo={data.cargo}
          provinciaId={drilled.provinciaId}
          provinciaName={eleccionProvinciaName(
            drilled.provinciaId,
            drilled.provinciaNombre,
          )}
        />
      ) : null}

      {!single ? (
        <DashboardPanel
          title="Resultados por provincia"
          panelKey="resultados-provincias"
          description={description}
          sources={sources}
          updatedAt={updatedAt}
          contentClassName="min-w-0"
          actions={csv}
        >
          <DashboardTable
            data={provinces}
            columns={provinceColumns}
            initialSorting={[{ id: 'provincia', desc: false }]}
            onRowClick={(row) => selectProvince(row.provinciaId)}
            isRowSelected={(row) => row.provinciaId === selectedId}
          />
        </DashboardPanel>
      ) : null}

      <MapUnitDetailSheet
        open={sheetOpen && Boolean(selected)}
        onOpenChange={onSheetOpenChange}
        title={
          selected
            ? eleccionProvinciaName(selected.provinciaId, selected.provinciaNombre)
            : 'Provincia'
        }
        description={`${eleccionLabel(eleccion)} · ${data.cargoNombre}`}
      >
        {selected ? (
          <>
            <RecuentoNote recuento={data.recuento} base={data.basePorcentaje} />
            <ResultKpis result={selected} />
            <PartyList result={selected} />
            <VoteBreakdown result={selected} />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <ProvinciaLink id={selected.provinciaId}>
                Ver todas las elecciones de la provincia
              </ProvinciaLink>
              <CsvButton
                filename={`${data.eleccionId}-${data.cargo}-${selected.provinciaId}.csv`}
                rows={() =>
                  resultsCsvRows(data, [
                    {
                      id: selected.provinciaId,
                      nombre: selected.provinciaNombre,
                      result: selected,
                    },
                  ])
                }
              />
            </div>
            <MapLegendNote>{ELECCIONES_RESULTADOS_FOOTNOTE}</MapLegendNote>
          </>
        ) : null}
      </MapUnitDetailSheet>
    </PartyColorContext.Provider>
  )
}

function ParticipacionPresidencial({ elecciones }: { elecciones: readonly Eleccion[] }) {
  const presidential = useMemo(
    () =>
      elecciones
        .filter(
          (e) =>
            e.ambito === 'nacional' && e.resultados.some((r) => r.cargo === 'presidente'),
        )
        .sort(compareElections),
    [elecciones],
  )
  const refs = useMemo(
    () => presidential.map((e) => ({ eleccionId: e.id, cargo: 'presidente' })),
    [presidential],
  )
  const results = useResultadosElectoralesList(refs)

  const points = useMemo<ParticipacionPoint[]>(
    () =>
      presidential.flatMap((e, index) => {
        const nacional = results.data[index]?.nacional
        return nacional
          ? [
              {
                id: e.id,
                anio: e.anio,
                tipo: e.tipo,
                fecha: e.fecha,
                participacion: nacional.participacion,
              },
            ]
          : []
      }),
    [presidential, results.data],
  )

  const latest = presidential.at(-1)
  const recuento = latest?.resultados.find((r) => r.cargo === 'presidente')?.recuento
  const loading = elecciones.length === 0 || results.isLoading
  const error =
    results.isError && points.length === 0 ? 'No se pudo cargar la participación' : null

  return (
    <DashboardPanel
      title="Participación en elecciones presidenciales"
      panelKey="resultados-participacion"
      description={`Votantes sobre electores de mesas escrutadas${recuento ? ` · ${recuentoLabel(recuento)}` : ''}`}
      loading={loading && !error}
      error={error}
      empty={!loading && !error && points.length === 0}
      sources={
        latest ? [ELECCIONES_SOURCES.resultados(latest.id, 'presidente')] : LIST_SOURCE
      }
      contentClassName="min-w-0"
      actions={
        points.length > 0 ? (
          <CsvButton
            filename="participacion-presidencial.csv"
            rows={() =>
              points.map((p) => ({
                eleccion: p.id,
                anio: p.anio,
                tipo: p.tipo,
                fecha: p.fecha,
                participacion: p.participacion,
              }))
            }
          />
        ) : null
      }
    >
      <ParticipacionChart points={points} />
    </DashboardPanel>
  )
}
