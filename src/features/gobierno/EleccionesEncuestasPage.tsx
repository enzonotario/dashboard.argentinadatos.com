import { useMemo } from 'react'
import { Info } from '@phosphor-icons/react'
import {
  eleccionesEncuestasSearchDefaults,
  eleccionesEncuestasSearchSchema,
  MapControlField,
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapSelect,
  useMapIsMobile,
  useMapSearchState,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  CsvButton,
  EleccionesHeader,
  eleccionLinkClass,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import { EncuestasChart } from '@/features/gobierno/components/elecciones/EncuestasChart'
import { EncuestasTable } from '@/features/gobierno/components/elecciones/EncuestasTable'
import { formatCount, formatEleccionDate } from '@/features/gobierno/lib/elecciones'
import {
  distinctPolls,
  formatPollDates,
  MIN_POLLS_VISIBLE,
  pollRows,
  pollSeries,
  pollsCsvRows,
  pollsters,
  PREGUNTA_LABELS,
  spaceColors,
} from '@/features/gobierno/lib/elecciones-encuestas'
import { useElecciones, useEncuestas } from '@/hooks/gobierno'
import { ELECCIONES_ENCUESTAS_ID, ELECCIONES_SOURCES } from '@/services/elecciones'
import type { EncuestaPregunta, Encuestas } from '@/types/elecciones'

const PREGUNTA_OPTIONS = (['candidato', 'espacio'] as const).map((id) => ({
  id,
  label: PREGUNTA_LABELS[id],
}))

const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/deed.es'

function licenseLabel(licencia: string | null): string {
  return licencia ? licencia.replace(/-/g, ' ').replace('BY SA', 'BY-SA') : 'CC BY-SA 4.0'
}

export function EleccionesEncuestasPage() {
  const { search, setSearch } = useMapSearchState(
    eleccionesEncuestasSearchSchema,
    eleccionesEncuestasSearchDefaults,
  )
  const mobile = useMapIsMobile()
  const pregunta = search.pregunta

  const eleccionesQuery = useElecciones()
  const ruta = eleccionesQuery.data?.find(
    (e) => e.id === ELECCIONES_ENCUESTAS_ID,
  )?.encuestas
  const encuestasQuery = useEncuestas(ruta)
  const data = encuestasQuery.data ?? null
  const polls = useMemo(() => data?.encuestas ?? [], [data])

  const colorOfSpace = useMemo(() => spaceColors(polls), [polls])
  const rows = useMemo(() => pollRows(polls, pregunta), [polls, pregunta])
  const series = useMemo(() => pollSeries(rows, colorOfSpace), [rows, colorOfSpace])
  const names = useMemo(() => pollsters(rows), [rows])
  const encuestadora =
    search.encuestadora && names.includes(search.encuestadora)
      ? search.encuestadora
      : undefined
  const filtered = useMemo(
    () =>
      encuestadora ? rows.filter((row) => row.poll.encuestadora === encuestadora) : rows,
    [rows, encuestadora],
  )

  const loading = eleccionesQuery.isLoading || (Boolean(ruta) && encuestasQuery.isLoading)
  const error = eleccionesQuery.isError
    ? 'No se pudo cargar el listado de elecciones'
    : ruta && encuestasQuery.isError
      ? 'No se pudieron cargar las encuestas'
      : null
  const empty = !loading && !error && rows.length === 0
  const emptyMessage =
    polls.length === 0
      ? 'Todavía no hay encuestas publicadas para la elección presidencial de 2027.'
      : `No hay encuestas ${PREGUNTA_LABELS[pregunta].toLowerCase()}.`

  const sources = [ruta ? ELECCIONES_SOURCES.ruta(ruta) : ELECCIONES_SOURCES.list]
  const updatedAt = data?.actualizado ?? undefined
  const eleccionId = data?.eleccionId ?? ELECCIONES_ENCUESTAS_ID
  const total = distinctPolls(rows)
  const latest = rows[0]?.poll
  const oldest = rows.at(-1)?.poll
  const label = PREGUNTA_LABELS[pregunta]

  return (
    <div className="min-w-0 space-y-3">
      <EleccionesHeader
        title="Encuestas 2027"
        description="Encuestas de intención de voto para la elección presidencial de 2027."
        active="encuestas"
      />

      <div className="border-border bg-panel flex flex-wrap items-end gap-3 rounded-sm border p-3">
        <MapSegmentedToggle<EncuestaPregunta>
          label="Pregunta"
          value={pregunta}
          options={PREGUNTA_OPTIONS}
          onChange={(next) => setSearch({ pregunta: next, encuestadora: undefined })}
          className="lg:w-auto"
        />
      </div>

      <PollsNote data={data} />

      {loading || rows.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <MapKpi
            label="Encuestas"
            panelKey="encuestas-kpi-total"
            loading={loading}
            displayValue={formatCount(total)}
            footer={
              rows.length > total
                ? `${label} · ${formatCount(rows.length)} escenarios publicados`
                : label
            }
            sources={sources}
            wrapText
          />
          <MapKpi
            label="Última encuesta"
            panelKey="encuestas-kpi-ultima"
            loading={loading}
            displayValue={
              <span className="block leading-snug break-words whitespace-normal">
                {latest?.encuestadora ?? '–'}
              </span>
            }
            footer={latest ? `Campo: ${formatPollDates(latest)}` : undefined}
            sources={sources}
            wrapText
          />
          <MapKpi
            label="Encuestadoras"
            panelKey="encuestas-kpi-encuestadoras"
            loading={loading}
            displayValue={formatCount(names.length)}
            footer={oldest ? `Desde el ${formatEleccionDate(oldest.desde)}` : undefined}
            sources={sources}
            wrapText
          />
        </div>
      ) : null}

      <DashboardPanel
        title="Encuestas en el tiempo"
        panelKey="encuestas-grafico"
        description={`${label} · cada punto es una encuesta, ubicada en el último día de campo`}
        loading={loading}
        error={error}
        empty={empty}
        emptyMessage={emptyMessage}
        sources={sources}
        updatedAt={updatedAt}
        contentClassName="min-w-0 space-y-2"
        actions={
          rows.length > 0 ? (
            <CsvButton
              filename={`${eleccionId}-encuestas-${pregunta}.csv`}
              rows={() => pollsCsvRows(eleccionId, rows, series)}
            />
          ) : null
        }
      >
        {rows.length > 0 ? (
          <>
            <EncuestasChart
              key={pregunta}
              rows={rows}
              series={series}
              height={mobile ? 300 : 400}
            />
            <MapLegendNote>
              Se muestran las opciones presentes en al menos {MIN_POLLS_VISIBLE}{' '}
              encuestas. La leyenda permite activar o desactivar cada una.
            </MapLegendNote>
          </>
        ) : null}
      </DashboardPanel>

      {rows.length > 0 ? (
        <DashboardPanel
          title="Detalle de encuestas"
          panelKey="encuestas-tabla"
          description={`${label} · ${formatCount(filtered.length)} de ${formatCount(rows.length)} registros · valores en %`}
          sources={sources}
          updatedAt={updatedAt}
          contentClassName="min-w-0 space-y-2"
          actions={
            <CsvButton
              filename={`${eleccionId}-encuestas-${pregunta}-detalle.csv`}
              rows={() => pollsCsvRows(eleccionId, filtered, series)}
            />
          }
        >
          <MapControlField label="Encuestadora" className="sm:max-w-xs lg:w-72">
            <MapSelect
              value={encuestadora ?? ''}
              onChange={(event) =>
                setSearch({ encuestadora: event.target.value || undefined })
              }
            >
              <option value="">Todas ({names.length})</option>
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <EncuestasTable
            key={pregunta}
            rows={filtered}
            series={series}
            pregunta={pregunta}
          />
        </DashboardPanel>
      ) : null}
    </div>
  )
}

function PollsNote({ data }: { data: Encuestas | null }) {
  const url = data && /^https?:\/\//i.test(data.fuente.url) ? data.fuente.url : null
  return (
    <p className="text-muted-foreground flex max-w-3xl items-start gap-1.5 text-[11px] leading-relaxed">
      <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span>
        Cada encuestadora publica sus propias cifras y usa métodos distintos, por lo que
        los resultados no son directamente comparables. Recopilación de{' '}
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            title={data?.fuente.nombre}
            className={eleccionLinkClass}
          >
            Wikipedia
          </a>
        ) : (
          'Wikipedia'
        )}{' '}
        (
        <a
          href={LICENSE_URL}
          target="_blank"
          rel="noreferrer"
          className={eleccionLinkClass}
        >
          {licenseLabel(data?.licencia ?? null)}
        </a>
        ). ArgentinaDatos no produce ni pondera estas encuestas.
      </span>
    </p>
  )
}
