import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Warning } from '@phosphor-icons/react'
import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Skeleton } from '@/components/ui/skeleton'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import {
  BALANCES_NOMINAL_NOTE,
  advertenciaLabel,
  formatCuenta,
  formatCuit,
  formatFecha,
  formatMonto,
  formatRatio,
  formularioLabel,
  informaOperativo,
  periodicidadLabel,
  roeValido,
  rubroLegible,
  tipoLabel,
} from '@/features/economia/lib/balances-empresas'
import { isHttpUrl } from '@/features/economia/lib/rigi'
import { useBalanceDetalle } from '@/hooks/economia/use-balances-empresas'
import { formatNumber } from '@/lib/format'
import type { BalanceCuenta, BalancePresentacion } from '@/types/balances-empresas'

export interface BalanceSeleccionado {
  cuit: string
  nombre: string
  presentacion: BalancePresentacion
}

interface BalanceDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  seleccion: BalanceSeleccionado | null
}

export function BalanceDetalleSheet({
  open,
  onOpenChange,
  seleccion,
}: BalanceDetalleSheetProps) {
  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={seleccion?.nombre ?? 'Balance'}
      description={
        seleccion
          ? `CUIT ${formatCuit(seleccion.cuit)} · ${tipoLabel(seleccion.presentacion.tipo)} · cierre ${formatFecha(seleccion.presentacion.fechaCierre)}`
          : undefined
      }
      dataSlot="balance-detalle-sheet"
    >
      {seleccion ? (
        <DetalleBody key={seleccion.presentacion.id} seleccion={seleccion} />
      ) : null}
    </MapUnitDetailSheet>
  )
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground font-mono text-[10px] uppercase">{label}</dt>
      <dd className="text-xs break-words">{value}</dd>
    </div>
  )
}

function DetalleBody({ seleccion }: { seleccion: BalanceSeleccionado }) {
  const { cuit, presentacion } = seleccion
  const query = useBalanceDetalle(cuit, presentacion.id)
  const detalle = query.data
  const { moneda } = presentacion
  const cuentas = useMemo(() => detalle?.cuentas ?? [], [detalle])

  const columns = useMemo<ColumnDef<BalanceCuenta>[]>(
    () => [
      {
        accessorKey: 'rubro',
        header: 'Cuenta',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="text-[11px] break-words">
              {rubroLegible(row.original.rubro)}
            </div>
            <div className="text-muted-foreground font-mono text-[9px]">
              {row.original.codigo}
              {row.original.tipo === 'indice'
                ? ' · índice'
                : row.original.tipo === 'por_accion'
                  ? ' · por acción'
                  : ''}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'monto',
        header: 'Valor',
        enableSorting: false,
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="text-[11px] whitespace-nowrap">
            {formatCuenta(row.original, moneda)}
          </span>
        ),
      },
    ],
    [moneda],
  )

  const csvRows = useMemo(
    () =>
      cuentas.map((cuenta) => ({
        cuit,
        fechaCierre: presentacion.fechaCierre,
        tipoBalance: presentacion.tipo,
        moneda,
        codigo: cuenta.codigo,
        rubro: rubroLegible(cuenta.rubro),
        tipo: cuenta.tipo,
        monto: cuenta.monto,
        montoOriginal: cuenta.montoOriginal,
      })),
    [cuentas, cuit, moneda, presentacion.fechaCierre, presentacion.tipo],
  )

  const enlace = isHttpUrl(presentacion.enlace) ? (
    <a
      href={presentacion.enlace}
      target="_blank"
      rel="noreferrer"
      className="font-mono text-[11px] underline underline-offset-2"
    >
      Ver presentación en la CNV
    </a>
  ) : null

  return (
    <>
      <MapDetailKpiGrid>
        <MapDetailKpi label="Activo" value={formatMonto(presentacion.activo, moneda)} />
        <MapDetailKpi label="Pasivo" value={formatMonto(presentacion.pasivo, moneda)} />
        <MapDetailKpi
          label="Patrimonio neto"
          value={formatMonto(presentacion.patrimonioNeto, moneda)}
        />
        {informaOperativo(presentacion) ? (
          <>
            <MapDetailKpi
              label="Ingresos"
              value={formatMonto(presentacion.ingresos, moneda)}
            />
            <MapDetailKpi label="EBIT" value={formatMonto(presentacion.ebit, moneda)} />
            <MapDetailKpi
              label="EBITDA"
              value={formatMonto(presentacion.ebitda, moneda)}
            />
          </>
        ) : null}
        <MapDetailKpi
          label="Resultado acumulado"
          value={formatMonto(presentacion.resultado, moneda)}
        />
        <MapDetailKpi label="ROE" value={formatRatio(roeValido(presentacion))} />
        <MapDetailKpi label="ROA" value={formatRatio(presentacion.roa)} />
      </MapDetailKpiGrid>

      {presentacion.advertencias.length > 0 ? (
        <section className="space-y-1">
          <h3 className="flex items-center gap-1 text-xs font-semibold tracking-tight">
            <Warning
              aria-hidden
              className="size-3.5 text-amber-700 dark:text-amber-400"
            />
            Advertencias
          </h3>
          <ul className="list-disc space-y-0.5 pl-4 text-xs">
            {presentacion.advertencias.map((codigo) => (
              <li key={codigo}>{advertenciaLabel(codigo)}.</li>
            ))}
          </ul>
        </section>
      ) : null}

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
        <Dato label="Publicación" value={formatFecha(presentacion.fechaPublicacion)} />
        <Dato label="Periodicidad" value={periodicidadLabel(presentacion.periodicidad)} />
        <Dato label="Formulario" value={formularioLabel(presentacion.formulario)} />
        <Dato label="Norma" value={presentacion.norma ?? '—'} />
        <Dato label="Moneda declarada" value={moneda ?? '—'} />
        <Dato label="Unidad original" value={presentacion.unidadOriginal ?? '—'} />
        {detalle ? (
          <>
            <Dato label="Auditor" value={detalle.auditor || '—'} />
            <Dato label="Estudio auditor" value={detalle.estudioAuditor || '—'} />
            <Dato
              label="Empleados"
              value={detalle.empleados == null ? '—' : formatNumber(detalle.empleados)}
            />
            <Dato
              label="Acciones"
              value={
                detalle.cantidadAcciones == null
                  ? '—'
                  : formatNumber(detalle.cantidadAcciones)
              }
            />
          </>
        ) : null}
      </dl>

      {enlace}

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-tight">
            Cuentas{cuentas.length > 0 ? ` (${formatNumber(cuentas.length)})` : ''}
          </h3>
          {cuentas.length > 0 ? (
            <DownloadCsvButton
              filename={`balance-${cuit}-${presentacion.fechaCierre ?? 'sin-fecha'}-${presentacion.id}.csv`}
              rows={csvRows}
            />
          ) : null}
        </div>
        {query.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : query.isError ? (
          <p role="alert" className="text-negative text-xs">
            No se pudo cargar el detalle de esta presentación.
          </p>
        ) : cuentas.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            Esta presentación no tiene cuentas cargadas: la fuente solo ofrece el
            documento, disponible en la CNV.
          </p>
        ) : (
          <>
            <MapLegendNote>
              Cuentas tal como las presentó la empresa. El plan de cuentas cambia según el
              formulario; el de bancos y el de seguros difieren del general.
            </MapLegendNote>
            <DashboardTable data={cuentas} columns={columns} />
          </>
        )}
      </section>
      <MapLegendNote>Fuente: CNV. {BALANCES_NOMINAL_NOTE}</MapLegendNote>
    </>
  )
}
