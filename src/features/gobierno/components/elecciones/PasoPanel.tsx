import { useMemo } from 'react'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  CsvButton,
  FuenteLink,
  PasoStatusTag,
  ProvinciaLink,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import {
  distritoLabel,
  formatEleccionDate,
  PASO_STATUS_ORDER,
} from '@/features/gobierno/lib/elecciones'
import { ELECCIONES_SOURCES } from '@/services/elecciones'
import type { CalendarioElectoral, CalendarioPaso } from '@/types/elecciones'

const SOURCE = [ELECCIONES_SOURCES.calendario]

function comparePaso(a: CalendarioPaso, b: CalendarioPaso): number {
  if (a.ambito !== b.ambito) return a.ambito === 'nacional' ? -1 : 1
  return distritoLabel(a.provincia).localeCompare(distritoLabel(b.provincia), 'es')
}

/** PASO status of every district, grouped by status. */
export function PasoPanel({ calendario }: { calendario: CalendarioElectoral }) {
  const paso = calendario.paso
  const groups = useMemo(
    () =>
      PASO_STATUS_ORDER.map((estado) => ({
        estado,
        items: (paso ?? []).filter((p) => p.estado === estado).sort(comparePaso),
      })).filter((group) => group.items.length > 0),
    [paso],
  )
  const dates = useMemo(
    () => new Map(calendario.jornadas.map((j) => [j.eleccionId, j.fecha])),
    [calendario],
  )
  if (!paso || groups.length === 0) return null

  return (
    <DashboardPanel
      title={`PASO ${calendario.anio} por distrito`}
      panelKey="elecciones-paso"
      description="Estado de las primarias en la Nación y en cada provincia"
      sources={SOURCE}
      updatedAt={calendario.actualizado}
      contentClassName="min-w-0 space-y-3"
      actions={
        <CsvButton
          filename={`paso-${calendario.anio}.csv`}
          rows={() =>
            groups.flatMap((group) =>
              group.items.map((p) => ({
                distrito: p.provincia?.nombre ?? 'Nación',
                estado: p.estado,
                eleccion: p.eleccionId,
                fecha: p.eleccionId ? dates.get(p.eleccionId) : null,
                nota: p.nota,
                fuente: p.fuente?.nombre,
                fuenteUrl: p.fuente?.url,
              })),
            )
          }
        />
      }
    >
      {groups.map((group) => (
        <section key={group.estado} className="min-w-0">
          <h3 className="border-border mb-1 flex items-center gap-1.5 border-b pb-1">
            <PasoStatusTag estado={group.estado} />
            <span className="text-muted-foreground font-mono text-[10px] tabular-nums">
              {group.items.length} {group.items.length === 1 ? 'distrito' : 'distritos'}
            </span>
          </h3>
          <ul className="grid min-w-0 gap-x-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
            {group.items.map((item) => {
              const fecha = item.eleccionId ? dates.get(item.eleccionId) : null
              return (
                <li
                  key={item.provincia?.id ?? 'nacion'}
                  className="border-border/60 space-y-0.5 border-b py-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    {item.provincia ? (
                      <ProvinciaLink id={item.provincia.id} className="font-medium">
                        {distritoLabel(item.provincia)}
                      </ProvinciaLink>
                    ) : (
                      <span className="font-medium">Nación</span>
                    )}
                    {item.estado === 'convocada' && fecha ? (
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatEleccionDate(fecha)}
                      </span>
                    ) : null}
                  </div>
                  {item.nota ? (
                    <p className="text-muted-foreground text-[11px] leading-relaxed">
                      {item.nota}
                    </p>
                  ) : null}
                  {item.fuente ? <FuenteLink fuente={item.fuente} /> : null}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </DashboardPanel>
  )
}
