import { useMemo, useState } from 'react'
import { GapBarChart } from '@/components/charts/GapBarChart'
import { DashboardPanel, type PanelSource } from '@/components/panels/DashboardPanel'
import {
  formatAxisRate,
  formatQuarter,
  formatRate,
  yearAgo,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import { LaborFootnote, LaborNote, LaborSelect } from '@/features/shared/QuarterlyLaborUi'
import {
  dimensionNotes,
  isLastJobDimension,
  latestPeriod,
  profileBars,
  profileDimensions,
  provisionalMarker,
  type ProfileKind,
} from '@/features/sociedad/lib/mercado-trabajo'
import type {
  MercadoTrabajoPerfil,
  MercadoTrabajoPerfilRow,
} from '@/types/mercado-trabajo'

interface MercadoTrabajoPerfilPanelProps {
  kind: ProfileKind
  title: string
  panelKey: string
  defaultDimension: string
  perfil: MercadoTrabajoPerfil | undefined
  rows: MercadoTrabajoPerfilRow[] | undefined
  loading: boolean
  error: boolean
  sources: PanelSource[]
}

export function MercadoTrabajoPerfilPanel({
  kind,
  title,
  panelKey,
  defaultDimension,
  perfil,
  rows,
  loading,
  error,
  sources,
}: MercadoTrabajoPerfilPanelProps) {
  const [selected, setSelected] = useState(defaultDimension)
  const dimensions = useMemo(() => profileDimensions(perfil, kind), [perfil, kind])
  const dimension = dimensions.find((item) => item.id === selected) ?? dimensions[0]
  const period = useMemo(
    () => latestPeriod(rows ?? [], perfil?.ultimoPeriodo),
    [rows, perfil?.ultimoPeriodo],
  )
  const marker = useMemo(() => provisionalMarker(perfil), [perfil])
  const items = useMemo(
    () => (dimension && period && rows ? profileBars(rows, dimension, kind, period) : []),
    [dimension, kind, period, rows],
  )
  const notes = useMemo(
    () => (perfil && dimension ? dimensionNotes(perfil, kind, dimension.categorias) : []),
    [perfil, kind, dimension],
  )
  const lastJob = dimension ? isLastJobDimension(kind, dimension.id) : false
  const rateName = kind === 'ocupados' ? 'empleo' : 'desocupación'

  return (
    <DashboardPanel
      title={title}
      description={period ? marker.label(period) : undefined}
      panelKey={panelKey}
      className="min-w-0"
      contentClassName="flex min-w-0 flex-col gap-3"
      loading={loading}
      error={error ? 'No se pudo cargar el perfil' : null}
      empty={!loading && !error && items.length === 0}
      sources={sources}
    >
      {dimension && period ? (
        <>
          <LaborSelect
            label="Dimensión"
            value={dimension.id}
            onChange={setSelected}
            options={dimensions.map((item) => ({ id: item.id, label: item.nombre }))}
          />
          <LaborNote>
            <span className="text-foreground">{dimension.nombre}.</span> Participación de
            cada categoría
            {dimension.base ? ` sobre la ${dimension.base.toLowerCase()}` : ''}. La marca
            vertical indica {formatQuarter(yearAgo(period))} y la variación es {YOY_LABEL}
            .
          </LaborNote>
          {lastJob ? (
            <LaborNote className="border-border bg-muted/40 rounded-sm border px-2 py-1.5">
              Esta dimensión describe la última ocupación. Los porcentajes se calculan
              solo sobre las personas desocupadas que tuvieron un trabajo anterior.
            </LaborNote>
          ) : null}
          <GapBarChart
            layout="stacked"
            items={items}
            valueFormatter={formatRate}
            axisFormatter={formatAxisRate}
          />
          <div className="flex flex-col gap-1">
            <LaborNote>
              Al pasar el cursor sobre una barra se ve cuántos puntos aporta la categoría
              a la tasa de {rateName} total.
            </LaborNote>
            {notes.map((note) => (
              <LaborNote key={note}>{note}</LaborNote>
            ))}
          </div>
        </>
      ) : null}
      <LaborFootnote />
    </DashboardPanel>
  )
}
