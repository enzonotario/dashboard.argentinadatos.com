import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { MapLegendNote, useMapIsMobile } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import {
  CsvButton,
  RecuentoNote,
} from '@/features/gobierno/components/elecciones/EleccionesUi'
import { LeaderMap } from '@/features/gobierno/components/elecciones/LeaderMap'
import {
  PartyLabel,
  PartyList,
} from '@/features/gobierno/components/elecciones/ResultadosUi'
import { usePartyColors } from '@/features/gobierno/components/elecciones/use-party-palette'
import {
  departamentoKey,
  departamentoName,
  formatMargin,
  formatPct,
  leaderOf,
  marginOf,
  NO_DATA,
  recuentoLabel,
  sortedParties,
  partyName,
  resultsCsvRows,
} from '@/features/gobierno/lib/elecciones'
import { eleccionProvinciaById } from '@/features/gobierno/lib/elecciones-provincias'
import { useResultadosDepartamentos } from '@/hooks/gobierno'
import { ELECCIONES_SOURCES } from '@/services/elecciones'
import type { EleccionRecuento, ResultadoDepartamento } from '@/types/elecciones'

/** Per-department results of one province. Mounting it fetches the payload. */
export function DepartamentosPanel({
  ruta,
  recuento,
  eleccionId,
  cargo,
  provinciaId,
  provinciaName,
}: {
  ruta: string
  recuento: EleccionRecuento
  eleccionId: string
  cargo: string
  provinciaId: string
  provinciaName: string
}) {
  const query = useResultadosDepartamentos(ruta, true)
  const mobile = useMapIsMobile()
  const [selected, setSelected] = useState<string | null>(null)
  const data = query.data

  const rows = useMemo(
    () => (data?.resultados ?? []).filter((row) => row.provinciaId === provinciaId),
    [data, provinciaId],
  )
  const units = useMemo(
    () =>
      rows.flatMap((row) =>
        row.departamentoId ? [{ mapId: row.departamentoId, result: row }] : [],
      ),
    [rows],
  )
  const parties = useMemo(() => rows.flatMap(sortedParties), [rows])
  const colorOf = usePartyColors(parties)
  const current = rows.find((row) => departamentoKey(row) === selected)

  const columns = useMemo<ColumnDef<ResultadoDepartamento, unknown>[]>(
    () => [
      {
        id: 'departamento',
        accessorFn: departamentoName,
        header: 'Departamento',
        sortingFn: (a, b) =>
          departamentoName(a.original).localeCompare(departamentoName(b.original), 'es', {
            numeric: true,
          }),
        cell: ({ row }) => (
          <button
            type="button"
            className="text-left underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              setSelected(departamentoKey(row.original))
            }}
          >
            {departamentoName(row.original)}
          </button>
        ),
      },
      {
        id: 'lider',
        accessorFn: (row) => {
          const leader = leaderOf(row)
          return leader ? partyName(leader.nombre) : ''
        },
        header: 'Primera fuerza',
        cell: ({ row }) => {
          const leader = leaderOf(row.original)
          return leader ? (
            <span className="block min-w-[7rem]">
              <PartyLabel party={leader} colorOf={colorOf} />
            </span>
          ) : (
            NO_DATA
          )
        },
      },
      {
        id: 'porcentaje',
        accessorFn: (row) => leaderOf(row)?.porcentaje ?? 0,
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{formatPct(getValue<number>())}</span>
        ),
      },
      ...(mobile
        ? []
        : ([
            {
              id: 'margen',
              accessorFn: (row) => marginOf(row) ?? 0,
              header: 'Margen',
              meta: { align: 'right', numeric: true },
              cell: ({ row }) => (
                <span className="whitespace-nowrap">
                  {formatMargin(marginOf(row.original))}
                </span>
              ),
            },
            {
              accessorKey: 'participacion',
              header: 'Participación',
              meta: { align: 'right', numeric: true },
              cell: ({ row }) => (
                <span className="whitespace-nowrap">
                  {formatPct(row.original.participacion)}
                </span>
              ),
            },
          ] satisfies ColumnDef<ResultadoDepartamento, unknown>[])),
    ],
    [mobile, colorOf],
  )

  const error = query.isError ? 'No se pudieron cargar los departamentos' : null
  // No department data is published for this count.
  if (query.isSuccess && !data?.resultados.length) return null
  const count = data?.recuento ?? recuento

  return (
    <DashboardPanel
      title={`Departamentos de ${provinciaName}`}
      panelKey="resultados-departamentos"
      description={`Primera fuerza por departamento · ${recuentoLabel(count)}`}
      loading={query.isLoading}
      error={error}
      empty={!query.isLoading && !error && rows.length === 0}
      emptyMessage="No hay resultados por departamento para esta provincia."
      sources={[ELECCIONES_SOURCES.ruta(ruta)]}
      updatedAt={data?.actualizado ?? undefined}
      contentClassName="min-w-0 space-y-2"
      actions={
        data && rows.length > 0 ? (
          <CsvButton
            filename={`${eleccionId}-${cargo}-${provinciaId}-departamentos.csv`}
            rows={() =>
              resultsCsvRows(
                data,
                rows.map((row) => ({
                  id: row.departamentoId ?? '',
                  nombre: departamentoName(row),
                  result: row,
                })),
              )
            }
          />
        ) : null
      }
    >
      {data ? <RecuentoNote recuento={count} base={data.basePorcentaje} /> : null}
      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <LeaderMap
          panelKey="resultados-departamentos"
          level="departamentos"
          provinceId={eleccionProvinciaById(provinciaId)?.mapId ?? provinciaId}
          units={units}
          selectedId={selected}
          onSelect={setSelected}
          height={mobile ? 360 : 480}
        />
        <div className="space-y-2">
          {current ? (
            <div className="border-border rounded-sm border p-2">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold">{departamentoName(current)}</h3>
                <span className="text-muted-foreground font-mono text-[10px]">
                  Participación {formatPct(current.participacion)}
                </span>
              </div>
              <PartyList result={current} />
            </div>
          ) : (
            <MapLegendNote>
              Un clic en un departamento muestra su resultado completo.
            </MapLegendNote>
          )}
          <DashboardTable
            data={rows}
            columns={columns}
            initialSorting={[{ id: 'departamento', desc: false }]}
            onRowClick={(row) => setSelected(departamentoKey(row))}
            isRowSelected={(row) => departamentoKey(row) === selected}
            className="max-h-[30rem] overflow-y-auto"
          />
        </div>
      </div>
    </DashboardPanel>
  )
}
