import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowSquareOut, DownloadSimple, Info } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { downloadCsv } from '@/features/economia/lib/csv'
import {
  basePorcentajeLabel,
  daysUntil,
  PASO_STATUS_LABELS,
  formatEleccionDate,
  recuentoLabel,
  type CsvRow,
} from '@/features/gobierno/lib/elecciones'
import {
  ELECCIONES_ENCUESTAS_PATH,
  ELECCIONES_PATH,
  ELECCIONES_RESULTADOS_PATH,
  eleccionProvinciaById,
  eleccionProvinciaPath,
} from '@/features/gobierno/lib/elecciones-provincias'
import { cn } from '@/lib/utils'
import type {
  BasePorcentaje,
  CalendarioHito,
  EleccionFuente,
  EleccionRecuento,
  PasoEstado,
} from '@/types/elecciones'

export const eleccionLinkClass =
  'underline decoration-dotted underline-offset-2 hover:decoration-solid'

type EleccionesTab = 'calendario' | 'encuestas' | 'resultados' | null

export function EleccionesSubnav({ active }: { active: EleccionesTab }) {
  const items = [
    { id: 'calendario', to: ELECCIONES_PATH, label: 'Elecciones 2027' },
    { id: 'encuestas', to: ELECCIONES_ENCUESTAS_PATH, label: 'Encuestas' },
    { id: 'resultados', to: ELECCIONES_RESULTADOS_PATH, label: 'Resultados históricos' },
  ] as const
  return (
    <nav aria-label="Elecciones" className="flex flex-wrap gap-1">
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          activeOptions={{ exact: true }}
          aria-current={active === item.id ? 'page' : undefined}
          className={cn(
            'border-border rounded-sm border px-2 py-1 font-mono text-[10px] tracking-wider uppercase',
            active === item.id
              ? 'bg-muted text-foreground font-semibold'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

export function EleccionesHeader({
  title,
  description,
  active,
}: {
  title: string
  description: ReactNode
  active: EleccionesTab
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0 space-y-1">
        <h1 className="text-sm font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground max-w-2xl text-xs">{description}</p>
      </div>
      <EleccionesSubnav active={active} />
    </div>
  )
}

export function ProvinciaLink({
  id,
  children,
  className,
}: {
  id: string
  children: ReactNode
  className?: string
}) {
  const provincia = eleccionProvinciaById(id)
  if (!provincia) return <span className={className}>{children}</span>
  return (
    <Link
      to={eleccionProvinciaPath(provincia.slug)}
      className={cn(eleccionLinkClass, className)}
    >
      {children}
    </Link>
  )
}

export function ResultadosLink({
  eleccion,
  cargo,
  provinciaId,
  children = 'Ver resultados',
  className,
}: {
  eleccion: string
  cargo?: string
  provinciaId?: string
  children?: ReactNode
  className?: string
}) {
  const sel = provinciaId ? eleccionProvinciaById(provinciaId)?.slug : undefined
  const search = { eleccion, cargo, sel } as unknown as { panel?: string }
  return (
    <Link
      to={ELECCIONES_RESULTADOS_PATH}
      search={search}
      className={cn(eleccionLinkClass, className)}
    >
      {children}
    </Link>
  )
}

export function FuenteLink({
  fuente,
  className,
}: {
  fuente: EleccionFuente
  className?: string
}) {
  const safe = /^https?:\/\//i.test(fuente.url)
  if (!safe) return <span className={className}>{fuente.nombre}</span>
  return (
    <a
      href={fuente.url}
      target="_blank"
      rel="noreferrer"
      title={
        fuente.consultado
          ? `${fuente.nombre} · consultado el ${formatEleccionDate(fuente.consultado)}`
          : fuente.nombre
      }
      className={cn(
        'text-muted-foreground hover:text-foreground inline-flex max-w-full items-start gap-1 text-[11px]',
        eleccionLinkClass,
        className,
      )}
    >
      <span className="min-w-0 break-words">{fuente.nombre}</span>
      <ArrowSquareOut aria-hidden className="mt-0.5 size-3 shrink-0" />
    </a>
  )
}

export function Tag({
  children,
  tone = 'muted',
  title,
}: {
  children: ReactNode
  tone?: 'muted' | 'positive' | 'warning' | 'negative'
  title?: string
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center rounded-sm border px-1 py-px font-mono text-[9px] leading-tight tracking-wide whitespace-nowrap uppercase',
        tone === 'muted' && 'border-border text-muted-foreground',
        tone === 'positive' && 'border-positive/40 text-positive',
        tone === 'warning' && 'border-chart-3/50 text-chart-3',
        tone === 'negative' && 'border-negative/40 text-negative',
      )}
    >
      {children}
    </span>
  )
}

export function Swatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'ring-foreground/15 inline-block size-2.5 shrink-0 rounded-[1px] ring-1',
        className,
      )}
      style={{ backgroundColor: color }}
    />
  )
}

export function MapLegend({
  items,
  className,
}: {
  items: ReadonlyArray<{ color: string; label: string }>
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <ul
      aria-label="Leyenda del mapa"
      className={cn(
        'text-muted-foreground flex max-h-28 flex-wrap gap-x-3 gap-y-1 overflow-y-auto px-2 py-1.5 font-mono text-[10px]',
        className,
      )}
    >
      {items.map((item) => (
        <li
          key={`${item.label}-${item.color}`}
          className="inline-flex items-center gap-1"
        >
          <Swatch color={item.color} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  )
}

export function CsvButton({
  filename,
  rows,
  label = 'CSV',
}: {
  filename: string
  rows: () => CsvRow[]
  label?: string
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      className="font-mono text-[10px] uppercase"
      onClick={() => downloadCsv(filename, rows())}
    >
      <DownloadSimple aria-hidden />
      {label}
    </Button>
  )
}

export function RecuentoNote({
  recuento,
  base,
  className,
}: {
  recuento: EleccionRecuento
  base: BasePorcentaje
  className?: string
}) {
  return (
    <p className={cn('text-muted-foreground font-mono text-[10px]', className)}>
      <span className="text-foreground font-medium">{recuentoLabel(recuento)}</span> ·
      Porcentajes sobre {basePorcentajeLabel(base)}.
    </p>
  )
}

/** Notes published with an election record or its results. */
export function EleccionNotes({
  notes,
  className,
}: {
  notes: readonly string[]
  className?: string
}) {
  if (notes.length === 0) return null
  return (
    <div
      className={cn(
        'bg-muted/50 text-muted-foreground flex items-start gap-1.5 rounded-sm p-2 text-[11px] leading-snug',
        className,
      )}
    >
      <Info aria-hidden className="mt-px size-3.5 shrink-0" />
      <div className="min-w-0 space-y-1">
        {notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    </div>
  )
}

const PASO_TONES: Record<PasoEstado, 'muted' | 'positive' | 'warning' | 'negative'> = {
  convocada: 'positive',
  vigente: 'warning',
  suspendida: 'negative',
  'sin-paso': 'muted',
  'sin-datos': 'muted',
}

export function PasoStatusTag({ estado }: { estado: PasoEstado }) {
  return <Tag tone={PASO_TONES[estado]}>{PASO_STATUS_LABELS[estado]}</Tag>
}

function HitoItems({
  hitos,
  scopeOf,
  past = false,
}: {
  hitos: readonly CalendarioHito[]
  scopeOf?: (hito: CalendarioHito) => ReactNode
  past?: boolean
}) {
  return (
    <ol
      className={cn(
        'divide-border/60 divide-y',
        past && 'text-muted-foreground opacity-70',
      )}
    >
      {hitos.map((hito) => (
        <li
          key={`${hito.eleccionId}-${hito.fecha}-${hito.descripcion}`}
          className="grid grid-cols-[4.75rem_minmax(0,1fr)] gap-2 py-1.5"
        >
          <span className="font-mono text-[11px] tabular-nums">
            {formatEleccionDate(hito.fecha)}
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs leading-snug">
              {hito.descripcion}{' '}
              {hito.fechaConfirmada ? null : <Tag tone="warning">Tentativa</Tag>}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              {scopeOf ? <span className="font-medium">{scopeOf(hito)}</span> : null}
              <FuenteLink fuente={hito.fuente} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Upcoming milestones first, then past ones (today in Argentina time). */
export function HitosList({
  hitos,
  scopeOf,
}: {
  hitos: readonly CalendarioHito[]
  scopeOf?: (hito: CalendarioHito) => ReactNode
}) {
  const now = new Date()
  const sorted = [...hitos].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const upcoming = sorted.filter((hito) => daysUntil(hito.fecha, now) >= 0)
  const past = sorted.filter((hito) => daysUntil(hito.fecha, now) < 0).reverse()
  return (
    <div>
      {upcoming.length > 0 ? <HitoItems hitos={upcoming} scopeOf={scopeOf} /> : null}
      {past.length > 0 ? (
        <>
          <h3 className="text-muted-foreground border-border mt-2 border-b pb-1 font-mono text-[10px] uppercase">
            Ya ocurridos
          </h3>
          <HitoItems hitos={past} scopeOf={scopeOf} past />
        </>
      ) : null}
    </div>
  )
}
