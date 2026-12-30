import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { BalanceAdvertencias } from '@/features/economia/components/BalanceAdvertencias'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import {
  BALANCES_ESCALA_NOTE,
  FORMULARIO_LABEL,
  coincideEntidad,
  formatFecha,
  formatMontoCorto,
  formatRatio,
  formularioLabel,
  roeValido,
  tipoLabel,
} from '@/features/economia/lib/balances-empresas'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { BALANCES_EMPRESAS_SOURCES } from '@/services/balances-empresas'
import type { BalanceUltimo } from '@/types/balances-empresas'

const SOURCES = [BALANCES_EMPRESAS_SOURCES.ultimos]

type MontoKey = 'activo' | 'patrimonioNeto' | 'ebitda' | 'resultado'

/** Only pesos take part in the sort; other currencies always go last. */
function montoOrdenable(row: BalanceUltimo, key: MontoKey): number | undefined {
  return row.moneda === 'ARS' ? (row[key] ?? undefined) : undefined
}

function montoColumn(key: MontoKey, header: string): ColumnDef<BalanceUltimo> {
  return {
    id: key,
    accessorFn: (row) => montoOrdenable(row, key),
    header,
    sortUndefined: 'last',
    meta: { align: 'right', numeric: true },
    cell: ({ row }) => {
      const valor = row.original[key]
      return (
        <span className="whitespace-nowrap">
          {valor == null ? '—' : formatMontoCorto(valor, row.original.moneda)}
        </span>
      )
    },
  }
}

interface BalancesUltimosPanelProps {
  rows: readonly BalanceUltimo[]
  loading: boolean
  error: boolean
  onSelect: (row: BalanceUltimo) => void
}

export function BalancesUltimosPanel({
  rows,
  loading,
  error,
  onSelect,
}: BalancesUltimosPanelProps) {
  const [query, setQuery] = useState('')
  const [formulario, setFormulario] = useState('')
  const [tipo, setTipo] = useState('')

  const filtered = useMemo(
    () =>
      rows
        .filter(
          (row) =>
            (!formulario || row.formulario === formulario) &&
            (!tipo || row.tipo === tipo) &&
            coincideEntidad(row, query),
        )
        // Tie-break for rows that share a closing date.
        .sort(
          (a, b) =>
            (montoOrdenable(b, 'activo') ?? -1) - (montoOrdenable(a, 'activo') ?? -1),
        ),
    [formulario, query, rows, tipo],
  )

  const formularioOptions = useMemo(() => {
    const presentes = new Set(rows.flatMap((r) => (r.formulario ? [r.formulario] : [])))
    const conocidos = Object.keys(FORMULARIO_LABEL).filter((id) => presentes.has(id))
    const nuevos = [...presentes].filter((id) => !(id in FORMULARIO_LABEL)).sort()
    return [
      { id: '', label: 'Todos' },
      ...[...conocidos, ...nuevos].map((id) => ({ id, label: formularioLabel(id) })),
    ]
  }, [rows])

  const csvRows = useMemo(
    () =>
      filtered.map((row) => ({
        cuit: row.cuit,
        nombre: row.nombre,
        id: row.id,
        tipo: row.tipo,
        formulario: row.formulario,
        periodicidad: row.periodicidad,
        fechaCierre: row.fechaCierre,
        fechaPublicacion: row.fechaPublicacion,
        moneda: row.moneda,
        activo: row.activo,
        pasivo: row.pasivo,
        patrimonioNeto: row.patrimonioNeto,
        ingresos: row.ingresos,
        ebit: row.ebit,
        ebitda: row.ebitda,
        resultado: row.resultado,
        resultadoIntegral: row.resultadoIntegral,
        roe: row.roe,
        roa: row.roa,
        advertencias: row.advertencias.join(' '),
        enlace: row.enlace,
      })),
    [filtered],
  )

  const columns = useMemo<ColumnDef<BalanceUltimo>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Empresa',
        sortingFn: (a, b) => a.original.nombre.localeCompare(b.original.nombre, 'es'),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onSelect(row.original)}
            title={`Ver ${row.original.nombre}`}
            className="block max-w-full text-left font-medium underline-offset-2 hover:underline md:max-w-[16rem] md:truncate"
          >
            {row.original.nombre}
          </button>
        ),
      },
      {
        accessorKey: 'fechaCierre',
        header: 'Cierre',
        meta: { numeric: true },
        cell: ({ row }) => formatFecha(row.original.fechaCierre),
      },
      {
        accessorKey: 'tipo',
        header: 'Tipo',
        cell: ({ row }) => tipoLabel(row.original.tipo),
      },
      {
        accessorKey: 'formulario',
        header: 'Formulario',
        cell: ({ row }) => formularioLabel(row.original.formulario),
      },
      montoColumn('activo', 'Activo'),
      montoColumn('patrimonioNeto', 'Patrimonio neto'),
      montoColumn('ebitda', 'EBITDA'),
      montoColumn('resultado', 'Resultado'),
      {
        id: 'roe',
        accessorFn: (row) => roeValido(row) ?? undefined,
        header: 'ROE',
        sortUndefined: 'last',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatRatio(roeValido(row.original))}
          </span>
        ),
      },
      {
        id: 'advertencias',
        accessorFn: (row) => row.advertencias.length,
        header: 'Avisos',
        cell: ({ row }) => <BalanceAdvertencias codigos={row.original.advertencias} />,
      },
    ],
    [onSelect],
  )

  return (
    <DashboardPanel
      title="Últimos balances"
      description="Último balance con cifras de cada empresa. Incluye cierres antiguos: ver la columna Cierre"
      panelKey="balances-ultimos"
      loading={loading}
      error={error ? 'No se pudieron cargar los últimos balances' : null}
      empty={!loading && !error && rows.length === 0}
      sources={SOURCES}
    >
      <div
        className="flex flex-wrap items-center gap-2 pb-2"
        {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
      >
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar empresa o CUIT"
          aria-label="Buscar empresa o CUIT"
          className="border-border bg-background h-7 w-full min-w-0 rounded-sm border px-1.5 font-mono text-[11px] sm:w-56"
        />
        <PanelNativeSelect
          id="balances-ultimos-formulario"
          label="Formulario"
          value={formulario}
          onChange={setFormulario}
          options={formularioOptions}
        />
        <PanelNativeSelect
          id="balances-ultimos-tipo"
          label="Tipo"
          value={tipo}
          onChange={setTipo}
          options={[
            { id: '', label: 'Todos' },
            { id: 'consolidado', label: tipoLabel('consolidado') },
            { id: 'individual', label: tipoLabel('individual') },
          ]}
        />
        <DownloadCsvButton filename="balances-empresas-ultimos.csv" rows={csvRows} />
      </div>
      {filtered.length === 0 ? (
        <p className="text-muted-foreground py-3 text-xs">
          Ninguna empresa coincide con los filtros.
        </p>
      ) : (
        <HistorialTable
          data={filtered}
          columns={columns}
          initialSorting={[{ id: 'fechaCierre', desc: true }]}
          pageSize={15}
          mobileCards
        />
      )}
      <MapLegendNote className="pt-1">
        Montos nominales. Al ordenar por un monto, los balances en otra moneda quedan al
        final. EBITDA, resultado y ROE acumulan desde el inicio de cada ejercicio; el
        EBITDA no se aplica a bancos ni aseguradoras. El CSV agrega ingresos y EBIT.{' '}
        {BALANCES_ESCALA_NOTE}
      </MapLegendNote>
    </DashboardPanel>
  )
}
