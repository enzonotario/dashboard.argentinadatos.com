import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { CalendarBlank, Info } from '@phosphor-icons/react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote, useMapIsMobile } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import {
  CsvButton,
  FuenteLink,
  HitosList,
  MapLegend,
  ProvinciaLink,
  ResultadosLink,
  Tag,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import { PasoPanel } from '@/features/gobierno/components/elecciones/PasoPanel'
import { useMapVisible } from '@/features/gobierno/components/elecciones/use-party-palette'
import {
  CALENDAR_STATUS_LABELS,
  cargosLabel,
  compareJornadas,
  daysUntil,
  distritoLabel,
  estadoLabel,
  formatEleccionDate,
  hasPublishedResults,
  inCalendarTable,
  isUpcoming,
  nextJornada,
  provinceCalendarStatus,
  provinceJornada,
  resultCargos,
  tipoLabel,
  type CalendarStatus,
} from '@/features/gobierno/lib/elecciones'
import {
  ELECCION_PROVINCIAS,
  eleccionProvinciaByMapId,
  eleccionProvinciaPath,
} from '@/features/gobierno/lib/elecciones-provincias'
import { useCalendarioElectoral, useElecciones } from '@/hooks/gobierno'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { ELECCIONES_CALENDARIO_ANIO, ELECCIONES_SOURCES } from '@/services/elecciones'
import type { CalendarioJornada, Eleccion } from '@/types/elecciones'

const SOURCE = [ELECCIONES_SOURCES.calendario]

const STATUS_ORDER: CalendarStatus[] = [
  'confirmada',
  'tentativa',
  'sin-fecha',
  'sin-eleccion',
]

const HITO_TABS = [
  { id: 'todos', label: 'Todos' },
  { id: 'nacional', label: 'Nación' },
  { id: 'provincial', label: 'Provincias' },
]

function jornadaName(jornada: CalendarioJornada): string {
  return `${distritoLabel(jornada.provincia)} · ${tipoLabel(jornada.tipo)}`
}

function JornadaStatus({ jornada }: { jornada: CalendarioJornada }) {
  if (jornada.estado === 'suspendida') return <Tag tone="negative">Suspendida</Tag>
  if (jornada.estado === 'realizada') return <Tag>Realizada</Tag>
  if (!jornada.fecha) return <Tag>Sin fecha</Tag>
  return jornada.fechaConfirmada ? (
    <Tag tone="positive">Confirmada</Tag>
  ) : (
    <Tag tone="warning">Sin confirmar</Tag>
  )
}

function JornadaDate({ jornada }: { jornada: CalendarioJornada }) {
  if (jornada.estado === 'suspendida' && !jornada.fecha) {
    return <span className="text-muted-foreground">Suspendida</span>
  }
  return <span className="whitespace-nowrap">{formatEleccionDate(jornada.fecha)}</span>
}

function JornadaDistrict({
  jornada,
  eleccion,
}: {
  jornada: CalendarioJornada
  eleccion: Eleccion | undefined
}) {
  return (
    <div className="min-w-0">
      {jornada.provincia ? (
        <ProvinciaLink id={jornada.provincia.id}>
          {distritoLabel(jornada.provincia)}
        </ProvinciaLink>
      ) : (
        <span className="font-medium">Nación</span>
      )}
      {eleccion && hasPublishedResults(eleccion) ? (
        <div className="font-mono text-[10px]">
          <ResultadosLink eleccion={eleccion.id} cargo={resultCargos(eleccion)[0]} />
        </div>
      ) : null}
    </div>
  )
}

function JornadaCargos({ jornada }: { jornada: CalendarioJornada }) {
  return (
    <div className="min-w-0">
      <span>{cargosLabel(jornada.cargos, jornada.provincia?.id)}</span>
      {jornada.nota && jornada.nota !== 'Sin fecha definida.' ? (
        <p className="text-muted-foreground mt-0.5 text-[10px] leading-snug">
          {jornada.nota}
        </p>
      ) : null}
    </div>
  )
}

export function CalendarioElectoral() {
  const calendarioQuery = useCalendarioElectoral()
  const eleccionesQuery = useElecciones()
  const navigate = useNavigate()
  const tokens = useChartThemeTokens()
  const mobile = useMapIsMobile()
  const mapVisible = useMapVisible('elecciones-mapa-calendario')
  const [hitoScope, setHitoScope] = useState('todos')

  const calendario = calendarioQuery.data
  const loading = calendarioQuery.isLoading
  const error = calendarioQuery.isError
    ? 'No se pudo cargar el calendario electoral'
    : null
  const anio = calendario?.anio ?? ELECCIONES_CALENDARIO_ANIO

  const eleccionesById = useMemo(
    () => new Map((eleccionesQuery.data ?? []).map((e) => [e.id, e])),
    [eleccionesQuery.data],
  )

  // Prefer the registry state so a newly published result shows up here.
  const jornadas = useMemo(
    () =>
      (calendario?.jornadas ?? [])
        .map((jornada) => {
          const eleccion = eleccionesById.get(jornada.eleccionId)
          return eleccion ? { ...jornada, estado: eleccion.estado } : jornada
        })
        .sort(compareJornadas),
    [calendario, eleccionesById],
  )
  const jornadasById = useMemo(
    () => new Map(jornadas.map((j) => [j.eleccionId, j])),
    [jornadas],
  )

  const hasPasoPanel = (calendario?.paso?.length ?? 0) > 0
  const tableJornadas = useMemo(
    () => jornadas.filter((j) => inCalendarTable(j, hasPasoPanel)),
    [jornadas, hasPasoPanel],
  )

  const nacional = jornadas.find((j) => j.ambito === 'nacional' && j.tipo === 'general')
  const days = nacional?.fecha ? daysUntil(nacional.fecha) : null
  const next = nextJornada(jornadas)

  const statuses = useMemo(() => {
    const map = new Map<string, CalendarStatus>()
    if (!calendario) return map
    const current = { ...calendario, jornadas }
    for (const provincia of ELECCION_PROVINCIAS) {
      map.set(provincia.id, provinceCalendarStatus(current, provincia.id))
    }
    return map
  }, [calendario, jornadas])

  const statusValues = [...statuses.values()]
  const confirmed = statusValues.filter((s) => s === 'confirmada').length
  const withElection = statusValues.filter((s) => s !== 'sin-eleccion').length

  const statusColors = useMemo<Record<CalendarStatus, string>>(() => {
    const dark = document.documentElement.classList.contains('dark')
    return {
      confirmada: tokens.chart2,
      tentativa: tokens.chart3,
      'sin-fecha': dark ? '#3a3d44' : '#e4e2dc',
      'sin-eleccion': dark ? '#8b8f99' : '#8a8780',
    }
  }, [tokens])

  const map = useMemo(() => {
    const values: Record<string, number> = {}
    const fills: Record<string, string> = {}
    for (const provincia of ELECCION_PROVINCIAS) {
      const status = statuses.get(provincia.id)
      if (!status) continue
      values[provincia.mapId] = STATUS_ORDER.indexOf(status) + 1
      fills[provincia.mapId] = statusColors[status]
    }
    return { values, fills }
  }, [statuses, statusColors])

  const unitValueText = useCallback(
    (mapId: string) => {
      const provincia = eleccionProvinciaByMapId(mapId)
      if (!provincia || !calendario) return ''
      const status = statuses.get(provincia.id)
      if (status === 'sin-eleccion') return 'Sin elección'
      const jornada = provinceJornada({ ...calendario, jornadas }, provincia.id)
      return formatEleccionDate(jornada?.fecha)
    },
    [calendario, jornadas, statuses],
  )

  const tooltipExtra = useCallback(
    ({ id }: { id: string }) => {
      const provincia = eleccionProvinciaByMapId(id)
      if (!provincia || !calendario) return []
      const status = statuses.get(provincia.id)
      const lines = status ? [CALENDAR_STATUS_LABELS[status]] : []
      const none = calendario.sinEleccionProvincial.find(
        (s) => s.provincia.id === provincia.id,
      )
      if (none) return lines
      for (const jornada of jornadas) {
        if (jornada.provincia?.id !== provincia.id) continue
        if (!inCalendarTable(jornada, hasPasoPanel)) continue
        lines.push(
          `${tipoLabel(jornada.tipo)}: ${formatEleccionDate(jornada.fecha)} (${estadoLabel(jornada.estado).toLowerCase()})`,
        )
      }
      return lines
    },
    [calendario, jornadas, statuses, hasPasoPanel],
  )

  const openProvince = useCallback(
    (mapId: string) => {
      const provincia = eleccionProvinciaByMapId(mapId)
      if (provincia) void navigate({ to: eleccionProvinciaPath(provincia.slug) })
    },
    [navigate],
  )

  const columns = useMemo<ColumnDef<CalendarioJornada, unknown>[]>(
    () => [
      {
        id: 'fecha',
        accessorFn: (j) => j.fecha ?? '9999-12-31',
        header: 'Fecha',
        meta: { numeric: true },
        cell: ({ row }) => <JornadaDate jornada={row.original} />,
      },
      {
        id: 'distrito',
        accessorFn: (j) => distritoLabel(j.provincia),
        header: 'Distrito',
        cell: ({ row }) => (
          <JornadaDistrict
            jornada={row.original}
            eleccion={eleccionesById.get(row.original.eleccionId)}
          />
        ),
      },
      {
        id: 'tipo',
        accessorFn: (j) => tipoLabel(j.tipo),
        header: 'Tipo',
      },
      {
        id: 'cargos',
        header: 'Cargos',
        enableSorting: false,
        cell: ({ row }) => <JornadaCargos jornada={row.original} />,
      },
      {
        id: 'estado',
        accessorFn: (j) => `${j.estado}-${j.fechaConfirmada ? 0 : 1}`,
        header: 'Estado',
        cell: ({ row }) => <JornadaStatus jornada={row.original} />,
      },
      {
        id: 'fuente',
        accessorFn: (j) => j.fuente.nombre,
        header: 'Fuente',
        cell: ({ row }) => <FuenteLink fuente={row.original.fuente} />,
      },
    ],
    [eleccionesById],
  )

  const hitos = useMemo(
    () =>
      (calendario?.hitos ?? [])
        .filter((hito) => {
          if (hitoScope === 'todos') return true
          return jornadasById.get(hito.eleccionId)?.ambito === hitoScope
        })
        .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    [calendario, hitoScope, jornadasById],
  )

  const countdown =
    nacional && !isUpcoming(nacional.estado)
      ? estadoLabel(nacional.estado)
      : days == null
        ? 'A definir'
        : days > 0
          ? `${days} ${days === 1 ? 'día' : 'días'}`
          : days === 0
            ? 'Hoy'
            : formatEleccionDate(nacional?.fecha)

  return (
    <DashboardSection
      title={`Calendario electoral ${anio}`}
      description="Fechas de votación nacionales y provinciales e hitos del proceso electoral."
      icon={CalendarBlank}
      tone="public"
    >
      <div className="min-w-0 space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <MapKpi
            label="Elección general nacional"
            panelKey="elecciones-kpi-cuenta-regresiva"
            loading={loading}
            displayValue={error ? '—' : countdown}
            footer={
              nacional
                ? `${formatEleccionDate(nacional.fecha)} · ${nacional.fechaConfirmada ? 'fecha confirmada' : 'fecha sin confirmar'}`
                : 'Sin fecha publicada'
            }
            sources={SOURCE}
            wrapText
          />
          <MapKpi
            label="Próxima elección"
            panelKey="elecciones-kpi-proxima"
            loading={loading}
            displayValue={next ? jornadaName(next) : '—'}
            footer={
              next
                ? `${formatEleccionDate(next.fecha)} · ${next.fechaConfirmada ? 'fecha confirmada' : 'fecha sin confirmar'}`
                : 'Sin elecciones pendientes'
            }
            sources={SOURCE}
            wrapText
          />
          <MapKpi
            label="Provincias con fecha confirmada"
            panelKey="elecciones-kpi-confirmadas"
            loading={loading}
            displayValue={calendario ? `${confirmed} de ${withElection}` : '—'}
            footer={`Distritos con elección provincial en ${anio}`}
            sources={SOURCE}
            wrapText
          />
        </div>

        <div className="grid min-w-0 gap-2 lg:grid-cols-2 [&>*]:min-w-0">
          <DashboardPanel
            title="Estado de las elecciones provinciales"
            panelKey="elecciones-mapa-calendario"
            description="Un clic en una provincia abre su detalle"
            loading={loading}
            error={error}
            empty={!loading && !error && jornadas.length === 0}
            sources={SOURCE}
            updatedAt={calendario?.actualizado}
            contentClassName="flex min-w-0 flex-col p-0"
          >
            <div className="min-h-0 flex-1">
              {mapVisible ? (
                <ChoroplethMap
                  level="provincias"
                  values={map.values}
                  fillColors={map.fills}
                  unitValueText={unitValueText}
                  tooltipExtra={tooltipExtra}
                  onSelect={openProvince}
                  height={mobile ? 420 : 520}
                />
              ) : null}
            </div>
            <MapLegend
              className="border-border border-t"
              items={STATUS_ORDER.map((status) => ({
                color: statusColors[status],
                label:
                  status === 'sin-eleccion'
                    ? `${CALENDAR_STATUS_LABELS[status]} en ${anio}`
                    : CALENDAR_STATUS_LABELS[status],
              }))}
            />
          </DashboardPanel>

          <DashboardPanel
            title="Hitos electorales"
            panelKey="elecciones-hitos"
            description="Cronograma nacional y provincial"
            tabs={HITO_TABS}
            activeTab={hitoScope}
            onTabChange={setHitoScope}
            loading={loading}
            error={error}
            empty={!loading && !error && (calendario?.hitos.length ?? 0) === 0}
            emptyMessage="Sin hitos publicados"
            sources={SOURCE}
            updatedAt={calendario?.actualizado}
            contentClassName="flex min-w-0 flex-col gap-2"
          >
            {calendario?.nota ? (
              <p className="bg-muted/50 text-muted-foreground flex items-start gap-1.5 rounded-sm p-2 text-[11px] leading-snug">
                <Info aria-hidden className="mt-px size-3.5 shrink-0" />
                <span>{calendario.nota}</span>
              </p>
            ) : null}
            <div className="max-h-[30rem] min-h-0 flex-1 overflow-y-auto pr-1">
              {hitos.length > 0 ? (
                <HitosList
                  hitos={hitos}
                  scopeOf={(hito) => {
                    const jornada = jornadasById.get(hito.eleccionId)
                    if (!jornada) return null
                    const label =
                      jornada.tipo === 'general'
                        ? distritoLabel(jornada.provincia)
                        : jornadaName(jornada)
                    return jornada.provincia ? (
                      <ProvinciaLink id={jornada.provincia.id}>{label}</ProvinciaLink>
                    ) : (
                      label
                    )
                  }}
                />
              ) : (
                <MapLegendNote>Sin hitos para este filtro.</MapLegendNote>
              )}
            </div>
          </DashboardPanel>
        </div>

        <DashboardPanel
          title={`Calendario de votación ${anio}`}
          panelKey="elecciones-calendario"
          description="Cada fecha enlaza a su propia fuente"
          loading={loading}
          error={error}
          empty={!loading && !error && jornadas.length === 0}
          sources={SOURCE}
          updatedAt={calendario?.actualizado}
          contentClassName="min-w-0"
          actions={
            jornadas.length > 0 ? (
              <CsvButton
                filename={`calendario-electoral-${anio}.csv`}
                rows={() =>
                  tableJornadas.map((j) => ({
                    eleccion: j.eleccionId,
                    fecha: j.fecha,
                    distrito: j.provincia?.nombre ?? 'Nación',
                    tipo: j.tipo,
                    cargos: j.cargos.join(' | '),
                    estado: j.estado,
                    fechaConfirmada: j.fechaConfirmada ? 'si' : 'no',
                    nota: j.nota,
                    fuente: j.fuente.nombre,
                    fuenteUrl: j.fuente.url,
                  }))
                }
              />
            ) : null
          }
        >
          {mobile ? (
            <ul className="divide-border/60 divide-y">
              {tableJornadas.map((jornada) => (
                <li key={jornada.eleccionId} className="space-y-1 py-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <JornadaDistrict
                      jornada={jornada}
                      eleccion={eleccionesById.get(jornada.eleccionId)}
                    />
                    <JornadaStatus jornada={jornada} />
                  </div>
                  <p className="font-mono text-[11px]">
                    <JornadaDate jornada={jornada} /> · {tipoLabel(jornada.tipo)}
                  </p>
                  <JornadaCargos jornada={jornada} />
                  <FuenteLink fuente={jornada.fuente} />
                </li>
              ))}
            </ul>
          ) : (
            <DashboardTable
              data={tableJornadas}
              columns={columns}
              className="[&_td]:align-top"
            />
          )}
          {calendario?.sinEleccionProvincial.map((item) => (
            <div
              key={item.provincia.id}
              className="border-border mt-2 border-t px-2 pt-2 text-[11px]"
            >
              <ProvinciaLink id={item.provincia.id} className="font-medium">
                {distritoLabel(item.provincia)}
              </ProvinciaLink>
              <span className="text-muted-foreground"> · {item.motivo} </span>
              <FuenteLink fuente={item.fuente} />
            </div>
          ))}
        </DashboardPanel>

        {calendario ? <PasoPanel calendario={calendario} /> : null}
      </div>
    </DashboardSection>
  )
}
