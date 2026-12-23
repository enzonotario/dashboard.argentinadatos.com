import { useMemo, useState } from 'react'
import {
  formatUsdMillions,
  type CategoryRow,
} from '@/features/economia/lib/mercado-cambios'
import { cn } from '@/lib/utils'

function FlowBar({
  value,
  max,
  tone,
}: {
  value: number
  max: number
  tone: 'ingreso' | 'egreso'
}) {
  const width = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <div className="bg-muted hidden h-1.5 min-w-8 flex-1 overflow-hidden rounded-sm sm:block">
        <div
          className={cn(
            'h-full rounded-sm',
            tone === 'ingreso' ? 'bg-positive' : 'bg-negative',
          )}
          style={{ width: `${width}%` }}
        />
      </div>
      <span
        className={cn(
          'w-[4.75rem] shrink-0 text-right font-mono text-[10px] tabular-nums sm:w-[5.5rem] sm:text-[11px]',
          tone === 'ingreso' ? 'text-positive' : 'text-negative',
        )}
      >
        {formatUsdMillions(value)}
      </span>
    </div>
  )
}

function CategoryLine({
  row,
  depth,
  maxFlow,
  expanded,
  onToggle,
}: {
  row: CategoryRow
  depth: number
  maxFlow: number
  expanded: boolean
  onToggle: () => void
}) {
  const hasChildren = row.children.length > 0
  return (
    <tr className="border-border/60 border-t">
      <th className="max-w-[18rem] px-1.5 py-1 text-left text-[11px] font-normal">
        <button
          type="button"
          onClick={hasChildren ? onToggle : undefined}
          disabled={!hasChildren}
          className={cn(
            'flex min-w-0 items-center gap-1 text-left',
            hasChildren
              ? 'hover:text-foreground cursor-pointer'
              : 'cursor-default',
          )}
          style={{ paddingLeft: `${depth * 12}px` }}
          aria-expanded={hasChildren ? expanded : undefined}
        >
          {hasChildren ? (
            <span className="text-muted-foreground w-3 font-mono text-[10px]">
              {expanded ? '▾' : '▸'}
            </span>
          ) : (
            <span className="w-3" />
          )}
          <span className="truncate" title={row.name}>
            {row.name}
          </span>
        </button>
      </th>
      <td className="px-1.5 py-1">
        <FlowBar value={row.ingreso} max={maxFlow} tone="ingreso" />
      </td>
      <td className="px-1.5 py-1">
        <FlowBar value={row.egreso} max={maxFlow} tone="egreso" />
      </td>
      <td
        className={cn(
          'px-1.5 py-1 text-right font-mono text-[11px] tabular-nums',
          row.neto > 0 && 'text-positive',
          row.neto < 0 && 'text-negative',
        )}
      >
        {formatUsdMillions(row.neto)}
      </td>
    </tr>
  )
}

function flattenVisible(
  rows: readonly CategoryRow[],
  expanded: ReadonlySet<string>,
  depth = 0,
): { row: CategoryRow; depth: number }[] {
  const out: { row: CategoryRow; depth: number }[] = []
  for (const row of rows) {
    out.push({ row, depth })
    if (expanded.has(row.id) && row.children.length > 0) {
      out.push(...flattenVisible(row.children, expanded, depth + 1))
    }
  }
  return out
}

export function MercadoCambiosDesgloseTable({
  rows,
}: {
  rows: readonly CategoryRow[]
}) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const maxFlow = useMemo(
    () =>
      rows.reduce(
        (max, row) => Math.max(max, row.ingreso, row.egreso),
        0,
      ),
    [rows],
  )
  const visible = useMemo(
    () => flattenVisible(rows, expanded),
    [expanded, rows],
  )

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full min-w-[22rem] border-collapse text-left sm:min-w-[36rem]">
        <thead>
          <tr>
            <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              Concepto
            </th>
            <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              Entraron
            </th>
            <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              Salieron
            </th>
            <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
              Neto
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map(({ row, depth }) => (
            <CategoryLine
              key={`${row.id}-${depth}`}
              row={row}
              depth={depth}
              maxFlow={maxFlow}
              expanded={expanded.has(row.id)}
              onToggle={() => toggle(row.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
