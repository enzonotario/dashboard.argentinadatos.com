import { useMemo, useState } from 'react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import {
  MapLegendNote,
  MapSegmentedToggle,
  MapSelect,
  rankAmong,
  useMapSelection,
} from '@/components/map-explorer'
import { EnergiaDemandaDetalleSheet } from '@/features/economia/components/EnergiaDemandaDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import {
  ENERGIA_FOOTNOTE,
  ENERGIA_MAP_METRIC_LABEL,
  ENERGIA_MAP_METRICS,
  ENERGIA_NOTE_GBA,
  ENERGIA_NOTE_PBA,
  ENERGIA_NOTE_TDF,
  energiaMapTooltipLines,
  energiaMapUnits,
  energiaMapValues,
  formatEnergiaMapValue,
  latestFecha,
  uniqueFechas,
  type EnergiaMapMetric,
  type EnergiaMapScope,
} from '@/features/economia/lib/energia'
import { useCensoPoblacion } from '@/hooks/territorio/useCensoPoblacion'
import { formatDate } from '@/lib/format'
import { ENERGIA_SOURCES } from '@/services/energia'
import type { EnergiaDemandaRow } from '@/types/energia'

const SOURCE_DEMANDA = [ENERGIA_SOURCES.demanda]

interface EnergiaDemandaMapaProps {
  rows: readonly EnergiaDemandaRow[]
  loading: boolean
  error: boolean
}

export function EnergiaDemandaMapa({ rows, loading, error }: EnergiaDemandaMapaProps) {
  const censoQuery = useCensoPoblacion()
  const fechas = useMemo(() => uniqueFechas(rows), [rows])
  const latest = useMemo(() => latestFecha(rows), [rows])
  const [metric, setMetric] = useState<EnergiaMapMetric>('energia')
  const [scope, setScope] = useState<EnergiaMapScope>('provincias')
  const [fechaOverride, setFechaOverride] = useState<string | null>(null)
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection()

  const fecha = fechaOverride && fechas.includes(fechaOverride) ? fechaOverride : latest
  const fechaIndex = fecha ? fechas.indexOf(fecha) : -1

  const poblacionByGeo = useMemo(() => {
    const map: Record<string, number | null> = {}
    for (const provincia of censoQuery.data?.provincias ?? []) {
      map[provincia.id] = provincia.poblacion
    }
    return map
  }, [censoQuery.data])

  const perCapitaReady = !censoQuery.isLoading && Object.keys(poblacionByGeo).length > 0

  const units = useMemo(
    () =>
      energiaMapUnits({
        rows,
        fechas,
        fecha,
        scope,
        metric,
        poblacionByGeo,
      }),
    [fecha, fechas, metric, poblacionByGeo, rows, scope],
  )
  const values = useMemo(() => energiaMapValues(units), [units])
  const unitsByGeo = useMemo(() => {
    const map = new Map(units.map((unit) => [unit.geoId, unit]))
    return map
  }, [units])

  const mapLoading = loading || (metric === 'perCapita' && censoQuery.isLoading)
  const empty =
    !mapLoading && !error && (fechas.length === 0 || units.every((u) => u.value == null))
  const diverging = metric === 'var7d'

  return (
    <DashboardPanel
      title={`Demanda eléctrica por provincia · ${formatDate(fecha ?? '')}`}
      description={
        scope === 'regiones'
          ? `${ENERGIA_MAP_METRIC_LABEL[metric]} de la región CAMMESA de cada provincia`
          : `${ENERGIA_MAP_METRIC_LABEL[metric]} en cada provincia`
      }
      panelKey="energia-mapa-demanda"
      loading={mapLoading}
      error={error ? 'No se pudo cargar el mapa de demanda' : null}
      empty={empty}
      sources={SOURCE_DEMANDA}
      updatedAt={fecha ?? undefined}
      updatedAtDates={fechas}
    >
      <div className="mb-2 flex flex-wrap items-end gap-2">
        <label className="text-muted-foreground flex min-w-0 flex-col gap-1 font-mono text-[10px] uppercase">
          Indicador
          <MapSelect
            value={metric}
            onChange={(event) => setMetric(event.target.value as EnergiaMapMetric)}
            aria-label="Indicador del mapa"
            className="max-w-[18rem]"
          >
            {ENERGIA_MAP_METRICS.map((id) => (
              <option
                key={id}
                value={id}
                disabled={id === 'perCapita' && !perCapitaReady}
              >
                {ENERGIA_MAP_METRIC_LABEL[id]}
              </option>
            ))}
          </MapSelect>
        </label>
        <div className="flex min-w-0 items-end gap-1">
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="font-mono text-[10px]"
            disabled={fechaIndex <= 0}
            aria-label="Día anterior"
            onClick={() => {
              const previous = fechas[fechaIndex - 1]
              if (previous) setFechaOverride(previous)
            }}
          >
            ‹
          </Button>
          <label className="text-muted-foreground flex min-w-0 flex-col gap-1 font-mono text-[10px] uppercase">
            Día
            <MapSelect
              value={fecha ?? ''}
              onChange={(event) => setFechaOverride(event.target.value)}
              aria-label="Día completo"
              className="w-[9.5rem]"
              disabled={fechas.length === 0}
            >
              {[...fechas].reverse().map((day) => (
                <option key={day} value={day}>
                  {formatDate(day)}
                </option>
              ))}
            </MapSelect>
          </label>
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="font-mono text-[10px]"
            disabled={fechaIndex < 0 || fechaIndex >= fechas.length - 1}
            aria-label="Día siguiente"
            onClick={() => {
              const next = fechas[fechaIndex + 1]
              if (next) setFechaOverride(next)
            }}
          >
            ›
          </Button>
        </div>
        <MapSegmentedToggle
          label="Colorear por"
          value={scope}
          options={[
            { id: 'provincias', label: 'Provincias' },
            { id: 'regiones', label: 'Regiones CAMMESA' },
          ]}
          onChange={setScope}
          className="md:min-w-0 md:flex-none"
        />
      </div>
      <ChoroplethMap
        level="provincias"
        values={values}
        valueFormatter={(value) => formatEnergiaMapValue(metric, value)}
        scale={diverging ? 'linear' : 'quantile'}
        legend={diverging ? 'continuous' : 'piecewise'}
        palette={diverging ? 'deficitSurplus' : 'blues'}
        centerZero={diverging}
        legendEnds={diverging ? ['Sobre el promedio', 'Bajo el promedio'] : undefined}
        height={520}
        selectedId={selectedId}
        onSelect={select}
        tooltipExtra={(ctx) => energiaMapTooltipLines(unitsByGeo.get(ctx.id))}
      />
      <EnergiaDemandaDetalleSheet
        open={detailOpen}
        onOpenChange={onOpenChange}
        unit={selectedId ? (unitsByGeo.get(selectedId) ?? null) : null}
        metric={metric}
        fecha={fecha}
        rank={rankAmong(
          units
            .flatMap((unit) =>
              unit.value == null ? [] : [{ id: unit.geoId, value: unit.value }],
            )
            .sort((a, b) => b.value - a.value),
          selectedId,
        )}
        rows={rows}
      />
      <MapLegendNote>
        {ENERGIA_FOOTNOTE} Solo días completos. {ENERGIA_NOTE_PBA}. {ENERGIA_NOTE_GBA}.
        Tierra del Fuego: {ENERGIA_NOTE_TDF}.
        {metric === 'perCapita'
          ? ' Energía por habitante con población del Censo 2022.'
          : ''}
        {metric === 'var7d'
          ? ' Variación de la energía diaria respecto del promedio de los 7 días completos previos.'
          : ''}
      </MapLegendNote>
    </DashboardPanel>
  )
}
