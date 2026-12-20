import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { DemografiaEdadChart } from '@/features/territorio/components/DemografiaEdadChart'
import {
  ageRows,
  crecimientoPercent,
  formatCrecimientoPercent,
  formatDemografiaValue,
  formatDensidad,
  formatMasculinidad,
  formatPoblacionCount,
  formatSuperficie,
  indiceMasculinidad,
  unitIndicadorValue,
  type CensoPoblacionUnidadVista,
} from '@/features/territorio/lib/censo-poblacion'
import type { CensoPoblacionNivel } from '@/types/censo-poblacion'

interface DemografiaDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  nivel: CensoPoblacionNivel
  unit: CensoPoblacionUnidadVista | null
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

export function DemografiaDetalleSheet({
  open,
  onOpenChange,
  nivel,
  unit,
  indicadorId,
  indicadorName,
}: DemografiaDetalleSheetProps) {
  const title =
    nivel === 'departamentos' && unit?.provinciaNombre
      ? `${unit.nombre}, ${unit.provinciaNombre}`
      : (unit?.nombre ?? 'Unidad')
  const indicador = unit ? unitIndicadorValue(unit, indicadorId) : null
  const crecimiento = unit ? crecimientoPercent(unit.poblacion, unit.poblacion2010) : null
  const masculinidad = unit ? indiceMasculinidad(unit.varones, unit.mujeres) : null
  const edades = ageRows(unit)
  const maxPob = Math.max(unit?.poblacion ?? 0, unit?.poblacion2010 ?? 0)

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        unit
          ? `${formatPoblacionCount(unit.poblacion)} habitantes · Censo 2022`
          : undefined
      }
    >
      <MapDetailKpiGrid>
        <MapDetailKpi
          label={indicadorName || 'Indicador'}
          value={formatDemografiaValue(indicadorId, indicador)}
        />
        <MapDetailKpi
          label="Población 2022"
          value={unit ? formatPoblacionCount(unit.poblacion) : '—'}
        />
      </MapDetailKpiGrid>

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Población 2010 y 2022
        </div>
        {unit?.poblacion2010 == null ? (
          <p className="text-muted-foreground text-xs">
            Sin dato comparable de 2010: el departamento cambió de límites.
          </p>
        ) : (
          <ul className="space-y-2">
            {(
              [
                ['2010', unit.poblacion2010],
                ['2022', unit.poblacion],
              ] as const
            ).map(([anio, value]) => {
              const width =
                maxPob > 0 && value != null ? Math.max(2, (value / maxPob) * 100) : 0
              return (
                <li key={anio} className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
                    <span className="text-muted-foreground">{anio}</span>
                    <span className="tabular-nums">{formatPoblacionCount(value)}</span>
                  </div>
                  <div className="bg-muted h-2 overflow-hidden rounded-sm">
                    <div
                      className="bg-chart-2 h-full rounded-sm"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <p className="text-muted-foreground mt-2 font-mono text-[10px]">
          Crecimiento {formatCrecimientoPercent(crecimiento)}
        </p>
      </div>

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Estructura por edad
        </div>
        <DemografiaEdadChart rows={edades} />
        <p className="text-muted-foreground mt-2 font-mono text-[10px]">
          Porcentajes sobre la suma de los tres grupos. El Censo excluye a las personas en
          situación de calle de esta desagregación.
        </p>
      </div>

      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Todos los indicadores
        </div>
        <ul className="space-y-1">
          <FieldRow
            label="Población 2022"
            value={unit ? formatPoblacionCount(unit.poblacion) : '—'}
          />
          <FieldRow
            label="Población 2010"
            value={
              unit?.poblacion2010 == null
                ? 'sin dato comparable'
                : formatPoblacionCount(unit.poblacion2010)
            }
          />
          <FieldRow
            label="Crecimiento 2010–2022"
            value={formatCrecimientoPercent(crecimiento)}
          />
          <FieldRow
            label="Varones"
            value={unit ? formatPoblacionCount(unit.varones) : '—'}
          />
          <FieldRow
            label="Mujeres"
            value={unit ? formatPoblacionCount(unit.mujeres) : '—'}
          />
          <FieldRow
            label="Índice de masculinidad"
            value={formatMasculinidad(masculinidad)}
          />
          <FieldRow
            label="0 a 14 años"
            value={unit ? formatPoblacionCount(unit.poblacion0a14) : '—'}
          />
          <FieldRow
            label="15 a 64 años"
            value={unit ? formatPoblacionCount(unit.poblacion15a64) : '—'}
          />
          <FieldRow
            label="65 años y más"
            value={unit ? formatPoblacionCount(unit.poblacion65ymas) : '—'}
          />
          <FieldRow
            label="Superficie"
            value={unit ? formatSuperficie(unit.superficieKm2) : '—'}
          />
          <FieldRow label="Densidad" value={unit ? formatDensidad(unit.densidad) : '—'} />
          <FieldRow
            label="Viviendas"
            value={unit ? formatPoblacionCount(unit.viviendas) : '—'}
          />
        </ul>
      </div>
    </MapUnitDetailSheet>
  )
}
