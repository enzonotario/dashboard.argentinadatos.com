import { useMemo } from 'react'
import { Briefcase, ChartBar, Users, UsersThree } from '@phosphor-icons/react'
import { GapBarChart } from '@/components/charts/GapBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  formatAxisRate,
  formatQuarter,
  formatRate,
  formatThousands,
  pctChange,
  ppChange,
  quarterDate,
  quarterPoints,
  quarterTooltip,
  windowPoints,
  yearAgo,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import {
  LaborCrossLink,
  LaborFootnote,
  LaborNote,
  LaborSourceNotes,
  ProvisionalNote,
  QuarterKpi,
} from '@/features/shared/QuarterlyLaborUi'
import { MercadoTrabajoPerfilPanel } from '@/features/sociedad/components/MercadoTrabajoPerfilPanel'
import {
  dimensionNotes,
  groupBars,
  groupSeries,
  informalityBars,
  latestPeriod,
  provisionalMarker,
} from '@/features/sociedad/lib/mercado-trabajo'
import { rangeCutoff, type ChartRange } from '@/features/sociedad/lib/range'
import {
  useMercadoTrabajoDesocupados,
  useMercadoTrabajoGrupos,
  useMercadoTrabajoInformalidad,
  useMercadoTrabajoOcupados,
  useMercadoTrabajoPerfil,
  useMercadoTrabajoPoblacion,
} from '@/hooks/sociedad/useMercadoTrabajo'
import { MERCADO_TRABAJO_SOURCES } from '@/services/mercado-trabajo'

const SOURCE_POBLACION = [MERCADO_TRABAJO_SOURCES.poblacion]
const SOURCE_GRUPOS = [MERCADO_TRABAJO_SOURCES.grupos]
const SOURCE_INFORMALIDAD = [MERCADO_TRABAJO_SOURCES.informalidad]
const SOURCE_OCUPADOS = [MERCADO_TRABAJO_SOURCES.ocupados]
const SOURCE_DESOCUPADOS = [MERCADO_TRABAJO_SOURCES.desocupados]

const PANEL_CONTENT = 'flex min-w-0 flex-col gap-3'
const TWO_COLUMNS = 'grid min-w-0 gap-3 xl:grid-cols-2 [&>*]:min-w-0'

function panelState(loading: boolean, error: boolean, empty: boolean, message: string) {
  return {
    loading,
    error: error ? message : null,
    empty: !loading && !error && empty,
  }
}

export function MercadoTrabajoSections({ range }: { range: ChartRange }) {
  const perfilQuery = useMercadoTrabajoPerfil()
  const poblacionQuery = useMercadoTrabajoPoblacion()
  const gruposQuery = useMercadoTrabajoGrupos()
  const ocupadosQuery = useMercadoTrabajoOcupados()
  const desocupadosQuery = useMercadoTrabajoDesocupados()
  const informalidadQuery = useMercadoTrabajoInformalidad()

  const perfil = perfilQuery.data
  const marker = useMemo(() => provisionalMarker(perfil), [perfil])
  const provisionalDates = useMemo(() => marker.periods.map(quarterDate), [marker])
  const tooltip = useMemo(() => quarterTooltip(formatRate, marker.statusOf), [marker])
  const cutoff = useMemo(
    () => rangeCutoff(range)?.toISOString().slice(0, 10) ?? null,
    [range],
  )

  const poblacion = useMemo(() => poblacionQuery.data ?? [], [poblacionQuery.data])
  const grupos = useMemo(() => gruposQuery.data ?? [], [gruposQuery.data])
  const informalidad = useMemo(
    () => informalidadQuery.data ?? [],
    [informalidadQuery.data],
  )

  const period = useMemo(
    () => latestPeriod(poblacion, perfil?.ultimoPeriodo),
    [poblacion, perfil?.ultimoPeriodo],
  )
  const current = poblacion.find((row) => row.periodo === period)
  const previous = period
    ? poblacion.find((row) => row.periodo === yearAgo(period))
    : undefined

  const informalPeriod = useMemo(
    () => latestPeriod(informalidad, perfil?.ultimoPeriodo),
    [informalidad, perfil?.ultimoPeriodo],
  )
  const informalNow = informalidad.find((row) => row.periodo === informalPeriod)
  const informalBefore = informalPeriod
    ? informalidad.find((row) => row.periodo === yearAgo(informalPeriod))
    : undefined

  const groupPeriod = useMemo(
    () => latestPeriod(grupos, perfil?.ultimoPeriodo),
    [grupos, perfil?.ultimoPeriodo],
  )
  const groupItems = useMemo(
    () => (perfil && groupPeriod ? groupBars(grupos, perfil, groupPeriod) : []),
    [grupos, perfil, groupPeriod],
  )
  const groupChart = useMemo(
    () => (perfil ? groupSeries(grupos, perfil, cutoff) : []),
    [grupos, perfil, cutoff],
  )

  const informalChart = useMemo(
    () => [
      {
        id: 'informalidad',
        name: 'Tasa de informalidad',
        type: 'line' as const,
        showSymbol: true,
        data: windowPoints(
          quarterPoints(informalidad, (row) => row.tasaInformalidad),
          cutoff,
        ),
      },
    ],
    [informalidad, cutoff],
  )
  const informalItems = useMemo(
    () =>
      perfil && informalPeriod
        ? informalityBars(informalidad, perfil, informalPeriod)
        : [],
    [informalidad, perfil, informalPeriod],
  )
  const informalNotes = useMemo(() => {
    const dimension = perfil?.dimensiones.informalidad.find(
      (item) => item.id === 'categoria-ocupacional',
    )
    if (!perfil || !dimension) return []
    const groups = dimension.categorias.flatMap((parent) => {
      const children = dimension.categorias.filter((child) => child.padre === parent.id)
      return children.length > 0
        ? [
            `${parent.nombre} agrupa a ${children.map((child) => child.nombre).join(' y ')}.`,
          ]
        : []
    })
    return [...groups, ...dimensionNotes(perfil, 'informalidad', dimension.categorias)]
  }, [perfil])

  const coverage = perfil?.cobertura?.poblacion
  const informalCoverage = perfil?.cobertura?.informalidad
  const periodLabel = marker.label(period)
  const kpiLoading = poblacionQuery.isLoading
  const kpiError = poblacionQuery.isError
  const provisionalText =
    marker.periods.length > 0
      ? `Datos provisorios: ${marker.periods.map(formatQuarter).join(', ')}.`
      : null

  const groupsLoading = perfilQuery.isLoading || gruposQuery.isLoading
  const groupsError = perfilQuery.isError || gruposQuery.isError
  const informalCategoriesLoading = perfilQuery.isLoading || informalidadQuery.isLoading
  const informalCategoriesError = perfilQuery.isError || informalidadQuery.isError

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <LaborCrossLink to="/economia/puestos-trabajo" label="Ver puestos de trabajo">
        Esta página mide personas en 31 aglomerados urbanos (EPH). Puestos de trabajo
        cubre todo el país y cuenta puestos, que pueden ser varios por persona.
      </LaborCrossLink>

      <DashboardSection
        title="Mercado de trabajo"
        description={`${periodLabel} · 31 aglomerados urbanos${
          coverage
            ? ` · serie desde ${formatQuarter(coverage.desde)} hasta ${formatQuarter(coverage.hasta)}`
            : ''
        }. Las variaciones se calculan ${YOY_LABEL} porque la serie no está desestacionalizada.`}
        icon={Briefcase}
        tone="social"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
            <QuarterKpi
              label="Personas desocupadas"
              panelKey="empleo-kpi-desocupadas"
              kind="thousands"
              value={current?.desocupada}
              change={pctChange(current?.desocupada, previous?.desocupada)}
              invert
              footer={`Tasa de desocupación: ${formatRate(current?.tasas?.desocupacion)}`}
              sources={SOURCE_POBLACION}
              loading={kpiLoading}
              error={kpiError}
            />
            <QuarterKpi
              label="Personas ocupadas"
              panelKey="empleo-kpi-ocupadas"
              kind="thousands"
              value={current?.ocupada}
              change={pctChange(current?.ocupada, previous?.ocupada)}
              footer={`Tasa de empleo: ${formatRate(current?.tasas?.empleo)}`}
              sources={SOURCE_POBLACION}
              loading={kpiLoading}
              error={kpiError}
            />
            <QuarterKpi
              label="Tasa de informalidad"
              panelKey="empleo-kpi-informalidad"
              kind="rate"
              value={informalNow?.tasaInformalidad}
              change={ppChange(
                informalNow?.tasaInformalidad,
                informalBefore?.tasaInformalidad,
              )}
              invert
              footer={
                informalPeriod === period
                  ? `${formatThousands(current?.ocupadaInformal)} personas con empleo informal`
                  : marker.label(informalPeriod)
              }
              sources={SOURCE_INFORMALIDAD}
              loading={informalidadQuery.isLoading}
              error={informalidadQuery.isError}
            />
            <QuarterKpi
              label="Subocupación"
              panelKey="empleo-kpi-subocupacion"
              kind="rate"
              value={current?.tasas?.subocupacion}
              change={ppChange(
                current?.tasas?.subocupacion,
                previous?.tasas?.subocupacion,
              )}
              invert
              footer={`${formatThousands(current?.subocupada)} personas subocupadas`}
              sources={SOURCE_POBLACION}
              loading={kpiLoading}
              error={kpiError}
            />
          </div>
          <LaborFootnote />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Desocupación por sexo y edad"
        description="Tasa de desocupación de cada grupo."
        icon={Users}
        tone="social"
      >
        <div className={TWO_COLUMNS}>
          <DashboardPanel
            title="Desocupación por grupo"
            description={groupPeriod ? marker.label(groupPeriod) : undefined}
            panelKey="empleo-desocupacion-grupos"
            contentClassName={PANEL_CONTENT}
            sources={SOURCE_GRUPOS}
            {...panelState(
              groupsLoading,
              groupsError,
              groupItems.length === 0,
              'No se pudo cargar la desocupación por grupo',
            )}
          >
            {groupPeriod ? (
              <LaborNote>
                La marca vertical indica {formatQuarter(yearAgo(groupPeriod))}. Variación{' '}
                {YOY_LABEL}.
              </LaborNote>
            ) : null}
            <GapBarChart
              layout="stacked"
              items={groupItems}
              valueFormatter={formatRate}
              axisFormatter={formatAxisRate}
            />
            <LaborFootnote />
          </DashboardPanel>

          <DashboardPanel
            title="Evolución de la desocupación por sexo y edad"
            description="Tasa trimestral"
            panelKey="empleo-desocupacion-grupos-serie"
            contentClassName={PANEL_CONTENT}
            sources={SOURCE_GRUPOS}
            {...panelState(
              groupsLoading,
              groupsError,
              groupChart.every((series) => series.data.length === 0),
              'No se pudo cargar la serie por grupo',
            )}
          >
            <TimeSeriesChart
              series={groupChart}
              height={300}
              unionDates
              dateGranularity="quarter"
              spacedQuarterLabels
              formatValue={formatRate}
              yAxisFormatter={formatAxisRate}
              tooltipFormatter={tooltip}
              provisionalDates={provisionalDates}
            />
            {provisionalText ? (
              <ProvisionalNote>{provisionalText}</ProvisionalNote>
            ) : null}
            <LaborFootnote />
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Informalidad laboral"
        description={`Porcentaje de personas ocupadas con empleo informal${
          informalCoverage
            ? `. Disponible desde ${formatQuarter(informalCoverage.desde)}`
            : ''
        }.`}
        icon={ChartBar}
        tone="social"
      >
        <div className={TWO_COLUMNS}>
          <DashboardPanel
            title="Evolución de la informalidad"
            description="Tasa trimestral"
            panelKey="empleo-informalidad-serie"
            contentClassName={PANEL_CONTENT}
            sources={SOURCE_INFORMALIDAD}
            {...panelState(
              informalidadQuery.isLoading,
              informalidadQuery.isError,
              (informalChart[0]?.data.length ?? 0) === 0,
              'No se pudo cargar la serie de informalidad',
            )}
          >
            <TimeSeriesChart
              series={informalChart}
              height={300}
              dateGranularity="quarter"
              spacedQuarterLabels
              formatValue={formatRate}
              yAxisFormatter={formatAxisRate}
              tooltipFormatter={tooltip}
              provisionalDates={provisionalDates}
            />
            {provisionalText ? (
              <ProvisionalNote>{provisionalText}</ProvisionalNote>
            ) : null}
            <LaborFootnote />
          </DashboardPanel>

          <DashboardPanel
            title="Informalidad por categoría ocupacional"
            description={informalPeriod ? marker.label(informalPeriod) : undefined}
            panelKey="empleo-informalidad-categorias"
            contentClassName={PANEL_CONTENT}
            sources={SOURCE_INFORMALIDAD}
            {...panelState(
              informalCategoriesLoading,
              informalCategoriesError,
              informalItems.length === 0,
              'No se pudo cargar la informalidad por categoría',
            )}
          >
            {informalPeriod ? (
              <LaborNote>
                Tasa de informalidad dentro de cada categoría. La marca vertical indica{' '}
                {formatQuarter(yearAgo(informalPeriod))} y la variación es {YOY_LABEL}.
              </LaborNote>
            ) : null}
            <GapBarChart
              layout="stacked"
              items={informalItems}
              valueFormatter={formatRate}
              axisFormatter={formatAxisRate}
            />
            <div className="flex flex-col gap-1">
              {informalNotes.map((note) => (
                <LaborNote key={note}>{note}</LaborNote>
              ))}
            </div>
            <LaborFootnote />
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Perfil de ocupados y desocupados"
        description="Distribución de cada grupo según la dimensión elegida."
        icon={UsersThree}
        tone="social"
      >
        <div className={TWO_COLUMNS}>
          <MercadoTrabajoPerfilPanel
            kind="ocupados"
            title="Perfil de las personas ocupadas"
            panelKey="empleo-perfil-ocupados"
            defaultDimension="rama"
            perfil={perfil}
            rows={ocupadosQuery.data}
            loading={perfilQuery.isLoading || ocupadosQuery.isLoading}
            error={perfilQuery.isError || ocupadosQuery.isError}
            sources={SOURCE_OCUPADOS}
          />
          <MercadoTrabajoPerfilPanel
            kind="desocupados"
            title="Perfil de las personas desocupadas"
            panelKey="empleo-perfil-desocupados"
            defaultDimension="tiempo-busqueda"
            perfil={perfil}
            rows={desocupadosQuery.data}
            loading={perfilQuery.isLoading || desocupadosQuery.isLoading}
            error={perfilQuery.isError || desocupadosQuery.isError}
            sources={SOURCE_DESOCUPADOS}
          />
        </div>
      </DashboardSection>

      <div className="flex flex-col gap-3">
        {provisionalText ? <LaborNote>{provisionalText}</LaborNote> : null}
        <LaborSourceNotes notes={perfil?.notas.map((note) => note.texto) ?? []} />
        <LaborFootnote />
      </div>
    </div>
  )
}
