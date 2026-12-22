import { useMemo, useState } from 'react'
import { Info, Plus, X } from '@phosphor-icons/react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  canastasSearchDefaults,
  canastasSearchSchema,
  useMapSearchState,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { CanastaCrianzaStackedChart } from '@/features/economia/components/CanastaCrianzaStackedChart'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  CANASTAS_DEFAULT_MIEMBROS,
  CANASTAS_FOOTNOTE,
  CANASTAS_HOGAR_TIPO_2_ID,
  CANASTAS_MAX_EDAD,
  CANASTAS_MAX_MIEMBROS,
  CANASTAS_METODOLOGIA_URL,
  CANASTAS_SERIE_XLS_URL,
  CANASTAS_SOURCE_LABEL,
  CANASTA_CRIANZA_TRAMO_LABEL,
  adultSeries,
  classifyHouseholdIncome,
  crianzaTotalSeries,
  decodeMembers,
  defaultHouseholdMembers,
  encodeMembers,
  formatIngresoInput,
  formatSignedPct,
  hogarChange,
  hogarTipo2Label,
  householdAdultEquivalents,
  ipcGbaNivelGeneralVia,
  lastCanasta,
  latestCrianzaByTramo,
  latestHogar,
  parseIngresoInput,
  canastaChange,
  yoySeries,
  type CanastaChartMetric,
  type HouseholdMember,
} from '@/features/economia/lib/canastas'
import { formatPeriodoMes } from '@/features/economia/lib/ipc'
import { filterByRange } from '@/features/economia/lib/range'
import {
  useCanastaCrianza,
  useCanastas,
  useCanastasHogares,
  useCanastasMeta,
} from '@/hooks/economia/use-canastas'
import { useIpcSeries } from '@/hooks/economia/use-ipc'
import { formatArsPrice, formatCurrency, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CANASTAS_SOURCES } from '@/services/canastas'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import { CANASTA_CRIANZA_TRAMOS, type CanastaSexo } from '@/types/canastas'

const SOURCE_SERIES = [CANASTAS_SOURCES.series]
const SOURCE_HOGARES = [CANASTAS_SOURCES.hogares]
const SOURCE_META = [CANASTAS_SOURCES.meta]
const SOURCE_CRIANZA = [CANASTAS_SOURCES.crianza]
const SOURCE_IPC = [CANASTAS_SOURCES.series]
const CRIANZA_COLORS = ['#2563eb', '#0f766e', '#d97706', '#7c3aed']

const selectClassName =
  'border-border bg-background text-foreground h-7 w-full min-w-0 rounded-sm border px-1.5 font-mono text-[11px]'

function kpiFooter(mensual: number | null, interanual: number | null): string {
  return `Mensual ${formatSignedPct(mensual)} · Interanual ${formatSignedPct(interanual)}`
}

function clampEdad(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(CANASTAS_MAX_EDAD, Math.max(0, Math.round(value)))
}

const MEMBER_GRID =
  'grid max-w-full grid-cols-[minmax(5.5rem,10rem)_minmax(6.5rem,7.5rem)_minmax(7.25rem,10.75rem)_1.75rem] items-center gap-1.5'

function incomeVerdict(status: 'indigencia' | 'pobreza' | 'sobre', gap: number): {
  title: string
  detail: string
  className: string
} {
  if (status === 'indigencia') {
    return {
      title: 'Bajo línea de indigencia',
      detail: `Faltan ${formatCurrency(gap)} para cubrir la CBA del hogar.`,
      className: 'border-destructive/40 bg-destructive/10 text-destructive',
    }
  }
  if (status === 'pobreza') {
    return {
      title: 'Bajo línea de pobreza',
      detail: `Faltan ${formatCurrency(gap)} para cubrir la CBT del hogar.`,
      className:
        'border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    }
  }
  return {
    title: 'Sobre la línea de pobreza',
    detail: `El excedente sobre la CBT del hogar es ${formatCurrency(gap)}.`,
    className: 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  }
}

export function CanastasPage() {
  const { search, setSearch } = useMapSearchState(
    canastasSearchSchema,
    canastasSearchDefaults,
  )
  const seriesQuery = useCanastas()
  const metaQuery = useCanastasMeta()
  const hogaresQuery = useCanastasHogares()
  const crianzaQuery = useCanastaCrianza()
  const ipcQuery = useIpcSeries()
  const [range, setRange] = useState<ChartRange>('5A')
  const [metric, setMetric] = useState<CanastaChartMetric>('nominal')

  const series = useMemo(() => seriesQuery.data ?? [], [seriesQuery.data])
  const hogares = useMemo(() => hogaresQuery.data ?? [], [hogaresQuery.data])
  const crianza = useMemo(() => crianzaQuery.data ?? [], [crianzaQuery.data])
  const meta = metaQuery.data
  const last = lastCanasta(series)
  const lastHogar2 = latestHogar(hogares, CANASTAS_HOGAR_TIPO_2_ID)
  const lastFecha = last?.fecha ?? meta?.ultimo.fecha ?? null
  const fechaDates = series.map((row) => row.fecha)
  const lastPeriodo = lastFecha ? lastFecha.slice(0, 7) : null
  const hogarLabel = hogarTipo2Label(meta)

  const members = useMemo(() => {
    return decodeMembers(search.miembros) ?? defaultHouseholdMembers(meta)
  }, [meta, search.miembros])

  const equivalentes = useMemo(
    () => householdAdultEquivalents(meta?.unidadesConsumidoras ?? [], members),
    [members, meta?.unidadesConsumidoras],
  )
  const householdCba =
    last && equivalentes.total > 0 ? last.cba * equivalentes.total : null
  const householdCbt =
    last && equivalentes.total > 0 ? last.cbt * equivalentes.total : null
  const ingreso = search.ingreso
  const incomeResult =
    ingreso != null && householdCba != null && householdCbt != null
      ? classifyHouseholdIncome(ingreso, householdCba, householdCbt)
      : null
  const verdict = incomeResult ? incomeVerdict(incomeResult.status, incomeResult.gap) : null

  const loadingKpi = seriesQuery.isLoading || hogaresQuery.isLoading
  const errorKpi = seriesQuery.isError || hogaresQuery.isError
  const loadingCalc = seriesQuery.isLoading || metaQuery.isLoading
  const errorCalc = seriesQuery.isError || metaQuery.isError

  const adultChart = useMemo(() => {
    return (['cba', 'cbt'] as const).map((field) => ({
      id: field,
      name: field === 'cba' ? 'CBA adulto equivalente' : 'CBT adulto equivalente',
      type: 'line' as const,
      data: filterByRange(adultSeries(series, field, metric), range).map((point) => ({
        date: point.fecha,
        value: point.value,
      })),
    }))
  }, [metric, range, series])

  const ipcYoy = useMemo(
    () => ipcGbaNivelGeneralVia(ipcQuery.data ?? []),
    [ipcQuery.data],
  )
  const vsIpcChart = useMemo(
    () => [
      {
        id: 'cba-yoy',
        name: 'CBA interanual',
        type: 'line' as const,
        data: filterByRange(yoySeries(series, 'cba'), range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
      {
        id: 'cbt-yoy',
        name: 'CBT interanual',
        type: 'line' as const,
        data: filterByRange(yoySeries(series, 'cbt'), range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
      {
        id: 'ipc-gba-yoy',
        name: 'IPC nivel general GBA',
        type: 'line' as const,
        data: filterByRange(ipcYoy, range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
    ],
    [ipcYoy, range, series],
  )

  const latestCrianza = useMemo(() => latestCrianzaByTramo(crianza), [crianza])
  const crianzaLines = useMemo(
    () =>
      CANASTA_CRIANZA_TRAMOS.map((tramo, index) => ({
        id: tramo,
        name: CANASTA_CRIANZA_TRAMO_LABEL[tramo],
        type: 'line' as const,
        color: CRIANZA_COLORS[index],
        data: filterByRange(crianzaTotalSeries(crianza, tramo), range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      })),
    [crianza, range],
  )

  const setMembers = (next: HouseholdMember[]) => {
    const encoded = encodeMembers(next)
    const fallback = encodeMembers(defaultHouseholdMembers(meta))
    setSearch({
      miembros:
        encoded === fallback || encoded === CANASTAS_DEFAULT_MIEMBROS
          ? undefined
          : encoded,
    })
  }

  const metricIsPct = metric !== 'nominal'
  const chartFormat = metricIsPct
    ? (value: number) => `${formatNumber(value)} %`
    : formatArsPrice

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Canastas básicas</h1>
          <p className="text-muted-foreground text-xs">
            Canasta básica alimentaria y total por adulto equivalente en Gran Buenos
            Aires, hogares de referencia y canasta de crianza.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MapKpi
          label={`CBA adulto · ${formatPeriodoMes(lastPeriodo)}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : last ? formatCurrency(last.cba) : '—'
          }
          footer={kpiFooter(canastaChange(series, 'cba', 1), canastaChange(series, 'cba', 12))}
          sources={SOURCE_SERIES}
          panelKey="canastas-kpi-cba-adulto"
        />
        <MapKpi
          label={`CBT adulto · ${formatPeriodoMes(lastPeriodo)}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : last ? formatCurrency(last.cbt) : '—'
          }
          footer={kpiFooter(canastaChange(series, 'cbt', 1), canastaChange(series, 'cbt', 12))}
          sources={SOURCE_SERIES}
          panelKey="canastas-kpi-cbt-adulto"
        />
        <MapKpi
          label={`CBT hogar tipo 2 · ${formatPeriodoMes(lastPeriodo)}`}
          loading={loadingKpi}
          displayValue={
            errorKpi
              ? 'Error al cargar'
              : lastHogar2
                ? formatCurrency(lastHogar2.cbt)
                : '—'
          }
          footer={
            <>
              <span className="block truncate">{hogarLabel}</span>
              <span className="block truncate">
                {kpiFooter(
                  hogarChange(hogares, CANASTAS_HOGAR_TIPO_2_ID, 'cbt', 1),
                  hogarChange(hogares, CANASTAS_HOGAR_TIPO_2_ID, 'cbt', 12),
                )}
              </span>
            </>
          }
          footerTitle={meta?.hogares.find((h) => h.id === CANASTAS_HOGAR_TIPO_2_ID)?.descripcion}
          sources={SOURCE_HOGARES}
          panelKey="canastas-kpi-cbt-hogar-2"
        />
      </div>

      <DashboardPanel
        title="Calculadora de hogar"
        description="Podés compartir el resultado con Copiar enlace."
        panelKey="canastas-calculadora"
        loading={loadingCalc}
        error={errorCalc ? 'No se pudo cargar la calculadora' : null}
        empty={!loadingCalc && !errorCalc && (!last || !meta)}
        sources={SOURCE_META}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={<MapCopyLinkButton />}
      >
        <div className="min-w-0 space-y-3">
          <p className="text-muted-foreground max-w-2xl text-xs leading-relaxed">
            Cargá quiénes viven en tu hogar (sexo y edad) para calcular cuánto
            necesita por mes para no ser pobre ni indigente.
          </p>
          <div className="max-w-2xl space-y-2">
            <div
              className={`${MEMBER_GRID} text-muted-foreground px-0.5 font-mono text-[10px] tracking-wider uppercase`}
            >
              <span>Sexo</span>
              <span>Edad</span>
              <span className="inline-flex items-center justify-end gap-1 whitespace-nowrap text-right">
                <span className="leading-tight">Unidades consumidoras</span>
                <Tooltip>
                  <TooltipTrigger
                    delay={200}
                    aria-label="Qué son las unidades consumidoras"
                    className="text-muted-foreground hover:text-foreground inline-flex size-4 shrink-0 items-center justify-center rounded-sm"
                  >
                    <Info className="size-3" />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-[18rem] px-2.5 py-1.5 text-left leading-snug"
                  >
                    Cuánto consume cada persona respecto de un varón adulto de 30 a
                    60 años (= 1). Tabla de INDEC.
                  </TooltipContent>
                </Tooltip>
              </span>
              <span className="sr-only">Quitar</span>
            </div>
            {members.map((member, index) => (
              <div
                key={`${member.sexo}-${member.edad}-${index}`}
                className={MEMBER_GRID}
              >
                <select
                  value={member.sexo}
                  aria-label={`Sexo del integrante ${index + 1}`}
                  className={selectClassName}
                  onChange={(event) => {
                    const sexo = event.target.value as CanastaSexo
                    setMembers(
                      members.map((row, i) => (i === index ? { ...row, sexo } : row)),
                    )
                  }}
                >
                  <option value="varon">Varón</option>
                  <option value="mujer">Mujer</option>
                </select>
                <div className="relative min-w-0">
                  <Input
                    type="number"
                    min={0}
                    max={CANASTAS_MAX_EDAD}
                    inputMode="numeric"
                    aria-label={`Edad del integrante ${index + 1}`}
                    value={member.edad}
                    className="h-7 w-full rounded-sm pr-9 font-mono text-[11px] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    onChange={(event) => {
                      const edad = clampEdad(Number(event.target.value))
                      setMembers(
                        members.map((row, i) => (i === index ? { ...row, edad } : row)),
                      )
                    }}
                  />
                  <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-1.5 flex items-center font-mono text-[10px]">
                    años
                  </span>
                </div>
                <span className="text-muted-foreground text-right font-mono text-[11px] tabular-nums">
                  {equivalentes.parts[index] == null
                    ? '—'
                    : formatNumber(equivalentes.parts[index]!)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Quitar integrante"
                  disabled={members.length <= 1}
                  onClick={() => setMembers(members.filter((_, i) => i !== index))}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex max-w-2xl flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={members.length >= CANASTAS_MAX_MIEMBROS}
              onClick={() => setMembers([...members, { sexo: 'varon', edad: 30 }])}
            >
              <Plus />
              Agregar integrante
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() =>
                setSearch({ miembros: undefined, ingreso: search.ingreso })
              }
            >
              Usar hogar tipo INDEC (2 adultos + 2 hijos)
            </Button>
          </div>
          <p className="font-mono text-sm font-semibold tabular-nums">
            Total: {formatNumber(equivalentes.total)} unidades consumidoras
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <MapKpi
              label="CBA del hogar · indigencia"
              displayValue={householdCba == null ? '—' : formatCurrency(householdCba)}
              footer={formatPeriodoMes(lastPeriodo)}
              sources={SOURCE_SERIES}
              panelKey="canastas-calc-cba"
            />
            <MapKpi
              label="CBT del hogar · pobreza"
              displayValue={householdCbt == null ? '—' : formatCurrency(householdCbt)}
              footer={formatPeriodoMes(lastPeriodo)}
              sources={SOURCE_SERIES}
              panelKey="canastas-calc-cbt"
            />
            <label className="bg-panel border-border flex min-w-0 flex-col gap-1 rounded-sm border p-2.5">
              <span className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                Ingreso mensual del hogar (opcional)
              </span>
              <Input
                type="text"
                inputMode="numeric"
                placeholder="$ 0"
                aria-label="Ingreso mensual del hogar (opcional)"
                value={ingreso == null ? '' : formatIngresoInput(ingreso)}
                className="h-7 rounded-sm font-mono text-[11px]"
                onChange={(event) => {
                  setSearch({ ingreso: parseIngresoInput(event.target.value) })
                }}
              />
            </label>
          </div>
          {verdict ? (
            <div
              className={cn(
                'max-w-2xl rounded-sm border px-2.5 py-2',
                verdict.className,
              )}
            >
              <p className="text-xs font-semibold">{verdict.title}</p>
              <p className="mt-0.5 font-mono text-[11px]">{verdict.detail}</p>
            </div>
          ) : (
            <p className="text-muted-foreground font-mono text-[10px]">
              Completá el ingreso para comparar con las líneas de indigencia y pobreza.
            </p>
          )}
          <MapLegendNote>
            Valores mensuales de CBA y CBT: ArgentinaDatos, con datos de INDEC.
          </MapLegendNote>
        </div>
      </DashboardPanel>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={INFLATION_RANGES}
          value={range}
          onChange={(id) => setRange(id as ChartRange)}
          aria-label="Rango"
        />
        <SegmentedTabs
          tabs={[
            { id: 'nominal', label: 'Nominal' },
            { id: 'mensual', label: 'Mensual %' },
            { id: 'interanual', label: 'Interanual %' },
          ]}
          value={metric}
          onChange={(id) => setMetric(id as CanastaChartMetric)}
          aria-label="Métrica"
        />
      </div>

      <DashboardPanel
        title="CBA y CBT por adulto equivalente"
        description={
          metric === 'nominal'
            ? 'Valores mensuales en pesos, Gran Buenos Aires'
            : metric === 'mensual'
              ? 'Variación mensual, Gran Buenos Aires'
              : 'Variación interanual, Gran Buenos Aires'
        }
        panelKey="canastas-serie-adulto"
        loading={seriesQuery.isLoading}
        error={seriesQuery.isError ? 'No se pudieron cargar las canastas' : null}
        empty={!seriesQuery.isLoading && !seriesQuery.isError && adultChart.every((s) => s.data.length === 0)}
        sources={SOURCE_SERIES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart series={adultChart} height={300} formatValue={chartFormat} />
      </DashboardPanel>

      <DashboardPanel
        title="¿Las canastas suben más que la inflación?"
        description="Variación interanual de CBA y CBT frente al IPC nivel general de Gran Buenos Aires"
        panelKey="canastas-vs-ipc"
        loading={seriesQuery.isLoading || ipcQuery.isLoading}
        error={
          seriesQuery.isError || ipcQuery.isError
            ? 'No se pudo comparar canastas e IPC'
            : null
        }
        empty={
          !seriesQuery.isLoading &&
          !ipcQuery.isLoading &&
          vsIpcChart.every((s) => s.data.length === 0)
        }
        sources={SOURCE_IPC}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart
          series={vsIpcChart}
          height={300}
          formatValue={(value) => `${formatNumber(value)} %`}
        />
        <MapLegendNote>
          El IPC corresponde a la región Gran Buenos Aires, la misma cobertura que las
          canastas. IPC: ArgentinaDatos, con datos de INDEC.
        </MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        <DashboardPanel
          title="Canasta de crianza por tramo"
          description={`Bienes y servicios y cuidado · ${formatPeriodoMes(latestCrianza[0]?.fecha.slice(0, 7) ?? lastPeriodo)}`}
          panelKey="canastas-crianza-tramos"
          loading={crianzaQuery.isLoading}
          error={crianzaQuery.isError ? 'No se pudo cargar la canasta de crianza' : null}
          empty={!crianzaQuery.isLoading && !crianzaQuery.isError && latestCrianza.length === 0}
          sources={SOURCE_CRIANZA}
          updatedAt={latestCrianza[0]?.fecha ?? lastFecha ?? undefined}
          updatedAtDates={fechaDates}
        >
          <CanastaCrianzaStackedChart rows={latestCrianza} />
        </DashboardPanel>
        <DashboardPanel
          title="Canasta de crianza en el tiempo"
          description="Total mensual por tramo de edad"
          panelKey="canastas-crianza-serie"
          loading={crianzaQuery.isLoading}
          error={crianzaQuery.isError ? 'No se pudo cargar la canasta de crianza' : null}
          empty={!crianzaQuery.isLoading && crianzaLines.every((s) => s.data.length === 0)}
          sources={SOURCE_CRIANZA}
          updatedAt={latestCrianza[0]?.fecha ?? lastFecha ?? undefined}
          updatedAtDates={fechaDates}
        >
          <TimeSeriesChart
            series={crianzaLines}
            height={260}
            formatValue={formatArsPrice}
          />
        </DashboardPanel>
      </div>

      <SourceMetaBlock
        meta={{
          agency: CANASTAS_SOURCE_LABEL,
          url: CANASTAS_SOURCES.meta.url,
          frequency: 'Mensual',
          unit: meta?.unidad ?? 'Pesos argentinos por adulto equivalente',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px] leading-relaxed">
        La CBA es la línea de indigencia y la CBT es la línea de pobreza. Los valores
        se publican por adulto equivalente para Gran Buenos Aires. Un hogar se
        valoriza sumando las unidades consumidoras de sus integrantes, según la tabla
        de adulto equivalente de INDEC.{' '}
        <a
          href={CANASTAS_METODOLOGIA_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          Metodología INDEC n.º 22
        </a>
        {' y '}
        <a
          href={CANASTAS_SERIE_XLS_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          Serie oficial (xls)
        </a>
        .
      </p>
      <p className="text-muted-foreground font-mono text-[10px] break-words">{CANASTAS_FOOTNOTE}</p>
    </div>
  )
}
