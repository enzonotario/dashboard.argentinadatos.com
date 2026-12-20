import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { EphSerieChart } from '@/features/territorio/components/EphSerieChart'
import {
  EPH_INDICADOR_OPTIONS,
  formatEphPercent,
  formatPeriodo,
  indicadorOption,
  pobrezaCampoValue,
  seriePobrezaDe,
  serieTrabajoDe,
  trabajoCampoValue,
  type EphAglomeradoVista,
  type EphIndicadorId,
} from '@/features/territorio/lib/eph-mapa'
import type { EphPobrezaSeriePunto, EphTrabajoSeriePunto } from '@/types/eph'

interface PobrezaDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unit: EphAglomeradoVista | null
  indicadorId: EphIndicadorId
  indicadorName: string
  indicadorValue: number | null
  periodoPobreza: string | null
  periodoTrabajo: string | null
  pobrezaPoint: EphPobrezaSeriePunto | null
  trabajoPoint: EphTrabajoSeriePunto | null
  pobrezaSeries: readonly EphPobrezaSeriePunto[]
  trabajoSeries: readonly EphTrabajoSeriePunto[]
}

export function PobrezaDetalleSheet({
  open,
  onOpenChange,
  unit,
  indicadorId,
  indicadorName,
  indicadorValue,
  periodoPobreza,
  periodoTrabajo,
  pobrezaPoint,
  trabajoPoint,
  pobrezaSeries,
  trabajoSeries,
}: PobrezaDetalleSheetProps) {
  const indicador = indicadorOption(indicadorId)
  const title = unit?.nombre ?? 'Aglomerado'
  const description = unit
    ? [
        unit.provinciaNombre || null,
        indicador.familia === 'pobreza'
          ? formatPeriodo(periodoPobreza)
          : formatPeriodo(periodoTrabajo),
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined

  const chartPoints =
    unit == null
      ? []
      : indicador.familia === 'pobreza'
        ? seriePobrezaDe(pobrezaSeries, unit.id, 'pobrezaPersonas')
        : serieTrabajoDe(trabajoSeries, unit.id, 'desocupacion')
  const chartTitle =
    indicador.familia === 'pobreza'
      ? 'Pobreza (personas)'
      : 'Desocupación'

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
    >
      <MapDetailKpiGrid>
        <MapDetailKpi
          label={indicadorName || 'Indicador'}
          value={formatEphPercent(indicadorValue)}
        />
        <MapDetailKpi
          label="Departamentos"
          value={unit ? String(unit.departamentos.length) : '—'}
        />
      </MapDetailKpiGrid>

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Todos los indicadores
        </div>
        <ul className="space-y-1">
          {EPH_INDICADOR_OPTIONS.map((row) => {
            const value =
              row.familia === 'pobreza'
                ? pobrezaCampoValue(pobrezaPoint, row.campo)
                : trabajoCampoValue(trabajoPoint, row.campo)
            const periodo =
              row.familia === 'pobreza' ? periodoPobreza : periodoTrabajo
            return (
              <li
                key={row.id}
                className="flex items-baseline justify-between gap-2 font-mono text-[10px]"
              >
                <span
                  className={
                    row.id === indicadorId ? 'text-foreground' : 'text-muted-foreground'
                  }
                >
                  {row.nombre}
                  <span className="text-muted-foreground ml-1">
                    {formatPeriodo(periodo)}
                  </span>
                </span>
                <span className="tabular-nums">{formatEphPercent(value)}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <EphSerieChart title={chartTitle} points={chartPoints} />
    </MapUnitDetailSheet>
  )
}
