interface DemografiaEdadChartProps {
  rows: Array<{
    id: string
    nombre: string
    personas: number
    porcentaje: number | null
  }>
}

export function DemografiaEdadChart({ rows }: DemografiaEdadChartProps) {
  const max = Math.max(0, ...rows.map((row) => row.porcentaje ?? 0))
  if (rows.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        Sin grupos de edad para esta unidad.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {rows.map((row) => {
        const width =
          max > 0 && row.porcentaje != null
            ? Math.max(2, (row.porcentaje / max) * 100)
            : 0
        return (
          <li key={row.id} className="space-y-0.5">
            <div className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
              <span className="text-muted-foreground">{row.nombre}</span>
              <span className="tabular-nums">
                {row.porcentaje == null
                  ? '—'
                  : `${row.porcentaje.toLocaleString('es-AR', {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })} %`}
              </span>
            </div>
            <div className="bg-muted h-2 overflow-hidden rounded-sm">
              <div
                className="bg-chart-1 h-full rounded-sm"
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
