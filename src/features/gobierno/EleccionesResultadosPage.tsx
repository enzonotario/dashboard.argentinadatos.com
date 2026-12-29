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
  EleccionNotes,
  eleccionLinkClass,
  FuenteLink,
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
  candidatoName,
  cargoLabel,
  compareElections,
  defaultElection,
  distritoLabel,
  ELECCIONES_RESULTADOS_FOOTNOTE,
  eleccionLabel,
  electionCargos,
  electionNotes,
  formatCount,
  formatEleccionDate,
  formatMargin,
  formatPct,
  hasResults,
  isPastElection,
  leaderOf,
  marginOf,
  mesasPct,
  NO_DATA,
  partyName,
  provinceCsvUnits,
  recuentoLabel,
  recuentosLabel,
  resultRef,
  resultadosFootnote,
  resultsCsvRows,
  selectableElections,
  sortedParties,
  tipoLabel,
  turnoutDetail,
  turnoutTotals,
  withRecuento,
} from '@/features/gobierno/lib/elecciones'
import {
  ELECCIONES_PATH,
  eleccionProvinciaById,
  eleccionProvinciaByMapId,
  eleccionProvinciaByParam,
  eleccionProvinciaName,
} from '@/features/gobierno/lib/elecciones-provincias'
import {
  useEleccion,
  useElecciones,
  useResultadosDepartamentos,
  useResultadosElectorales,
  useResultadosElectoralesList,
} from '@/hooks/gobierno'
import { departamentosRuta, ELECCIONES_SOURCES } from '@/services/elecciones'
import type {
  Eleccion,
  EleccionRecuento,
  EleccionResultadoRef,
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

const NATIONAL = 'nacion'

function districtOf(eleccion: Eleccion): string {
  return eleccion.provincia?.id ?? NATIONAL
}

function optionLabel(eleccion: Eleccion): string {
  const label = `${eleccion.anio} · ${tipoLabel(eleccion.tipo)}`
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
  const ref = resultRef(eleccion, cargo)
  const available = Boolean(ref)

  const resultadosQuery = useResultadosElectorales(ref?.ruta)
  const payload = useMemo(
    () => (ref ? withRecuento(resultadosQuery.data, ref) : null),
    [resultadosQuery.data, ref],
  )
  const data = hasResults(payload) ? payload : null
  const detalleQuery = useEleccion(
    eleccion && isPastElection(eleccion) ? eleccion.id : null,
  )
  const detalle = detalleQuery.data
  const notes = electionNotes(detalle?.nota, data?.nota)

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

  const districts = useMemo(() => {
    const byId = new Map<string, string>()
    for (const e of options) {
      if (e.provincia) byId.set(e.provincia.id, distritoLabel(e.provincia))
    }
    return [...byId].sort((a, b) => a[1].localeCompare(b[1], 'es'))
  }, [options])
  const district = eleccion ? districtOf(eleccion) : NATIONAL
  const districtOptions = options.filter((e) => districtOf(e) === district)
  const selectElection = (id: string) =>
    setSearch({
      eleccion: id === fallback?.id ? undefined : id,
      cargo: undefined,
      sel: undefined,
    })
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
        <MapControlField label="Distrito" className="sm:max-w-xs lg:w-56">
          <MapSelect
            value={district}
            disabled={options.length === 0}
            onChange={(event) => {
              const next = options.filter((e) => districtOf(e) === event.target.value)
              const pick = next.find((e) => e.resultados.length > 0) ?? next[0]
              if (pick) selectElection(pick.id)
            }}
          >
            <option value={NATIONAL}>Nación</option>
            {eleccion?.provincia && !districts.some(([id]) => id === district) ? (
              <option value={district} disabled hidden>
                {distritoLabel(eleccion.provincia)}
              </option>
            ) : null}
            <optgroup label="Provincias">
              {districts.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </optgroup>
          </MapSelect>
        </MapControlField>
        <MapControlField label="Elección" className="sm:max-w-xs lg:w-56">
          <MapSelect
            value={eleccion?.id ?? ''}
            disabled={options.length === 0}
            onChange={(event) => selectElection(event.target.value)}
          >
            {unlisted ? (
              <option value={unlisted.id} disabled hidden>
                {eleccionLabel(unlisted)}
              </option>
            ) : null}
            {districtOptions.map((e) => (
              <option key={e.id} value={e.id}>
                {optionLabel(e)}
              </option>
            ))}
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

      {data ? <EleccionNotes notes={notes} /> : null}

      {data && eleccion && ref ? (
        <ResultadosContent
          key={ref.ruta}
          eleccion={eleccion}
          resultadoRef={ref}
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
          empty={!loading && !error && !pending && notes.length === 0}
          emptyMessage={
            eleccion ? emptyMessage(eleccion) : 'No hay elecciones disponibles.'
          }
          sources={LIST_SOURCE}
        >
          {eleccion && !pending && notes.length > 0 ? (
            <div className="mx-auto max-w-2xl space-y-2 py-6 text-xs">
              <p className="text-center">{emptyMessage(eleccion)}</p>
              <EleccionNotes notes={notes} />
              {detalle?.fuentes.length ? (
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
                  {detalle.fuentes.map((fuente) => (
                    <FuenteLink key={fuente.url} fuente={fuente} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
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

      <MapLegendNote>
        {data ? resultadosFootnote([data]) : ELECCIONES_RESULTADOS_FOOTNOTE}
      </MapLegendNote>
    </div>
  )
}

function ResultadosContent({
  eleccion,
  resultadoRef,
  data,
  selectedId,
  onSelect,
  sheetOpen,
  onSheetOpenChange,
}: {
  eleccion: Eleccion
  resultadoRef: EleccionResultadoRef
  data: ResultadosElectorales & { recuento: EleccionRecuento }
  selectedId: string | null
  onSelect: (id: string) => void
  sheetOpen: boolean
  onSheetOpenChange: (open: boolean) => void
}) {
  const mobile = useMapIsMobile()
  const sources = [ELECCIONES_SOURCES.ruta(resultadoRef.ruta)]
  const departamentos = departamentosRuta(resultadoRef)
  // A single province has a small department file, so it is checked up front.
  const probe = useResultadosDepartamentos(departamentos, data.resultados.length === 1)
  const hasDepartamentos =
    data.resultados.length > 1 ||
    (probe.isSuccess && (probe.data?.resultados.length ?? 0) > 0)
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
    [...provinces].sort((a, b) => (b.electores ?? 0) - (a.electores ?? 0))[0]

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
  const margin = kpiScope ? marginOf(kpiScope) : null
  const mesas = mesasPct(totals)
  const candidato = leader ? candidatoName(leader) : null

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
            NO_DATA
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
            NO_DATA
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
                {candidato ? (
                  <span className="text-muted-foreground block text-xs font-normal">
                    {candidato}
                  </span>
                ) : null}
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
        {!kpiScope || margin != null ? (
          <MapKpi
            label="Margen"
            panelKey="resultados-kpi-margen"
            displayValue={kpiScope ? formatMargin(margin) : 'Por provincia'}
            footer={
              runnerUp
                ? `Sobre ${partyName(runnerUp.nombre)}`
                : 'Ver el margen de cada provincia en la tabla'
            }
            sources={sources}
            wrapText
          />
        ) : null}
        {totals.participacion != null ? (
          <MapKpi
            label="Participación"
            panelKey="resultados-kpi-participacion"
            displayValue={formatPct(totals.participacion)}
            footer={turnoutDetail(totals)}
            sources={sources}
            wrapText
          />
        ) : null}
        {mesas != null ? (
          <MapKpi
            label="Mesas escrutadas"
            panelKey="resultados-kpi-mesas"
            displayValue={formatPct(mesas)}
            footer={`${formatCount(totals.mesasEscrutadas)} de ${formatCount(totals.mesas)} mesas`}
            sources={sources}
            wrapText
          />
        ) : null}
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
          {single && !drilled && hasDepartamentos ? (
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
              {hasDepartamentos
                ? 'Un clic en una provincia abre sus resultados y sus departamentos.'
                : 'Un clic en una provincia abre sus resultados.'}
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

      {drilled && (hasDepartamentos || probe.isError) ? (
        <DepartamentosPanel
          key={drilled.provinciaId}
          ruta={departamentos}
          recuento={data.recuento}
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
            <MapLegendNote>{resultadosFootnote([data])}</MapLegendNote>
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
    () => presidential.map((e) => resultRef(e, 'presidente')!),
    [presidential],
  )
  const rutas = useMemo(() => refs.map((ref) => ref.ruta), [refs])
  const results = useResultadosElectoralesList(rutas)

  const points = useMemo<ParticipacionPoint[]>(
    () =>
      presidential.flatMap((e, index) => {
        const payload = results.data[index]
        const nacional = payload?.nacional
        return nacional?.participacion != null
          ? [
              {
                id: e.id,
                anio: e.anio,
                tipo: e.tipo,
                fecha: e.fecha,
                participacion: nacional.participacion,
                recuento: payload?.recuento ?? refs[index]?.recuento,
              },
            ]
          : []
      }),
    [presidential, refs, results.data],
  )

  const latest = refs.at(-1)
  const recuento = recuentosLabel(
    points.length > 0 ? points.map((p) => p.recuento) : refs.map((ref) => ref.recuento),
  )
  const loading = elecciones.length === 0 || results.isLoading
  const error =
    results.isError && points.length === 0 ? 'No se pudo cargar la participación' : null

  return (
    <DashboardPanel
      title="Participación en elecciones presidenciales"
      panelKey="resultados-participacion"
      description={`Votantes sobre electores de mesas escrutadas${recuento ? ` · ${recuento}` : ''}`}
      loading={loading && !error}
      error={error}
      empty={!loading && !error && points.length === 0}
      sources={latest ? [ELECCIONES_SOURCES.ruta(latest.ruta)] : LIST_SOURCE}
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
                recuento: p.recuento,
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
