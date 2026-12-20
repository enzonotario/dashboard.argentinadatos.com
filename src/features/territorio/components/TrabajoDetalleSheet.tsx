import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  formatTrabajoCount,
  formatTrabajoPercent,
  indicadorRows,
  kpiBaseFooter,
  unitIndicadorValue,
  type CensoTrabajoUnidadVista,
} from '@/features/territorio/lib/censo-trabajo'
import type { CensoTrabajoNivel } from '@/types/censo-trabajo'

interface TrabajoDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  nivel: CensoTrabajoNivel
  unit: CensoTrabajoUnidadVista | null
  indicadorId: string
  indicadorName: string
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </li>
  )
}

export function TrabajoDetalleSheet({
  open,
  onOpenChange,
  nivel,
  unit,
  indicadorId,
  indicadorName,
}: TrabajoDetalleSheetProps) {
  const title =
    nivel === 'departamentos' && unit?.provinciaNombre
      ? `${unit.nombre}, ${unit.provinciaNombre}`
      : (unit?.nombre ?? 'Unidad')
  const indicador = unit ? unitIndicadorValue(unit, indicadorId) : null
  const rows = indicadorRows(unit)
  const sinDato =
    unit != null &&
    unit.actividad.base == null &&
    unit.prevision.base == null &&
    unit.salud.base == null

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        unit
          ? sinDato
            ? 'Sin dato · Censo 2022'
            : `${formatTrabajoCount(unit.actividad.base)} hab. de 14 años y más · Censo 2022`
          : undefined
      }
    >
      <MapDetailKpiGrid>
        <MapDetailKpi
          label={indicadorName || 'Indicador'}
          value={formatTrabajoPercent(indicador)}
        />
        <MapDetailKpi
          label="Población 14+"
          value={unit ? formatTrabajoCount(unit.actividad.base) : '—'}
        />
      </MapDetailKpiGrid>

      {sinDato ? (
        <p className="text-muted-foreground text-xs">
          INDEC no desagrega actividad, previsión ni cobertura de salud para esta unidad.
        </p>
      ) : null}

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Todos los indicadores
        </div>
        {rows.length > 0 ? (
          <ul className="space-y-1">
            {rows.map((row) => (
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
                </span>
                <span className="tabular-nums">
                  {formatTrabajoPercent(row.porcentaje)} ·{' '}
                  {formatTrabajoCount(row.conteo)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-xs">
            Sin indicadores para esta unidad.
          </p>
        )}
      </div>

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Conteos
        </div>
        <ul className="space-y-1">
          <FieldRow
            label="Base 14 años y más"
            value={unit ? formatTrabajoCount(unit.actividad.base) : '—'}
          />
          <FieldRow
            label="Ocupados"
            value={unit ? formatTrabajoCount(unit.actividad.ocupados) : '—'}
          />
          <FieldRow
            label="Desocupados"
            value={unit ? formatTrabajoCount(unit.actividad.desocupados) : '—'}
          />
          <FieldRow
            label="Inactivos"
            value={unit ? formatTrabajoCount(unit.actividad.inactivos) : '—'}
          />
          <FieldRow
            label="Base previsión (todas las edades)"
            value={unit ? formatTrabajoCount(unit.prevision.base) : '—'}
          />
          <FieldRow
            label="Perciben jubilación o pensión"
            value={unit ? formatTrabajoCount(unit.prevision.perciben) : '—'}
          />
          <FieldRow
            label="No perciben"
            value={unit ? formatTrabajoCount(unit.prevision.noPerciben) : '—'}
          />
          <FieldRow
            label="Base salud (todas las edades)"
            value={unit ? formatTrabajoCount(unit.salud.base) : '—'}
          />
          <FieldRow
            label="Obra social o prepaga"
            value={unit ? formatTrabajoCount(unit.salud.obraSocialPrepaga) : '—'}
          />
          <FieldRow
            label="Programas estatales"
            value={unit ? formatTrabajoCount(unit.salud.programasEstatales) : '—'}
          />
          <FieldRow
            label="Sin cobertura"
            value={unit ? formatTrabajoCount(unit.salud.sinCobertura) : '—'}
          />
        </ul>
        <p className="text-muted-foreground mt-2 font-mono text-[10px]">
          Actividad: {kpiBaseFooter('desocupacion')}. Previsión y salud:{' '}
          {kpiBaseFooter('prevision')}.
        </p>
      </div>
    </MapUnitDetailSheet>
  )
}
