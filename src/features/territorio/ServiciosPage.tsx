import { useCallback, useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import {
  MapControlField,
  MapControls,
  MapCopyLinkButton,
  MapExplorerLayout,
  MapKpi,
  MapLegendNote,
  MapRanking,
  MapSelect,
  MapSegmentedToggle,
  serviciosSearchDefaults,
  serviciosSearchSchema,
  useMapSearchState,
  useMapSelection,
  type MapRankingRow,
  MapRangeInput,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { ServiciosDetalleSheet } from '@/features/territorio/components/ServiciosDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  SERVICIOS_INDICADOR_OPTIONS,
  barrioPuntoMeta,
  barriosOverlayEnabled,
  baseHogares,
  coberturaLegendNote,
  defaultBarriosParam,
  defaultIndicadorParam,
  departamentoToVista,
  formatFamiliasCount,
  formatServiciosMapValue,
  indicadorAtIndex,
  indicadorCount,
  indicadorIndex,
  indicadorOption,
  isCoberturaIndicador,
  metodologiaServicios,
  provinciaToVista,
  rankingSortValue,
  renabapLegendNote,
  resolveIndicadorId,
  unitIndicadorValue,
  unitLabel,
  valuesByUnitId,
  type ServiciosUnidadVista,
} from '@/features/territorio/lib/censo-servicios'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  useBarriosPopulares,
  useBarriosPopularesPuntos,
} from '@/hooks/territorio/useBarriosPopulares'
import {
  useCensoServicios,
  useCensoServiciosDepartamentos,
} from '@/hooks/territorio/useCensoServicios'
import { formatNumber } from '@/lib/format'
import { BARRIOS_POPULARES_SOURCES } from '@/services/barrios-populares'
import { CENSO_SERVICIOS_SOURCES } from '@/services/censo-servicios'
import type { CensoServiciosNivel } from '@/types/censo-servicios'

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
  extra: number
}

export function ServiciosPage() {
  const { search, setSearch } = useMapSearchState(
    serviciosSearchSchema,
    serviciosSearchDefaults,
  )
  const nivel = search.nivel
  const overlayOn = barriosOverlayEnabled(search.barrios)
  const nacionalQuery = useCensoServicios()
  const departamentosQuery = useCensoServiciosDepartamentos(
    nivel === 'departamentos' || overlayOn,
  )
  const barriosQuery = useBarriosPopulares()
  const puntosQuery = useBarriosPopularesPuntos(overlayOn)
  const onSelectedIdChange = useCallback(
    (id: string | null) => setSearch({ sel: id ?? undefined }),
    [setSearch],
  )
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection({
    selectedId: search.sel ?? null,
    onSelectedIdChange,
  })

  const indicadorId = resolveIndicadorId(search.ind)
  const indicador = indicadorOption(indicadorId)
  const indicadorPos = indicadorIndex(indicadorId)
  const cobertura = isCoberturaIndicador(indicadorId)
  const sourceBadges = [
    cobertura ? CENSO_SERVICIOS_SOURCES.departamentos : BARRIOS_POPULARES_SOURCES.nacional,
  ]

  const unidades = useMemo<ServiciosUnidadVista[]>(() => {
    if (nivel === 'provincias') {
      return (nacionalQuery.data?.provincias ?? []).map((row) =>
        provinciaToVista(row, barriosQuery.data),
      )
    }
    return (departamentosQuery.data?.departamentos ?? []).map((row) =>
      departamentoToVista(row, barriosQuery.data),
    )
  }, [barriosQuery.data, departamentosQuery.data, nacionalQuery.data, nivel])

  const values = useMemo(
    () => valuesByUnitId(unidades, indicadorId),
    [unidades, indicadorId],
  )

  const ranking = useMemo<RankingRow[]>(() => {
    return unidades
      .map((unidad) => ({
        id: unidad.id,
        nombre: unidad.nombre,
        label: unidad.nombre,
        provinciaNombre: unidad.provinciaNombre,
        sublabel: nivel === 'departamentos' ? unidad.provinciaNombre : undefined,
        value: unitIndicadorValue(unidad, indicadorId),
        extra: cobertura
          ? indicadorCount(unidad.indicadores, indicadorId)
          : indicadorId === 'barrios-populares'
            ? unidad.familias
            : unidad.familias,
      }))
      .sort(
        (a, b) =>
          rankingSortValue(b.value, indicadorId) - rankingSortValue(a.value, indicadorId),
      )
  }, [cobertura, indicadorId, nivel, unidades])

  const pais = nacionalQuery.data?.pais
  const paisValue = useMemo(() => {
    if (!pais) return null
    if (indicadorId === 'barrios-populares') {
      return barriosQuery.data?.pais.barrios ?? null
    }
    if (indicadorId === 'familias-1000') {
      const familias = barriosQuery.data?.pais.familias
      if (familias == null) return null
      return unitIndicadorValue(
        {
          id: 'pais',
          nombre: 'País',
          provinciaId: '',
          provinciaNombre: '',
          total: pais.total,
          indicadores: pais.indicadores,
          barrios: barriosQuery.data?.pais.barrios ?? 0,
          familias,
        },
        indicadorId,
      )
    }
    return unitIndicadorValue(
      {
        id: 'pais',
        nombre: 'País',
        provinciaId: '',
        provinciaNombre: '',
        total: pais.total,
        indicadores: pais.indicadores,
        barrios: 0,
        familias: 0,
      },
      indicadorId,
    )
  }, [barriosQuery.data, indicadorId, pais])

  const conteoPais = useMemo(() => {
    if (indicadorId === 'barrios-populares' || indicadorId === 'familias-1000') {
      return barriosQuery.data?.pais.familias ?? null
    }
    if (!pais) return null
    return indicadorCount(pais.indicadores, indicadorId)
  }, [barriosQuery.data, indicadorId, pais])

  const selected = selectedId
    ? (unidades.find((unidad) => unidad.id === selectedId) ?? null)
    : null

  const loading =
    nacionalQuery.isLoading ||
    barriosQuery.isLoading ||
    ((nivel === 'departamentos' || overlayOn) && departamentosQuery.isLoading)
  const error =
    nacionalQuery.isError ||
    (nivel === 'departamentos' && departamentosQuery.isError) ||
    (indicador.kind !== 'cobertura' && barriosQuery.isError)
      ? 'No se pudo cargar servicios e infraestructura'
      : null

  const setIndicador = (nextId: string) => {
    setSearch({ ind: defaultIndicadorParam(resolveIndicadorId(nextId)) })
  }

  const deptoNombres = useMemo(() => {
    const out: Record<string, string> = {}
    for (const row of barriosQuery.data?.departamentos ?? []) {
      out[row.id] = row.nombre
    }
    for (const row of departamentosQuery.data?.departamentos ?? []) {
      out[row.id] = row.nombre
    }
    return out
  }, [barriosQuery.data, departamentosQuery.data])

  const overlayPoints = useMemo(() => {
    if (!overlayOn) return undefined
    return (puntosQuery.data?.barrios ?? []).map((punto) => ({
      id: punto.id,
      name: punto.nombre,
      lon: punto.lon,
      lat: punto.lat,
      value: punto.familias,
      meta: barrioPuntoMeta(punto, deptoNombres[punto.departamentoId]),
    }))
  }, [deptoNombres, overlayOn, puntosQuery.data])

  const onPointClick = useCallback(
    (id: string) => {
      const punto = puntosQuery.data?.barrios.find((row) => row.id === id)
      if (!punto) return
      select(nivel === 'provincias' ? punto.provinciaId : punto.departamentoId)
    },
    [nivel, puntosQuery.data, select],
  )

  const columns = useMemo<ColumnDef<RankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'nombre',
        header: nivel === 'provincias' ? 'Provincia' : 'Departamento',
        cell: ({ row, getValue }) => {
          const province = nivel === 'departamentos' ? row.original.provinciaNombre : ''
          const title = unitLabel(
            {
              id: row.original.id,
              nombre: getValue<string>(),
              provinciaId: '',
              provinciaNombre: province,
              total: 0,
              indicadores: {},
              barrios: 0,
              familias: 0,
            },
            nivel,
          )
          return (
            <button
              type="button"
              className="hover:text-foreground max-w-[16rem] text-left underline-offset-2 hover:underline"
              title={title}
              onClick={(event) => {
                event.stopPropagation()
                select(row.original.id)
              }}
            >
              <span className="block truncate">{getValue<string>()}</span>
              {province && province !== getValue<string>() ? (
                <span className="text-muted-foreground block truncate font-mono text-[10px]">
                  {province}
                </span>
              ) : null}
            </button>
          )
        },
      },
      {
        accessorKey: 'value',
        header: cobertura ? '%' : indicadorId === 'familias-1000' ? '/ 1.000' : 'Barrios',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatServiciosMapValue(indicadorId, getValue<number | null>()),
      },
      {
        accessorKey: 'extra',
        header: cobertura ? 'Hogares' : 'Familias',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [cobertura, indicadorId, nivel, select],
  )

  const csvFromRows = (rows: RankingRow[]) =>
    rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      nombre: row.nombre,
      provincia: row.provinciaNombre,
      valor: row.value,
      extra: row.extra,
      indicador: indicador.nombre,
    }))

  const fuenteCenso =
    nacionalQuery.data?.fuente ??
    'INDEC – Censo Nacional de Población, Hogares y Viviendas 2022'
  const fuenteRenabap =
    barriosQuery.data?.fuente ?? 'Registro Nacional de Barrios Populares (RENABAP)'
  const hogaresBase = baseHogares(nacionalQuery.data?.base)
  const metodologia = metodologiaServicios(nacionalQuery.data?.metodologia)
  const actualizadoRenabap = barriosQuery.data?.actualizado
  const valueFormatter = useCallback(
    (value: number) => formatServiciosMapValue(indicadorId, value),
    [indicadorId],
  )

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">
              Mapa de servicios e infraestructura
            </h1>
            <p className="text-muted-foreground text-xs">
              {indicador.nombre} · Censo 2022 · {hogaresBase}
            </p>
          </div>
          <TerritorioSubNav />
        </div>
      }
      controls={
        <MapControls>
          <MapControlField
            label={`Indicador ${
              indicadorPos >= 0
                ? `${indicadorPos + 1}/${SERVICIOS_INDICADOR_OPTIONS.length}`
                : '—'
            }`}
            hint={indicador.descripcion}
          >
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={indicadorPos <= 0}
                onClick={() => {
                  const prev = indicadorAtIndex(indicadorPos - 1)
                  if (prev) setIndicador(prev.id)
                }}
              >
                ‹
              </Button>
              <MapRangeInput
                min={0}
                max={Math.max(0, SERVICIOS_INDICADOR_OPTIONS.length - 1)}
                value={Math.max(0, indicadorPos)}
                aria-label="Seleccionar indicador de servicios"
                onValueChange={(index) => {
                  const next = indicadorAtIndex(index)
                  if (next) setIndicador(next.id)
                }}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={
                  indicadorPos < 0 ||
                  indicadorPos >= SERVICIOS_INDICADOR_OPTIONS.length - 1
                }
                onClick={() => {
                  const next = indicadorAtIndex(indicadorPos + 1)
                  if (next) setIndicador(next.id)
                }}
              >
                ›
              </Button>
            </div>
            <MapSelect
              value={indicadorId}
              onChange={(event) => setIndicador(event.target.value)}
            >
              {SERVICIOS_INDICADOR_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <MapSegmentedToggle
            label="Nivel"
            value={nivel}
            options={[
              { id: 'departamentos', label: 'Departamentos' },
              { id: 'provincias', label: 'Provincias' },
            ]}
            onChange={(next: CensoServiciosNivel) => {
              setSearch({ nivel: next, sel: undefined })
            }}
          />
          <MapSegmentedToggle
            label="Barrios populares"
            value={overlayOn ? '1' : '0'}
            options={[
              { id: '1', label: 'Mostrar' },
              { id: '0', label: 'Ocultar' },
            ]}
            onChange={(next: '0' | '1') => {
              setSearch({ barrios: defaultBarriosParam(next === '1') })
            }}
          />
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label={
              cobertura
                ? 'Promedio país'
                : indicadorId === 'barrios-populares'
                  ? 'Barrios país'
                  : 'País'
            }
            displayValue={formatServiciosMapValue(indicadorId, paisValue)}
            footer={indicador.nombre}
            sources={sourceBadges}
            panelKey="promedio-pais-servicios"
            loading={loading}
          />
          <MapKpi
            label={cobertura ? 'Hogares' : 'Familias'}
            value={conteoPais}
            format="number"
            unit={cobertura ? 'hogares' : 'familias'}
            footer={indicador.nombre}
            sources={sourceBadges}
            panelKey="hogares-servicios"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa de servicios e infraestructura"
          description={`${indicador.nombre} · ${
            nivel === 'provincias' ? 'provincias' : 'departamentos'
          }`}
          panelKey="mapa-servicios"
          sources={sourceBadges}
          loading={loading}
          error={error}
          empty={!loading && !error && unidades.length === 0}
          contentClassName="flex min-h-0 h-full flex-col p-0"
          actions={<MapCopyLinkButton />}
        >
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level={nivel}
              values={values}
              scale="quantile"
              legend="piecewise"
              palette={cobertura ? 'blues' : 'greenToRed'}
              invertScale={cobertura}
              valueFormatter={valueFormatter}
              pointsValueFormatter={formatFamiliasCount}
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              showLabels={nivel === 'provincias'}
              points={overlayPoints}
              pointsLabel="Barrios populares"
              onPointClick={onPointClick}
              tooltipExtra={(ctx) => {
                const unidad = unidades.find((row) => row.id === ctx.id)
                if (!unidad) return [`ID ${ctx.id}`]
                if (cobertura) {
                  const hogares = indicadorCount(unidad.indicadores, indicadorId)
                  return [
                    `${formatNumber(hogares, { maximumFractionDigits: 0 })} hogares`,
                    `ID ${ctx.id}`,
                  ]
                }
                return [
                  `${formatNumber(unidad.barrios, { maximumFractionDigits: 0 })} barrios`,
                  `${formatNumber(unidad.familias, { maximumFractionDigits: 0 })} familias`,
                  `ID ${ctx.id}`,
                ]
              }}
            />
          </div>
        </DashboardPanel>
      }
      aside={
        <DashboardPanel
          className="h-auto"
          title="Ranking de servicios"
          description={
            cobertura
              ? 'Menor cobertura primero · buscar unidad'
              : 'Ordenable · buscar unidad'
          }
          panelKey="ranking-servicios"
          sources={sourceBadges}
          loading={loading}
          error={error}
          empty={!loading && !error && ranking.length === 0}
          actions={
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={ranking.length === 0}
              onClick={() => downloadCsv('servicios-ranking.csv', csvFromRows(ranking))}
              className="font-mono text-[10px] uppercase"
            >
              CSV
            </Button>
          }
        >
          <MapRanking
            rows={ranking}
            selectedId={selectedId}
            onSelect={select}
            formatValue={(value) => formatServiciosMapValue(indicadorId, value)}
            topN={8}
            searchable
            searchPlaceholder="Buscar departamento o provincia"
            dialogTitle="Ranking de servicios"
            dialogColumns={columns}
            csvFilename="servicios-ranking.csv"
            csvFromRows={csvFromRows}
            sources={sourceBadges}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: ArgentinaDatos, con datos del Censo 2022 (INDEC) y RENABAP (
          {fuenteCenso.replace(/\.$/, '')}; {fuenteRenabap.replace(/\.$/, '')}
          {actualizadoRenabap ? `, actualizado ${actualizadoRenabap}` : ''}). Base:{' '}
          {hogaresBase.replace(/\.$/, '')}.{' '}
          {cobertura ? coberturaLegendNote() : renabapLegendNote(indicadorId)}{' '}
          {metodologia} Los puntos marcan barrios populares; el tamaño indica familias.
        </MapLegendNote>
      }
      detail={
        <ServiciosDetalleSheet
          open={detailOpen}
          onOpenChange={onOpenChange}
          nivel={nivel}
          unit={selected}
          indicadores={
            nacionalQuery.data?.indicadores ??
            SERVICIOS_INDICADOR_OPTIONS.filter((item) => item.kind === 'cobertura').map(
              (item) => ({ id: item.id, nombre: item.nombre }),
            )
          }
          indicadorId={indicadorId}
          indicadorName={indicador.nombre}
          baseHogares={hogaresBase}
        />
      }
    />
  )
}
