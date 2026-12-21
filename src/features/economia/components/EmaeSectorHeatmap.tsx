import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  formatEmaeMes,
  formatSignedPct,
  type EmaeHeatmapCell,
} from '@/features/economia/lib/actividad-emae'

interface EmaeSectorHeatmapProps {
  cells: EmaeHeatmapCell[]
  meses: string[]
  sectores: { id: string; label: string; nombre: string }[]
  /** First-column header. Defaults to the EMAE sector label. */
  rowHeader?: string
}

function cellColor(value: number | null, maxAbs: number): string {
  if (value == null || !Number.isFinite(value) || maxAbs <= 0) return 'transparent'
  const t = Math.min(1, Math.abs(value) / maxAbs)
  if (value >= 0) {
    return `color-mix(in oklab, var(--positive) ${Math.round(18 + t * 72)}%, var(--panel))`
  }
  return `color-mix(in oklab, var(--negative) ${Math.round(18 + t * 72)}%, var(--panel))`
}

export function EmaeSectorHeatmap({
  cells,
  meses,
  sectores,
  rowHeader = 'Sector',
}: EmaeSectorHeatmapProps) {
  const byKey = new Map(cells.map((cell) => [`${cell.sectorId}|${cell.fecha}`, cell]))
  const maxAbs = cells.reduce((max, cell) => {
    if (cell.value == null || !Number.isFinite(cell.value)) return max
    return Math.max(max, Math.abs(cell.value))
  }, 0)

  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-left">
        <thead>
          <tr>
            <th className="text-muted-foreground bg-panel sticky left-0 z-10 px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              {rowHeader}
            </th>
            {meses.map((fecha) => (
              <th
                key={fecha}
                className="text-muted-foreground px-0.5 py-1 text-center font-mono text-[9px] font-normal"
              >
                {formatEmaeMes(fecha)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sectores.map((sector) => (
            <tr key={sector.id}>
              <th
                className="text-foreground bg-panel sticky left-0 z-10 max-w-[8.5rem] truncate px-1.5 py-0.5 text-left text-[11px] font-normal"
                title={sector.nombre}
              >
                {sector.label}
              </th>
              {meses.map((fecha) => {
                const cell = byKey.get(`${sector.id}|${fecha}`)
                const value = cell?.value ?? null
                return (
                  <td
                    key={fecha}
                    className={cn(
                      'px-0.5 py-0.5 text-center font-mono text-[9px] tabular-nums',
                    )}
                    style={{ background: cellColor(value, maxAbs) }}
                    title={
                      value == null
                        ? `${sector.nombre} · ${formatEmaeMes(fecha)}: sin dato`
                        : `${sector.nombre} · ${formatEmaeMes(fecha)}: ${formatSignedPct(value)}`
                    }
                  >
                    {value == null
                      ? '—'
                      : formatNumber(value, {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}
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
