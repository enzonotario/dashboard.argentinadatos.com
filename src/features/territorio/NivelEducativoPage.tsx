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
  nivelEducativoSearchDefaults,
  nivelEducativoSearchSchema,
  useMapSearchState,
  useMapSelection,
  type MapRankingRow,
  MapRangeInput,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { NivelEducativoDetalleSheet } from '@/features/territorio/components/NivelEducativoDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  categoryAtIndex,
  categoryCount,
  categoryIndex,
  categoryMapCaption,
  categoryPercent,
  categoryPickerHint,
  defaultCategoryParam,
  departamentoToVista,
  formatEducacionPercent,
  metodologiaEducacion,
  orderedCategorias,
  poblacionBaseEducacion,
  provinciaToVista,
  resolveCategoryId,
  unitLabel,
  valuesByUnitId,
  type CensoEducacionUnidadVista,
} from '@/features/territorio/lib/censo-educacion'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  useCensoEducacion,
  useCensoEducacionDepartamentos,
} from '@/hooks/territorio/useCensoEducacion'
import { formatNumber } from '@/lib/format'
import { API_BASE_URL } from '@/services/api'
import { censoEducacionPaths } from '@/services/censo-educacion'
import type { CensoEducacionBase, CensoEducacionNivel } from '@/types/censo-educacion'

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
  personas: number
}

export function NivelEducativoPage() {
  const { search, setSearch } = useMapSearchState(
    nivelEducativoSearchSchema,
    nivelEducativoSearchDefaults,
  )
  const nivel = search.nivel
  const base = search.base
  const nacionalQuery = useCensoEducacion(base)
  const departamentosQuery = useCensoEducacionDepartamentos(
    base,
    nivel === 'departamentos',
  )
  const sourceBadges = [
    {
      name: 'ArgentinaDatos' as const,
      url: `${API_BASE_URL}${censoEducacionPaths(base).departamentos}`,
    },
  ]
  const onSelectedIdChange = useCallback(
    (id: string | null) => setSearch({ sel: id ?? undefined }),
    [setSearch],
  )
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection({
    selectedId: search.sel ?? null,
    onSelectedIdChange,
  })

  const categorias = useMemo(
    () => orderedCategorias(nacionalQuery.data?.categorias ?? []),
    [nacionalQuery.data],
  )
  const categoryId = useMemo(
    () => resolveCategoryId(categorias, search.cat),
    [categorias, search.cat],
  )
  const category = categorias.find((item) => item.id === categoryId) ?? null
  const categoryPos = categoryIndex(categorias, categoryId)

  const unidades = useMemo<CensoEducacionUnidadVista[]>(() => {
    if (nivel === 'provincias') {
      return (nacionalQuery.data?.provincias ?? []).map(provinciaToVista)
    }
    return (departamentosQuery.data?.departamentos ?? []).map(departamentoToVista)
  }, [departamentosQuery.data, nacionalQuery.data, nivel])

  const values = useMemo(
    () => (categoryId ? valuesByUnitId(unidades, categoryId) : {}),
    [unidades, categoryId],
  )

  const ranking = useMemo<RankingRow[]>(() => {
    if (!categoryId) return []
    return unidades
      .map((unidad) => ({
        id: unidad.id,
        nombre: unidad.nombre,
        label: unidad.nombre,
        provinciaNombre: unidad.provinciaNombre,
        sublabel: nivel === 'departamentos' ? unidad.provinciaNombre : undefined,
        value: categoryPercent(
          categoryCount(unidad.categorias, categoryId),
          unidad.total,
        ),
        personas: categoryCount(unidad.categorias, categoryId),
      }))
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  }, [unidades, categoryId, nivel])

  const pais = nacionalQuery.data?.pais
  const promedioPais =
    pais && categoryId
      ? categoryPercent(categoryCount(pais.categorias, categoryId), pais.total)
      : null
  const personasPais =
    pais && categoryId ? categoryCount(pais.categorias, categoryId) : null

  const selected = selectedId
    ? (unidades.find((unidad) => unidad.id === selectedId) ?? null)
    : null

  const loading =
    nacionalQuery.isLoading || (nivel === 'departamentos' && departamentosQuery.isLoading)
  const error =
    nacionalQuery.isError || (nivel === 'departamentos' && departamentosQuery.isError)
      ? 'No se pudo cargar el nivel educativo'
      : null

  const setCategory = (nextId: string) => {
    setSearch({ cat: defaultCategoryParam(categorias, nextId) })
  }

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
              categorias: {},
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
        header: '%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatEducacionPercent(getValue<number | null>()),
      },
      {
        accessorKey: 'personas',
        header: 'Personas',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [nivel, select],
  )

  const csvFromRows = (rows: RankingRow[]) =>
    rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      nombre: row.nombre,
      provincia: row.provinciaNombre,
      porcentaje: row.value,
      personas: row.personas,
      categoria: category?.nombre ?? categoryId,
    }))

  const fuenteApi =
    nacionalQuery.data?.fuente ??
    'INDEC – Censo Nacional de Población, Hogares y Viviendas 2022'
  const fuente = fuenteApi.startsWith('ArgentinaDatos')
    ? fuenteApi
    : `ArgentinaDatos, con datos de ${fuenteApi.replace(/\.$/, '')}`
  const poblacionBase = poblacionBaseEducacion(base, nacionalQuery.data?.poblacionBase)
  const metodologia = metodologiaEducacion(nacionalQuery.data?.metodologia)

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">
              Mapa de nivel educativo
            </h1>
            <p className="text-muted-foreground text-xs">
              {categoryMapCaption(categoryId)} · Censo 2022 · {poblacionBase}
            </p>
          </div>
          <TerritorioSubNav />
        </div>
      }
      controls={
        <MapControls>
          <MapControlField
            label={`Categoría ${
              categoryPos >= 0 ? `${categoryPos + 1}/${categorias.length}` : '—'
            }`}
            hint={categoryPickerHint(categoryId, category?.nombre)}
          >
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={categoryPos <= 0}
                onClick={() => {
                  const prev = categoryAtIndex(categorias, categoryPos - 1)
                  if (prev) setCategory(prev.id)
                }}
              >
                ‹
              </Button>
              <MapRangeInput
                min={0}
                max={Math.max(0, categorias.length - 1)}
                value={Math.max(0, categoryPos)}
                disabled={categorias.length === 0}
                aria-label="Seleccionar categoría de nivel educativo"
                onValueChange={(index) => {
                  const next = categoryAtIndex(categorias, index)
                  if (next) setCategory(next.id)
                }}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="font-mono text-[10px]"
                disabled={categoryPos < 0 || categoryPos >= categorias.length - 1}
                onClick={() => {
                  const next = categoryAtIndex(categorias, categoryPos + 1)
                  if (next) setCategory(next.id)
                }}
              >
                ›
              </Button>
            </div>
            <MapSelect
              value={categoryId ?? ''}
              disabled={categorias.length === 0}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categorias.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <MapSegmentedToggle
            label="Base"
            value={base}
            options={[
              { id: '25', label: '25 años y más' },
              { id: '5', label: '5 años y más' },
            ]}
            onChange={(next: CensoEducacionBase) => {
              setSearch({ base: next })
            }}
          />
          <MapSegmentedToggle
            label="Nivel"
            value={nivel}
            options={[
              { id: 'departamentos', label: 'Departamentos' },
              { id: 'provincias', label: 'Provincias' },
            ]}
            onChange={(next: CensoEducacionNivel) => {
              setSearch({ nivel: next, sel: undefined })
            }}
          />
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="Promedio país"
            displayValue={formatEducacionPercent(promedioPais)}
            footer={category?.nombre}
            sources={sourceBadges}
            panelKey="promedio-pais-educacion"
            loading={loading}
          />
          <MapKpi
            label="Personas"
            value={personasPais}
            format="number"
            unit="personas"
            footer={category?.nombre}
            sources={sourceBadges}
            panelKey="personas-educacion"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa de nivel educativo"
          description={`${category?.nombre ?? '—'} · ${
            nivel === 'provincias' ? 'provincias' : 'departamentos'
          }`}
          panelKey="mapa-nivel-educativo"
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
              palette="blues"
              valueFormatter={(value) => formatEducacionPercent(value)}
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              showLabels={nivel === 'provincias'}
              tooltipExtra={(ctx) => {
                const unidad = unidades.find((row) => row.id === ctx.id)
                if (!unidad || !categoryId) return [`ID ${ctx.id}`]
                const personas = categoryCount(unidad.categorias, categoryId)
                return [
                  `${formatNumber(personas, { maximumFractionDigits: 0 })} personas`,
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
          title="Ranking de nivel educativo"
          description="Ordenable · buscar unidad"
          panelKey="ranking-nivel-educativo"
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
              onClick={() =>
                downloadCsv('nivel-educativo-ranking.csv', csvFromRows(ranking))
              }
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
            formatValue={(value) => formatEducacionPercent(value)}
            topN={8}
            searchable
            searchPlaceholder="Buscar departamento o provincia"
            dialogTitle="Ranking de nivel educativo"
            dialogColumns={columns}
            csvFilename="nivel-educativo-ranking.csv"
            csvFromRows={csvFromRows}
            sources={sourceBadges}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: {fuente.replace(/\.$/, '')}. Base: {poblacionBase}. El color indica el
          porcentaje de esa población en la categoría seleccionada. {metodologia} «Sin
          dato» son casos sin nivel declarado.
        </MapLegendNote>
      }
      detail={
        <NivelEducativoDetalleSheet
          open={detailOpen}
          onOpenChange={onOpenChange}
          nivel={nivel}
          unit={selected}
          categorias={categorias}
          categoryId={categoryId}
          categoryName={category?.nombre ?? ''}
          poblacionBase={poblacionBase}
        />
      }
    />
  )
}
