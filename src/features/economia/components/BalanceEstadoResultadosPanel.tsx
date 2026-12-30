import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import {
  advertenciaLabel,
  filasEstadoResultados,
  formatCuenta,
  formatFecha,
  formatRatio,
  periodicidadLabel,
  type FilaEstadoResultados,
} from '@/features/economia/lib/balances-empresas'
import { useBalanceDetalle } from '@/hooks/economia/use-balances-empresas'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'
import { BALANCES_EMPRESAS_SOURCES } from '@/services/balances-empresas'
import type { BalancePresentacion } from '@/types/balances-empresas'

interface BalanceEstadoResultadosPanelProps {
  cuit: string | null
  /** Company and statement type, for the description. */
  alcance: string
  /** Closings with figures, oldest first. */
  cierres: readonly BalancePresentacion[]
  /** Closing shown by default. */
  ultimo: BalancePresentacion | null
  loading: boolean
  error: string | null
}

/** Income statement of one closing. Remount (key) when the company or type changes. */
export function BalanceEstadoResultadosPanel({
  cuit,
  alcance,
  cierres,
  ultimo,
  loading,
  error,
}: BalanceEstadoResultadosPanelProps) {
  const [elegido, setElegido] = useState<string | null>(null)
  const presentacion = cierres.find((c) => String(c.id) === elegido) ?? ultimo
  const query = useBalanceDetalle(cuit, presentacion?.id ?? null)
  const detalle = query.data
  const moneda = presentacion?.moneda ?? null

  const filas = useMemo(() => (detalle ? filasEstadoResultados(detalle) : []), [detalle])
  const conPorcentaje = filas.some((fila) => fila.porcentajeIngresos != null)
  const conEbitda = filas.some((fila) => fila.calculado)

  const columns = useMemo<ColumnDef<FilaEstadoResultados>[]>(
    () => [
      {
        accessorKey: 'rubro',
        header: 'Cuenta',
        enableSorting: false,
        cell: ({ row: { original: fila } }) => (
          <div
            className={cn('text-[11px] break-words', fila.destacada && 'font-semibold')}
          >
            {fila.rubro}
            {fila.calculado ? (
              <span className="text-muted-foreground font-normal"> (calculado)</span>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'monto',
        header: 'Valor',
        enableSorting: false,
        meta: { align: 'right', numeric: true },
        cell: ({ row: { original: fila } }) => (
          <span
            className={cn(
              'text-[10px] whitespace-nowrap sm:text-[11px]',
              fila.destacada && 'font-semibold',
            )}
          >
            {formatCuenta(fila, moneda)}
          </span>
        ),
      },
      ...(conPorcentaje
        ? [
            {
              accessorKey: 'porcentajeIngresos',
              header: '% de ingresos',
              enableSorting: false,
              meta: { align: 'right', numeric: true },
              cell: ({ row: { original: fila } }) => (
                <span
                  className={cn(
                    'text-[10px] whitespace-nowrap sm:text-[11px]',
                    fila.destacada && 'font-semibold',
                  )}
                >
                  {formatRatio(fila.porcentajeIngresos)}
                </span>
              ),
            } satisfies ColumnDef<FilaEstadoResultados>,
          ]
        : []),
    ],
    [conPorcentaje, moneda],
  )

  const csvRows = useMemo(
    () =>
      filas.map((fila) => ({
        cuit,
        fechaCierre: presentacion?.fechaCierre,
        tipoBalance: presentacion?.tipo,
        periodicidad: presentacion?.periodicidad,
        moneda,
        codigo: fila.codigo,
        rubro: fila.rubro,
        monto: fila.monto,
        montoOriginal: fila.montoOriginal,
        proporcionIngresos: fila.porcentajeIngresos,
        calculado: fila.calculado ? 'si' : 'no',
      })),
    [cuit, filas, moneda, presentacion],
  )

  const cargando = loading || query.isLoading
  const errorTexto =
    error ??
    (query.isError ? 'No se pudo cargar el estado de resultados de este cierre' : null)

  return (
    <DashboardPanel
      title="Estado de resultados"
      description={
        presentacion
          ? `${alcance} · ${periodicidadLabel(presentacion.periodicidad)} · cierre ${formatFecha(presentacion.fechaCierre)}`
          : alcance
      }
      panelKey="balances-estado-resultados"
      sources={
        cuit && presentacion
          ? [BALANCES_EMPRESAS_SOURCES.presentacion(cuit, presentacion.id)]
          : undefined
      }
    >
      {/* The selector stays usable while a closing loads or when it fails. */}
      {presentacion ? (
        <div
          className="flex flex-wrap items-center gap-2 pb-2"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        >
          <PanelNativeSelect
            id="balances-estado-cierre"
            label="Cierre"
            value={String(presentacion.id)}
            onChange={setElegido}
            options={[...cierres].reverse().map((c) => ({
              id: String(c.id),
              label: `${formatFecha(c.fechaCierre)} · ${periodicidadLabel(c.periodicidad)}`,
            }))}
          />
          <DownloadCsvButton
            filename={`estado-resultados-${cuit}-${presentacion.fechaCierre ?? 'sin-fecha'}-${presentacion.id}.csv`}
            rows={csvRows}
          />
        </div>
      ) : null}
      {cargando ? (
        <p className="text-muted-foreground py-3 text-xs" aria-busy="true">
          Cargando cuentas…
        </p>
      ) : errorTexto ? (
        <p role="alert" className="text-negative py-3 text-xs">
          {errorTexto}
        </p>
      ) : filas.length === 0 ? (
        <p className="text-muted-foreground py-3 text-xs">
          {presentacion
            ? 'Este cierre no incluye cuentas del estado de resultados.'
            : 'No hay presentaciones con cuentas cargadas.'}
        </p>
      ) : (
        <>
          <DashboardTable data={filas} columns={columns} />
          <MapLegendNote className="pt-1">
            Cuentas, orden y signos tal como los presentó la empresa. Los montos se
            acumulan desde el inicio del ejercicio hasta el cierre; son nominales, sin
            ajuste por inflación.
            {conEbitda
              ? ' El EBITDA no es una cuenta presentada: suma al resultado operativo las depreciaciones y amortizaciones que se deducen de lo declarado por la empresa. Puede no coincidir con la cuenta de depreciaciones, porque otra parte suele estar dentro del costo de ventas.'
              : ''}
          </MapLegendNote>
          {presentacion && presentacion.advertencias.length > 0 ? (
            <p className="pt-1 text-xs text-amber-700 dark:text-amber-400">
              Advertencias sobre este balance:{' '}
              {presentacion.advertencias.map(advertenciaLabel).join('. ')}.
            </p>
          ) : null}
        </>
      )}
    </DashboardPanel>
  )
}
