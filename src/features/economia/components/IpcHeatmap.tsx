import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { formatPeriodoMes, shortDivisionLabel } from '@/features/economia/lib/ipc'
import type { HeatmapCell } from '@/features/economia/lib/ipc'

interface IpcHeatmapProps {
  cells: HeatmapCell[]
  periodos: string[]
  divisiones: { id: string; label: string }[]
}

function cellColor(vm: number | null, maxAbs: number): string {
  if (vm == null || !Number.isFinite(vm) || maxAbs <= 0) return 'transparent'
  const t = Math.min(1, Math.abs(vm) / maxAbs)
  if (vm >= 0) {
    return `color-mix(in oklab, var(--chart-1) ${Math.round(18 + t * 72)}%, var(--panel))`
  }
  return `color-mix(in oklab, var(--chart-3) ${Math.round(18 + t * 72)}%, var(--panel))`
}

export function IpcHeatmap({ cells, periodos, divisiones }: IpcHeatmapProps) {
  const byKey = new Map(cells.map((c) => [`${c.aperturaId}|${c.periodo}`, c]))
  const maxAbs = cells.reduce((max, cell) => {
    if (cell.vm == null || !Number.isFinite(cell.vm)) return max
    return Math.max(max, Math.abs(cell.vm))
  }, 0)

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] border-collapse text-left">
        <thead>
          <tr>
            <th className="text-muted-foreground sticky left-0 z-10 bg-panel px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              División
            </th>
            {periodos.map((periodo) => (
              <th
                key={periodo}
                className="text-muted-foreground px-0.5 py-1 text-center font-mono text-[9px] font-normal"
              >
                {formatPeriodoMes(periodo)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {divisiones.map((div) => (
            <tr key={div.id}>
              <th
                className="text-foreground sticky left-0 z-10 max-w-[11rem] truncate bg-panel px-1.5 py-0.5 text-left text-[11px] font-normal"
                title={div.label}
              >
                {shortDivisionLabel(div.label)}
              </th>
              {periodos.map((periodo) => {
                const cell = byKey.get(`${div.id}|${periodo}`)
                const vm = cell?.vm ?? null
                return (
                  <td
                    key={periodo}
                    className={cn(
                      'px-0.5 py-0.5 text-center font-mono text-[9px] tabular-nums',
                    )}
                    style={{ background: cellColor(vm, maxAbs) }}
                    title={
                      vm == null
                        ? `${div.label} · ${formatPeriodoMes(periodo)}: sin dato`
                        : `${div.label} · ${formatPeriodoMes(periodo)}: ${formatNumber(vm)} %`
                    }
                  >
                    {vm == null ? '—' : formatNumber(vm, { maximumFractionDigits: 1 })}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
