import { useCallback, useMemo, useRef } from 'react'
import { Buildings, ChartBar, Table } from '@phosphor-icons/react'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  balancesEmpresasSearchDefaults,
  balancesEmpresasSearchSchema,
  useMapSearchState,
} from '@/components/map-explorer'
import { BalancesEmpresaSection } from '@/features/economia/components/BalancesEmpresaSection'
import { BalancesRankingPanel } from '@/features/economia/components/BalancesRankingPanel'
import { BalancesUltimosPanel } from '@/features/economia/components/BalancesUltimosPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  BALANCES_CNV_URL,
  BALANCES_CUIT_DEFAULT,
  BALANCES_NOMINAL_NOTE,
  cierreMasFrecuente,
  cierreMasReciente,
  formatFecha,
} from '@/features/economia/lib/balances-empresas'
import {
  useBalancesEntidades,
  useBalancesUltimos,
} from '@/hooks/economia/use-balances-empresas'
import { formatNumber } from '@/lib/format'
import {
  BALANCES_EMPRESAS_ENDPOINTS,
  BALANCES_EMPRESAS_SOURCES,
} from '@/services/balances-empresas'
import type { BalanceEntidad, BalanceUltimo } from '@/types/balances-empresas'

const SOURCE_ULTIMOS = [BALANCES_EMPRESAS_SOURCES.ultimos]
const SOURCE_ENTIDADES = [BALANCES_EMPRESAS_SOURCES.entidades]
const NO_ULTIMOS: BalanceUltimo[] = []
const NO_ENTIDADES: BalanceEntidad[] = []

function conEseCierre(cantidad: number): string {
  if (cantidad === 0) return 'Según el último balance de cada entidad'
  if (cantidad === 1) return '1 entidad con ese cierre'
  return `${formatNumber(cantidad)} entidades con ese cierre`
}

export function BalancesEmpresasPage() {
  const ultimosQuery = useBalancesUltimos()
  const entidadesQuery = useBalancesEntidades()
  const { search, setSearch } = useMapSearchState(
    balancesEmpresasSearchSchema,
    balancesEmpresasSearchDefaults,
  )
  const empresaRef = useRef<HTMLDivElement>(null)

  const ultimos = ultimosQuery.data ?? NO_ULTIMOS
  const entidades = entidadesQuery.data ?? NO_ENTIDADES

  const presentaciones = useMemo(
    () => entidades.reduce((sum, e) => sum + e.cantidadPresentaciones, 0),
    [entidades],
  )
  const reciente = useMemo(() => cierreMasReciente(ultimos), [ultimos])
  const conCierreReciente = useMemo(
    () => ultimos.filter((row) => row.fechaCierre === reciente).length,
    [reciente, ultimos],
  )
  const frecuente = useMemo(() => cierreMasFrecuente(ultimos), [ultimos])

  const verEmpresa = useCallback(
    (row: BalanceUltimo) => {
      setSearch({
        cuit: row.cuit === BALANCES_CUIT_DEFAULT ? undefined : row.cuit,
        tipo: undefined,
        moneda: undefined,
      })
      empresaRef.current?.scrollIntoView({ block: 'start' })
    },
    [setSearch],
  )

  const errorText = 'Error al cargar'

  return (
    <div className="min-w-0 space-y-3">
      <div>
        <h1 className="text-sm font-semibold tracking-tight">Balances de empresas</h1>
        <p className="text-muted-foreground text-xs">
          Estados contables que las empresas y entidades del mercado de capitales
          presentan ante la Comisión Nacional de Valores (CNV) desde 2018. Montos
          nominales, sin ajuste por inflación.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label="Entidades con balances"
          loading={entidadesQuery.isLoading}
          displayValue={
            entidadesQuery.isError ? errorText : formatNumber(entidades.length)
          }
          footer={
            ultimosQuery.data
              ? `${formatNumber(ultimos.length)} con cifras disponibles`
              : 'Desde 2018'
          }
          sources={SOURCE_ENTIDADES}
          panelKey="balances-kpi-entidades"
        />
        <MapKpi
          label="Presentaciones"
          loading={entidadesQuery.isLoading}
          displayValue={entidadesQuery.isError ? errorText : formatNumber(presentaciones)}
          footer="Desde 2018, incluidas las rectificadas"
          sources={SOURCE_ENTIDADES}
          panelKey="balances-kpi-presentaciones"
        />
        <MapKpi
          label="Cierre más reciente"
          loading={ultimosQuery.isLoading}
          displayValue={ultimosQuery.isError ? errorText : formatFecha(reciente)}
          footer={conEseCierre(conCierreReciente)}
          sources={SOURCE_ULTIMOS}
          panelKey="balances-kpi-cierre-reciente"
        />
        <MapKpi
          label="Cierre más frecuente"
          loading={ultimosQuery.isLoading}
          displayValue={ultimosQuery.isError ? errorText : formatFecha(frecuente?.fecha)}
          footer={conEseCierre(frecuente?.cantidad ?? 0)}
          sources={SOURCE_ULTIMOS}
          panelKey="balances-kpi-cierre-frecuente"
        />
      </div>

      <DashboardSection
        title="Ranking"
        description="Empresas ordenadas según su último balance."
        icon={ChartBar}
        tone="markets"
      >
        <BalancesRankingPanel
          rows={ultimos}
          loading={ultimosQuery.isLoading}
          error={ultimosQuery.isError}
        />
      </DashboardSection>

      <div ref={empresaRef} className="scroll-mt-24 lg:scroll-mt-14">
        <DashboardSection
          title="Empresa"
          description="Último balance, evolución y presentaciones de una empresa. Búsqueda por nombre o CUIT."
          icon={Buildings}
          tone="markets"
        >
          <BalancesEmpresaSection
            entidades={entidades}
            entidadesLoading={entidadesQuery.isLoading}
            entidadesError={entidadesQuery.isError}
            filtros={search}
            onFiltrosChange={setSearch}
          />
        </DashboardSection>
      </div>

      <DashboardSection
        title="Últimos balances"
        description="Listado completo. El nombre de la empresa abre su evolución."
        icon={Table}
        tone="markets"
      >
        <BalancesUltimosPanel
          rows={ultimos}
          loading={ultimosQuery.isLoading}
          error={ultimosQuery.isError}
          onSelect={verEmpresa}
        />
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: 'CNV',
          url: BALANCES_EMPRESAS_ENDPOINTS.ultimos,
          frequency: 'Diaria',
          unit: 'moneda del balance, valores nominales',
          lastDataDate: reciente,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        Fuente: Comisión Nacional de Valores (CNV), con los datos tal como los informó
        cada entidad. {BALANCES_NOMINAL_NOTE} Ingresos, EBIT, EBITDA y resultado se
        acumulan desde el inicio del ejercicio; ROE y ROA no están anualizados.{' '}
        <a
          href={BALANCES_CNV_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          cnv.gov.ar
        </a>
        .
      </p>
    </div>
  )
}
