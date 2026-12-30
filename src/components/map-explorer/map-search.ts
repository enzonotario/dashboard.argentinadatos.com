import { z } from 'zod'

/** URL values for `unidad` (Spanish, independent of internal ids). */
export const MAP_UNIDAD_PARAMS = ['nominal', 'constantes', 'habitante'] as const
export type MapUnidadParam = (typeof MAP_UNIDAD_PARAMS)[number]

export type MapUnidadCuenta = 'nominal' | 'constante' | 'perCapita'

export const MAPA_FISCAL_CATEGORIAS = ['resultado', 'ingresos', 'gastos'] as const
export const MAPA_FISCAL_MEDIDAS = [
  'resultadoFinanciero',
  'resultadoPrimario',
  'resultadoEconomico',
  'resultadoFinancieroPct',
  'resultadoPrimarioPct',
  'resultadoEconomicoPct',
  'ingresosTotales',
  'ingresosCorrientes',
  'ingresosTributariosPropios',
  'transferenciasCorrientes',
  'gastosTotales',
  'gastosCorrientes',
  'gastoPersonal',
  'gastoCapital',
] as const

export const MAPA_GASTO_MEDIDAS = [
  'devengado',
  'vigente',
  'presupuestado',
  'ejecucionPct',
] as const

export const DELITOS_METRICAS = ['hechos', 'tasa', 'victimas'] as const
export const DELITOS_NIVELES = ['departamentos', 'provincias'] as const
export const NIVEL_EDUCATIVO_NIVELES = ['departamentos', 'provincias'] as const
export const NIVEL_EDUCATIVO_BASES = ['25', '5'] as const
export const SERVICIOS_NIVELES = ['departamentos', 'provincias'] as const
export const SERVICIOS_BARRIOS_FLAGS = ['0', '1'] as const
export const DEMOGRAFIA_NIVELES = ['departamentos', 'provincias'] as const
export const TRABAJO_NIVELES = ['departamentos', 'provincias'] as const
export const EPH_PERIODO_RE = /^\d{4}-(S[12]|T[1-4])$/
export const IPC_PERIODO_RE = /^\d{4}-\d{2}$/
export const IPC_METRICAS = ['vm', 'via'] as const
export const COMERCIO_EXTERIOR_METRICAS = [
  'exportaciones',
  'importaciones',
  'saldo',
] as const
export const EXPORTACIONES_PROVINCIAS_METRICAS = [
  'total',
  'primarios',
  'moa',
  'moi',
  'combustibles',
] as const
export const PBG_PROVINCIAS_METRICAS = [
  'participacion',
  'yoy',
  'acumulado',
] as const
export const CONSUMO_MAP_METRICAS = ['porBoca', 'porM2', 'yoy'] as const
export const CONSUMO_PERIODO_RE = /^\d{4}-\d{2}$/
export const CANASTAS_MIEMBROS_RE =
  /^([vm](?:0|[1-9]\d?|10\d|110))(?:,[vm](?:0|[1-9]\d?|10\d|110))*$/

const optionalYear = z.coerce.number().int().positive().optional().catch(undefined)

const optionalId = z
  .union([z.string(), z.number()])
  .transform((value) => String(value).trim())
  .pipe(z.string().min(1))
  .optional()
  .catch(undefined)

const optionalPanel = z.string().min(1).optional().catch(undefined)

function optionalEnum<T extends string>(values: readonly [T, ...T[]]) {
  return z.enum(values).optional().catch(undefined)
}

/** URL `base` may arrive as string or number (`25` / `5`). */
const optionalEducacionBase = z
  .union([z.string(), z.number()])
  .transform((value) => String(value).trim())
  .pipe(z.enum(NIVEL_EDUCATIVO_BASES))
  .optional()
  .catch(undefined)

export const mapaFiscalSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  unidad: optionalEnum(MAP_UNIDAD_PARAMS),
  categoria: optionalEnum(MAPA_FISCAL_CATEGORIAS),
  medida: optionalEnum(MAPA_FISCAL_MEDIDAS),
  sel: optionalId,
})

export const mapaGastoSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  unidad: optionalEnum(MAP_UNIDAD_PARAMS),
  medida: optionalEnum(MAPA_GASTO_MEDIDAS),
  sel: optionalId,
})

export const delitosSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  tipo: optionalId,
  metrica: optionalEnum(DELITOS_METRICAS),
  nivel: optionalEnum(DELITOS_NIVELES),
  sel: optionalId,
})

export const nivelEducativoSearchSchema = z.object({
  panel: optionalPanel,
  cat: optionalId,
  nivel: optionalEnum(NIVEL_EDUCATIVO_NIVELES),
  base: optionalEducacionBase,
  sel: optionalId,
})

/** URL `barrios` may arrive as string, number, or boolean. */
const optionalBarriosFlag = z
  .union([z.string(), z.number(), z.boolean()])
  .transform((value) => {
    if (value === true || value === 1 || value === '1') return '1' as const
    if (value === false || value === 0 || value === '0') return '0' as const
    return undefined
  })
  .optional()
  .catch(undefined)

export const serviciosSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalId,
  nivel: optionalEnum(SERVICIOS_NIVELES),
  barrios: optionalBarriosFlag,
  sel: optionalId,
})

export const demografiaSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalId,
  nivel: optionalEnum(DEMOGRAFIA_NIVELES),
  sel: optionalId,
})

export const trabajoSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalId,
  nivel: optionalEnum(TRABAJO_NIVELES),
  sel: optionalId,
})

const optionalPeriodo = z
  .string()
  .trim()
  .regex(EPH_PERIODO_RE)
  .optional()
  .catch(undefined)

export const ephSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalId,
  periodo: optionalPeriodo,
  sel: optionalId,
})

export type MapaFiscalSearch = {
  anio: number | undefined
  unidad: MapUnidadParam
  categoria: (typeof MAPA_FISCAL_CATEGORIAS)[number]
  medida: (typeof MAPA_FISCAL_MEDIDAS)[number]
  sel: string | undefined
}

export type MapaGastoSearch = {
  anio: number | undefined
  unidad: MapUnidadParam
  medida: (typeof MAPA_GASTO_MEDIDAS)[number]
  sel: string | undefined
}

export type DelitosSearch = {
  anio: number | undefined
  tipo: string
  metrica: (typeof DELITOS_METRICAS)[number]
  nivel: (typeof DELITOS_NIVELES)[number]
  sel: string | undefined
}

export type NivelEducativoSearch = {
  cat: string | undefined
  nivel: (typeof NIVEL_EDUCATIVO_NIVELES)[number]
  base: (typeof NIVEL_EDUCATIVO_BASES)[number]
  sel: string | undefined
}

export type ServiciosSearch = {
  ind: string | undefined
  nivel: (typeof SERVICIOS_NIVELES)[number]
  barrios: (typeof SERVICIOS_BARRIOS_FLAGS)[number]
  sel: string | undefined
}

export type DemografiaSearch = {
  ind: string | undefined
  nivel: (typeof DEMOGRAFIA_NIVELES)[number]
  sel: string | undefined
}

export type TrabajoSearch = {
  ind: string | undefined
  nivel: (typeof TRABAJO_NIVELES)[number]
  sel: string | undefined
}

export type EphSearch = {
  ind: string | undefined
  periodo: string | undefined
  sel: string | undefined
}

export type IpcSearch = {
  ind: string | undefined
  met: (typeof IPC_METRICAS)[number] | undefined
  periodo: string | undefined
  sel: string | undefined
}

export type ComercioExteriorSearch = {
  anio: number | undefined
  ind: (typeof COMERCIO_EXTERIOR_METRICAS)[number] | undefined
  sel: string | undefined
}

export type ExportacionesProvinciasSearch = {
  anio: number | undefined
  ind: (typeof EXPORTACIONES_PROVINCIAS_METRICAS)[number] | undefined
  sel: string | undefined
}

export type PbgProvinciasSearch = {
  anio: number | undefined
  ind: (typeof PBG_PROVINCIAS_METRICAS)[number] | undefined
  sel: string | undefined
}

export type CanastasSearch = {
  miembros: string | undefined
  ingreso: number | undefined
}

export type ConsumoSearch = {
  ind: (typeof CONSUMO_MAP_METRICAS)[number] | undefined
  periodo: string | undefined
  sel: string | undefined
}

export const mapaFiscalSearchDefaults: MapaFiscalSearch = {
  anio: undefined,
  unidad: 'nominal',
  categoria: 'resultado',
  medida: 'resultadoFinanciero',
  sel: undefined,
}

export const mapaGastoSearchDefaults: MapaGastoSearch = {
  anio: undefined,
  unidad: 'habitante',
  medida: 'devengado',
  sel: undefined,
}

export const delitosSearchDefaults: DelitosSearch = {
  anio: undefined,
  tipo: 'todos',
  metrica: 'hechos',
  nivel: 'departamentos',
  sel: undefined,
}

export const nivelEducativoSearchDefaults: NivelEducativoSearch = {
  cat: undefined,
  nivel: 'departamentos',
  base: '25',
  sel: undefined,
}

export const serviciosSearchDefaults: ServiciosSearch = {
  ind: undefined,
  nivel: 'departamentos',
  barrios: '1',
  sel: undefined,
}

export const demografiaSearchDefaults: DemografiaSearch = {
  ind: undefined,
  nivel: 'departamentos',
  sel: undefined,
}

export const trabajoSearchDefaults: TrabajoSearch = {
  ind: undefined,
  nivel: 'departamentos',
  sel: undefined,
}

export const ephSearchDefaults: EphSearch = {
  ind: undefined,
  periodo: undefined,
  sel: undefined,
}

export const ipcSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalId,
  met: optionalEnum(IPC_METRICAS),
  periodo: z.string().regex(IPC_PERIODO_RE).optional().catch(undefined),
  sel: optionalId,
})

export const ipcSearchDefaults: IpcSearch = {
  ind: undefined,
  met: undefined,
  periodo: undefined,
  sel: undefined,
}

export const comercioExteriorSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  ind: optionalEnum(COMERCIO_EXTERIOR_METRICAS),
  sel: optionalId,
})

export const comercioExteriorSearchDefaults: ComercioExteriorSearch = {
  anio: undefined,
  ind: undefined,
  sel: undefined,
}

export const exportacionesProvinciasSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  ind: optionalEnum(EXPORTACIONES_PROVINCIAS_METRICAS),
  sel: optionalId,
})

export const exportacionesProvinciasSearchDefaults: ExportacionesProvinciasSearch = {
  anio: undefined,
  ind: undefined,
  sel: undefined,
}

export const pbgProvinciasSearchSchema = z.object({
  panel: optionalPanel,
  anio: optionalYear,
  ind: optionalEnum(PBG_PROVINCIAS_METRICAS),
  sel: optionalId,
})

export const pbgProvinciasSearchDefaults: PbgProvinciasSearch = {
  anio: undefined,
  ind: undefined,
  sel: undefined,
}

const optionalCanastasMiembros = z
  .string()
  .trim()
  .regex(CANASTAS_MIEMBROS_RE)
  .optional()
  .catch(undefined)

const optionalIngreso = z.coerce.number().finite().nonnegative().optional().catch(undefined)

export const canastasSearchSchema = z.object({
  panel: optionalPanel,
  miembros: optionalCanastasMiembros,
  ingreso: optionalIngreso,
})

export const canastasSearchDefaults: CanastasSearch = {
  miembros: undefined,
  ingreso: undefined,
}

export const consumoSearchSchema = z.object({
  panel: optionalPanel,
  ind: optionalEnum(CONSUMO_MAP_METRICAS),
  periodo: z.string().regex(CONSUMO_PERIODO_RE).optional().catch(undefined),
  sel: optionalId,
})

export const consumoSearchDefaults: ConsumoSearch = {
  ind: undefined,
  periodo: undefined,
  sel: undefined,
}

export const ALIMENTOS_REGIONES = [
  'nacional',
  'gba',
  'pampeana',
  'noreste',
  'noroeste',
  'cuyo',
  'patagonia',
] as const

export const alimentosSearchSchema = z.object({
  panel: optionalPanel,
  periodo: z.string().regex(IPC_PERIODO_RE).optional().catch(undefined),
  reg: optionalEnum(ALIMENTOS_REGIONES),
  met: optionalEnum(IPC_METRICAS),
  prod: optionalId,
})

export type AlimentosSearch = {
  periodo: string | undefined
  reg: (typeof ALIMENTOS_REGIONES)[number] | undefined
  met: (typeof IPC_METRICAS)[number] | undefined
  prod: string | undefined
}

export const alimentosSearchDefaults: AlimentosSearch = {
  periodo: undefined,
  reg: undefined,
  met: undefined,
  prod: undefined,
}

export const eleccionesResultadosSearchSchema = z.object({
  panel: optionalPanel,
  eleccion: optionalId,
  cargo: optionalId,
  sel: optionalId,
})

export type EleccionesResultadosSearch = {
  eleccion: string | undefined
  cargo: string | undefined
  sel: string | undefined
}

export const eleccionesResultadosSearchDefaults: EleccionesResultadosSearch = {
  eleccion: undefined,
  cargo: undefined,
  sel: undefined,
}

export const ELECCIONES_ENCUESTAS_PREGUNTAS = ['candidato', 'espacio'] as const

export const eleccionesEncuestasSearchSchema = z.object({
  panel: optionalPanel,
  pregunta: optionalEnum(ELECCIONES_ENCUESTAS_PREGUNTAS),
  encuestadora: optionalId,
})

export type EleccionesEncuestasSearch = {
  pregunta: (typeof ELECCIONES_ENCUESTAS_PREGUNTAS)[number]
  encuestadora: string | undefined
}

export const eleccionesEncuestasSearchDefaults: EleccionesEncuestasSearch = {
  pregunta: 'candidato',
  encuestadora: undefined,
}

export const eleccionesProvinciaSearchSchema = z.object({
  panel: optionalPanel,
  cargo: optionalId,
  tipo: optionalEnum(['paso', 'general', 'balotaje']),
})

export type EleccionesProvinciaSearch = {
  cargo: string | undefined
  tipo: 'paso' | 'general' | 'balotaje' | undefined
}

export const eleccionesProvinciaSearchDefaults: EleccionesProvinciaSearch = {
  cargo: undefined,
  tipo: undefined,
}

export const balancesEmpresasSearchSchema = z.object({
  panel: optionalPanel,
  cuit: optionalId,
  tipo: optionalId,
  moneda: optionalId,
})

export type BalancesEmpresasSearch = {
  cuit: string | undefined
  tipo: string | undefined
  moneda: string | undefined
}

export const balancesEmpresasSearchDefaults: BalancesEmpresasSearch = {
  cuit: undefined,
  tipo: undefined,
  moneda: undefined,
}

export function unidadParamToCuenta(unidad: MapUnidadParam): MapUnidadCuenta {
  if (unidad === 'constantes') return 'constante'
  if (unidad === 'habitante') return 'perCapita'
  return 'nominal'
}

export function cuentaToUnidadParam(unidad: MapUnidadCuenta): MapUnidadParam {
  if (unidad === 'constante') return 'constantes'
  if (unidad === 'perCapita') return 'habitante'
  return 'nominal'
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value != null && !Array.isArray(value)
}

/**
 * Parse raw URL search into a complete map-filter object.
 * Unknown or invalid values fall back to `defaults`. Extra keys (e.g. `panel`)
 * are ignored here; routes keep them separately.
 */
export function parseMapSearch<TDefaults extends Record<string, unknown>>(
  schema: z.ZodType<unknown>,
  raw: unknown,
  defaults: TDefaults,
): TDefaults {
  const input = isPlainRecord(raw) ? raw : {}
  const parsed = schema.safeParse(input)
  const data = parsed.success && isPlainRecord(parsed.data) ? parsed.data : {}
  const next = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof TDefaults)[]) {
    const value = data[key as string]
    if (value !== undefined) {
      next[key] = value as TDefaults[keyof TDefaults]
    }
  }
  return next
}

/** Drop keys whose value is missing or equal to the page default. */
export function serializeMapSearch<TDefaults extends Record<string, unknown>>(
  search: TDefaults,
  defaults: TDefaults,
): Partial<TDefaults> {
  const next: Partial<TDefaults> = {}
  for (const key of Object.keys(defaults) as (keyof TDefaults)[]) {
    const value = search[key]
    if (value === undefined || value === null || value === '') continue
    if (Object.is(value, defaults[key])) continue
    next[key] = value
  }
  return next
}

/** Route `validateSearch`: never throws; invalid fields become defaults. */
export function validateMapSearch<TDefaults extends Record<string, unknown>>(
  schema: z.ZodType<unknown>,
  defaults: TDefaults,
) {
  return (search: Record<string, unknown>): TDefaults & { panel?: string } => {
    const parsed = parseMapSearch(schema, search, defaults)
    const panel =
      typeof search.panel === 'string' && search.panel.length > 0
        ? search.panel
        : undefined
    return panel ? { ...parsed, panel } : parsed
  }
}

export function parsePathAndSearch(pathWithQuery: string): {
  pathname: string
  search: Record<string, unknown>
} {
  const url = new URL(pathWithQuery || '/', 'http://local.invalid')
  const search: Record<string, unknown> = {}
  for (const [key, value] of url.searchParams.entries()) {
    search[key] = value
  }
  return { pathname: url.pathname || '/', search }
}

export function withSearchParams(
  pathname: string,
  params: Record<string, unknown>,
): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `${pathname}?${query}` : pathname
}
