import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { NivelEducativoBarChart } from '@/features/territorio/components/NivelEducativoBarChart'
import {
  categoryCount,
  categoryPercent,
  distributionRows,
  formatEducacionPercent,
  type CensoEducacionUnidadVista,
} from '@/features/territorio/lib/censo-educacion'
import { formatNumber } from '@/lib/format'
import type {
  CensoEducacionCategoria,
  CensoEducacionNivel,
} from '@/types/censo-educacion'

interface NivelEducativoDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  nivel: CensoEducacionNivel
  unit: CensoEducacionUnidadVista | null
  categorias: readonly CensoEducacionCategoria[]
  categoryId: string | null
  categoryName: string
  poblacionBase: string | undefined
}

export function NivelEducativoDetalleSheet({
  open,
  onOpenChange,
  nivel,
  unit,
  categorias,
  categoryId,
  categoryName,
  poblacionBase,
}: NivelEducativoDetalleSheetProps) {
  const title =
    nivel === 'departamentos' && unit?.provinciaNombre
      ? `${unit.nombre}, ${unit.provinciaNombre}`
      : (unit?.nombre ?? 'Unidad')
  const personas = unit && categoryId ? categoryCount(unit.categorias, categoryId) : null
  const porcentaje =
    unit && personas != null ? categoryPercent(personas, unit.total) : null
  const rows = distributionRows(unit, categorias)

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        unit
          ? `${formatNumber(unit.total, { maximumFractionDigits: 0 })} personas · ${
              poblacionBase ?? 'población de base'
            }`
          : undefined
      }
    >
      <MapDetailKpiGrid>
        <MapDetailKpi
          label={categoryName || 'Categoría'}
          value={formatEducacionPercent(porcentaje)}
        />
        <MapDetailKpi
          label="Personas"
          value={
            personas == null ? '—' : formatNumber(personas, { maximumFractionDigits: 0 })
          }
        />
      </MapDetailKpiGrid>
      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Distribución completa
        </div>
        {rows.length > 0 ? (
          <NivelEducativoBarChart rows={rows} selectedId={categoryId} />
        ) : (
          <p className="text-muted-foreground text-xs">
            Sin distribución para esta unidad.
          </p>
        )}
        <ul className="mt-2 space-y-1">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-baseline justify-between gap-2 font-mono text-[10px]"
            >
              <span
                className={
                  row.id === categoryId ? 'text-foreground' : 'text-muted-foreground'
                }
              >
                {row.nombre}
              </span>
              <span className="tabular-nums">
                {formatEducacionPercent(row.porcentaje)} ·{' '}
                {formatNumber(row.personas, { maximumFractionDigits: 0 })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </MapUnitDetailSheet>
  )
}
