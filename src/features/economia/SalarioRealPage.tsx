import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { formatPeriodoMes, periodoToFecha } from '@/features/economia/lib/ipc'
import { filterByRange } from '@/features/economia/lib/range'
import {
  SALARIO_REAL_BASE_DEFAULT,
  SALARIO_SECTOR_LABEL,
  ipcNacionalPorPeriodo,
  lastSalarioReal,
  resolveBasePeriodo,
  sectoresSalarioReal,
} from '@/features/economia/lib/salario-real'
import { useIpcSeries } from '@/hooks/economia/use-ipc'
import { useSalarios } from '@/hooks/economia/use-salarios'
import { formatNumber } from '@/lib/format'
import { IPC_ENDPOINTS } from '@/services/ipc'
import { SALARIOS_ENDPOINT, SALARIOS_SOURCE } from '@/services/salarios'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import { SALARIO_SECTORES, type SalarioSectorId } from '@/types/salarios'

const SOURCE_BADGES = [SALARIOS_SOURCE]

interface TablaRow {
  periodo: string
  salarioVia: number | null
  ipcVia: number | null
  real: number | null
  realVia: number | null
}

export function SalarioRealPage() {
  const salariosQuery = useSalarios()
  const ipcQuery = useIpcSeries()
  const [range, setRange] = useState<ChartRange>('5A')
  const [sector, setSector] = useState<SalarioSectorId>('total')
  const [base, setBase] = useState(SALARIO_REAL_BASE_DEFAULT)

  const ipcByPeriodo = useMemo(
    () => ipcNacionalPorPeriodo(ipcQuery.data ?? []),
    [ipcQuery.data],
  )
  const salarios = useMemo(
    () => salariosQuery.data?.series ?? [],
    [salariosQuery.data],
  )
  const basePeriodo = resolveBasePeriodo(base, salarios, ipcByPeriodo) ?? SALARIO_REAL_BASE_DEFAULT
  const seriesBySector = useMemo(
    () =>
      sectoresSalarioReal({
        salarios,
        ipcByPeriodo,
        basePeriodo,
      }),
    [salarios, ipcByPeriodo, basePeriodo],
  )

  const loading = salariosQuery.isLoading || ipcQuery.isLoading
  const error = salariosQuery.isError || ipcQuery.isError
  const lastBySector = SALARIO_SECTORES.map((id) => ({
    id,
    last: lastSalarioReal(seriesBySector[id] ?? []),
  }))
  const lastPeriodo = lastBySector.find((s) => s.last)?.last?.periodo ?? null
  const lastFecha = lastPeriodo ? periodoToFecha(lastPeriodo) : null
  const fechaDates = (seriesBySector.total ?? []).map((p) => periodoToFecha(p.periodo))

  const chartSeries = useMemo(
    () =>
      SALARIO_SECTORES.map((id) => {
        const points = (seriesBySector[id] ?? []).map((p) => ({
          fecha: periodoToFecha(p.periodo),
          value: p.realRebased,
        }))
        return {
          id,
          name: SALARIO_SECTOR_LABEL[id],
          type: 'line' as const,
          data: filterByRange(points, range).map((p) => ({
            date: p.fecha,
            value: p.value,
          })),
        }
      }),
    [seriesBySector, range],
  )

  const tableRows = useMemo<TablaRow[]>(() => {
    const rows = seriesBySector[sector] ?? []
    return [...rows].reverse().map((p) => ({
      periodo: p.periodo,
      salarioVia: p.salarioVia,
      ipcVia: p.ipcVia,
      real: p.realRebased,
      realVia: p.realVia,
    }))
  }, [seriesBySector, sector])

  const columns = useMemo<ColumnDef<TablaRow>[]>(
    () => [
      {
        accessorKey: 'periodo',
        header: 'Período',
        cell: ({ getValue }) => formatPeriodoMes(getValue<string>()),
      },
      {
        accessorKey: 'salarioVia',
        header: 'Salario interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'ipcVia',
        header: 'IPC interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'real',
        header: 'Índice real',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'realVia',
        header: 'Real interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  const csvRows = tableRows.map((r) => ({
    periodo: r.periodo,
    sector,
    salario_via: r.salarioVia,
    ipc_via: r.ipcVia,
    indice_real: r.real,
    real_via: r.realVia,
    base: basePeriodo,
  }))

  const baseOptions = useMemo(() => {
    const periodos = (seriesBySector.total ?? []).map((p) => p.periodo)
    return periodos.filter((p) => p >= '2016-12')
  }, [seriesBySector.total])

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Salario real</h1>
          <p className="text-muted-foreground text-xs">
            Índice de salarios deflactado por el IPC nacional. Base{' '}
            {formatPeriodoMes(basePeriodo)} = 100. El índice de salarios se publica
            con un mes de rezago respecto del IPC; las series se alinean por período.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        {lastBySector.map(({ id, last }) => (
          <KpiSlot
            key={id}
            label={`${SALARIO_SECTOR_LABEL[id]} · real interanual`}
            loading={loading}
            error={error}
            empty={!loading && !error && last?.realVia == null}
            value={last?.realVia ?? undefined}
            format="number"
            unit="%"
            footer={
              last
                ? `${formatPeriodoMes(last.periodo)} · índice ${formatNumber(last.realRebased)}`
                : undefined
            }
            sources={SOURCE_BADGES}
            asOf={lastFecha}
            panelKey={`salario-real-kpi-${id}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={INFLATION_RANGES}
          value={range}
          onChange={(id) => setRange(id as ChartRange)}
          aria-label="Rango"
        />
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase">
            Base
            <select
              value={basePeriodo}
              onChange={(e) => setBase(e.target.value)}
              className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
            >
              {baseOptions.map((periodo) => (
                <option key={periodo} value={periodo}>
                  {formatPeriodoMes(periodo)}
                </option>
              ))}
            </select>
          </label>
          <DownloadCsvButton filename="salario-real.csv" rows={csvRows} />
        </div>
      </div>

      <DashboardPanel
        title="Índice de salario real"
        description={`Salarios / IPC nacional, base ${formatPeriodoMes(basePeriodo)} = 100`}
        panelKey="salario-real-indice"
        loading={loading}
        error={error ? 'No se pudo cargar el salario real' : null}
        empty={!loading && !error && chartSeries.every((s) => s.data.length === 0)}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart series={chartSeries} height={320} />
      </DashboardPanel>

      <DashboardPanel
        title="Salario e IPC interanual"
        description="Variación interanual del salario y del IPC en el mismo mes"
        panelKey="salario-real-tabla"
        loading={loading}
        error={error ? 'No se pudo cargar el salario real' : null}
        empty={!loading && !error && tableRows.length === 0}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value as SalarioSectorId)}
            className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
          >
            {SALARIO_SECTORES.map((id) => (
              <option key={id} value={id}>
                {SALARIO_SECTOR_LABEL[id]}
              </option>
            ))}
          </select>
        }
      >
        <HistorialTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'periodo', desc: true }]}
        />
      </DashboardPanel>

      <SourceMetaBlock
        meta={{
          agency: SALARIOS_SOURCE.name,
          url: SALARIOS_ENDPOINT,
          frequency: 'Mensual',
          unit: 'índice',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        IPC nacional de referencia: {IPC_ENDPOINTS.meta}. Último mes común:{' '}
        {formatPeriodoMes(lastPeriodo)}.
      </p>
    </div>
  )
}
