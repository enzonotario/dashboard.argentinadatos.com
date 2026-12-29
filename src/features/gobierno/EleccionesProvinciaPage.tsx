import { useMemo, type ReactNode } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import {
  eleccionesProvinciaSearchDefaults,
  eleccionesProvinciaSearchSchema,
  MapControlField,
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapSelect,
  useMapIsMobile,
  useMapSearchState,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import {
  CsvButton,
  EleccionesHeader,
  EleccionNotes,
  FuenteLink,
  HitosList,
  PasoStatusTag,
  RecuentoNote,
  ResultadosLink,
  Tag,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import {
  ParticipacionChart,
  type ParticipacionPoint,
} from '@/features/gobierno/components/elecciones/ParticipacionChart'
import {
  PartyLabel,
  PartyList,
} from '@/features/gobierno/components/elecciones/ResultadosUi'
import { PartyColorContext } from '@/features/gobierno/components/elecciones/use-party-palette'
import {
  partyColorKey,
  resultsPartyColors,
  type PartyColorFn,
} from '@/features/gobierno/lib/elecciones-colores'
import {
  candidatoName,
  cargoLabel,
  cargosLabel,
  compareElections,
  distritoLabel,
  ELECCIONES_RESULTADOS_FOOTNOTE,
  electionNotes,
  estadoLabel,
  formatCount,
  formatEleccionDate,
  formatMargin,
  formatPct,
  hasCandidatos,
  hasResults,
  isNextCandidate,
  leaderOf,
  marginOf,
  NO_DATA,
  partyName,
  recuentosLabel,
  resultCargos,
  resultRef,
  resultadosFootnote,
  resultsCsvRows,
  sortCargos,
  sortedParties,
  tipoLabel,
  turnoutDetail,
  withRecuento,
} from '@/features/gobierno/lib/elecciones'
import {
  ELECCION_PROVINCIAS,
  eleccionProvinciaByParam,
  eleccionProvinciaPath,
  type EleccionProvinciaMapEntry,
} from '@/features/gobierno/lib/elecciones-provincias'
import {
  useCalendarioElectoral,
  useEleccion,
  useEleccionDetalles,
  useElecciones,
  useResultadosElectoralesList,
} from '@/hooks/gobierno'
import { ELECCIONES_SOURCES } from '@/services/elecciones'
import type {
  Agrupacion,
  Eleccion,
  EleccionRecuento,
  EleccionResultadoRef,
  EleccionTipo,
  ResultadoProvincia,
  ResultadosElectorales,
} from '@/types/elecciones'

const LIST_SOURCE = [ELECCIONES_SOURCES.list]
const CALENDAR_SOURCE = [ELECCIONES_SOURCES.calendario]
const TIPOS: EleccionTipo[] = ['general', 'paso', 'balotaje']

export function EleccionesProvinciaPage({
  provincia: provinciaProp,
}: {
  /** When rendered under `/embed`, route params are unavailable — pass explicitly. */
  provincia?: string
} = {}) {
  const params = useParams({ strict: false }) as { provincia?: string }
  const param = provinciaProp ?? params.provincia ?? ''
  const provincia = eleccionProvinciaByParam(param)

  if (!provincia) {
    return (
      <div className="space-y-3">
        <EleccionesHeader
          title="Provincia no encontrada"
          description={`No existe una provincia con el identificador «${param}».`}
          active={null}
        />
        <DashboardPanel
          title="Elecciones por provincia"
          panelKey="provincia-proxima"
          empty
          emptyMessage="Elegir una provincia desde el mapa de Elecciones 2027."
          sources={LIST_SOURCE}
        />
      </div>
    )
  }

  return <ProvinciaContent key={provincia.id} provincia={provincia} />
}

/** Upcoming elections that apply to a province: its own first, then national. */
function upcomingFor(elecciones: readonly Eleccion[], provinciaId: string): Eleccion[] {
  const upcoming = elecciones.filter(isNextCandidate)
  const order = (a: Eleccion, b: Eleccion) => {
    if (a.anio !== b.anio) return a.anio - b.anio
    if (Boolean(a.fecha) !== Boolean(b.fecha)) return a.fecha ? -1 : 1
    return compareElections(a, b)
  }
  const own = upcoming.filter((e) => e.provincia?.id === provinciaId).sort(order)
  const national = upcoming.filter((e) => e.ambito === 'nacional').sort(order)
  return [...own, ...national]
}

function ProvinciaContent({ provincia }: { provincia: EleccionProvinciaMapEntry }) {
  const navigate = useNavigate()
  const eleccionesQuery = useElecciones()
  const calendarioQuery = useCalendarioElectoral()
  const elecciones = useMemo(() => eleccionesQuery.data ?? [], [eleccionesQuery.data])
  const calendario = calendarioQuery.data

  const upcoming = useMemo(
    () => upcomingFor(elecciones, provincia.id),
    [elecciones, provincia.id],
  )
  const next = upcoming[0]
  const detalleQuery = useEleccion(next?.id)
  const detalle = detalleQuery.data
  const jornada = calendario?.jornadas.find((j) => j.eleccionId === next?.id)
  const nota = detalle?.nota ?? jornada?.nota ?? null
  const fuentes = detalle?.fuentes.length
    ? detalle.fuentes
    : jornada
      ? [jornada.fuente]
      : []
  const sinEleccion = calendario?.sinEleccionProvincial.find(
    (s) => s.provincia.id === provincia.id,
  )

  const paso = calendario?.paso?.find((p) => p.provincia?.id === provincia.id)

  const hitos = useMemo(() => {
    if (!calendario || !next) return []
    const ownIds = new Set(
      calendario.jornadas
        .filter(
          (j) =>
            j.provincia?.id === provincia.id &&
            (j.tipo !== 'paso' || (j.estado !== 'suspendida' && Boolean(j.fecha))),
        )
        .map((j) => j.eleccionId),
    )
    const ids = ownIds.size > 0 ? ownIds : new Set([next.id])
    return calendario.hitos
      .filter((hito) => ids.has(hito.eleccionId))
      .sort((a, b) => a.fecha.localeCompare(b.fecha))
  }, [calendario, next, provincia.id])

  const loading = eleccionesQuery.isLoading
  const error = eleccionesQuery.isError
    ? 'No se pudo cargar el listado de elecciones'
    : null
  const nextSource = next ? [ELECCIONES_SOURCES.eleccion(next.id)] : LIST_SOURCE

  const provinceOptions = useMemo(
    () => [...ELECCION_PROVINCIAS].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [],
  )

  return (
    <div className="min-w-0 space-y-3">
      <EleccionesHeader
        title={`Elecciones en ${provincia.nombre}`}
        description="Próxima elección, hitos y resultados anteriores en la provincia."
        active={null}
      />

      <MapControlField label="Provincia" className="max-w-xs lg:w-64">
        <MapSelect
          value={provincia.slug}
          onChange={(event) =>
            void navigate({ to: eleccionProvinciaPath(event.target.value) })
          }
        >
          {provinceOptions.map((p) => (
            <option key={p.id} value={p.slug}>
              {p.nombre}
            </option>
          ))}
        </MapSelect>
      </MapControlField>

      <div className="grid min-w-0 gap-2 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Próxima elección"
          panelKey="provincia-proxima"
          description={
            next
              ? `${distritoLabel(next.provincia)} · ${next.anio} · ${tipoLabel(next.tipo)}`
              : undefined
          }
          loading={loading}
          error={error}
          empty={!loading && !error && !next && !paso}
          emptyMessage="No hay elecciones pendientes registradas."
          sources={nextSource}
          contentClassName="min-w-0 space-y-3 p-3"
        >
          {sinEleccion ? (
            <div className="bg-muted/50 rounded-sm p-2 text-[11px] leading-snug">
              <p>{sinEleccion.motivo}</p>
              <FuenteLink fuente={sinEleccion.fuente} />
            </div>
          ) : null}
          {next ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg tabular-nums">
                  {formatEleccionDate(next.fecha)}
                </span>
                <Tag>{estadoLabel(next.estado)}</Tag>
                {next.fecha ? (
                  next.fechaConfirmada ? (
                    <Tag tone="positive">Fecha confirmada</Tag>
                  ) : (
                    <Tag tone="warning">Fecha sin confirmar</Tag>
                  )
                ) : null}
              </div>
              <dl className="grid gap-2 text-xs sm:grid-cols-2">
                <Field label="Cargos">{cargosLabel(next.cargos, provincia.id)}</Field>
                <Field label="Ámbito">
                  {next.ambito === 'nacional'
                    ? 'Nacional'
                    : next.simultaneaConNacional == null
                      ? 'Provincial'
                      : next.simultaneaConNacional
                        ? 'Provincial, junto con la nacional'
                        : 'Provincial, en fecha separada de la nacional'}
                </Field>
              </dl>
              {nota ? <p className="text-muted-foreground text-xs">{nota}</p> : null}
              {fuentes.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-muted-foreground font-mono text-[10px] uppercase">
                    Fuente
                  </span>
                  {fuentes.map((fuente) => (
                    <FuenteLink key={fuente.url} fuente={fuente} />
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
          {paso && calendario ? (
            <div className="border-border space-y-1 border-t pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-muted-foreground font-mono text-[10px] uppercase">
                  PASO provinciales {calendario.anio}
                </h3>
                <PasoStatusTag estado={paso.estado} />
              </div>
              {paso.nota ? (
                <p className="text-muted-foreground text-[11px] leading-snug">
                  {paso.nota}
                </p>
              ) : null}
              {paso.fuente ? <FuenteLink fuente={paso.fuente} /> : null}
            </div>
          ) : null}
          {upcoming.length > 1 ? (
            <div className="border-border border-t pt-2">
              <h3 className="text-muted-foreground mb-1 font-mono text-[10px] uppercase">
                Otras elecciones pendientes
              </h3>
              <ul className="space-y-1 text-xs">
                {upcoming.slice(1).map((e) => {
                  const source = calendario?.jornadas.find(
                    (j) => j.eleccionId === e.id,
                  )?.fuente
                  return (
                    <li key={e.id} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatEleccionDate(e.fecha)}
                      </span>
                      <span>
                        {distritoLabel(e.provincia)} · {tipoLabel(e.tipo)}
                      </span>
                      {e.fecha && !e.fechaConfirmada ? (
                        <Tag tone="warning">Sin confirmar</Tag>
                      ) : null}
                      {source ? <FuenteLink fuente={source} /> : null}
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}
        </DashboardPanel>

        <DashboardPanel
          title="Hitos electorales"
          panelKey="provincia-hitos"
          description={
            calendario ? `Cronograma ${calendario.anio}` : 'Cronograma electoral'
          }
          loading={loading || calendarioQuery.isLoading}
          error={calendarioQuery.isError ? 'No se pudieron cargar los hitos' : null}
          empty={
            !loading &&
            !calendarioQuery.isLoading &&
            !calendarioQuery.isError &&
            hitos.length === 0
          }
          emptyMessage="Todavía no hay hitos publicados para esta elección."
          sources={CALENDAR_SOURCE}
          updatedAt={calendario?.actualizado}
          contentClassName="min-w-0"
        >
          <div className="max-h-96 overflow-y-auto pr-1">
            <HitosList hitos={hitos} />
          </div>
        </DashboardPanel>
      </div>

      <ProvinciaResultados
        provincia={provincia}
        elecciones={elecciones}
        loading={loading}
        error={error}
      />
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground font-mono text-[10px] uppercase">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}

interface PastResult {
  eleccion: Eleccion
  ref: EleccionResultadoRef
  data: ResultadosElectorales & { recuento: EleccionRecuento }
  result: ResultadoProvincia
  colorOf: PartyColorFn
}

function ProvinciaResultados({
  provincia,
  elecciones,
  loading: listLoading,
  error: listError,
}: {
  provincia: EleccionProvinciaMapEntry
  elecciones: readonly Eleccion[]
  loading: boolean
  error: string | null
}) {
  const { search, setSearch } = useMapSearchState(
    eleccionesProvinciaSearchSchema,
    eleccionesProvinciaSearchDefaults,
  )

  const relevant = useMemo(
    () =>
      elecciones
        .filter(
          (e) =>
            e.resultados.length > 0 &&
            (e.ambito === 'nacional' || e.provincia?.id === provincia.id),
        )
        .sort(compareElections),
    [elecciones, provincia.id],
  )
  // Provincial elections that took place but have no published results.
  const unpublished = useMemo(
    () =>
      elecciones
        .filter(
          (e) =>
            e.provincia?.id === provincia.id &&
            e.estado === 'realizada' &&
            e.resultados.length === 0,
        )
        .sort((a, b) => compareElections(b, a)),
    [elecciones, provincia.id],
  )
  const cargos = useMemo(
    () =>
      sortCargos([
        ...new Set([
          ...relevant.flatMap(resultCargos),
          ...unpublished.flatMap((e) => e.cargos),
        ]),
      ]),
    [relevant, unpublished],
  )
  const cargo = search.cargo && cargos.includes(search.cargo) ? search.cargo : cargos[0]

  const forCargo = useMemo(
    () => (cargo ? relevant.filter((e) => resultCargos(e).includes(cargo)) : []),
    [relevant, cargo],
  )
  const refs = useMemo(() => forCargo.map((e) => resultRef(e, cargo)!), [forCargo, cargo])
  const rutas = useMemo(() => refs.map((ref) => ref.ruta), [refs])
  const results = useResultadosElectoralesList(rutas)

  const past = useMemo<PastResult[]>(
    () =>
      forCargo.flatMap((eleccion, index) => {
        const ref = refs[index]
        const data = withRecuento(results.data[index], ref)
        if (!ref || !hasResults(data)) return []
        const result = data.resultados.find((row) => row.provinciaId === provincia.id)
        return result
          ? [{ eleccion, ref, data, result, colorOf: resultsPartyColors(data) }]
          : []
      }),
    [forCargo, refs, results.data, provincia.id],
  )

  const tipos = TIPOS.filter((t) => past.some((p) => p.eleccion.tipo === t))
  const tipo = search.tipo && tipos.includes(search.tipo) ? search.tipo : tipos[0]
  const searchTipo = search.tipo
  const shown = useMemo(() => {
    const available = TIPOS.filter((t) => past.some((p) => p.eleccion.tipo === t))
    const active =
      searchTipo && available.includes(searchTipo) ? searchTipo : available[0]
    return past.filter((p) => p.eleccion.tipo === active)
  }, [past, searchTipo])
  const latest = shown.at(-1)
  const leader = latest ? leaderOf(latest.result) : undefined
  const candidato = leader ? candidatoName(leader) : null
  const margin = latest ? marginOf(latest.result) : null
  const shownRecuento = recuentosLabel(shown.map((p) => p.data.recuento))
  const missing = useMemo(
    () => (cargo ? unpublished.filter((e) => e.cargos.includes(cargo)) : []),
    [unpublished, cargo],
  )
  const detailIds = useMemo(
    () => [...missing.map((e) => e.id), ...shown.map((p) => p.eleccion.id)],
    [missing, shown],
  )
  const details = useEleccionDetalles(detailIds)
  const notesOf = (p: PastResult) =>
    electionNotes(details.get(p.eleccion.id)?.nota, p.data.nota)

  const points = useMemo<ParticipacionPoint[]>(
    () =>
      past.flatMap((p) =>
        p.result.participacion == null
          ? []
          : [
              {
                id: p.eleccion.id,
                anio: p.eleccion.anio,
                tipo: p.eleccion.tipo,
                fecha: p.eleccion.fecha,
                participacion: p.result.participacion,
                recuento: p.data.recuento,
              },
            ],
      ),
    [past],
  )

  const loading = listLoading || results.isLoading
  const error =
    listError ??
    (results.isError && past.length === 0 ? 'No se pudieron cargar los resultados' : null)
  const empty = !loading && !error && past.length === 0
  const pointsRecuento = recuentosLabel(points.map((p) => p.recuento))
  const sourceRef = latest?.ref ?? refs.at(-1)
  const sources = sourceRef ? [ELECCIONES_SOURCES.ruta(sourceRef.ruta)] : LIST_SOURCE
  const cargoName = cargo ? cargoLabel(cargo, provincia.id) : ''
  const emptyMessage = `No hay resultados de ${cargoName.toLowerCase() || 'elecciones'} para ${provincia.nombre}.`

  const csv =
    past.length > 0 ? (
      <CsvButton
        filename={`elecciones-${provincia.slug}-${cargo}.csv`}
        rows={() => {
          const withCandidato = past.some((p) => hasCandidatos(p.result))
          return past.flatMap((p) =>
            resultsCsvRows(
              p.data,
              [
                {
                  id: p.result.provinciaId,
                  nombre: p.result.provinciaNombre,
                  result: p.result,
                },
              ],
              { candidato: withCandidato },
            ),
          )
        }}
      />
    ) : null

  return (
    <section aria-labelledby="provincia-resultados" className="min-w-0 space-y-2 pt-2">
      <h2 id="provincia-resultados" className="text-sm font-semibold tracking-tight">
        Resultados anteriores
      </h2>
      <div className="border-border bg-panel flex flex-wrap items-end gap-3 rounded-sm border p-3">
        {cargo ? (
          <MapSegmentedToggle
            label="Cargo"
            value={cargo}
            options={cargos.map((c) => ({ id: c, label: cargoLabel(c, provincia.id) }))}
            onChange={(next) =>
              setSearch({ cargo: next === cargos[0] ? undefined : next, tipo: undefined })
            }
            className="lg:w-auto"
          />
        ) : null}
        <MapControlField label="Tipo de elección" className="sm:max-w-xs lg:w-48">
          <MapSelect
            value={tipo ?? ''}
            disabled={tipos.length === 0}
            onChange={(event) => {
              const next = event.target.value as EleccionTipo
              setSearch({ tipo: next === tipos[0] ? undefined : next })
            }}
          >
            {tipos.map((t) => (
              <option key={t} value={t}>
                {tipoLabel(t)}
              </option>
            ))}
          </MapSelect>
        </MapControlField>
        {latest?.data.recuento ? (
          <RecuentoNote
            recuento={latest.data.recuento}
            base={latest.data.basePorcentaje}
          />
        ) : null}
      </div>

      {missing.map((e) => {
        const detail = details.get(e.id)
        const notes = electionNotes(detail?.nota)
        return (
          <div
            key={e.id}
            className="border-border bg-panel space-y-1.5 rounded-sm border p-2 text-xs"
          >
            <p className="font-medium">
              {e.anio} · {tipoLabel(e.tipo)} · {formatEleccionDate(e.fecha)}: sin
              resultados publicados
            </p>
            <EleccionNotes notes={notes} />
            {detail?.fuentes.length ? (
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {detail.fuentes.map((fuente) => (
                  <FuenteLink key={fuente.url} fuente={fuente} />
                ))}
              </div>
            ) : null}
          </div>
        )
      })}

      {latest ? (
        <EleccionNotes
          notes={notesOf(latest).map((note) => `${latest.eleccion.anio}: ${note}`)}
        />
      ) : null}

      {latest ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <MapKpi
            label={`Primera fuerza ${latest.eleccion.anio}`}
            panelKey="provincia-kpi-lider"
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
                NO_DATA
              )
            }
            footer={
              leader
                ? `${formatPct(leader.porcentaje)} · ${formatCount(leader.votos)} votos`
                : undefined
            }
            sources={sources}
            wrapText
          />
          {latest.result.participacion != null ? (
            <MapKpi
              label={`Participación ${latest.eleccion.anio}`}
              panelKey="provincia-kpi-participacion"
              displayValue={formatPct(latest.result.participacion)}
              footer={turnoutDetail(latest.result)}
              sources={sources}
              wrapText
            />
          ) : null}
          {margin != null ? (
            <MapKpi
              label={`Margen ${latest.eleccion.anio}`}
              panelKey="provincia-kpi-margen"
              displayValue={formatMargin(margin)}
              footer={
                sortedParties(latest.result)[1]
                  ? `Sobre ${partyName(sortedParties(latest.result)[1]!.nombre)}`
                  : undefined
              }
              sources={sources}
              wrapText
            />
          ) : null}
        </div>
      ) : null}

      <DashboardPanel
        title={`Comparación por agrupación · ${cargoName}`}
        panelKey="provincia-comparacion"
        description={
          tipo
            ? `${tipoLabel(tipo)}${shownRecuento ? ` · ${shownRecuento}` : ''} · porcentaje de cada agrupación tal como fue publicada`
            : undefined
        }
        loading={loading}
        error={error}
        empty={empty}
        emptyMessage={emptyMessage}
        sources={sources}
        updatedAt={latest?.data.actualizado ?? undefined}
        contentClassName="min-w-0 space-y-2"
        actions={csv}
      >
        <ComparisonTable shown={shown} />
        <MapLegendNote>
          Cada fila es una agrupación con el nombre publicado en esa elección. No se
          agrupan fuerzas políticas entre años.
        </MapLegendNote>
      </DashboardPanel>

      <DashboardPanel
        title={`Participación · ${cargoName}`}
        panelKey="provincia-participacion"
        description={`Votantes sobre electores de mesas escrutadas en ${provincia.nombre}${pointsRecuento ? ` · ${pointsRecuento}` : ''}`}
        loading={loading}
        error={error}
        empty={!loading && !error && points.length === 0}
        emptyMessage={
          past.length > 0
            ? 'La fuente no informa la participación para estos resultados.'
            : emptyMessage
        }
        sources={sources}
        contentClassName="min-w-0"
        actions={
          points.length > 0 ? (
            <CsvButton
              filename={`participacion-${provincia.slug}-${cargo}.csv`}
              rows={() =>
                points.map((p) => ({
                  eleccion: p.id,
                  cargo,
                  provincia: provincia.id,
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

      {shown.length > 0 ? (
        <DashboardPanel
          title="Detalle por elección"
          panelKey="provincia-detalle"
          description={[cargoName, tipo ? tipoLabel(tipo) : null, shownRecuento]
            .filter(Boolean)
            .join(' · ')}
          sources={sources}
          contentClassName="min-w-0"
        >
          <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
            {[...shown].reverse().map((p) => (
              <article
                key={p.eleccion.id}
                className="border-border space-y-2 rounded-sm border p-2"
              >
                <header className="space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold">
                      {p.eleccion.anio} · {formatEleccionDate(p.eleccion.fecha)}
                    </h3>
                    <span className="text-muted-foreground font-mono text-[10px]">
                      Participación {formatPct(p.result.participacion)}
                    </span>
                  </div>
                  {p.data.recuento ? (
                    <RecuentoNote
                      recuento={p.data.recuento}
                      base={p.data.basePorcentaje}
                    />
                  ) : null}
                </header>
                {p !== latest ? <EleccionNotes notes={notesOf(p)} /> : null}
                <PartyColorContext.Provider value={p.colorOf}>
                  <PartyList result={p.result} />
                </PartyColorContext.Provider>
                <p className="font-mono text-[10px]">
                  <ResultadosLink
                    eleccion={p.eleccion.id}
                    cargo={p.data.cargo}
                    provinciaId={provincia.id}
                  >
                    Ver en el mapa de resultados
                  </ResultadosLink>
                </p>
              </article>
            ))}
          </div>
        </DashboardPanel>
      ) : null}

      <MapLegendNote>
        {past.length > 0
          ? resultadosFootnote(past.map((p) => p.data))
          : ELECCIONES_RESULTADOS_FOOTNOTE}
      </MapLegendNote>
    </section>
  )
}

interface ComparisonRow {
  key: string
  party: Agrupacion
  values: Record<string, number>
  peak: number
  latestYear: number
}

function ComparisonTable({ shown }: { shown: readonly PastResult[] }) {
  const rows = useMemo(() => {
    const byName = new Map<string, ComparisonRow>()
    for (const p of shown) {
      for (const party of p.result.agrupaciones) {
        // Only identical published names share a row.
        const key = party.nombre.trim().toLocaleUpperCase('es')
        const row = byName.get(key) ?? {
          key,
          party,
          values: {},
          peak: 0,
          latestYear: 0,
        }
        row.values[p.eleccion.id] = party.porcentaje
        row.peak = Math.max(row.peak, party.porcentaje)
        row.latestYear = Math.max(row.latestYear, p.eleccion.anio)
        // Rows come oldest first, so the latest candidate is the one shown.
        row.party = {
          ...party,
          color: party.color ?? row.party.color,
        }
        byName.set(key, row)
      }
    }
    return [...byName.values()].sort(
      (a, b) => b.latestYear - a.latestYear || b.peak - a.peak,
    )
  }, [shown])

  // Each party keeps the color of the latest election it ran in.
  const colorOf = useMemo<PartyColorFn>(() => {
    const colors = new Map<string, string>()
    for (const p of shown) {
      for (const party of p.result.agrupaciones) {
        colors.set(partyColorKey(party.nombre), p.colorOf(party))
      }
    }
    return (party) => colors.get(partyColorKey(party.nombre)) ?? party.color ?? '#888888'
  }, [shown])
  const mobile = useMapIsMobile()

  const columns = useMemo<ColumnDef<ComparisonRow, unknown>[]>(
    () => [
      {
        id: 'agrupacion',
        accessorFn: (row) => partyName(row.party.nombre),
        header: 'Agrupación',
        cell: ({ row }) => (
          <span className="block max-w-[22rem] min-w-[8rem]">
            <PartyLabel party={row.original.party} colorOf={colorOf} />
          </span>
        ),
      },
      ...shown.map<ColumnDef<ComparisonRow, unknown>>((p) => ({
        id: p.eleccion.id,
        accessorFn: (row) => row.values[p.eleccion.id] ?? -1,
        header: String(p.eleccion.anio),
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => {
          const value = row.original.values[p.eleccion.id]
          return (
            <span className="whitespace-nowrap">
              {value == null ? (
                <span className="text-muted-foreground">{NO_DATA}</span>
              ) : (
                formatPct(value)
              )}
            </span>
          )
        },
      })),
    ],
    [colorOf, shown],
  )

  return (
    <>
      <dl className="flex flex-wrap gap-x-4 gap-y-1 px-2 font-mono text-[10px]">
        {shown.map((p) => (
          <div key={p.eleccion.id} className="flex gap-1">
            <dt className="text-muted-foreground">Participación {p.eleccion.anio}</dt>
            <dd className="tabular-nums">{formatPct(p.result.participacion)}</dd>
          </div>
        ))}
      </dl>
      {mobile ? (
        <ul className="divide-border/60 max-h-[28rem] divide-y overflow-y-auto">
          {rows.map((row) => (
            <li key={row.key} className="space-y-1 py-1.5 text-xs">
              <PartyLabel party={row.party} colorOf={colorOf} />
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 pl-4 font-mono text-[10px] tabular-nums">
                {shown.map((p) => {
                  const value = row.values[p.eleccion.id]
                  if (value == null) return null
                  return (
                    <span key={p.eleccion.id}>
                      <span className="text-muted-foreground">{p.eleccion.anio}</span>{' '}
                      {formatPct(value)}
                    </span>
                  )
                })}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <DashboardTable
          data={rows}
          columns={columns}
          className="max-h-[28rem] overflow-y-auto"
        />
      )}
    </>
  )
}
