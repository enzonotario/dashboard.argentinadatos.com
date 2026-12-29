import { useMemo, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowSquareOut } from '@phosphor-icons/react'
import { MapLegendNote } from '@/components/map-explorer'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  eleccionLinkClass,
  Tag,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import { PollMarker } from '@/features/gobierno/components/elecciones/EncuestasChart'
import { NO_DATA } from '@/features/gobierno/lib/elecciones'
import {
  formatPollCell,
  formatPollDates,
  formatPollPct,
  formatPollSample,
  scenarioLabel,
  shortSeriesName,
  type PollRow,
  type PollSeries,
} from '@/features/gobierno/lib/elecciones-encuestas'
import { cn } from '@/lib/utils'
import type { EncuestaPregunta } from '@/types/elecciones'

const INHABILITADO_NOTE = 'Inhabilitado para ser candidato'

function Value({ value }: { value: number | null | undefined }) {
  return (
    <span
      className={cn('whitespace-nowrap', value == null && 'text-muted-foreground')}
      title={value == null ? 'No se preguntó o no se informó' : undefined}
    >
      {formatPollCell(value)}
    </span>
  )
}

function Noted({ children, note }: { children: ReactNode; note: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        delay={150}
        closeOnClick={false}
        render={
          <span
            tabIndex={0}
            className="focus-visible:ring-ring/60 cursor-help whitespace-nowrap underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-1"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="block max-w-[22rem] px-2.5 py-1.5 text-left leading-snug"
      >
        {note}
      </TooltipContent>
    </Tooltip>
  )
}

function OtrosDetalle({ row }: { row: PollRow }) {
  return (
    <ul className="space-y-0.5">
      {row.poll.otrosDetalle.map((o) => (
        <li key={`${o.nombre}-${o.espacio}`}>
          {o.nombre}
          {o.espacio && o.espacio !== o.nombre ? ` (${o.espacio})` : ''}:{' '}
          {formatPollPct(o.porcentaje)}
        </li>
      ))}
    </ul>
  )
}

const numeric = { align: 'right', numeric: true } as const

export function EncuestasTable({
  rows,
  series,
  pregunta,
}: {
  rows: PollRow[]
  series: readonly PollSeries[]
  pregunta: EncuestaPregunta
}) {
  const columns = useMemo<ColumnDef<PollRow, unknown>[]>(
    () => [
      {
        id: 'fecha',
        accessorFn: (row) => row.poll.hasta,
        header: 'Campo y encuestadora',
        cell: ({ row }) => {
          const { poll } = row.original
          const scenario = scenarioLabel(row.original)
          return (
            <div className="flex max-w-[8.5rem] flex-col items-start gap-0.5 lg:grid lg:max-w-none lg:grid-cols-[minmax(8rem,auto)_8.5rem] lg:gap-x-2">
              <span className="font-mono text-[11px] tabular-nums lg:whitespace-nowrap">
                {formatPollDates(poll)}
              </span>
              {poll.url && /^https?:\/\//i.test(poll.url) ? (
                <a
                  href={poll.url}
                  target="_blank"
                  rel="noreferrer"
                  title={`Publicación original de ${poll.encuestadora}`}
                  className={cn('inline-flex items-start gap-1', eleccionLinkClass)}
                >
                  <span className="min-w-0 break-words">{poll.encuestadora}</span>
                  <ArrowSquareOut
                    aria-hidden
                    className="text-muted-foreground mt-0.5 size-3 shrink-0"
                  />
                </a>
              ) : (
                <span>{poll.encuestadora}</span>
              )}
              {scenario ? (
                <span className="lg:col-start-2">
                  <Tag title="Escenario alternativo de la misma encuesta">{scenario}</Tag>
                </span>
              ) : null}
            </div>
          )
        },
      },
      {
        id: 'muestra',
        accessorFn: (row) => row.poll.muestra ?? -1,
        header: 'Muestra',
        meta: numeric,
        cell: ({ row }) => {
          const { muestra, modalidad } = row.original.poll
          return (
            <span className="whitespace-nowrap">
              {formatPollSample(muestra)}
              {modalidad ? (
                <span
                  className="text-muted-foreground block text-[10px]"
                  title="Modalidad"
                >
                  {modalidad}
                </span>
              ) : null}
            </span>
          )
        },
      },
      ...series.map<ColumnDef<PollRow, unknown>>((s) => ({
        id: `serie-${s.id}`,
        enableSorting: false,
        header: () => (
          <span
            className="inline-flex max-w-[4.5rem] flex-col items-end gap-0.5 text-right tracking-normal normal-case"
            title={
              s.espacio && s.espacio !== s.nombre
                ? `${s.nombre} · ${s.espacio}`
                : s.nombre
            }
          >
            <PollMarker series={s} />
            <span>{shortSeriesName(s, pregunta)}</span>
          </span>
        ),
        meta: numeric,
        cell: ({ row }) => {
          const result = row.original.results.get(s.id)
          if (result?.inhabilitado) {
            return (
              <Noted note={`${result.nombre}: ${INHABILITADO_NOTE.toLowerCase()}`}>
                {formatPollCell(result.porcentaje)}*
              </Noted>
            )
          }
          return <Value value={result?.porcentaje} />
        },
      })),
      {
        id: 'otros',
        enableSorting: false,
        header: 'Otros',
        meta: numeric,
        cell: ({ row }) => {
          const { otros, otrosDetalle } = row.original.poll
          if (otrosDetalle.length === 0) return <Value value={otros} />
          return (
            <Noted
              note={
                <>
                  <p className="mb-1 font-medium">Incluidos en «Otros»</p>
                  <OtrosDetalle row={row.original} />
                </>
              }
            >
              {formatPollCell(otros)}†
            </Noted>
          )
        },
      },
      {
        id: 'blancoOIndeciso',
        enableSorting: false,
        header: 'Blanco / indecisos',
        meta: numeric,
        cell: ({ row }) => <Value value={row.original.poll.blancoOIndeciso} />,
      },
    ],
    [series, pregunta],
  )

  const disabled = series.filter((s) =>
    rows.some((row) => row.results.get(s.id)?.inhabilitado),
  )
  const detailed = rows.filter((row) => row.poll.otrosDetalle.length > 0)

  return (
    <div className="min-w-0 space-y-2">
      <DashboardTable
        data={rows}
        columns={columns}
        initialSorting={[{ id: 'fecha', desc: true }]}
        className="[&_tr>:first-child]:bg-panel [&_td]:px-1 [&_td]:align-top [&_th]:px-1 [&_th]:align-bottom [&_tr>:first-child]:sticky [&_tr>:first-child]:left-0 [&_tr>:first-child]:z-10 [&_tr>:first-child]:shadow-[inset_-1px_0_0_var(--border)]"
      />
      <MapLegendNote>
        «{NO_DATA}» indica que la opción no se preguntó o no se informó.
        {disabled.length > 0
          ? ` * ${INHABILITADO_NOTE}: ${disabled.map((s) => s.nombre).join(', ')}.`
          : ''}
      </MapLegendNote>
      {detailed.length > 0 ? (
        <details className="text-muted-foreground text-[11px]">
          <summary className="cursor-pointer font-mono text-[10px]">
            † Detalle de «Otros» ({detailed.length})
          </summary>
          <ul className="mt-1 space-y-1.5 pl-3">
            {detailed.map((row) => (
              <li key={row.poll.id}>
                <p className="text-foreground">
                  {row.poll.encuestadora} · {formatPollDates(row.poll)}
                </p>
                <OtrosDetalle row={row} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  )
}
