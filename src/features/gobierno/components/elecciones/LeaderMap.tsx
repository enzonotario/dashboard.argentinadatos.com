import { useCallback, useMemo } from 'react'
import {
  ChoroplethMap,
  type ChoroplethLevel,
  type ChoroplethTooltipContext,
} from '@/components/charts/ChoroplethMap'
import { MapLegend } from '@/features/gobierno/components/elecciones/EleccionesUi'
import {
  useMapVisible,
  usePartyColors,
} from '@/features/gobierno/components/elecciones/use-party-palette'
import {
  candidatoName,
  formatPct,
  partyName,
  sortedParties,
} from '@/features/gobierno/lib/elecciones'
import { partyColorKey } from '@/features/gobierno/lib/elecciones-colores'
import type { Agrupacion, ResultadoElectoral } from '@/types/elecciones'

export interface LeaderMapUnit {
  mapId: string
  result: ResultadoElectoral
}

/** Map colored by the leading party of each unit. */
export function LeaderMap({
  level,
  units,
  provinceId,
  selectedId,
  onSelect,
  height = 520,
  panelKey,
}: {
  panelKey: string
  level: ChoroplethLevel
  units: readonly LeaderMapUnit[]
  provinceId?: string
  selectedId?: string | null
  onSelect?: (mapId: string) => void
  height?: number
}) {
  const leaders = useMemo(() => {
    const counts = new Map<string, { party: Agrupacion; count: number }>()
    for (const unit of units) {
      const leader = sortedParties(unit.result)[0]
      if (!leader) continue
      const entry = counts.get(leader.nombre)
      if (entry) entry.count += 1
      else counts.set(leader.nombre, { party: leader, count: 1 })
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).map((e) => e.party)
  }, [units])
  const colorOf = usePartyColors(leaders)

  const model = useMemo(() => {
    const values: Record<string, number> = {}
    const fills: Record<string, string> = {}
    const byId = new Map<string, ResultadoElectoral>()
    const legend = new Map<
      string,
      { color: string; names: Map<string, number>; count: number }
    >()
    for (const unit of units) {
      const leader = sortedParties(unit.result)[0]
      if (!leader) continue
      const color = colorOf(leader)
      values[unit.mapId] = leader.porcentaje
      fills[unit.mapId] = color
      byId.set(unit.mapId, unit.result)
      const label = partyName(leader.nombre)
      // Name variants that share a color are listed together in the legend.
      const key = partyColorKey(leader.nombre)
      const item = legend.get(key) ?? {
        color,
        names: new Map<string, number>(),
        count: 0,
      }
      item.count += 1
      item.names.set(label, (item.names.get(label) ?? 0) + 1)
      legend.set(key, item)
    }
    return {
      values,
      fills,
      byId,
      legend: [...legend.values()]
        .map(({ color, names, count }) => ({
          color,
          count,
          label: [...names]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
            .map(([name]) => name)
            .join(' / '),
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es')),
    }
  }, [units, colorOf])

  const tooltipExtra = useCallback(
    ({ id }: ChoroplethTooltipContext) => {
      const result = model.byId.get(id)
      if (!result) return []
      const [first, second] = sortedParties(result)
      const lines: string[] = []
      if (first) {
        const candidato = candidatoName(first)
        lines.push(
          candidato
            ? `${partyName(first.nombre)} (${candidato})`
            : partyName(first.nombre),
        )
      }
      if (second) {
        lines.push(`2.º ${partyName(second.nombre)}: ${formatPct(second.porcentaje)}`)
      }
      lines.push(`Participación: ${formatPct(result.participacion)}`)
      return lines
    },
    [model],
  )

  const visible = useMapVisible(panelKey)
  if (!visible) return null

  return (
    <div className="flex min-w-0 flex-col">
      <ChoroplethMap
        level={level}
        provinceId={provinceId}
        values={model.values}
        fillColors={model.fills}
        valueFormatter={formatMapPct}
        tooltipExtra={tooltipExtra}
        selectedId={selectedId}
        onSelect={onSelect}
        height={height}
      />
      <MapLegend className="border-border border-t" items={model.legend} />
    </div>
  )
}

function formatMapPct(value: number): string {
  return formatPct(value, 1)
}
