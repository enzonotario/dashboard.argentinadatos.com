/**
 * Shared "Mapa de …" explorer.
 *
 * Add a new map page:
 * 1. Create a feature page and a route under the matching section.
 * 2. Load values with the page's hooks.
 * 3. Put shareable filters in the URL (see "URL de filtros" below).
 * 4. Render `<MapExplorerLayout>` and fill only the slots you need:
 *    - `header`: title, subtitle, optional subnav
 *    - `controls`: `<MapControls>` with `MapSelect`, `MapYearSlider`,
 *      `MapSegmentedToggle`, `MapControlField`
 *    - `summary`: one or more `<MapKpi>` cards
 *    - `aside`: `<DashboardPanel>` + `<MapRanking>` (top N + "Ver todos")
 *    - `map`: `<DashboardPanel panelKey="…">` wrapping `<ChoroplethMap>`
 *      (`level`, `palette`/`scale`, `height="fill"`; labels on by default)
 *      Overlay opcional de puntos (sin cambio visual si no se usa):
 *      `points?: { id, name, lon, lat, value?, meta? }[]`,
 *      `pointsLabel` (nombre de serie/leyenda), `pointColor`,
 *      `onPointClick?(id)`. Scatter sobre el mismo geo; ~6.500 puntos OK
 *      (modo large/progressive).
 *    - `footer`: `<MapLegendNote>` with sources
 *    - `detail`: `<MapUnitDetailSheet>` (or a thin wrapper) with KPI/chart slots
 * 5. Drive selection from `sel` with `useMapSelection({ selectedId, onSelectedIdChange })`
 *    so map clicks, ranking rows and a shared URL open the same sheet.
 * 6. Keep a stable `panelKey` on every embeddable panel or KPI card.
 *    Put `<MapCopyLinkButton />` in the map panel `actions`.
 * 7. Register the page in embed loaders, search, OG specs, and nav if needed.
 *
 * URL de filtros
 * - Define un schema Zod, defaults y `validateMapSearch(schema, defaults)` en
 *   `map-search.ts` (o junto a la página). Claves cortas en español: `anio`,
 *   `unidad`, `sel`, etc.
 * - En la ruta: `validateSearch` + `search.middlewares: [stripSearchParams(defaults)]`.
 *   El root sigue validando solo `?panel=`; no lo pises.
 * - En la página: `const { search, setSearch } = useMapSearchState(schema, defaults)`.
 *   Valores inválidos caen al default. Los defaults no se escriben en la URL.
 *   `setSearch` usa `navigate({ search, replace: true })`.
 * - `anio` omitido = último año disponible de los datos (el default de año no es
 *   estático). Al elegir ese año, pasá `anio: undefined`.
 * - `sel` es el id de provincia o departamento. Cerrar el sheet lo saca de la URL.
 * - Embeds: `/embed?path=/territorio/delitos&panel=…` sigue andando. Si `path`
 *   trae query (`/territorio/delitos?anio=2020&sel=66`), el widget aplica esos
 *   filtros. El menú del panel copia el path con los filtros actuales.
 * - El prerender visita las rutas sin query; no hace falta un HTML por combinación.
 */
export { MapExplorerLayout } from './MapExplorerLayout'
export type { MapExplorerLayoutProps } from './MapExplorerLayout'
export {
  MapControlField,
  MapControls,
  MapRangeInput,
  MapSegmentedToggle,
  MapSelect,
  MapYearSlider,
  mapSelectClassName,
} from './MapControls'
export { MapCopyLinkButton } from './MapCopyLinkButton'
export { MapKpi } from './MapKpi'
export { MapLegendNote } from './MapLegendNote'
export { MapRanking, MapRankingFooter } from './MapRanking'
export type { MapRankingRow } from './MapRanking'
export { MapDetailKpi, MapDetailKpiGrid, MapUnitDetailSheet } from './MapUnitDetailSheet'
export { formatRank, rankAmong } from './rank'
export {
  cuentaToUnidadParam,
  delitosSearchDefaults,
  delitosSearchSchema,
  mapaFiscalSearchDefaults,
  mapaFiscalSearchSchema,
  mapaGastoSearchDefaults,
  mapaGastoSearchSchema,
  nivelEducativoSearchDefaults,
  nivelEducativoSearchSchema,
  parseMapSearch,
  serializeMapSearch,
  serviciosSearchDefaults,
  serviciosSearchSchema,
  demografiaSearchDefaults,
  demografiaSearchSchema,
  trabajoSearchDefaults,
  trabajoSearchSchema,
  ephSearchDefaults,
  ephSearchSchema,
  ipcSearchDefaults,
  ipcSearchSchema,
  comercioExteriorSearchDefaults,
  comercioExteriorSearchSchema,
  exportacionesProvinciasSearchDefaults,
  exportacionesProvinciasSearchSchema,
  pbgProvinciasSearchDefaults,
  pbgProvinciasSearchSchema,
  canastasSearchDefaults,
  canastasSearchSchema,
  consumoSearchDefaults,
  consumoSearchSchema,
  alimentosSearchDefaults,
  alimentosSearchSchema,
  balancesEmpresasSearchDefaults,
  balancesEmpresasSearchSchema,
  eleccionesResultadosSearchDefaults,
  eleccionesResultadosSearchSchema,
  eleccionesEncuestasSearchDefaults,
  eleccionesEncuestasSearchSchema,
  eleccionesProvinciaSearchDefaults,
  eleccionesProvinciaSearchSchema,
  unidadParamToCuenta,
  validateMapSearch,
} from './map-search'
export type {
  DelitosSearch,
  DemografiaSearch,
  MapaFiscalSearch,
  MapaGastoSearch,
  MapUnidadParam,
  NivelEducativoSearch,
  ServiciosSearch,
  TrabajoSearch,
  EphSearch,
  IpcSearch,
  ComercioExteriorSearch,
  ExportacionesProvinciasSearch,
  PbgProvinciasSearch,
  CanastasSearch,
  ConsumoSearch,
  AlimentosSearch,
  BalancesEmpresasSearch,
  EleccionesResultadosSearch,
  EleccionesEncuestasSearch,
  EleccionesProvinciaSearch,
} from './map-search'
export { useMapIsMobile } from './use-map-is-mobile'
export { useMapSearchState } from './use-map-search-state'
export { useMapSelection } from './use-map-selection'
export type { MapSelection, MapSelectionControl } from './use-map-selection'
