import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  EMAE_FOOTNOTE,
  emaeDesestacionalizadaPoints,
} from '@/features/economia/lib/actividad-emae'
import { useActividadEmae } from '@/hooks/economia'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { ACTIVIDAD_EMAE_SOURCES } from '@/services/actividad-emae'

export function EmaeChartPanel({
  showDetailLink = true,
  height = 200,
}: {
  showDetailLink?: boolean
  height?: number
}) {
  const emae = useActividadEmae()
  const points = useMemo(
    () => emaeDesestacionalizadaPoints(emae.data ?? []),
    [emae.data],
  )
  const lastEmae = points[points.length - 1] ?? null

  const emaeSeries = useMemo(
    () => [
      {
        id: 'emae',
        name: 'EMAE desest.',
        type: 'line' as const,
        data: points,
      },
    ],
    [points],
  )

  return (
    <DashboardPanel
      title="EMAE"
      description="Nivel desestacionalizado · base 2004"
      loading={emae.isLoading}
      error={emae.isError ? 'No se pudo cargar EMAE' : null}
      empty={!emae.isLoading && !emae.isError && emaeSeries[0]!.data.length === 0}
      sourceName={ACTIVIDAD_EMAE_SOURCES.serie.name}
      sourceUrl={ACTIVIDAD_EMAE_SOURCES.serie.url}
      updatedAt={lastEmae?.date}
      updatedAtDates={points.map((p) => p.date)}
      actions={
        showDetailLink ? (
          <Link
            to="/economia/actividad-economica"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart series={emaeSeries} height={height} showLegend={false} />
      <p className="text-muted-foreground mt-2 font-mono text-[10px]">{EMAE_FOOTNOTE}</p>
    </DashboardPanel>
  )
}
