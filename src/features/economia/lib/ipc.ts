import type { IpcApertura, IpcRegionId, IpcSeriePunto } from '@/types/ipc'

const IPC_APERTURA = {
  nivelGeneral: 'ipc-0',
} as const

const IPC_DIVISION_IDS = [
  'coicop-argentina-2019-01',
  'coicop-argentina-2019-02',
  'coicop-argentina-2019-03',
  'coicop-argentina-2019-04',
  'coicop-argentina-2019-05',
  'coicop-argentina-2019-06',
  'coicop-argentina-2019-07',
  'coicop-argentina-2019-08',
  'coicop-argentina-2019-09',
  'coicop-argentina-2019-10',
  'coicop-argentina-2019-11',
  'coicop-argentina-2019-12',
] as const

export const IPC_SOURCE_LABEL = 'ArgentinaDatos'

export const IPC_REGION_LABEL: Record<IpcRegionId, string> = {
  nacional: 'Nacional',
  gba: 'Gran Buenos Aires',
  pampeana: 'Pampeana',
  noreste: 'Noreste',
  noroeste: 'Noroeste',
  cuyo: 'Cuyo',
  patagonia: 'Patagonia',
}

/** 24 partidos del Gran Buenos Aires según la cobertura del IPC de INDEC. */
export const GBA_PARTIDOS = [
  'Almirante Brown',
  'Avellaneda',
  'Berazategui',
  'Esteban Echeverría',
  'Ezeiza',
  'Florencio Varela',
  'General San Martín',
  'Hurlingham',
  'Ituzaingó',
  'José C. Paz',
  'La Matanza',
  'Lanús',
  'Lomas de Zamora',
  'Malvinas Argentinas',
  'Merlo',
  'Moreno',
  'Morón',
  'Quilmes',
  'San Fernando',
  'San Isidro',
  'San Miguel',
  'Tigre',
  'Tres de Febrero',
  'Vicente López',
] as const

const PAMPEANA_PROVINCIAS = new Set(['06', '14', '30', '42', '82'])
const NORESTE_PROVINCIAS = new Set(['22', '18', '34', '54'])
const NOROESTE_PROVINCIAS = new Set(['10', '38', '46', '66', '86', '90'])
const CUYO_PROVINCIAS = new Set(['50', '70', '74'])
const PATAGONIA_PROVINCIAS = new Set(['26', '58', '62', '78', '94'])

export const IPC_MAPA_APROXIMACION =
  'Aproximación territorial: cada departamento toma el IPC de su región INDEC. CABA y los 24 partidos del GBA usan la región Gran Buenos Aires; el resto de la provincia de Buenos Aires usa Pampeana.'

export const CONTRIBUTION_METHOD_INCIDENCIA = 'incidencia publicada' as const
export const CONTRIBUTION_METHOD_APROX =
  'aproximación: variación mensual × ponderación de la canasta (dic-2016), normalizada para que la suma coincida con el nivel general' as const

export interface IpcIndex {
  byKey: Map<string, IpcSeriePunto>
  byApertura: Map<string, IpcSeriePunto[]>
  periodos: string[]
}

export interface ContribucionDivision {
  aperturaId: string
  descripcion: string
  vm: number | null
  ponderacion: number | null
  contribucion: number
  metodo: typeof CONTRIBUTION_METHOD_INCIDENCIA | typeof CONTRIBUTION_METHOD_APROX
}

export interface RankingAperturaRow {
  aperturaId: string
  descripcion: string
  nivel: string
  codigo: string
  vm: number | null
  via: number | null
}

export interface HeatmapCell {
  aperturaId: string
  descripcion: string
  periodo: string
  vm: number | null
}

export function normalizeNombre(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const GBA_PARTIDO_SET = new Set(GBA_PARTIDOS.map(normalizeNombre))

export function periodoToFecha(periodo: string): string {
  return /^\d{4}-\d{2}$/.test(periodo) ? `${periodo}-01` : periodo
}

export function formatPeriodoMes(periodo: string | null | undefined): string {
  if (!periodo) return '—'
  const match = /^(\d{4})-(\d{2})$/.exec(periodo)
  if (!match) return periodo
  return `${match[2]}/${match[1]}`
}

export function ipcKey(periodo: string, regionId: string, aperturaId: string): string {
  return `${periodo}|${regionId}|${aperturaId}`
}

export function indexIpcSeries(rows: readonly IpcSeriePunto[]): IpcIndex {
  const byKey = new Map<string, IpcSeriePunto>()
  const byApertura = new Map<string, IpcSeriePunto[]>()
  const periodos = new Set<string>()
  for (const row of rows) {
    byKey.set(ipcKey(row.periodo, row.regionId, row.aperturaId), row)
    const list = byApertura.get(row.aperturaId)
    if (list) list.push(row)
    else byApertura.set(row.aperturaId, [row])
    periodos.add(row.periodo)
  }
  return { byKey, byApertura, periodos: [...periodos].sort() }
}

export function lookupIpc(
  index: IpcIndex,
  periodo: string,
  regionId: string,
  aperturaId: string,
): IpcSeriePunto | undefined {
  return index.byKey.get(ipcKey(periodo, regionId, aperturaId))
}

export function latestPeriodo(periodos: readonly string[]): string | null {
  return periodos.length ? periodos[periodos.length - 1]! : null
}

export function resolvePeriodo(
  requested: string | undefined,
  periodos: readonly string[],
): string | null {
  if (requested && periodos.includes(requested)) return requested
  return latestPeriodo(periodos)
}

export function serieAperturaRegion(
  index: IpcIndex,
  aperturaId: string,
  regionId: string,
): IpcSeriePunto[] {
  return (index.byApertura.get(aperturaId) ?? [])
    .filter((row) => row.regionId === regionId)
    .slice()
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
}

export function metricValue(
  row: IpcSeriePunto | undefined,
  metric: 'vm' | 'via',
): number | null {
  if (!row) return null
  const value = metric === 'vm' ? row.vm : row.via
  return value != null && Number.isFinite(value) ? value : null
}

export function ponderacionDe(
  apertura: IpcApertura | undefined,
  regionId: string,
): number | null {
  const value = apertura?.ponderaciones?.[regionId as IpcRegionId]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function publishedIncidencia(row: IpcSeriePunto | undefined): number | null {
  if (!row) return null
  if (row.incidencia != null && Number.isFinite(row.incidencia)) return row.incidencia
  if (row.incidencias != null && Number.isFinite(row.incidencias)) return row.incidencias
  return null
}

/** Contribución en puntos porcentuales: vm × ponderación / 100. */
export function contribucionAproximada(
  vm: number | null,
  ponderacion: number | null,
): number | null {
  if (vm == null || ponderacion == null) return null
  if (!Number.isFinite(vm) || !Number.isFinite(ponderacion)) return null
  return (vm * ponderacion) / 100
}

export function incidenciasPorDivision(args: {
  aperturas: readonly IpcApertura[]
  index: IpcIndex
  periodo: string
  regionId: string
}): { rows: ContribucionDivision[]; metodo: ContribucionDivision['metodo'] } {
  const byId = new Map(args.aperturas.map((a) => [a.id, a]))
  const general = lookupIpc(args.index, args.periodo, args.regionId, IPC_APERTURA.nivelGeneral)
  const published = IPC_DIVISION_IDS.map((id) =>
    publishedIncidencia(lookupIpc(args.index, args.periodo, args.regionId, id)),
  )
  const usePublished = published.some((value) => value != null)

  if (usePublished) {
    const rows = IPC_DIVISION_IDS.map((id, i) => {
      const apertura = byId.get(id)
      const punto = lookupIpc(args.index, args.periodo, args.regionId, id)
      return {
        aperturaId: id,
        descripcion: apertura?.descripcion ?? id,
        vm: punto?.vm ?? null,
        ponderacion: ponderacionDe(apertura, args.regionId),
        contribucion: published[i] ?? 0,
        metodo: CONTRIBUTION_METHOD_INCIDENCIA,
      }
    })
    return { rows, metodo: CONTRIBUTION_METHOD_INCIDENCIA }
  }

  const raw = IPC_DIVISION_IDS.map((id) => {
    const apertura = byId.get(id)
    const punto = lookupIpc(args.index, args.periodo, args.regionId, id)
    const ponderacion = ponderacionDe(apertura, args.regionId)
    return {
      aperturaId: id,
      descripcion: apertura?.descripcion ?? id,
      vm: punto?.vm ?? null,
      ponderacion,
      raw: contribucionAproximada(punto?.vm ?? null, ponderacion),
    }
  })
  const rawSum = raw.reduce((sum, row) => sum + (row.raw ?? 0), 0)
  const target = general?.vm
  const scale =
    target != null && Number.isFinite(target) && rawSum !== 0 ? target / rawSum : 1

  return {
    metodo: CONTRIBUTION_METHOD_APROX,
    rows: raw.map((row) => ({
      aperturaId: row.aperturaId,
      descripcion: row.descripcion,
      vm: row.vm,
      ponderacion: row.ponderacion,
      contribucion: row.raw == null ? 0 : row.raw * scale,
      metodo: CONTRIBUTION_METHOD_APROX,
    })),
  }
}

export function aperturasDisponibles(
  index: IpcIndex,
  regionId: string,
  periodo: string,
): Set<string> {
  const ids = new Set<string>()
  for (const [aperturaId, rows] of index.byApertura) {
    if (rows.some((row) => row.regionId === regionId && row.periodo === periodo)) {
      ids.add(aperturaId)
    }
  }
  return ids
}

/** Hojas COICOP disponibles: clase si existe, si no grupo, si no división. */
export function aperturasMasFinas(
  aperturas: readonly IpcApertura[],
  disponibles: ReadonlySet<string>,
): IpcApertura[] {
  const coicop = aperturas.filter(
    (a) => a.clasificador.startsWith('COICOP') && disponibles.has(a.id),
  )
  const children = new Map<string, number>()
  for (const apertura of coicop) {
    if (!apertura.padreId) continue
    children.set(apertura.padreId, (children.get(apertura.padreId) ?? 0) + 1)
  }
  return coicop
    .filter((a) => (children.get(a.id) ?? 0) === 0)
    .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es'))
}

export function rankingAperturas(args: {
  aperturas: readonly IpcApertura[]
  index: IpcIndex
  periodo: string
  regionId: string
}): RankingAperturaRow[] {
  const disponibles = aperturasDisponibles(args.index, args.regionId, args.periodo)
  return aperturasMasFinas(args.aperturas, disponibles).map((apertura) => {
    const punto = lookupIpc(args.index, args.periodo, args.regionId, apertura.id)
    return {
      aperturaId: apertura.id,
      descripcion: apertura.descripcion,
      nivel: apertura.nivel,
      codigo: apertura.codigo,
      vm: punto?.vm ?? null,
      via: punto?.via ?? null,
    }
  })
}

export function heatmapDivisiones(args: {
  aperturas: readonly IpcApertura[]
  index: IpcIndex
  regionId: string
  periodos: readonly string[]
}): HeatmapCell[] {
  const byId = new Map(args.aperturas.map((a) => [a.id, a]))
  const cells: HeatmapCell[] = []
  for (const aperturaId of IPC_DIVISION_IDS) {
    const descripcion = byId.get(aperturaId)?.descripcion ?? aperturaId
    for (const periodo of args.periodos) {
      const punto = lookupIpc(args.index, periodo, args.regionId, aperturaId)
      cells.push({
        aperturaId,
        descripcion,
        periodo,
        vm: punto?.vm ?? null,
      })
    }
  }
  return cells
}

export function lastNPeriodos(periodos: readonly string[], n: number): string[] {
  return periodos.slice(Math.max(0, periodos.length - n))
}

export function regionForDepartamento(row: {
  nombre: string
  provinciaId: string
}): IpcRegionId | null {
  if (row.provinciaId === '02') return 'gba'
  if (row.provinciaId === '06') {
    return GBA_PARTIDO_SET.has(normalizeNombre(row.nombre)) ? 'gba' : 'pampeana'
  }
  if (PAMPEANA_PROVINCIAS.has(row.provinciaId)) return 'pampeana'
  if (NORESTE_PROVINCIAS.has(row.provinciaId)) return 'noreste'
  if (NOROESTE_PROVINCIAS.has(row.provinciaId)) return 'noroeste'
  if (CUYO_PROVINCIAS.has(row.provinciaId)) return 'cuyo'
  if (PATAGONIA_PROVINCIAS.has(row.provinciaId)) return 'patagonia'
  return null
}

export function valuesByDepartamento(args: {
  departamentos: readonly { id: string; nombre: string; provinciaId: string }[]
  index: IpcIndex
  periodo: string
  aperturaId: string
  metric: 'vm' | 'via'
}): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const depto of args.departamentos) {
    const regionId = regionForDepartamento(depto)
    if (!regionId) {
      out[depto.id] = null
      continue
    }
    out[depto.id] = metricValue(
      lookupIpc(args.index, args.periodo, regionId, args.aperturaId),
      args.metric,
    )
  }
  return out
}

export function matchesQuery(text: string, query: string): boolean {
  const q = normalizeNombre(query)
  if (!q) return true
  return normalizeNombre(text).includes(q)
}

export function shortDivisionLabel(descripcion: string): string {
  if (descripcion.length <= 28) return descripcion
  return `${descripcion.slice(0, 26)}…`
}

export function divisionOptions(aperturas: readonly IpcApertura[]) {
  const byId = new Map(aperturas.map((a) => [a.id, a]))
  return [
    { id: IPC_APERTURA.nivelGeneral, label: 'Nivel general' },
    ...IPC_DIVISION_IDS.map((id) => ({
      id,
      label: byId.get(id)?.descripcion ?? id,
    })),
  ]
}
