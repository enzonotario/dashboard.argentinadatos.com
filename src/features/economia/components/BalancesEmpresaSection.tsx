import { useCallback, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  TimeSeriesChart,
  type TimeSeriesSeries,
} from '@/components/charts/TimeSeriesChart'
import { MapCopyLinkButton, MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { Button } from '@/components/ui/button'
import { BalanceAdvertencias } from '@/features/economia/components/BalanceAdvertencias'
import {
  BalanceDetalleSheet,
  type BalanceSeleccionado,
} from '@/features/economia/components/BalanceDetalleSheet'
import { BalanceEstadoResultadosPanel } from '@/features/economia/components/BalanceEstadoResultadosPanel'
import { EmpresaPicker } from '@/features/economia/components/EmpresaPicker'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import {
  BALANCES_ACUMULADO_NOTE,
  BALANCES_CUIT_DEFAULT,
  BALANCES_ESCALA_NOTE,
  BALANCES_NOMINAL_NOTE,
  advertenciaLabel,
  formatCuit,
  formatFecha,
  formatMonto,
  formatMontoEje,
  formatRatio,
  historialEmpresa,
  informaOperativo,
  motivoSinEbit,
  normalizeCuit,
  notaOperativa,
  periodicidadLabel,
  presentacionesDeTipo,
  puntosDeResultado,
  resolverTipo,
  roeValido,
  serieDeCierres,
  tieneCifras,
  tiposDisponibles,
  tipoLabel,
  type ModoResultado,
} from '@/features/economia/lib/balances-empresas'
import { isHttpUrl } from '@/features/economia/lib/rigi'
import { useBalancesEmpresa } from '@/hooks/economia/use-balances-empresas'
import { formatNumber } from '@/lib/format'
import { BALANCES_EMPRESAS_SOURCES } from '@/services/balances-empresas'
import type { BalanceEntidad, BalancePresentacion } from '@/types/balances-empresas'

const MODOS: { id: ModoResultado; label: string }[] = [
  { id: 'anual', label: 'Anual' },
  { id: 'acumulado', label: 'Acumulado' },
]

const MONEDA_NOMBRE: Record<string, string> = {
  ARS: 'pesos',
  USD: 'dólares',
  EUR: 'euros',
}

const formatEjeRatio = (value: number) =>
  `${formatNumber(value * 100, { maximumFractionDigits: 1 })} %`

/** Bars must start at zero; the chart's automatic scale only does so when signs mix. */
function ejeDesdeCero(montos: readonly (number | null)[]) {
  const valores = montos.filter((v) => v != null)
  if (valores.every((v) => v >= 0)) return { yMin: 0 }
  if (valores.every((v) => v <= 0)) return { yMax: 0 }
  return {}
}

/** Another type with a newer closing, e.g. a bank that stopped consolidating. */
function tipoMasReciente(
  presentaciones: readonly BalancePresentacion[],
  tipos: readonly string[],
  tipo: string | null,
  cierreUltimo: string,
) {
  for (const otro of tipos) {
    if (otro === tipo) continue
    const cierre = historialEmpresa(presentaciones, otro).ultimo?.fechaCierre
    if (cierre && cierre > cierreUltimo) return { tipo: otro, cierre }
  }
  return null
}

const NO_PRESENTACIONES: BalancePresentacion[] = []

export interface BalancesEmpresaFiltros {
  cuit: string | undefined
  tipo: string | undefined
  moneda: string | undefined
}

interface BalancesEmpresaSectionProps {
  entidades: readonly BalanceEntidad[]
  entidadesLoading: boolean
  entidadesError: boolean
  filtros: BalancesEmpresaFiltros
  onFiltrosChange: (patch: Partial<BalancesEmpresaFiltros>) => void
}

/** Which company to show: falls back to the default when the URL value is unknown. */
function resolverCuit(
  pedido: string | undefined,
  entidades: readonly BalanceEntidad[],
  loading: boolean,
): { cuit: string | null; desconocido: boolean } {
  if (pedido == null) return { cuit: BALANCES_CUIT_DEFAULT, desconocido: false }
  const cuit = normalizeCuit(pedido)
  if (!cuit) return { cuit: BALANCES_CUIT_DEFAULT, desconocido: true }
  if (loading) return { cuit: null, desconocido: false }
  // Without the entity list there is nothing to check against: try the request.
  if (entidades.length === 0 || entidades.some((e) => e.cuit === cuit)) {
    return { cuit, desconocido: false }
  }
  return { cuit: BALANCES_CUIT_DEFAULT, desconocido: true }
}

export function BalancesEmpresaSection({
  entidades,
  entidadesLoading,
  entidadesError,
  filtros,
  onFiltrosChange,
}: BalancesEmpresaSectionProps) {
  const { cuit, desconocido } = resolverCuit(filtros.cuit, entidades, entidadesLoading)
  const query = useBalancesEmpresa(cuit)
  const [modoResultado, setModoResultado] = useState<ModoResultado>('anual')
  const [modoEbitda, setModoEbitda] = useState<ModoResultado>('anual')
  const [modoRatios, setModoRatios] = useState<ModoResultado>('anual')
  const [seleccion, setSeleccion] = useState<BalanceSeleccionado | null>(null)
  const [detalleOpen, setDetalleOpen] = useState(false)

  const empresa = query.data
  const presentaciones = empresa?.presentaciones ?? NO_PRESENTACIONES
  const nombre =
    empresa?.nombre ?? entidades.find((e) => e.cuit === cuit)?.nombre ?? 'Empresa'
  const loading = cuit == null || query.isLoading
  const error = query.isError ? 'No se pudieron cargar los balances de la empresa' : null

  const tipos = useMemo(() => tiposDisponibles(presentaciones), [presentaciones])
  const tipo = resolverTipo(tipos, filtros.tipo)
  const historial = useMemo(
    () => historialEmpresa(presentaciones, tipo, filtros.moneda),
    [filtros.moneda, presentaciones, tipo],
  )
  const { cierres, ultimo, moneda, monedas, puntos, omitidos } = historial

  const cierreUltimo = ultimo?.fechaCierre ?? ''
  const masReciente = useMemo(
    () => tipoMasReciente(presentaciones, tipos, tipo, cierreUltimo),
    [cierreUltimo, presentaciones, tipo, tipos],
  )

  const filas = useMemo(
    () => presentacionesDeTipo(presentaciones, tipo),
    [presentaciones, tipo],
  )

  const patrimonio = useMemo<TimeSeriesSeries[]>(
    () => [
      {
        id: 'activo',
        name: 'Activo',
        data: serieDeCierres(puntos, (p) => p.activo),
        showSymbol: true,
      },
      {
        id: 'pasivo',
        name: 'Pasivo',
        data: serieDeCierres(puntos, (p) => p.pasivo),
        showSymbol: true,
      },
      {
        id: 'patrimonio-neto',
        name: 'Patrimonio neto',
        data: serieDeCierres(puntos, (p) => p.patrimonioNeto),
        showSymbol: true,
      },
    ],
    [puntos],
  )

  const resultadoPuntos = useMemo(
    () => puntosDeResultado(puntos, modoResultado).filter((p) => p.resultado != null),
    [modoResultado, puntos],
  )
  const resultado = useMemo<TimeSeriesSeries[]>(
    () => [
      {
        id: 'resultado',
        name:
          modoResultado === 'anual'
            ? 'Resultado del ejercicio'
            : 'Resultado acumulado del ejercicio',
        type: 'bar',
        diverging: true,
        data: serieDeCierres(resultadoPuntos, (p) => p.resultado),
      },
    ],
    [modoResultado, resultadoPuntos],
  )

  const informaEbit = puntos.some((p) => p.ebit != null || p.ebitda != null)
  const ebitdaPuntos = useMemo(
    () =>
      puntosDeResultado(puntos, modoEbitda).filter(
        (p) => p.ebit != null || p.ebitda != null,
      ),
    [modoEbitda, puntos],
  )
  const sinEbitda = ebitdaPuntos.filter((p) => p.ebitda == null).length
  const ebitda = useMemo<TimeSeriesSeries[]>(() => {
    const series: TimeSeriesSeries[] = [
      {
        id: 'ebit',
        name: 'EBIT',
        type: 'bar',
        data: serieDeCierres(ebitdaPuntos, (p) => p.ebit),
      },
      {
        id: 'ebitda',
        name: 'EBITDA',
        type: 'bar',
        data: serieDeCierres(ebitdaPuntos, (p) => p.ebitda),
      },
    ]
    return series.filter((s) => s.data.some((p) => Number.isFinite(p.value)))
  }, [ebitdaPuntos])

  const ratiosPuntos = useMemo(
    () =>
      puntosDeResultado(puntos, modoRatios).filter(
        (p) => roeValido(p) != null || p.roa != null,
      ),
    [modoRatios, puntos],
  )
  const ratios = useMemo<TimeSeriesSeries[]>(
    () => [
      {
        id: 'roe',
        name: 'ROE',
        data: serieDeCierres(ratiosPuntos, roeValido),
        showSymbol: true,
      },
      {
        id: 'roa',
        name: 'ROA',
        data: serieDeCierres(ratiosPuntos, (p) => p.roa),
        showSymbol: true,
      },
    ],
    [ratiosPuntos],
  )

  const formatValor = useCallback((value: number) => formatMonto(value, moneda), [moneda])

  const abrir = useCallback(
    (presentacion: BalancePresentacion) => {
      if (!cuit) return
      setSeleccion({ cuit, nombre, presentacion })
      setDetalleOpen(true)
    },
    [cuit, nombre],
  )

  const columns = useMemo<ColumnDef<BalancePresentacion>[]>(
    () => [
      {
        id: 'fechaCierre',
        accessorFn: (row) => row.fechaCierre ?? '',
        header: 'Cierre',
        meta: { numeric: true },
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => abrir(row.original)}
            aria-label={`Ver detalle del balance con cierre ${formatFecha(row.original.fechaCierre)}`}
            className="font-medium underline underline-offset-2"
          >
            {row.original.fechaCierre
              ? formatFecha(row.original.fechaCierre)
              : 'Sin fecha'}
          </button>
        ),
      },
      {
        accessorKey: 'periodicidad',
        header: 'Período',
        cell: ({ row }) => periodicidadLabel(row.original.periodicidad),
      },
      {
        id: 'fechaPublicacion',
        accessorFn: (row) => row.fechaPublicacion ?? '',
        header: 'Publicación',
        meta: { numeric: true },
        cell: ({ row }) => formatFecha(row.original.fechaPublicacion),
      },
      ...(
        [
          ['activo', 'Activo'],
          ['patrimonioNeto', 'Patrimonio neto'],
          ['resultado', 'Resultado acumulado'],
        ] as const
      ).map(([key, header]): ColumnDef<BalancePresentacion> => ({
        id: key,
        header,
        enableSorting: false,
        meta: { align: 'right', numeric: true },
        cell: ({ row }) =>
          tieneCifras(row.original) ? (
            <span className="whitespace-nowrap">
              {formatMonto(row.original[key], row.original.moneda)}
            </span>
          ) : key === 'activo' ? (
            <span className="text-muted-foreground">Solo documento</span>
          ) : (
            '—'
          ),
      })),
      {
        id: 'avisos',
        header: 'Avisos',
        enableSorting: false,
        cell: ({ row }) => <BalanceAdvertencias codigos={row.original.advertencias} />,
      },
      {
        id: 'enlace',
        header: 'Fuente',
        enableSorting: false,
        cell: ({ row }) =>
          isHttpUrl(row.original.enlace) ? (
            <a
              href={row.original.enlace}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:underline"
            >
              CNV
            </a>
          ) : (
            '—'
          ),
      },
    ],
    [abrir],
  )

  const sources = [BALANCES_EMPRESAS_SOURCES.empresa(cuit ?? BALANCES_CUIT_DEFAULT)]
  const alcance = tipo == null ? nombre : `${nombre} · ${tipoLabel(tipo)}`
  const enMoneda = moneda ? ` · en ${MONEDA_NOMBRE[moneda] ?? moneda}` : ''
  const cierreTexto = ultimo ? `Cierre ${formatFecha(ultimo.fechaCierre)}` : 'Sin cifras'
  const kpiMonto = (value: number | null | undefined) =>
    query.isError ? 'Error al cargar' : formatMonto(value, ultimo?.moneda ?? null)
  const kpiRatio = (value: number | null | undefined) =>
    query.isError ? 'Error al cargar' : formatRatio(value)
  const sinAnuales =
    'No hay balances anuales con este dato. La vista Acumulado incluye los cierres parciales.'

  return (
    <div className="space-y-3">
      <div className="flex min-w-0 flex-wrap items-end gap-x-3 gap-y-2">
        <div className="w-full min-w-0 sm:w-96">
          <EmpresaPicker
            entidades={entidades}
            value={cuit}
            disabled={entidadesLoading || entidadesError}
            onChange={(next) =>
              onFiltrosChange({
                cuit: next === BALANCES_CUIT_DEFAULT ? undefined : next,
                tipo: undefined,
                moneda: undefined,
              })
            }
          />
        </div>
        {tipos.length > 1 && tipo != null ? (
          <PanelNativeSelect
            id="balances-empresa-tipo"
            label="Balance"
            value={tipo}
            onChange={(next) =>
              onFiltrosChange({
                tipo: next === tipos[0] ? undefined : next,
                moneda: undefined,
              })
            }
            options={tipos.map((id) => ({ id, label: tipoLabel(id) }))}
          />
        ) : null}
        {monedas.length > 1 && moneda != null ? (
          <PanelNativeSelect
            id="balances-empresa-moneda"
            label="Moneda de los gráficos"
            value={moneda}
            onChange={(next) =>
              onFiltrosChange({ moneda: next === monedas[0] ? undefined : next })
            }
            options={monedas.map((id) => ({ id, label: id || 'Sin especificar' }))}
          />
        ) : null}
        <MapCopyLinkButton />
      </div>

      {desconocido ? (
        <p role="status" className="border-border rounded-sm border p-2 text-xs">
          No hay balances para el CUIT indicado en el enlace ({filtros.cuit?.slice(0, 20)}
          ). Se muestra {nombre.replace(/\.$/, '')}.
        </p>
      ) : null}
      {entidadesError ? (
        <p role="alert" className="text-negative text-xs">
          No se pudo cargar el listado de empresas para buscar.
        </p>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold tracking-tight">{nombre}</h3>
        <p className="text-muted-foreground font-mono text-[10px]">
          {cuit ? `CUIT ${formatCuit(cuit)}` : ''}
          {empresa?.categoria ? ` · ${empresa.categoria}` : ''}
          {empresa?.estado ? ` · ${empresa.estado}` : ''}
        </p>
      </div>

      {masReciente ? (
        <div className="border-border flex flex-wrap items-center gap-2 rounded-sm border p-2 text-xs">
          <span>
            Hay un balance {tipoLabel(masReciente.tipo).toLowerCase()} más reciente, con
            cierre {formatFecha(masReciente.cierre)}.
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              onFiltrosChange({
                tipo: masReciente.tipo === tipos[0] ? undefined : masReciente.tipo,
                moneda: undefined,
              })
            }
          >
            Ver balance {tipoLabel(masReciente.tipo).toLowerCase()}
          </Button>
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <MapKpi
          label="Activo"
          loading={loading}
          displayValue={kpiMonto(ultimo?.activo)}
          footer={cierreTexto}
          panelKey="balances-empresa-activo"
        />
        <MapKpi
          label="Pasivo"
          loading={loading}
          displayValue={kpiMonto(ultimo?.pasivo)}
          footer={cierreTexto}
          panelKey="balances-empresa-pasivo"
        />
        <MapKpi
          label="Patrimonio neto"
          loading={loading}
          displayValue={kpiMonto(ultimo?.patrimonioNeto)}
          footer={cierreTexto}
          panelKey="balances-empresa-patrimonio"
        />
        {loading || (ultimo && informaOperativo(ultimo)) ? (
          <>
            <MapKpi
              label="Ingresos"
              loading={loading}
              displayValue={kpiMonto(ultimo?.ingresos)}
              footer={
                ultimo?.ingresos == null ? 'No informado' : 'Acumulado del ejercicio'
              }
              panelKey="balances-empresa-ingresos"
            />
            <MapKpi
              label="EBIT"
              loading={loading}
              displayValue={kpiMonto(ultimo?.ebit)}
              footer={notaOperativa(ultimo?.ebit, ultimo?.ingresos)}
              panelKey="balances-empresa-ebit"
            />
            <MapKpi
              label="EBITDA"
              loading={loading}
              displayValue={kpiMonto(ultimo?.ebitda)}
              footer={notaOperativa(ultimo?.ebitda, ultimo?.ingresos)}
              panelKey="balances-empresa-ebitda"
            />
          </>
        ) : null}
        <MapKpi
          label="Resultado"
          loading={loading}
          displayValue={kpiMonto(ultimo?.resultado)}
          footer="Acumulado del ejercicio"
          panelKey="balances-empresa-resultado"
        />
        <MapKpi
          label="ROE"
          loading={loading}
          displayValue={kpiRatio(ultimo && roeValido(ultimo))}
          footer="Sin anualizar"
          panelKey="balances-empresa-roe"
        />
        <MapKpi
          label="ROA"
          loading={loading}
          displayValue={kpiRatio(ultimo?.roa)}
          footer="Sin anualizar"
          panelKey="balances-empresa-roa"
        />
      </div>
      {ultimo && ultimo.advertencias.length > 0 ? (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Advertencias sobre el último balance:{' '}
          {ultimo.advertencias.map(advertenciaLabel).join('. ')}.
        </p>
      ) : null}

      <DashboardPanel
        title="Activo, pasivo y patrimonio neto"
        description={`${alcance}${enMoneda} · nominal`}
        panelKey="balances-historia-patrimonio"
        loading={loading}
        error={error}
        empty={!loading && !error && puntos.length === 0}
        emptyMessage="No hay cierres con cifras comparables para graficar"
        sources={sources}
      >
        <TimeSeriesChart
          series={patrimonio}
          height={280}
          formatValue={formatValor}
          yAxisFormatter={formatMontoEje}
          dateGranularity="month"
          spacedQuarterLabels
        />
        <MapLegendNote>
          {BALANCES_NOMINAL_NOTE} {BALANCES_ESCALA_NOTE}
          {omitidos.otraMoneda > 0
            ? ` Cierres en otra moneda, no graficados: ${omitidos.otraMoneda}.`
            : ''}
          {omitidos.unidad > 0
            ? ` Cierres con unidad dudosa, no graficados: ${omitidos.unidad}.`
            : ''}
        </MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Resultado"
          description={`${alcance}${enMoneda} · ${modoResultado === 'anual' ? 'ejercicios completos' : 'acumulado desde el inicio del ejercicio'}`}
          panelKey="balances-historia-resultado"
          tabs={MODOS}
          activeTab={modoResultado}
          onTabChange={(id) => setModoResultado(id as ModoResultado)}
          loading={loading}
          error={error}
          empty={!loading && !error && resultadoPuntos.length === 0}
          emptyMessage={modoResultado === 'anual' ? sinAnuales : 'Sin datos'}
          sources={sources}
        >
          <TimeSeriesChart
            series={resultado}
            height={240}
            {...ejeDesdeCero(resultadoPuntos.map((p) => p.resultado))}
            formatValue={formatValor}
            yAxisFormatter={formatMontoEje}
            dateGranularity="month"
            spacedQuarterLabels
          />
          <MapLegendNote>
            {modoResultado === 'anual'
              ? 'Solo balances anuales.'
              : BALANCES_ACUMULADO_NOTE}{' '}
            Montos nominales, sin ajuste por inflación.
          </MapLegendNote>
        </DashboardPanel>

        <DashboardPanel
          title="EBIT y EBITDA"
          description={`${alcance}${enMoneda} · ${modoEbitda === 'anual' ? 'ejercicios completos' : 'acumulado desde el inicio del ejercicio'}`}
          panelKey="balances-historia-ebitda"
          tabs={MODOS}
          activeTab={modoEbitda}
          onTabChange={(id) => setModoEbitda(id as ModoResultado)}
          loading={loading}
          error={error}
          empty={!loading && !error && ebitdaPuntos.length === 0}
          emptyMessage={
            puntos.length === 0
              ? 'No hay cierres con cifras comparables para graficar'
              : !informaEbit
                ? motivoSinEbit(ultimo?.formulario)
                : modoEbitda === 'anual'
                  ? sinAnuales
                  : 'Sin datos'
          }
          sources={sources}
        >
          <TimeSeriesChart
            series={ebitda}
            height={240}
            {...ejeDesdeCero(ebitdaPuntos.flatMap((p) => [p.ebit, p.ebitda]))}
            formatValue={formatValor}
            yAxisFormatter={formatMontoEje}
            dateGranularity="month"
            spacedQuarterLabels
          />
          <MapLegendNote>
            {modoEbitda === 'anual'
              ? 'Solo balances anuales.'
              : 'Los montos se acumulan desde el inicio del ejercicio hasta cada cierre; no son los del trimestre.'}{' '}
            EBIT: resultado operativo. EBITDA: EBIT más depreciaciones y amortizaciones.
            {sinEbitda > 0
              ? ` Cierres sin EBITDA, por no estar declarado o ser incoherente: ${sinEbitda}.`
              : ''}{' '}
            Montos nominales, sin ajuste por inflación.
          </MapLegendNote>
        </DashboardPanel>

        <div className="lg:col-span-2">
          <DashboardPanel
            title="ROE y ROA"
            description={`${alcance} · ${modoRatios === 'anual' ? 'ejercicios completos' : 'con resultado acumulado del ejercicio, sin anualizar'}`}
            panelKey="balances-historia-rentabilidad"
            tabs={MODOS}
            activeTab={modoRatios}
            onTabChange={(id) => setModoRatios(id as ModoResultado)}
            loading={loading}
            error={error}
            empty={!loading && !error && ratiosPuntos.length === 0}
            emptyMessage={modoRatios === 'anual' ? sinAnuales : 'Sin datos'}
            sources={sources}
          >
            <TimeSeriesChart
              series={ratios}
              height={240}
              formatValue={formatRatio}
              yAxisFormatter={formatEjeRatio}
              dateGranularity="month"
              spacedQuarterLabels
            />
            <MapLegendNote>
              {modoRatios === 'anual'
                ? 'Solo balances anuales.'
                : 'Los cierres parciales usan el resultado acumulado desde el inicio del ejercicio, sin anualizar.'}{' '}
              El ROE no se calcula con patrimonio neto negativo o nulo.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </div>

      <BalanceEstadoResultadosPanel
        key={`estado:${cuit}:${tipo}`}
        cuit={cuit}
        alcance={alcance}
        cierres={cierres}
        ultimo={ultimo}
        loading={loading}
        error={error}
      />

      <DashboardPanel
        title="Presentaciones de la empresa"
        description={`${alcance} · la fecha de cierre abre el detalle con sus cuentas`}
        panelKey="balances-presentaciones"
        loading={loading}
        error={error}
        empty={!loading && !error && filas.length === 0}
        sources={sources}
      >
        <HistorialTable
          key={`${cuit}:${tipo}`}
          data={filas}
          columns={columns}
          initialSorting={[{ id: 'fechaCierre', desc: true }]}
          pageSize={12}
          mobileCards
        />
        <MapLegendNote className="pt-1">
          Se listan las presentaciones vigentes; se omiten las reemplazadas por otra
          posterior. {BALANCES_ACUMULADO_NOTE}
        </MapLegendNote>
      </DashboardPanel>

      <BalanceDetalleSheet
        open={detalleOpen}
        onOpenChange={setDetalleOpen}
        seleccion={seleccion}
      />
    </div>
  )
}
