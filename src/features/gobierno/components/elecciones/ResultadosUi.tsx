import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { MapDetailKpi, MapDetailKpiGrid } from '@/components/map-explorer'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Swatch } from '@/features/gobierno/components/elecciones/EleccionesUi'
import {
  candidatoName,
  chartParties,
  formatCount,
  formatMargin,
  formatPct,
  marginOf,
  mesasPct,
  partyName,
  sortedParties,
} from '@/features/gobierno/lib/elecciones'
import { useChartThemeTokens } from '@/lib/chart-theme'
import type { Agrupacion, ResultadoElectoral } from '@/types/elecciones'

import { usePartyColors } from '@/features/gobierno/components/elecciones/use-party-palette'
import type { PartyColorFn } from '@/features/gobierno/lib/elecciones-colores'

export function PartyLabel({
  party,
  colorOf,
}: {
  party: Pick<Agrupacion, 'nombre' | 'color' | 'candidato'>
  colorOf: PartyColorFn
}) {
  const candidato = candidatoName(party)
  return (
    <span className="inline-flex min-w-0 items-start gap-1.5">
      <Swatch color={colorOf(party)} className="mt-1" />
      <span className="min-w-0 break-words">
        {partyName(party.nombre)}
        {candidato ? (
          <span className="text-muted-foreground block text-[10px]">{candidato}</span>
        ) : null}
      </span>
    </span>
  )
}

function ListasInternas({ party }: { party: Agrupacion }) {
  if (party.listas.length === 0) return null
  return (
    <ul className="border-border mt-1 ml-1 space-y-0.5 border-l pl-2">
      {[...party.listas]
        .sort((a, b) => b.votos - a.votos)
        .map((lista) => (
          <li
            key={`${lista.numero}-${lista.nombre}`}
            className="text-muted-foreground flex flex-col text-[10px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-2"
          >
            <span className="min-w-0 break-words">
              {lista.numero ? (
                <>
                  <span className="font-mono">{lista.numero}</span> ·{' '}
                </>
              ) : null}
              {partyName(lista.nombre)}
              {candidatoName(lista) ? ` · ${candidatoName(lista)}` : null}
            </span>
            <span className="shrink-0 font-mono tabular-nums">
              {formatCount(lista.votos)} · {formatPct(lista.porcentaje)}
            </span>
          </li>
        ))}
    </ul>
  )
}

/** Bar chart of parties; the long tail is grouped as "Otras". */
export function PartyBars({ result }: { result: ResultadoElectoral }) {
  const tokens = useChartThemeTokens()
  const bars = useMemo(() => chartParties(result), [result])
  const colorOf = usePartyColors(useMemo(() => sortedParties(result), [result]))
  const max = Math.max(...bars.map((bar) => bar.porcentaje), 1)

  return (
    <ul className="flex flex-col gap-2 py-1">
      {bars.map((bar) => {
        const candidato = bar.party ? candidatoName(bar.party) : null
        return (
          <li key={bar.key} className="min-w-0">
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span
                className="min-w-0 truncate"
                title={candidato ? `${bar.label} · ${candidato}` : bar.label}
              >
                {bar.label}
                {candidato ? (
                  <span className="text-muted-foreground text-[10px]">
                    {' '}
                    · {candidato}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-mono text-[10px] tabular-nums">
                <span className="text-muted-foreground">{formatCount(bar.votos)}</span>{' '}
                <span className="inline-block w-14 text-right font-medium">
                  {formatPct(bar.porcentaje)}
                </span>
              </span>
            </div>
            <div className="bg-muted mt-0.5 h-2 overflow-hidden rounded-sm">
              <div
                className="h-full rounded-sm"
                style={{
                  width: `${Math.max(0, (bar.porcentaje / max) * 100)}%`,
                  backgroundColor: bar.party ? colorOf(bar.party) : tokens.muted,
                }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Full party table: every party is listed, internal lists nested below. */
export function PartyTable({ result }: { result: ResultadoElectoral }) {
  const parties = useMemo(() => sortedParties(result), [result])
  const colorOf = usePartyColors(parties)
  const columns = useMemo<ColumnDef<Agrupacion, unknown>[]>(
    () => [
      {
        id: 'nombre',
        accessorFn: (p) => partyName(p.nombre),
        header: 'Agrupación',
        cell: ({ row }) => (
          <div className="min-w-[9rem]">
            <PartyLabel party={row.original} colorOf={colorOf} />
            <ListasInternas party={row.original} />
          </div>
        ),
      },
      {
        accessorKey: 'votos',
        header: 'Votos',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{formatCount(row.original.votos)}</span>
        ),
      },
      {
        accessorKey: 'porcentaje',
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{formatPct(row.original.porcentaje)}</span>
        ),
      },
    ],
    [colorOf],
  )

  return (
    <div className="min-w-0 space-y-2">
      <DashboardTable
        data={parties}
        columns={columns}
        initialSorting={[{ id: 'votos', desc: true }]}
        className="[&_td]:align-top"
      />
      <VoteBreakdown result={result} />
    </div>
  )
}

/** Compact full list for narrow containers such as the detail sheet. */
export function PartyList({ result }: { result: ResultadoElectoral }) {
  const parties = useMemo(() => sortedParties(result), [result])
  const colorOf = usePartyColors(parties)
  const max = Math.max(...parties.map((p) => p.porcentaje), 1)
  return (
    <ul className="space-y-2">
      {parties.map((party) => (
        <li key={party.id} className="min-w-0 text-xs">
          <div className="flex items-start justify-between gap-2">
            <PartyLabel party={party} colorOf={colorOf} />
            <span className="shrink-0 text-right font-mono text-[11px] tabular-nums">
              <span className="font-medium">{formatPct(party.porcentaje)}</span>
              <span className="text-muted-foreground block text-[10px]">
                {formatCount(party.votos)} votos
              </span>
            </span>
          </div>
          <div className="bg-muted mt-1 h-1 overflow-hidden rounded-sm">
            <div
              className="h-full"
              style={{
                width: `${(party.porcentaje / max) * 100}%`,
                backgroundColor: colorOf(party),
              }}
            />
          </div>
          <ListasInternas party={party} />
        </li>
      ))}
    </ul>
  )
}

export function VoteBreakdown({ result }: { result: ResultadoElectoral }) {
  const items: Array<[string, string]> = [
    ['Positivos', formatCount(result.votosPositivos)],
    [
      'En blanco',
      result.porcentajeEnBlanco != null
        ? `${formatCount(result.votosEnBlanco)} (${formatPct(result.porcentajeEnBlanco)})`
        : formatCount(result.votosEnBlanco),
    ],
    ['Nulos', formatCount(result.votosNulos)],
    ['Votantes', formatCount(result.votantes)],
  ]
  return (
    <dl className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 px-2 font-mono text-[10px]">
      {items.map(([label, value]) => (
        <div key={label} className="flex gap-1">
          <dt>{label}</dt>
          <dd className="text-foreground tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ResultKpis({ result }: { result: ResultadoElectoral }) {
  const margin = marginOf(result)
  const mesas = mesasPct(result)
  return (
    <MapDetailKpiGrid>
      {result.participacion != null ? (
        <MapDetailKpi label="Participación" value={formatPct(result.participacion)} />
      ) : null}
      {margin != null ? (
        <MapDetailKpi label="Margen" value={formatMargin(margin)} />
      ) : null}
      {mesas != null ? (
        <MapDetailKpi
          label="Mesas escrutadas"
          value={formatPct(mesas)}
          title={`${formatCount(result.mesasEscrutadas)} de ${formatCount(result.mesas)}`}
        />
      ) : null}
      {result.votantes != null ? (
        <MapDetailKpi label="Votantes" value={formatCount(result.votantes)} />
      ) : null}
    </MapDetailKpiGrid>
  )
}
