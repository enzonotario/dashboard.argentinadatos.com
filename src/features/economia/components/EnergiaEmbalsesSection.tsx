import { useMemo, useState } from 'react'
import { Drop } from '@phosphor-icons/react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote, MapSelect } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EnergiaEmbalseGauge } from '@/features/economia/components/EnergiaEmbalseGauge'
import {
  ENERGIA_EMBALSES_NOTE,
  embalseEstadoLabel,
  embalseEstadoOf,
  embalseHasLevels,
  embalseSelectorOptions,
  embalseSerieForId,
  embalseSeriePoints,
  embalsesBelowMinNormal,
  embalsesInNormalRange,
  embalsesWithEstado,
  formatCaudal,
  formatCaudalAxis,
  formatCaudalBand,
  formatMsnm,
  formatPosicionNormal,
  groupEmbalsesByRiver,
  latestEmbalseFecha,
  latestEmbalseHora,
  programadoDay,
  programadoFechas,
  turbinadoByRiver,
  uniqueEmbalseSerieFechas,
} from '@/features/economia/lib/energia'
import {
  useEnergiaEmbalses,
  useEnergiaEmbalsesCaudalesProgramados,
  useEnergiaEmbalsesMeta,
  useEnergiaEmbalsesSerie,
} from '@/hooks/economia/use-energia'
import { formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ENERGIA_SOURCES } from '@/services/energia'

const SOURCE_EMBALSES = [ENERGIA_SOURCES.embalses]
const SOURCE_SERIE = [ENERGIA_SOURCES.embalsesSerie]
const SOURCE_PROGRAMADOS = [ENERGIA_SOURCES.embalsesCaudalesProgramados]

type SerieMetric = 'nivelActual' | 'posicionNormal'

function formatCaudalCell(value: number | null | undefined): string {
  return value == null ? '—' : formatNumber(value, { maximumFractionDigits: 2 })
}

export function EnergiaEmbalsesSection() {
  const snapshotQuery = useEnergiaEmbalses()
  const serieQuery = useEnergiaEmbalsesSerie()
  const programadosQuery = useEnergiaEmbalsesCaudalesProgramados()
  const metaQuery = useEnergiaEmbalsesMeta()

  const snapshots = useMemo(() => snapshotQuery.data ?? [], [snapshotQuery.data])
  const serieRows = useMemo(() => serieQuery.data ?? [], [serieQuery.data])
  const programados = programadosQuery.data
  const meta = metaQuery.data

  const groups = useMemo(() => groupEmbalsesByRiver(snapshots), [snapshots])
  const latestFecha = latestEmbalseFecha(snapshots) ?? meta?.actualizado ?? null
  const latestHora = latestEmbalseHora(snapshots) ?? meta?.hora ?? null
  const inNormal = embalsesInNormalRange(snapshots)
  const withEstado = embalsesWithEstado(snapshots)
  const belowMin = embalsesBelowMinNormal(snapshots)
  const turbinadoLimay = turbinadoByRiver(snapshots, 'Limay')
  const turbinadoNeuquen = turbinadoByRiver(snapshots, 'Neuquén')

  const selectorOptions = useMemo(
    () => embalseSelectorOptions(snapshots, serieRows),
    [serieRows, snapshots],
  )
  const [serieId, setSerieId] = useState('el-chocon')
  const [serieMetric, setSerieMetric] = useState<SerieMetric>('nivelActual')
  const selectedSerieId =
    selectorOptions.find((option) => option.id === serieId)?.id ??
    selectorOptions[0]?.id ??
    serieId
  const selectedSerie = useMemo(
    () => embalseSerieForId(serieRows, selectedSerieId),
    [selectedSerieId, serieRows],
  )
  const selectedSnapshot = snapshots.find((row) => row.id === selectedSerieId)
  const seriePoints = useMemo(
    () => embalseSeriePoints(selectedSerie, serieMetric),
    [selectedSerie, serieMetric],
  )
  const serieFechas = useMemo(() => uniqueEmbalseSerieFechas(serieRows), [serieRows])
  const serieShort = serieFechas.length > 0 && serieFechas.length < 14
  const selectedName =
    selectedSnapshot?.nombre ??
    selectorOptions.find((option) => option.id === selectedSerieId)?.nombre ??
    selectedSerieId

  const programadoRows = useMemo(
    () => programados?.embalses ?? [],
    [programados?.embalses],
  )
  const programadoDays = useMemo(() => programadoFechas(programadoRows), [programadoRows])

  const snapshotLoading = snapshotQuery.isLoading
  const snapshotError = snapshotQuery.isError
  const serieLoading = serieQuery.isLoading
  const serieError = serieQuery.isError
  const programadosLoading = programadosQuery.isLoading
  const programadosError = programadosQuery.isError

  const stamp = latestFecha
    ? `${formatDate(latestFecha)}${latestHora ? ` ${latestHora}` : ''}`
    : null

  return (
    <DashboardSection
      title="Embalses del Comahue"
      description="Niveles y caudales de los embalses de los ríos Limay y Neuquén. Contexto hídrico de la generación hidráulica."
      icon={Drop}
      tone="territory"
    >
      <div className="flex min-w-0 flex-col gap-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <MapKpi
            label="En rango normal"
            loading={snapshotLoading}
            displayValue={
              snapshotError
                ? 'Error al cargar'
                : `${inNormal.length} de ${withEstado.length || snapshots.length || '—'}`
            }
            footer={
              withEstado.length > 0
                ? 'Embalses con banda normal informada'
                : 'Sin estado de banda en este corte'
            }
            sources={SOURCE_EMBALSES}
            panelKey="energia-kpi-embalses-rango"
          />
          <MapKpi
            label="Debajo del mínimo normal"
            loading={snapshotLoading}
            displayValue={
              snapshotError ? (
                'Error al cargar'
              ) : belowMin.length === 0 ? (
                'Ninguno'
              ) : (
                <span className="text-negative">
                  {belowMin.map((row) => row.nombre).join(', ')}
                </span>
              )
            }
            footer={
              belowMin.length > 0
                ? 'Nivel actual por debajo de la cota mínima normal'
                : 'Ningún embalse está debajo del mínimo normal'
            }
            className={belowMin.length > 0 ? 'border-negative/50' : undefined}
            sources={SOURCE_EMBALSES}
            panelKey="energia-kpi-embalses-minimo"
          />
          <MapKpi
            label="Turbinado Limay vs Neuquén"
            loading={snapshotLoading}
            displayValue={
              snapshotError
                ? 'Error al cargar'
                : `${formatCaudal(turbinadoLimay)} · ${formatCaudal(turbinadoNeuquen)}`
            }
            footer="Suma del caudal turbinado informado en cada río"
            sources={SOURCE_EMBALSES}
            panelKey="energia-kpi-embalses-turbinado"
          />
        </div>

        <DashboardPanel
          title="Nivel de embalses"
          description={
            stamp
              ? `Cotas en msnm y posición en la banda. Corte ${stamp}`
              : 'Cotas en msnm y posición en la banda'
          }
          panelKey="energia-embalses-niveles"
          loading={snapshotLoading}
          error={snapshotError ? 'No se pudieron cargar los niveles de embalses' : null}
          empty={!snapshotLoading && !snapshotError && snapshots.length === 0}
          sources={SOURCE_EMBALSES}
          updatedAt={latestFecha ?? undefined}
        >
          <div className="flex min-w-0 flex-col gap-3">
            {groups.map((group) => (
              <div key={group.rio} className="flex min-w-0 flex-col gap-2">
                <p className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                  Río {group.rio}
                </p>
                <ul className="flex min-w-0 flex-col gap-2.5">
                  {group.rows.map((row) => {
                    const hasLevels = embalseHasLevels(row)
                    const estado = embalseEstadoOf(row)
                    return (
                      <li
                        key={row.id}
                        className={cn(
                          'min-w-0 rounded-sm px-1 py-1',
                          estado === 'debajo-minimo-normal' && 'bg-negative/10',
                          estado === 'sobre-maximo-normal' && 'bg-chart-3/10',
                        )}
                      >
                        <div className="mb-1 flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <span className="truncate text-[12px]">{row.nombre}</span>
                          {hasLevels ? (
                            <span className="font-mono text-[11px] tabular-nums">
                              {formatMsnm(row.nivelActual)}
                              <span className="text-muted-foreground">
                                {' '}
                                · {formatPosicionNormal(row.posicionNormal)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground font-mono text-[10px]">
                              Sin cotas de nivel · erogado{' '}
                              {formatCaudal(row.caudalErogado)}
                            </span>
                          )}
                        </div>
                        {hasLevels ? <EnergiaEmbalseGauge row={row} /> : null}
                        <p className="text-muted-foreground mt-0.5 font-mono text-[10px]">
                          {hasLevels ? embalseEstadoLabel(estado) : 'Solo caudales'}
                          {row.posicionBase === 'extraordinario'
                            ? ' · posición sobre cotas extraordinarias'
                            : ''}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
          <MapLegendNote>
            La barra cubre mínimo extraordinario, mínimo normal, máximo normal, máximo y
            coronamiento. El marcador es el nivel actual. Azul: rango normal. Rojo: debajo
            del mínimo normal. Ámbar: sobre el máximo normal.
          </MapLegendNote>
        </DashboardPanel>

        <DashboardPanel
          title="Caudales"
          description="Entrante, turbinado, vertido, erogado y derivado, en m³/s"
          panelKey="energia-embalses-caudales"
          loading={snapshotLoading}
          error={snapshotError ? 'No se pudieron cargar los caudales' : null}
          empty={!snapshotLoading && !snapshotError && snapshots.length === 0}
          sources={SOURCE_EMBALSES}
          updatedAt={latestFecha ?? undefined}
        >
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left">
              <thead>
                <tr>
                  <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                    Embalse
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Entrante
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Turbinado
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Vertido
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Erogado
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Derivado
                  </th>
                </tr>
              </thead>
              <tbody>
                {groups.flatMap((group) => [
                  <tr key={`${group.rio}-head`} className="border-border/60 border-t">
                    <th
                      colSpan={6}
                      className="text-muted-foreground px-1.5 py-1 text-left font-mono text-[10px] font-normal uppercase"
                    >
                      Río {group.rio}
                    </th>
                  </tr>,
                  ...group.rows.map((row) => (
                    <tr key={row.id} className="border-border/60 border-t">
                      <th className="max-w-[12rem] truncate px-1.5 py-1 text-left text-[11px] font-normal">
                        {row.nombre}
                      </th>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatCaudalCell(row.caudalEntrante)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatCaudalCell(row.caudalTurbinado)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatCaudalCell(row.caudalVertido)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatCaudalCell(row.caudalErogado)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {row.caudalDerivado == null
                          ? '—'
                          : `${formatCaudalCell(row.caudalDerivado)}${
                              row.destino ? ` → ${row.destino}` : ''
                            }`}
                      </td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
          <MapLegendNote>
            Los caudales están en m³/s. El derivado indica el destino cuando la AIC lo
            informa.
          </MapLegendNote>
        </DashboardPanel>

        <DashboardPanel
          title="Caudales programados"
          description={
            programados?.fechaPublicacion
              ? `Banda máxima y mínima por día. Publicado ${formatDate(programados.fechaPublicacion)}`
              : 'Banda máxima y mínima de erogación programada, en m³/s'
          }
          panelKey="energia-embalses-programados"
          loading={programadosLoading}
          error={
            programadosError ? 'No se pudieron cargar los caudales programados' : null
          }
          empty={!programadosLoading && !programadosError && programadoRows.length === 0}
          sources={SOURCE_PROGRAMADOS}
          updatedAt={programados?.fechaPublicacion}
        >
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-left">
              <thead>
                <tr>
                  <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                    Embalse
                  </th>
                  <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                    Erogado actual
                  </th>
                  {programadoDays.map((fecha) => (
                    <th
                      key={fecha}
                      className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase"
                    >
                      {formatDate(fecha, 'dd/MM')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {programadoRows.map((row) => (
                  <tr key={row.id} className="border-border/60 border-t">
                    <th className="max-w-[12rem] truncate px-1.5 py-1 text-left text-[11px] font-normal">
                      {row.nombre}
                    </th>
                    <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                      {row.erogadoActual
                        ? `${formatCaudalCell(row.erogadoActual.valor)}`
                        : '—'}
                      {row.erogadoActual?.fecha ? (
                        <span className="text-muted-foreground block text-[9px]">
                          {formatDate(row.erogadoActual.fecha, 'dd/MM')}
                        </span>
                      ) : null}
                    </td>
                    {programadoDays.map((fecha) => {
                      const day = programadoDay(row, fecha)
                      return (
                        <td
                          key={fecha}
                          className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums"
                        >
                          {day ? formatCaudalBand(day.minimo, day.maximo) : '—'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <MapLegendNote>
            El erogado actual es el último informado, no un día programado. Cada fecha
            muestra el mínimo y el máximo diarios en m³/s. Incluye la fila combinada El
            Chañar + Arroyito.
          </MapLegendNote>
        </DashboardPanel>

        <DashboardPanel
          title={`Serie de nivel · ${selectedName}`}
          description={
            serieMetric === 'nivelActual'
              ? 'Nivel actual diario, en msnm'
              : 'Posición en la banda normal, en %'
          }
          panelKey="energia-embalses-serie"
          loading={serieLoading}
          error={serieError ? 'No se pudo cargar la serie de embalses' : null}
          empty={!serieLoading && !serieError && seriePoints.length === 0}
          emptyMessage={
            selectedSnapshot && !embalseHasLevels(selectedSnapshot)
              ? 'Este embalse no informa nivel'
              : 'Sin datos'
          }
          sources={SOURCE_SERIE}
          updatedAt={serieFechas.at(-1)}
          updatedAtDates={serieFechas}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
                Embalse
                <MapSelect
                  value={selectedSerieId}
                  onChange={(event) => setSerieId(event.target.value)}
                  aria-label="Embalse"
                  className="max-w-[14rem]"
                  disabled={selectorOptions.length === 0}
                >
                  {selectorOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.nombre}
                    </option>
                  ))}
                </MapSelect>
              </label>
              <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
                Serie
                <MapSelect
                  value={serieMetric}
                  onChange={(event) => setSerieMetric(event.target.value as SerieMetric)}
                  aria-label="Serie"
                >
                  <option value="nivelActual">Nivel</option>
                  <option value="posicionNormal">Posición</option>
                </MapSelect>
              </label>
            </div>
          }
        >
          <TimeSeriesChart
            series={[
              {
                id: serieMetric,
                name: serieMetric === 'nivelActual' ? 'Nivel actual' : 'Posición normal',
                data: seriePoints,
                showSymbol: seriePoints.length <= 2,
                symbolSize: 8,
              },
            ]}
            height={240}
            formatValue={
              serieMetric === 'nivelActual' ? formatMsnm : formatPosicionNormal
            }
            yAxisFormatter={
              serieMetric === 'nivelActual'
                ? (value) => formatNumber(value, { maximumFractionDigits: 1 })
                : formatCaudalAxis
            }
            yAxisName={serieMetric === 'nivelActual' ? 'msnm' : '%'}
            dateGranularity="day"
            showLegend={false}
          />
          <MapLegendNote>
            {serieShort
              ? `La historia todavía es corta (${serieFechas.length} ${
                  serieFechas.length === 1 ? 'día' : 'días'
                }). ${ENERGIA_EMBALSES_NOTE}.`
              : `${ENERGIA_EMBALSES_NOTE}.`}
          </MapLegendNote>
        </DashboardPanel>
      </div>
    </DashboardSection>
  )
}
