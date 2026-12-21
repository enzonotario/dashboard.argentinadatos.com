import { CaretDown, CaretRight } from '@phosphor-icons/react'
import {
  formatNullableIndex,
  formatNullablePct,
  visibleMiningRows,
  type IpiMiningTreeRow,
} from '@/features/economia/lib/actividad-ipi'
import { cn } from '@/lib/utils'

interface MineriaDesgloseTableProps {
  rows: IpiMiningTreeRow[]
  expandedIds: ReadonlySet<string>
  onToggle: (id: string) => void
}

export function MineriaDesgloseTable({
  rows,
  expandedIds,
  onToggle,
}: MineriaDesgloseTableProps) {
  const visible = visibleMiningRows(rows, expandedIds)

  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-left">
        <thead>
          <tr>
            <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              Producto
            </th>
            <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
              Índice
            </th>
            <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
              Interanual
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => {
            const expanded = expandedIds.has(row.id)
            return (
              <tr key={row.id} className="border-border/60 border-t">
                <th
                  className="max-w-[18rem] px-1.5 py-1 text-left text-[11px] font-normal"
                  title={row.nombre}
                >
                  <span
                    className="flex min-w-0 items-center gap-1"
                    style={{ paddingLeft: `${row.depth * 12}px` }}
                  >
                    {row.hasChildren ? (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label={
                          expanded
                            ? `Ocultar desglose de ${row.nombreCorto}`
                            : `Ver desglose de ${row.nombreCorto}`
                        }
                        onClick={() => onToggle(row.id)}
                        className="text-muted-foreground hover:text-foreground inline-flex size-4 shrink-0 items-center justify-center"
                      >
                        {expanded ? (
                          <CaretDown className="size-3" />
                        ) : (
                          <CaretRight className="size-3" />
                        )}
                      </button>
                    ) : (
                      <span className="inline-block size-4 shrink-0" />
                    )}
                    <span className="truncate">{row.nombreCorto}</span>
                  </span>
                </th>
                <td
                  className={cn(
                    'px-1.5 py-1 text-right font-mono text-[11px] tabular-nums',
                    row.indice == null && 'text-muted-foreground',
                  )}
                >
                  {formatNullableIndex(row.indice)}
                </td>
                <td
                  className={cn(
                    'px-1.5 py-1 text-right font-mono text-[11px] tabular-nums',
                    row.variacionInteranual == null && 'text-muted-foreground',
                  )}
                >
                  {formatNullablePct(row.variacionInteranual)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
