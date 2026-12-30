import { useMemo, useState } from 'react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import {
  BALANCES_ESCALA_NOTE,
  GRUPOS,
  METRICAS,
  RANKING_LIMITE,
  describirExcluidas,
  formatFecha,
  formatMonto,
  formatMontoCorto,
  formatMontoEje,
  formatRatio,
  periodicidadLabel,
  rankingBalances,
  tipoLabel,
  type GrupoId,
  type MetricaId,
} from '@/features/economia/lib/balances-empresas'
import { escapeHtml, formatNumber } from '@/lib/format'
import { BALANCES_EMPRESAS_SOURCES } from '@/services/balances-empresas'
import type { BalanceUltimo } from '@/types/balances-empresas'

const SOURCES = [BALANCES_EMPRESAS_SOURCES.ultimos]
const LABEL_WIDTH = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 230 : 118

const formatBarraMonto = (value: number) => formatMontoCorto(value, 'ARS')
const formatEjeRoe = (value: number) =>
  `${formatNumber(value * 100, { maximumFractionDigits: 1 })} %`

interface BalancesRankingPanelProps {
  rows: readonly BalanceUltimo[]
  loading: boolean
  error: boolean
}

export function BalancesRankingPanel({
  rows,
  loading,
  error,
}: BalancesRankingPanelProps) {
  const [metrica, setMetrica] = useState<MetricaId>('activo')
  const [grupo, setGrupo] = useState<GrupoId>('todas')

  const ranking = useMemo(
    () => rankingBalances(rows, { metrica, grupo }),
    [grupo, metrica, rows],
  )
  const items = useMemo(
    () =>
      ranking.items.map(({ row, valor }) => ({
        label: row.nombre,
        // The chart tooltip renders HTML.
        fullLabel: [
          escapeHtml(row.nombre),
          escapeHtml(
            `${tipoLabel(row.tipo)} · ${periodicidadLabel(row.periodicidad)} · cierre ${formatFecha(row.fechaCierre)}`,
          ),
          ...(metrica === 'roe' ? [] : [escapeHtml(formatMonto(valor, row.moneda))]),
        ].join('<br/>'),
        value: valor,
      })),
    [metrica, ranking.items],
  )

  const esRoe = metrica === 'roe'
  const esOperativo = metrica === 'ebit' || metrica === 'ebitda'
  const acumula = esRoe || esOperativo || metrica === 'resultado'

  return (
    <DashboardPanel
      title="Ranking de empresas"
      description={`Primeras ${RANKING_LIMITE} según su último balance en pesos, montos nominales`}
      panelKey="balances-ranking"
      tabs={[...METRICAS]}
      activeTab={metrica}
      onTabChange={(id) => setMetrica(id as MetricaId)}
      actions={
        <PanelNativeSelect
          id="balances-ranking-grupo"
          label="Empresas"
          value={grupo}
          onChange={(id) => setGrupo(id as GrupoId)}
          options={[...GRUPOS]}
        />
      }
      loading={loading}
      error={error ? 'No se pudo cargar el ranking' : null}
      empty={!loading && !error && items.length === 0}
      emptyMessage={
        esOperativo
          ? `Ninguna empresa de este grupo informa ${metrica.toUpperCase()}. Los balances de bancos, aseguradoras y SGR en general no lo incluyen.`
          : undefined
      }
      sources={SOURCES}
    >
      <HorizontalBarChart
        items={items}
        unit=""
        valueFormatter={esRoe ? formatRatio : formatBarraMonto}
        axisFormatter={esRoe ? formatEjeRoe : formatMontoEje}
        splitNumber={4}
        labelWidth={LABEL_WIDTH}
      />
      <div className="space-y-1 pt-1">
        <MapLegendNote>
          Se comparan {formatNumber(ranking.comparables)} balances en pesos con cierre
          desde el {formatFecha(ranking.cierreDesde)}: hasta 12 meses antes del cierre de
          fin de mes más reciente ({formatFecha(ranking.cierreHasta)}).{' '}
          {describirExcluidas(ranking.excluidas)}
        </MapLegendNote>
        {acumula ? (
          <MapLegendNote>
            {esOperativo ? `El ${metrica.toUpperCase()}` : 'El resultado'} se acumula
            desde el inicio del ejercicio de cada empresa, por lo que puede abarcar una
            cantidad distinta de meses.
            {esRoe
              ? ' El ROE no está anualizado y no se calcula con patrimonio neto negativo o nulo.'
              : ''}
            {esOperativo
              ? ' Los balances de bancos, aseguradoras y SGR en general no lo incluyen, y no todas las demás empresas lo informan.'
              : ''}
          </MapLegendNote>
        ) : null}
        <MapLegendNote>
          Los grupos consolidan a sus controladas, que también pueden figurar por
          separado.
          {esRoe ? '' : ` ${BALANCES_ESCALA_NOTE}`}
        </MapLegendNote>
      </div>
    </DashboardPanel>
  )
}
