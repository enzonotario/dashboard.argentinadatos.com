import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  coberturaPercent,
  coberturaRows,
  familiasPorMil,
  formatFamiliasPorMil,
  formatServiciosPercent,
  indicadorCount,
  type ServiciosUnidadVista,
} from '@/features/territorio/lib/censo-servicios'
import { formatNumber } from '@/lib/format'
import type {
  CensoServiciosIndicador,
  CensoServiciosNivel,
} from '@/types/censo-servicios'

interface ServiciosDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  nivel: CensoServiciosNivel
  unit: ServiciosUnidadVista | null
  indicadores: readonly CensoServiciosIndicador[]
  indicadorId: string | null
  indicadorName: string
  baseHogares: string | undefined
}

export function ServiciosDetalleSheet({
  open,
  onOpenChange,
  nivel,
  unit,
  indicadores,
  indicadorId,
  indicadorName,
  baseHogares,
}: ServiciosDetalleSheetProps) {
  const title =
    nivel === 'departamentos' && unit?.provinciaNombre
      ? `${unit.nombre}, ${unit.provinciaNombre}`
      : (unit?.nombre ?? 'Unidad')
  const hogares =
    unit &&
    indicadorId &&
    indicadorId !== 'barrios-populares' &&
    indicadorId !== 'familias-1000'
      ? indicadorCount(unit.indicadores, indicadorId)
      : null
  const porcentaje =
    unit && hogares != null ? coberturaPercent(hogares, unit.total) : null
  const familiasMil = unit ? familiasPorMil(unit.familias, unit.total) : null
  const rows = coberturaRows(unit, indicadores.length > 0 ? indicadores : undefined)

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        unit
          ? `${formatNumber(unit.total, { maximumFractionDigits: 0 })} hogares · ${
              baseHogares ?? 'hogares de base'
            }`
          : undefined
      }
    >
      <MapDetailKpiGrid>
        <MapDetailKpi
          label={indicadorName || 'Indicador'}
          value={
            indicadorId === 'barrios-populares'
              ? unit
                ? formatNumber(unit.barrios, { maximumFractionDigits: 0 })
                : '—'
              : indicadorId === 'familias-1000'
                ? formatFamiliasPorMil(familiasMil)
                : formatServiciosPercent(porcentaje)
          }
        />
        <MapDetailKpi
          label="Hogares"
          value={
            unit == null
              ? '—'
              : formatNumber(hogares ?? unit.total, { maximumFractionDigits: 0 })
          }
        />
      </MapDetailKpiGrid>
      <div>
        <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
          Servicios e infraestructura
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
                  {formatServiciosPercent(row.porcentaje)} ·{' '}
                  {formatNumber(row.hogares, { maximumFractionDigits: 0 })}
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
          Barrios populares
        </div>
        <ul className="space-y-1">
          <li className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
            <span className="text-muted-foreground">Barrios</span>
            <span className="tabular-nums">
              {unit ? formatNumber(unit.barrios, { maximumFractionDigits: 0 }) : '—'}
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
            <span className="text-muted-foreground">Familias</span>
            <span className="tabular-nums">
              {unit ? formatNumber(unit.familias, { maximumFractionDigits: 0 }) : '—'}
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
            <span className="text-muted-foreground">Familias cada 1.000 hogares</span>
            <span className="tabular-nums">{formatFamiliasPorMil(familiasMil)}</span>
          </li>
        </ul>
      </div>
    </MapUnitDetailSheet>
  )
}
