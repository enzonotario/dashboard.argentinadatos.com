import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { MetricCard } from '@/components/metrics/MetricCard'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { Badge } from '@/components/ui/badge'
import { DetailPageShell } from '@/features/gobierno/components/DetailPageShell'
import { PresupuestoBarras } from '@/features/gobierno/components/PresupuestoBarras'
import {
  amountPctPib,
  cerByYearFromEjecucion,
  CER_INTERVENED_NOTE,
  formatPresupuestoMillones,
  formatShare,
  pibByYear,
  shareOfTotal,
  PRESUPUESTO_MILLONES_NOTE,
  PRESUPUESTO_PIB_MISSING_NOTE,
  stackedPercentAxisMax,
  toConstantPesos,
  yearDate,
} from '@/features/gobierno/lib/presupuesto'
import {
  JURISDICCION_TOP,
  NINEZ_TOP_PROGRAMAS,
  PROYECTO_2027_DEFLACION_NOTE,
  RECURSOS_FIGURATIVAS_NOTE,
  latestProyecto,
  leyAprobadaLabel,
  tramiteTexto,
  ninezPorJurisdiccion,
  ninezProgramaDetalle,
  ninezProgramaLabel,
  nominalChangePct,
  proyectoFinalidadYear,
  seguridadSocialShare,
} from '@/features/gobierno/lib/presupuesto-proyecto'
import {
  usePresupuestoEjecucion,
  usePresupuestoProyecto,
  usePresupuestoProyectoFinalidad,
  usePresupuestoProyectoIncisos,
  usePresupuestoProyectoJurisdicciones,
  usePresupuestoProyectoNinez,
  usePresupuestoProyectoRecursos,
} from '@/hooks/gobierno'
import { formatDate } from '@/lib/format'
import { PRESUPUESTO_SOURCES } from '@/services/presupuesto'
import type { PresupuestoProyectoTotal } from '@/types/presupuesto-proyecto'

const SOURCE_BADGES = [PRESUPUESTO_SOURCES.proyecto]
const SOURCE_FOOTER =
  'Ministerio de Economía – Presupuesto Ciudadano (ONP)'

type CreditUnidad = 'pib' | 'constante' | 'nominal'
type RecursoUnidad = 'share' | 'nominal'

const CREDIT_UNIDAD_TABS: { id: CreditUnidad; label: string }[] = [
  { id: 'pib', label: '% del PIB' },
  { id: 'constante', label: 'Pesos constantes' },
  { id: 'nominal', label: 'Nominal' },
]

const RECURSO_UNIDAD_TABS: { id: RecursoUnidad; label: string }[] = [
  { id: 'share', label: '% del total' },
  { id: 'nominal', label: 'Nominal' },
]

export function PresupuestoProyectoPage() {
  const proyecto = usePresupuestoProyecto()
  const finalidad = usePresupuestoProyectoFinalidad()
  const jurisdicciones = usePresupuestoProyectoJurisdicciones()
  const incisos = usePresupuestoProyectoIncisos()
  const recursos = usePresupuestoProyectoRecursos()
  const ninez = usePresupuestoProyectoNinez()
  const ejecucion = usePresupuestoEjecucion()

  const [creditUnidad, setCreditUnidad] = useState<CreditUnidad>('pib')
  const [recursoUnidad, setRecursoUnidad] = useState<RecursoUnidad>('share')
  const [selectedYearOverride, setSelectedYearOverride] = useState<number | null>(null)
  const [selectedFinalidadId, setSelectedFinalidadId] = useState<number>(3)

  const latest = latestProyecto(proyecto.data)
  const latestYear = latest?.anio ?? 2027
  const selectedYear = selectedYearOverride ?? latestYear
  const previousYear = selectedYear - 1

  const pibMap = useMemo(() => pibByYear(ejecucion.data), [ejecucion.data])
  const cerMap = useMemo(() => {
    const map = cerByYearFromEjecucion(ejecucion.data)
    for (const row of proyecto.data?.totales ?? []) {
      if (row.cerPromedioAnio != null && Number.isFinite(row.cerPromedioAnio)) {
        map.set(row.anio, row.cerPromedioAnio)
      }
    }
    return map
  }, [ejecucion.data, proyecto.data])

  const cerRefYear = useMemo(() => {
    const years = [...cerMap.keys()].filter((year) => year <= 2026)
    return years.length > 0 ? Math.max(...years) : null
  }, [cerMap])
  const cerRef = cerRefYear != null ? (cerMap.get(cerRefYear) ?? null) : null

  const latestFinalidad = proyectoFinalidadYear(finalidad.data?.serie, latestYear)
  const seguridadShare = seguridadSocialShare(latestFinalidad)

  const comparisonRows = useMemo(
    () => (proyecto.data?.totales ?? []).filter((row) => row.anio <= 2026),
    [proyecto.data],
  )
  const prorrogados = comparisonRows
    .filter((row) => row.leyAprobada === false)
    .map((row) => row.anio)

  const scaleAmount = (row: PresupuestoProyectoTotal, value: number | undefined) => {
    if (value == null) return null
    if (creditUnidad === 'nominal') return value
    if (creditUnidad === 'pib') return amountPctPib(value, pibMap.get(row.anio))
    return toConstantPesos(value, cerMap.get(row.anio), cerRef)
  }

  const comparisonPoints = (
    pick: (row: PresupuestoProyectoTotal) => number | undefined,
  ) =>
    comparisonRows
      .map((row) => {
        const value = scaleAmount(row, pick(row))
        return value == null ? null : { date: yearDate(row.anio), value }
      })
      .filter((point): point is { date: string; value: number } => point != null)

  const comparisonSeries = [
    {
      id: 'proyecto',
      name: 'Gasto del proyecto',
      type: 'bar' as const,
      data: comparisonPoints((row) => row.gastoTotal),
    },
    {
      id: 'credito-inicial',
      name: 'Crédito inicial',
      type: 'bar' as const,
      data: comparisonPoints((row) => row.creditoInicialEjecucion),
    },
    {
      id: 'devengado',
      name: 'Devengado',
      type: 'bar' as const,
      data: comparisonPoints((row) => row.devengado),
    },
  ]

  const comparisonPibMax = useMemo(() => {
    if (creditUnidad !== 'pib') return 0
    let max = 0
    for (const row of comparisonRows) {
      for (const amount of [row.gastoTotal, row.creditoInicialEjecucion, row.devengado]) {
        const value = amountPctPib(amount, pibMap.get(row.anio))
        if (value != null) max = Math.max(max, value)
      }
    }
    return max
  }, [comparisonRows, creditUnidad, pibMap])

  const formatCredit = (value: number) =>
    creditUnidad === 'pib' ? formatShare(value) : formatPresupuestoMillones(value)

  const creditTabs = CREDIT_UNIDAD_TABS.map((tab) =>
    tab.id === 'constante'
      ? {
          ...tab,
          label:
            cerRefYear != null ? `Pesos constantes de ${cerRefYear}` : tab.label,
        }
      : tab,
  )

  const selectedFinalidadYear = proyectoFinalidadYear(
    finalidad.data?.serie,
    selectedYear,
  )
  const previousFinalidadYear = proyectoFinalidadYear(
    finalidad.data?.serie,
    previousYear,
  )
  const selectedFinalidad = selectedFinalidadYear?.finalidades.find(
    (item) => item.id === selectedFinalidadId,
  )
  const previousFinalidad = previousFinalidadYear?.finalidades.find(
    (item) => item.id === selectedFinalidadId,
  )

  const finalidadBars = [...(selectedFinalidadYear?.finalidades ?? [])]
    .sort((a, b) => b.credito - a.credito)
    .map((item) => {
      const prev = previousFinalidadYear?.finalidades.find((row) => row.id === item.id)
      return {
        id: String(item.id),
        nombre: item.nombre,
        valor: item.credito,
        cambioNominal: nominalChangePct(item.credito, prev?.credito),
      }
    })

  const funcionBars = [...(selectedFinalidad?.funciones ?? [])]
    .sort((a, b) => b.credito - a.credito)
    .map((item) => {
      const prev = previousFinalidad?.funciones.find((row) => row.id === item.id)
      return {
        id: String(item.id),
        nombre: item.nombre,
        valor: item.credito,
        cambioNominal: nominalChangePct(item.credito, prev?.credito),
      }
    })

  const selectedJurisdicciones = jurisdicciones.data?.serie.find(
    (row) => row.anio === selectedYear,
  )
  const previousJurisdicciones = jurisdicciones.data?.serie.find(
    (row) => row.anio === previousYear,
  )
  const jurisdiccionBars = [...(selectedJurisdicciones?.jurisdicciones ?? [])]
    .sort((a, b) => b.credito - a.credito)
    .map((item) => {
      const prev = previousJurisdicciones?.jurisdicciones.find((row) => row.id === item.id)
      return {
        id: item.id,
        nombre: item.nombre,
        valor: item.credito,
        cambioNominal: nominalChangePct(item.credito, prev?.credito),
      }
    })

  const selectedIncisos = incisos.data?.serie.find((row) => row.anio === selectedYear)
  const previousIncisos = incisos.data?.serie.find((row) => row.anio === previousYear)
  const incisoBars = [...(selectedIncisos?.incisos ?? [])]
    .sort((a, b) => b.credito - a.credito)
    .map((item) => {
      const prev = previousIncisos?.incisos.find((row) => row.id === item.id)
      return {
        id: item.id,
        nombre: item.nombre,
        valor: item.credito,
        cambioNominal: nominalChangePct(item.credito, prev?.credito),
      }
    })

  const recursoTipoIds = useMemo(() => {
    const names = new Map<string, string>()
    for (const year of recursos.data?.serie ?? []) {
      for (const tipo of year.tipos) names.set(tipo.id, tipo.nombre)
    }
    return [...names.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [recursos.data])

  const recursoSeries = recursoTipoIds.map(([id, nombre]) => ({
    id,
    name: nombre,
    type: 'bar' as const,
    stack: 'recursos',
    data: (recursos.data?.serie ?? []).map((year) => {
      const item = year.tipos.find((tipo) => tipo.id === id)
      const monto = item?.monto ?? 0
      if (recursoUnidad === 'nominal') {
        return { date: yearDate(year.anio), value: monto }
      }
      const total = year.tipos.reduce((sum, tipo) => sum + tipo.monto, 0)
      return { date: yearDate(year.anio), value: shareOfTotal(monto, total) ?? 0 }
    }),
  }))

  const formatRecurso = (value: number) =>
    recursoUnidad === 'share' ? formatShare(value) : formatPresupuestoMillones(value)

  const hasFigurativas = (recursos.data?.serie ?? []).some(
    (year) => year.figurativas != null,
  )

  const ninezProgramas = [...(ninez.data?.programas ?? [])]
    .filter((program) => program.creditoPonderado > 0)
    .sort((a, b) => b.creditoPonderado - a.creditoPonderado)
  const ninezTop = ninezProgramas.slice(0, NINEZ_TOP_PROGRAMAS).map((program) => ({
    id: `${program.saf}-${program.programa}`,
    nombre: ninezProgramaLabel(program),
    valor: program.creditoPonderado,
    detalle: ninezProgramaDetalle(program),
    children: [...(program.subprogramas ?? [])]
      .filter((item) => item.creditoPonderado > 0)
      .sort((a, b) => b.creditoPonderado - a.creditoPonderado)
      .map((item) => ({
        id: `${program.saf}-${program.programa}-${item.id}`,
        nombre: item.nombre,
        valor: item.creditoPonderado,
      })),
  }))
  const ninezJurisdicciones = ninezPorJurisdiccion(ninez.data).map((row) => ({
    id: row.jurisdiccion,
    nombre: row.jurisdiccion,
    valor: row.creditoPonderado,
  }))

  const years = finalidad.data?.serie.map((row) => row.anio) ?? proyecto.data?.anios ?? []

  const totalesRows = useMemo(
    () => [...(proyecto.data?.totales ?? [])].reverse(),
    [proyecto.data],
  )
  const totalesColumns = useMemo<ColumnDef<PresupuestoProyectoTotal>[]>(
    () => [
      { accessorKey: 'anio', header: 'Año' },
      {
        accessorKey: 'gastoTotal',
        header: 'Gasto',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'recursosTotal',
        header: 'Recursos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'resultado',
        header: 'Resultado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'leyAprobada',
        header: 'Ley',
        cell: ({ row }) =>
          leyAprobadaLabel(row.original.leyAprobada, tramiteTexto(row.original)),
      },
      {
        accessorKey: 'creditoInicialEjecucion',
        header: 'Crédito inicial',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const value = getValue<number | undefined>()
          return value == null ? '—' : formatPresupuestoMillones(value)
        },
      },
      {
        accessorKey: 'devengado',
        header: 'Devengado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const value = getValue<number | undefined>()
          return value == null ? '—' : formatPresupuestoMillones(value)
        },
      },
    ],
    [],
  )

  const csvRows = totalesRows.map((row) => ({
    anio: row.anio,
    gastoTotal: row.gastoTotal,
    recursosTotal: row.recursosTotal,
    resultado: row.resultado,
    leyAprobada:
      row.leyAprobada == null ? '' : row.leyAprobada ? 'sí' : 'no',
    creditoInicialEjecucion: row.creditoInicialEjecucion ?? '',
    devengado: row.devengado ?? '',
    cerPromedioAnio: row.cerPromedioAnio,
  }))

  const finalidadHistorial = useMemo(() => {
    const rows: Array<{
      anio: number
      finalidad: string
      funcion: string
      credito: number
    }> = []
    for (const year of finalidad.data?.serie ?? []) {
      for (const item of year.finalidades) {
        for (const funcion of item.funciones) {
          rows.push({
            anio: year.anio,
            finalidad: item.nombre,
            funcion: funcion.nombre,
            credito: funcion.credito,
          })
        }
      }
    }
    return rows.reverse()
  }, [finalidad.data])

  const jurisdiccionHistorial = useMemo(() => {
    const rows: Array<{ anio: number; jurisdiccion: string; credito: number }> = []
    for (const year of jurisdicciones.data?.serie ?? []) {
      for (const item of year.jurisdicciones) {
        rows.push({
          anio: year.anio,
          jurisdiccion: item.nombre,
          credito: item.credito,
        })
      }
    }
    return rows.reverse()
  }, [jurisdicciones.data])

  const incisoHistorial = useMemo(() => {
    const rows: Array<{ anio: number; inciso: string; credito: number }> = []
    for (const year of incisos.data?.serie ?? []) {
      for (const item of year.incisos) {
        rows.push({ anio: year.anio, inciso: item.nombre, credito: item.credito })
      }
    }
    return rows.reverse()
  }, [incisos.data])

  const recursoHistorial = useMemo(() => {
    const rows: Array<{
      anio: number
      tipo: string
      monto: number
      figurativas: number | ''
    }> = []
    for (const year of recursos.data?.serie ?? []) {
      for (const tipo of year.tipos) {
        rows.push({
          anio: year.anio,
          tipo: tipo.nombre,
          monto: tipo.monto,
          figurativas: year.figurativas ?? '',
        })
      }
    }
    return rows.reverse()
  }, [recursos.data])

  const ninezHistorial = ninezProgramas.flatMap((program) => {
    const programa = ninezProgramaLabel(program)
    const rows = [
      {
        programa,
        subprograma: '',
        saf: program.saf,
        creditoPonderado: program.creditoPonderado,
        credito: program.credito,
        ponderador: program.ponderador,
      },
    ]
    for (const item of program.subprogramas ?? []) {
      rows.push({
        programa,
        subprograma: item.nombre,
        saf: program.saf,
        creditoPonderado: item.creditoPonderado,
        credito: item.credito ?? item.creditoPonderado,
        ponderador: program.ponderador,
      })
    }
    return rows
  })

  const loading =
    proyecto.isLoading ||
    finalidad.isLoading ||
    ninez.isLoading ||
    ejecucion.isLoading
  const error =
    proyecto.isError || finalidad.isError
      ? 'No se pudo cargar el proyecto de presupuesto'
      : null

  const latestTramite = tramiteTexto(latest)
  const yearsMissingPib = comparisonRows.some((row) => !pibMap.has(row.anio))
  const changeNote =
    selectedYear === 2027 || previousYear === 2027
      ? PROYECTO_2027_DEFLACION_NOTE
      : `Variación nominal respecto de ${previousYear}.`

  const yearSelector = (
    <label className="text-muted-foreground flex items-center gap-2 font-mono text-[10px] uppercase">
      Año
      <select
        className="border-border bg-background text-foreground h-7 rounded-sm border px-1.5 font-mono text-[11px]"
        value={selectedYear}
        onChange={(event) => setSelectedYearOverride(Number(event.target.value))}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <DetailPageShell
      title="Presupuesto 2027"
      description="Presupuesto de la administración nacional 2027, sancionado el 22/12/2026. Los montos son los del proyecto de ley, no de la ejecución."
      meta={{
        agency: 'ArgentinaDatos',
        url: PRESUPUESTO_SOURCES.proyecto.url,
        frequency: 'Anual',
        unit: 'millones de pesos',
        lastDataDate: proyecto.data?.actualizado ?? null,
      }}
      csvFilename="presupuesto-proyecto.csv"
      csvRows={csvRows}
      chartLoading={loading}
      chartError={error}
      chartEmpty={!loading && !error && comparisonSeries[0]!.data.length === 0}
      historialTitle="Totales del proyecto"
      historial={
        <HistorialTable
          data={totalesRows}
          columns={totalesColumns}
          initialSorting={[{ id: 'anio', desc: true }]}
        />
      }
      kpis={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 px-0.5">
            <Badge variant="outline">Proyecto de ley</Badge>
            <Badge variant="secondary">
              {leyAprobadaLabel(latest?.leyAprobada ?? null, latestTramite)}
            </Badge>
            <span className="text-muted-foreground font-mono text-[10px]">
              {latestYear}
            </span>
          </div>
          {latestTramite ? (
            <p className="text-muted-foreground px-0.5 font-mono text-[10px]">
              {latestTramite}
            </p>
          ) : null}
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <MetricCard
                  label="Gasto total"
                  panelKey="proyecto-gasto-total"
                  value={latest?.gastoTotal ?? 0}
                  format="presupuestoMillones"
                  footer={`Proyecto ${latestYear}`}
                  sources={SOURCE_BADGES}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <MetricCard
                  label="Recursos"
                  panelKey="proyecto-recursos"
                  value={latest?.recursosTotal ?? 0}
                  format="presupuestoMillones"
                  footer="Sin contribuciones figurativas"
                  sources={[PRESUPUESTO_SOURCES.proyectoRecursos]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <MetricCard
                  label="Resultado"
                  panelKey="proyecto-resultado"
                  value={latest?.resultado ?? 0}
                  format="presupuestoMillones"
                  footer="Recursos menos gasto"
                  sources={SOURCE_BADGES}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={6}>
                <MetricCard
                  label="Seguridad social"
                  panelKey="proyecto-seguridad-social"
                  value={seguridadShare ?? 0}
                  format="number"
                  unit=" %"
                  footer={`Participación en el gasto ${latestYear}`}
                  sources={[PRESUPUESTO_SOURCES.proyectoFinalidad]}
                />
              </DashboardCell>
              <DashboardCell span={6}>
                <MetricCard
                  label="Niñez ponderado"
                  panelKey="proyecto-ninez-pct"
                  value={ninez.data?.pctGasto ?? 0}
                  format="number"
                  unit=" %"
                  footer="% del gasto del proyecto"
                  sources={[PRESUPUESTO_SOURCES.proyectoNinez]}
                />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </div>
      }
      chart={
        <div className="space-y-2">
          <p className="px-1 font-mono text-[11px] font-medium">
            Proyecto vs ejecución · 2018–2026
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <SegmentedTabs
              tabs={creditTabs}
              value={creditUnidad}
              onChange={(id) => setCreditUnidad(id as CreditUnidad)}
              aria-label="Unidad de proyecto versus ejecución"
            />
            <p className="text-muted-foreground font-mono text-[10px]">
              {creditUnidad === 'pib'
                ? '% del PIB'
                : creditUnidad === 'constante'
                  ? cerRefYear != null
                    ? `Pesos constantes de ${cerRefYear}`
                    : 'Pesos constantes'
                  : 'Pesos nominales'}
            </p>
          </div>
          <TimeSeriesChart
            series={comparisonSeries}
            height={280}
            xAxisYearLabels
            unionDates
            yMin={creditUnidad === 'pib' ? 0 : undefined}
            yMax={
              creditUnidad === 'pib' ? stackedPercentAxisMax(comparisonPibMax) : undefined
            }
            formatValue={formatCredit}
            yAxisFormatter={formatCredit}
            tooltipFormatter={(date, items) => {
              const year = Number(date.slice(0, 4))
              const note = prorrogados.includes(year)
                ? '<br/>Sin ley aprobada · presupuesto prorrogado'
                : ''
              const lines = items
                .map((item) => `${item.seriesName}: ${formatCredit(item.value)}`)
                .join('<br/>')
              return `<strong>${year}</strong><br/>${lines}${note}`
            }}
          />
          {prorrogados.length > 0 ? (
            <p className="text-muted-foreground px-1 font-mono text-[10px]">
              {prorrogados.join(' y ')}: sin ley aprobada; el presupuesto se prorrogó.
            </p>
          ) : null}
          {creditUnidad === 'pib' && yearsMissingPib ? (
            <p className="text-muted-foreground px-1 font-mono text-[10px]">
              {PRESUPUESTO_PIB_MISSING_NOTE}
            </p>
          ) : null}
          {creditUnidad === 'constante' ? (
            <p className="text-muted-foreground px-1 font-mono text-[10px]">
              {PRESUPUESTO_MILLONES_NOTE} {CER_INTERVENED_NOTE}
            </p>
          ) : null}
        </div>
      }
      afterChart={
        <div className="space-y-3">
          <DashboardPanel
            title="Composición por finalidad"
            description={`${selectedYear} · variación nominal vs ${previousYear}`}
            panelKey="proyecto-finalidad"
            sources={[PRESUPUESTO_SOURCES.proyectoFinalidad]}
            updatedAt={finalidad.data?.actualizado}
            loading={finalidad.isLoading}
            error={finalidad.isError ? 'No se pudo cargar la finalidad del proyecto' : null}
            empty={!finalidad.isLoading && finalidadBars.length === 0}
            actions={
              <HistorialDialog
                title="Proyecto por finalidad y función"
                csvFilename="presupuesto-proyecto-finalidad.csv"
                csvRows={finalidadHistorial}
                sources={[PRESUPUESTO_SOURCES.proyectoFinalidad]}
                updatedAt={finalidad.data?.actualizado}
              >
                <HistorialTable
                  data={finalidadHistorial}
                  columns={[
                    { accessorKey: 'anio', header: 'Año' },
                    { accessorKey: 'finalidad', header: 'Finalidad' },
                    { accessorKey: 'funcion', header: 'Función' },
                    {
                      accessorKey: 'credito',
                      header: 'Crédito',
                      meta: { align: 'right', numeric: true },
                      cell: ({ getValue }) =>
                        formatPresupuestoMillones(getValue<number>()),
                    },
                  ]}
                  initialSorting={[{ id: 'anio', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <div className="space-y-3">
              {yearSelector}
              <p className="text-muted-foreground font-mono text-[10px]">{changeNote}</p>
              <div className="flex flex-wrap gap-1">
                {(selectedFinalidadYear?.finalidades ?? []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedFinalidadId(item.id)}
                    className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] ${
                      item.id === selectedFinalidadId
                        ? 'border-foreground bg-muted'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    {item.nombre}
                  </button>
                ))}
              </div>
              <PresupuestoBarras rows={finalidadBars} />
              <p className="text-muted-foreground font-mono text-[10px] uppercase">
                Funciones · {selectedFinalidad?.nombre ?? 'Finalidad'}
              </p>
              <PresupuestoBarras rows={funcionBars} />
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Composición por jurisdicción"
            description={`${selectedYear} · top ${JURISDICCION_TOP}`}
            panelKey="proyecto-jurisdicciones"
            sources={[PRESUPUESTO_SOURCES.proyectoJurisdicciones]}
            updatedAt={jurisdicciones.data?.actualizado}
            loading={jurisdicciones.isLoading}
            error={
              jurisdicciones.isError
                ? 'No se pudo cargar las jurisdicciones del proyecto'
                : null
            }
            empty={!jurisdicciones.isLoading && jurisdiccionBars.length === 0}
            actions={
              <div className="flex items-center gap-1">
                {jurisdiccionBars.length > JURISDICCION_TOP ? (
                  <HistorialDialog
                    title={`Jurisdicciones ${selectedYear}`}
                    triggerLabel="Ver todos"
                    csvFilename="presupuesto-proyecto-jurisdicciones.csv"
                    csvRows={jurisdiccionBars.map((row) => ({
                      jurisdiccion: row.nombre,
                      credito: row.valor,
                      cambioNominal: row.cambioNominal,
                    }))}
                    sources={[PRESUPUESTO_SOURCES.proyectoJurisdicciones]}
                    updatedAt={jurisdicciones.data?.actualizado}
                  >
                    <div className="overflow-auto p-3">
                      <PresupuestoBarras rows={jurisdiccionBars} />
                    </div>
                  </HistorialDialog>
                ) : null}
                <HistorialDialog
                  title="Proyecto por jurisdicción"
                  csvFilename="presupuesto-proyecto-jurisdicciones.csv"
                  csvRows={jurisdiccionHistorial}
                  sources={[PRESUPUESTO_SOURCES.proyectoJurisdicciones]}
                  updatedAt={jurisdicciones.data?.actualizado}
                >
                  <HistorialTable
                    data={jurisdiccionHistorial}
                    columns={[
                      { accessorKey: 'anio', header: 'Año' },
                      { accessorKey: 'jurisdiccion', header: 'Jurisdicción' },
                      {
                        accessorKey: 'credito',
                        header: 'Crédito',
                        meta: { align: 'right', numeric: true },
                        cell: ({ getValue }) =>
                          formatPresupuestoMillones(getValue<number>()),
                      },
                    ]}
                    initialSorting={[{ id: 'anio', desc: true }]}
                  />
                </HistorialDialog>
              </div>
            }
          >
            <div className="space-y-3">
              {yearSelector}
              <p className="text-muted-foreground font-mono text-[10px]">{changeNote}</p>
              <PresupuestoBarras rows={jurisdiccionBars.slice(0, JURISDICCION_TOP)} />
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Composición por inciso"
            description={`${selectedYear} · variación nominal vs ${previousYear}`}
            panelKey="proyecto-incisos"
            sources={[PRESUPUESTO_SOURCES.proyectoIncisos]}
            updatedAt={incisos.data?.actualizado}
            loading={incisos.isLoading}
            error={incisos.isError ? 'No se pudo cargar los incisos del proyecto' : null}
            empty={!incisos.isLoading && incisoBars.length === 0}
            actions={
              <HistorialDialog
                title="Proyecto por inciso"
                csvFilename="presupuesto-proyecto-incisos.csv"
                csvRows={incisoHistorial}
                sources={[PRESUPUESTO_SOURCES.proyectoIncisos]}
                updatedAt={incisos.data?.actualizado}
              >
                <HistorialTable
                  data={incisoHistorial}
                  columns={[
                    { accessorKey: 'anio', header: 'Año' },
                    { accessorKey: 'inciso', header: 'Inciso' },
                    {
                      accessorKey: 'credito',
                      header: 'Crédito',
                      meta: { align: 'right', numeric: true },
                      cell: ({ getValue }) =>
                        formatPresupuestoMillones(getValue<number>()),
                    },
                  ]}
                  initialSorting={[{ id: 'anio', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <div className="space-y-3">
              {yearSelector}
              <p className="text-muted-foreground font-mono text-[10px]">{changeNote}</p>
              <PresupuestoBarras rows={incisoBars} />
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Recursos del proyecto"
            description={
              recursoUnidad === 'share' ? 'Por tipo · % del total' : 'Por tipo · pesos nominales'
            }
            panelKey="proyecto-recursos-tipo"
            sources={[PRESUPUESTO_SOURCES.proyectoRecursos]}
            updatedAt={recursos.data?.actualizado}
            loading={recursos.isLoading}
            error={recursos.isError ? 'No se pudo cargar los recursos del proyecto' : null}
            empty={!recursos.isLoading && recursoSeries.every((s) => s.data.length === 0)}
            actions={
              <HistorialDialog
                title="Recursos del proyecto"
                csvFilename="presupuesto-proyecto-recursos.csv"
                csvRows={recursoHistorial}
                sources={[PRESUPUESTO_SOURCES.proyectoRecursos]}
                updatedAt={recursos.data?.actualizado}
              >
                <HistorialTable
                  data={recursoHistorial}
                  columns={[
                    { accessorKey: 'anio', header: 'Año' },
                    { accessorKey: 'tipo', header: 'Tipo' },
                    {
                      accessorKey: 'monto',
                      header: 'Monto',
                      meta: { align: 'right', numeric: true },
                      cell: ({ getValue }) =>
                        formatPresupuestoMillones(getValue<number>()),
                    },
                  ]}
                  initialSorting={[{ id: 'anio', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <SegmentedTabs
                tabs={RECURSO_UNIDAD_TABS}
                value={recursoUnidad}
                onChange={(id) => setRecursoUnidad(id as RecursoUnidad)}
                aria-label="Unidad de recursos del proyecto"
              />
              <p className="text-muted-foreground font-mono text-[10px]">
                {recursoUnidad === 'share' ? '% del total' : 'Pesos nominales'}
              </p>
            </div>
            <TimeSeriesChart
              series={recursoSeries}
              height={280}
              xAxisYearLabels
              unionDates
              yMin={recursoUnidad === 'share' ? 0 : undefined}
              yMax={recursoUnidad === 'share' ? 100 : undefined}
              formatValue={formatRecurso}
              yAxisFormatter={formatRecurso}
            />
            <p className="text-muted-foreground mt-2 font-mono text-[10px]">
              {recursoUnidad === 'nominal' ? `${PRESUPUESTO_MILLONES_NOTE} ` : null}
              {hasFigurativas ? RECURSOS_FIGURATIVAS_NOTE : null}
            </p>
          </DashboardPanel>

          <DashboardPanel
            title="Niñez y adolescencia 2027"
            description="Crédito ponderado del proyecto"
            panelKey="proyecto-ninez"
            sources={[PRESUPUESTO_SOURCES.proyectoNinez]}
            updatedAt={ninez.data?.actualizado}
            loading={ninez.isLoading}
            error={ninez.isError ? 'No se pudo cargar el presupuesto de niñez' : null}
            empty={!ninez.isLoading && ninezTop.length === 0}
            actions={
              <HistorialDialog
                title="Programas de niñez 2027"
                csvFilename="presupuesto-proyecto-ninez.csv"
                csvRows={ninezHistorial}
                sources={[PRESUPUESTO_SOURCES.proyectoNinez]}
                updatedAt={ninez.data?.actualizado}
              >
                <HistorialTable
                  data={ninezHistorial}
                  columns={[
                    { accessorKey: 'programa', header: 'Programa' },
                    { accessorKey: 'subprograma', header: 'Subprograma' },
                    { accessorKey: 'saf', header: 'SAF' },
                    {
                      accessorKey: 'creditoPonderado',
                      header: 'Ponderado',
                      meta: { align: 'right', numeric: true },
                      cell: ({ getValue }) =>
                        formatPresupuestoMillones(getValue<number>()),
                    },
                    {
                      accessorKey: 'credito',
                      header: 'Crédito',
                      meta: { align: 'right', numeric: true },
                      cell: ({ getValue }) =>
                        formatPresupuestoMillones(getValue<number>()),
                    },
                  ]}
                />
              </HistorialDialog>
            }
          >
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground font-mono text-[10px] uppercase">
                    Total ponderado
                  </p>
                  <p className="font-mono text-sm tabular-nums">
                    {ninez.data
                      ? formatPresupuestoMillones(ninez.data.totalPonderado)
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-mono text-[10px] uppercase">
                    % del gasto
                  </p>
                  <p className="font-mono text-sm tabular-nums">
                    {ninez.data ? formatShare(ninez.data.pctGasto) : '—'}
                  </p>
                </div>
              </div>
              <p className="text-muted-foreground font-mono text-[10px] uppercase">
                Principales programas
              </p>
              <PresupuestoBarras rows={ninezTop} />
              <p className="text-muted-foreground font-mono text-[10px] uppercase">
                Por jurisdicción
              </p>
              <PresupuestoBarras rows={ninezJurisdicciones} />
            </div>
          </DashboardPanel>
        </div>
      }
      extra={
        <p className="text-muted-foreground font-mono text-[10px]">
          Fuente: ArgentinaDatos, {SOURCE_FOOTER}.
          {proyecto.data?.actualizado
            ? ` Actualizado: ${formatDate(proyecto.data.actualizado)}.`
            : ''}
          {proyecto.data?.nota ? ` ${proyecto.data.nota}` : ''}
          {` Montos en millones de pesos, salvo porcentajes. ${PRESUPUESTO_MILLONES_NOTE}`}
        </p>
      }
    />
  )
}
