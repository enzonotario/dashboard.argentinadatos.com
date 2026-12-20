import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { IPC_REGION_LABEL } from '@/features/economia/lib/ipc'
import type { AlimentosHeatCell } from '@/features/economia/lib/alimentos'
import type { IpcRegionId } from '@/types/ipc'

const REGION_SHORT: Record<IpcRegionId, string> = {
  nacional: 'Nac.',
  gba: 'GBA',
  pampeana: 'Pam.',
  noreste: 'NEA',
  noroeste: 'NOA',
  cuyo: 'Cuyo',
  patagonia: 'Pat.',
}

interface AlimentosHeatmapProps {
  cells: AlimentosHeatCell[]
  regiones: readonly IpcRegionId[]
  rubros: { id: string; label: string }[]
  metricLabel: string
}

function cellColor(delta: number | null, maxAbs: number): string {
  if (delta == null || !Number.isFinite(delta) || maxAbs <= 0) return 'transparent'
  const t = Math.min(1, Math.abs(delta) / maxAbs)
  if (delta >= 0) {
    return `color-mix(in oklab, var(--chart-1) ${Math.round(18 + t * 72)}%, var(--panel))`
  }
  return `color-mix(in oklab, var(--chart-3) ${Math.round(18 + t * 72)}%, var(--panel))`
}

function formatCell(value: number | null): string {
  return value == null ? '—' : formatNumber(value, { maximumFractionDigits: 1 })
}

export function AlimentosHeatmap({
  cells,
  regiones,
  rubros,
  metricLabel,
}: AlimentosHeatmapProps) {
  const byKey = new Map(cells.map((cell) => [`${cell.aperturaId}|${cell.regionId}`, cell]))
  const generalByRegion = new Map<IpcRegionId, number | null>()
  for (const regionId of regiones) {
    const sample = cells.find((cell) => cell.regionId === regionId)
    generalByRegion.set(regionId, sample?.general ?? null)
  }
  const maxAbs = cells.reduce((max, cell) => {
    if (cell.value == null || cell.general == null) return max
    return Math.max(max, Math.abs(cell.value - cell.general))
  }, 0)

  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="text-muted-foreground sticky left-0 z-10 bg-panel px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
              Rubro
            </th>
            {regiones.map((regionId) => {
              const general = generalByRegion.get(regionId) ?? null
              return (
                <th
                  key={regionId}
                  className="text-muted-foreground px-0.5 py-1 text-center font-mono text-[9px] font-normal"
                  title={`${IPC_REGION_LABEL[regionId]} · nivel general ${
                    general == null ? '—' : `${formatNumber(general)} % ${metricLabel}`
                  }`}
                >
                  <span className="block">{REGION_SHORT[regionId]}</span>
                  <span className="text-foreground block tabular-nums">
                    {formatCell(general)}
                  </span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b">
            <th
              className="text-foreground sticky left-0 z-10 max-w-[8.5rem] truncate bg-panel px-1.5 py-0.5 text-left text-[11px] font-medium"
              title={`Nivel general ${metricLabel}`}
            >
              Nivel general
            </th>
            {regiones.map((regionId) => {
              const general = generalByRegion.get(regionId) ?? null
              return (
                <td
                  key={regionId}
                  className="px-0.5 py-0.5 text-center font-mono text-[9px] font-medium tabular-nums"
                  title={
                    general == null
                      ? `${IPC_REGION_LABEL[regionId]} · nivel general: sin dato`
                      : `${IPC_REGION_LABEL[regionId]} · nivel general: ${formatNumber(general)} % ${metricLabel}`
                  }
                >
                  {formatCell(general)}
                </td>
              )
            })}
          </tr>
          {rubros.map((rubro) => (
            <tr key={rubro.id}>
              <th
                className="text-foreground sticky left-0 z-10 max-w-[8.5rem] truncate bg-panel px-1.5 py-0.5 text-left text-[11px] font-normal"
                title={rubro.label}
              >
                {rubro.label}
              </th>
              {regiones.map((regionId) => {
                const cell = byKey.get(`${rubro.id}|${regionId}`)
                const value = cell?.value ?? null
                const general = cell?.general ?? null
                const delta =
                  value != null && general != null ? value - general : null
                return (
                  <td
                    key={regionId}
                    className={cn(
                      'px-0.5 py-0.5 text-center font-mono text-[9px] tabular-nums',
                    )}
                    style={{ background: cellColor(delta, maxAbs) }}
                    title={
                      value == null
                        ? `${rubro.label} · ${IPC_REGION_LABEL[regionId]}: sin dato`
                        : `${rubro.label} · ${IPC_REGION_LABEL[regionId]}: ${formatNumber(value)} % ${metricLabel}${
                            general == null
                              ? ''
                              : ` · nivel general ${formatNumber(general)} %`
                          }`
                    }
                  >
                    {formatCell(value)}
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
