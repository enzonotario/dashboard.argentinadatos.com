import { formatNominalChange } from '@/features/gobierno/lib/presupuesto-proyecto'
import { formatPresupuestoMillones } from '@/lib/format'

export interface PresupuestoBarraRow {
  id: string
  nombre: string
  valor: number
  detalle?: string | null
  cambioNominal?: number | null
  children?: PresupuestoBarraRow[]
}

interface PresupuestoBarrasProps {
  rows: PresupuestoBarraRow[]
  emptyLabel?: string
}

export function PresupuestoBarras({
  rows,
  emptyLabel = 'Sin datos para este año',
}: PresupuestoBarrasProps) {
  const max = Math.max(0, ...rows.map((row) => row.valor))
  if (rows.length === 0) {
    return <p className="text-muted-foreground font-mono text-[11px]">{emptyLabel}</p>
  }
  return (
    <ul className="space-y-1.5">
      {rows.map((row) => {
        const width = max > 0 ? Math.max(2, (row.valor / max) * 100) : 0
        const childMax = Math.max(0, ...(row.children?.map((child) => child.valor) ?? [0]))
        return (
          <li key={row.id} className="space-y-0.5">
            <div className="flex items-baseline justify-between gap-2 font-mono text-[11px]">
              <span className="min-w-0 truncate" title={row.nombre}>
                {row.nombre}
              </span>
              <span className="shrink-0 tabular-nums">
                {formatPresupuestoMillones(row.valor)}
                {row.cambioNominal != null ? (
                  <span className="text-muted-foreground ml-1.5">
                    {formatNominalChange(row.cambioNominal)}
                  </span>
                ) : null}
              </span>
            </div>
            {row.detalle ? (
              <p className="text-muted-foreground truncate font-mono text-[10px]">
                {row.detalle}
              </p>
            ) : null}
            <div className="bg-muted h-1.5 overflow-hidden rounded-sm">
              <div className="bg-foreground/70 h-full" style={{ width: `${width}%` }} />
            </div>
            {row.children && row.children.length > 0 ? (
              <ul className="border-border mt-1 ml-2 space-y-1 border-l pl-2">
                {row.children.map((child) => {
                  const childWidth =
                    childMax > 0 ? Math.max(2, (child.valor / childMax) * 100) : 0
                  return (
                    <li key={child.id} className="space-y-0.5">
                      <div className="text-muted-foreground flex items-baseline justify-between gap-2 font-mono text-[10px]">
                        <span className="min-w-0 truncate" title={child.nombre}>
                          {child.nombre}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatPresupuestoMillones(child.valor)}
                        </span>
                      </div>
                      <div className="bg-muted h-1 overflow-hidden rounded-sm">
                        <div
                          className="bg-foreground/45 h-full"
                          style={{ width: `${childWidth}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
