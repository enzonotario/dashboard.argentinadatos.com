import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  RIGI_FOOTNOTE,
  RIGI_MAP_SPLIT_NOTE,
  formatCount,
  formatProvincias,
  formatUsdMillions,
  isHttpUrl,
} from '@/features/economia/lib/rigi'
import type { RigiProyecto } from '@/types/rigi'

interface RigiDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provinciaId: string | null
  provinciaName: string
  inversion: number | null
  proyectosCount: number
  rank: { rank: number; total: number } | null
  proyectos: readonly RigiProyecto[]
}

export function RigiDetalleSheet({
  open,
  onOpenChange,
  provinciaId,
  provinciaName,
  inversion,
  proyectosCount,
  rank,
  proyectos,
}: RigiDetalleSheetProps) {
  const empty = provinciaId != null && proyectos.length === 0

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={provinciaName || 'Provincia'}
      dataSlot="rigi-detalle-sheet"
      description={provinciaId ? `ID ${provinciaId}` : undefined}
    >
      {empty ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          Sin proyectos RIGI aprobados en esta provincia.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label="Inversión asignada"
              value={formatUsdMillions(inversion)}
            />
            <MapDetailKpi label="Proyectos" value={formatCount(proyectosCount)} />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Proyectos</h3>
            <ul className="space-y-2">
              {proyectos.map((project) => (
                <li
                  key={project.id}
                  className="border-border space-y-1 rounded-sm border p-2"
                >
                  <div className="text-xs font-semibold tracking-tight">
                    {project.nombre}
                  </div>
                  <div className="text-muted-foreground font-mono text-[10px]">
                    {project.empresa} · {project.sector}
                  </div>
                  <div className="font-mono text-[10px] tabular-nums">
                    {formatUsdMillions(project.inversion)} ·{' '}
                    {formatCount(project.empleos)} empleos
                  </div>
                  {project.provincias.length > 1 ? (
                    <div className="text-muted-foreground font-mono text-[10px]">
                      Varias provincias: {formatProvincias(project.provincias)}
                    </div>
                  ) : null}
                  {isHttpUrl(project.resolucion) ? (
                    <a
                      href={project.resolucion}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[10px] underline-offset-2 hover:underline"
                    >
                      Resolución
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <MapLegendNote>
        {RIGI_FOOTNOTE} {RIGI_MAP_SPLIT_NOTE}
      </MapLegendNote>
    </MapUnitDetailSheet>
  )
}
