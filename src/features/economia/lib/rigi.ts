import { normalizeText } from '@/features/gobierno/lib/provincias'
import { PROVINCIA_NOMBRE } from '@/features/territorio/lib/eph-mapa'
import { formatNumber } from '@/lib/format'
import type { RigiEvaluacion, RigiEvaluacionSectores, RigiProyecto } from '@/types/rigi'

export const RIGI_SOURCE_LABEL = 'Ministerio de Economía'
export const RIGI_MINISTERIO_URL = 'https://www.argentina.gob.ar/economia/rigi'
export const RIGI_FOOTNOTE =
  'Fuente: Ministerio de Economía. Las aprobaciones se publican en el Boletín Oficial.'
export const RIGI_MAP_SPLIT_NOTE =
  'Si un proyecto cubre varias provincias, su inversión se reparte en partes iguales entre ellas.'

export const RIGI_SECTOR_KEYS = [
  'petroleoYGas',
  'mineria',
  'energiaElectrica',
  'infraestructura',
  'tecnologia',
  'siderurgia',
] as const
export type RigiSectorKey = (typeof RIGI_SECTOR_KEYS)[number]

export const RIGI_SECTOR_LABEL: Record<RigiSectorKey, string> = {
  petroleoYGas: 'Petróleo y gas',
  mineria: 'Minería',
  energiaElectrica: 'Energía eléctrica',
  infraestructura: 'Infraestructura',
  tecnologia: 'Tecnología',
  siderurgia: 'Siderurgia',
}

/** Stable stacked-bar colors, keyed in `RIGI_SECTOR_KEYS` order. */
export const RIGI_SECTOR_COLOR: Record<RigiSectorKey, string> = {
  petroleoYGas: '#b45309',
  mineria: '#0e7490',
  energiaElectrica: '#7c3aed',
  infraestructura: '#ea580c',
  tecnologia: '#2563eb',
  siderurgia: '#475569',
}

export const RIGI_SECTOR_UNKNOWN_COLOR = '#94a3b8'

export function rigiSectorColor(key: string): string {
  if ((RIGI_SECTOR_KEYS as readonly string[]).includes(key)) {
    return RIGI_SECTOR_COLOR[key as RigiSectorKey]
  }
  return RIGI_SECTOR_UNKNOWN_COLOR
}

const SECTOR_ALIASES: Record<string, RigiSectorKey> = {
  'petroleo y gas': 'petroleoYGas',
  petroleo: 'petroleoYGas',
  mineria: 'mineria',
  'energia electrica': 'energiaElectrica',
  energia: 'energiaElectrica',
  infraestructura: 'infraestructura',
  tecnologia: 'tecnologia',
  siderurgia: 'siderurgia',
}

/** Georef province ids keyed by normalized name, including common aliases. */
const PROVINCIA_GEO_BY_NAME: Record<string, string> = {
  caba: '02',
  'ciudad autonoma de buenos aires': '02',
  'ciudad de buenos aires': '02',
  'capital federal': '02',
  'buenos aires': '06',
  'provincia de buenos aires': '06',
  catamarca: '10',
  cordoba: '14',
  corrientes: '18',
  chaco: '22',
  chubut: '26',
  'entre rios': '30',
  formosa: '34',
  jujuy: '38',
  'la pampa': '42',
  'la rioja': '46',
  mendoza: '50',
  misiones: '54',
  neuquen: '58',
  'rio negro': '62',
  salta: '66',
  'san juan': '70',
  'san luis': '74',
  'santa cruz': '78',
  'santa fe': '82',
  'santiago del estero': '86',
  tucuman: '90',
  'tierra del fuego': '94',
  'tierra del fuego antartida e islas del atlantico sur': '94',
}

export const RIGI_GEO_IDS = [
  '02',
  '06',
  '10',
  '14',
  '18',
  '22',
  '26',
  '30',
  '34',
  '38',
  '42',
  '46',
  '50',
  '54',
  '58',
  '62',
  '66',
  '70',
  '74',
  '78',
  '82',
  '86',
  '90',
  '94',
] as const

export function finiteNumber(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

export function formatCount(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return formatNumber(n, { maximumFractionDigits: 0 })
}

/** Amounts already in USD millions: "USD 131.467 M". */
export function formatUsdMillions(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  const digits = Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2
  return `USD ${formatNumber(n, { maximumFractionDigits: digits })} M`
}

export function formatUsdMillionsAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  return formatNumber(value, { maximumFractionDigits: 0 })
}

export function sectorKeyFromLabel(sector: string): RigiSectorKey | null {
  return SECTOR_ALIASES[normalizeText(sector)] ?? null
}

export function geoIdForProvinciaName(raw: string | null | undefined): string | null {
  const key = normalizeText(raw)
  if (!key) return null
  if (PROVINCIA_GEO_BY_NAME[key]) return PROVINCIA_GEO_BY_NAME[key]
  if (key.startsWith('tierra del fuego')) return '94'
  return null
}

export interface RigiApprovedTotals {
  cantidad: number
  inversion: number
  empleos: number | null
  empleosKnown: number
}

export function approvedTotals(projects: readonly RigiProyecto[]): RigiApprovedTotals {
  let inversion = 0
  let empleos = 0
  let empleosKnown = 0
  for (const project of projects) {
    if (Number.isFinite(project.inversion)) inversion += project.inversion
    if (project.empleos != null && Number.isFinite(project.empleos)) {
      empleos += project.empleos
      empleosKnown += 1
    }
  }
  return {
    cantidad: projects.length,
    inversion,
    empleos: empleosKnown > 0 ? empleos : null,
    empleosKnown,
  }
}

export interface RigiSectorInvestment {
  key: string
  label: string
  inversion: number
}

export function investmentBySector(
  projects: readonly RigiProyecto[],
): RigiSectorInvestment[] {
  const byKey = new Map<string, RigiSectorInvestment>()
  for (const project of projects) {
    const known = sectorKeyFromLabel(project.sector)
    const key = known ?? (normalizeText(project.sector) || 'sin-sector')
    const label = known ? RIGI_SECTOR_LABEL[known] : project.sector.trim() || 'Sin sector'
    const current = byKey.get(key) ?? { key, label, inversion: 0 }
    if (Number.isFinite(project.inversion)) current.inversion += project.inversion
    byKey.set(key, current)
  }
  return [...byKey.values()].sort((a, b) => b.inversion - a.inversion)
}

export interface RigiSectorCountRow {
  key: string
  label: string
  approved: number
  evaluation: number | null
}

export function countBySector(args: {
  projects: readonly RigiProyecto[]
  evaluacion: RigiEvaluacion | undefined
}): RigiSectorCountRow[] {
  const approved = new Map<string, { label: string; count: number }>()
  for (const project of args.projects) {
    const known = sectorKeyFromLabel(project.sector)
    const key = known ?? (normalizeText(project.sector) || 'sin-sector')
    const label = known ? RIGI_SECTOR_LABEL[known] : project.sector.trim() || 'Sin sector'
    const current = approved.get(key) ?? { label, count: 0 }
    current.count += 1
    approved.set(key, current)
  }

  const evaluation = args.evaluacion?.sectores
  const rows: RigiSectorCountRow[] = RIGI_SECTOR_KEYS.map((key) => ({
    key,
    label: RIGI_SECTOR_LABEL[key],
    approved: approved.get(key)?.count ?? 0,
    evaluation: evaluation ? evaluationCount(evaluation, key) : null,
  }))

  for (const [key, value] of approved) {
    if ((RIGI_SECTOR_KEYS as readonly string[]).includes(key)) continue
    rows.push({
      key,
      label: value.label,
      approved: value.count,
      evaluation: null,
    })
  }

  return rows
    .filter((row) => row.approved > 0 || (row.evaluation ?? 0) > 0)
    .sort((a, b) => b.approved + (b.evaluation ?? 0) - (a.approved + (a.evaluation ?? 0)))
}

function evaluationCount(sectores: RigiEvaluacionSectores, key: RigiSectorKey): number {
  const value = sectores[key]
  return Number.isFinite(value) ? value : 0
}

export interface RigiProvinceInvestment {
  geoId: string
  inversion: number
  proyectos: number
}

export interface RigiProvinceSplit {
  byGeo: RigiProvinceInvestment[]
  unmatched: string[]
}

/** Split each project's investment equally among its listed provinces. */
export function investmentByProvince(
  projects: readonly RigiProyecto[],
): RigiProvinceSplit {
  const inversion = new Map<string, number>()
  const proyectos = new Map<string, number>()
  const unmatched = forEachAllocatedProvince(
    projects,
    (geoId, share, _project, firstForProvince) => {
      inversion.set(geoId, (inversion.get(geoId) ?? 0) + share)
      if (firstForProvince) {
        proyectos.set(geoId, (proyectos.get(geoId) ?? 0) + 1)
      }
    },
  )

  const byGeo = RIGI_GEO_IDS.map((geoId) => ({
    geoId,
    inversion: inversion.get(geoId) ?? 0,
    proyectos: proyectos.get(geoId) ?? 0,
  }))

  return { byGeo, unmatched }
}

export interface RigiSectorSeries {
  key: string
  label: string
}

export interface RigiProvinceSectorAmount {
  key: string
  label: string
  inversion: number
}

export interface RigiProvinceSectorRow {
  id: string
  label: string
  fullLabel: string
  inversion: number
  proyectos: number
  sectors: RigiProvinceSectorAmount[]
}

export interface RigiProvinceSectorSplit {
  rows: RigiProvinceSectorRow[]
  series: RigiSectorSeries[]
  unmatched: string[]
}

export function rigiProvinciaChartLabel(geoId: string): string {
  if (geoId === '02') return 'CABA'
  return PROVINCIA_NOMBRE[geoId] ?? geoId
}

/**
 * Province × sector investment using the same equal-split rule as
 * `investmentByProvince`, so the stacked chart and the map agree.
 */
export function sectorInvestmentByProvince(
  projects: readonly RigiProyecto[],
): RigiProvinceSectorSplit {
  const inversion = new Map<string, number>()
  const proyectos = new Map<string, number>()
  const bySector = new Map<string, Map<string, number>>()
  const sectorLabels = new Map<string, string>()

  const unmatched = forEachAllocatedProvince(
    projects,
    (geoId, share, project, firstForProvince) => {
      const known = sectorKeyFromLabel(project.sector)
      const sectorKey = known ?? (normalizeText(project.sector) || 'sin-sector')
      const sectorLabel = known
        ? RIGI_SECTOR_LABEL[known]
        : project.sector.trim() || 'Sin sector'
      sectorLabels.set(sectorKey, sectorLabel)

      inversion.set(geoId, (inversion.get(geoId) ?? 0) + share)
      const sectorMap = bySector.get(geoId) ?? new Map<string, number>()
      sectorMap.set(sectorKey, (sectorMap.get(sectorKey) ?? 0) + share)
      bySector.set(geoId, sectorMap)
      if (firstForProvince) {
        proyectos.set(geoId, (proyectos.get(geoId) ?? 0) + 1)
      }
    },
  )

  const extraKeys = [...sectorLabels.keys()]
    .filter((key) => !(RIGI_SECTOR_KEYS as readonly string[]).includes(key))
    .sort((a, b) =>
      (sectorLabels.get(a) ?? a).localeCompare(sectorLabels.get(b) ?? b, 'es'),
    )

  const series: RigiSectorSeries[] = [
    ...RIGI_SECTOR_KEYS.map((key) => ({ key, label: RIGI_SECTOR_LABEL[key] })),
    ...extraKeys.map((key) => ({ key, label: sectorLabels.get(key) ?? key })),
  ].filter((item) =>
    [...bySector.values()].some((sectorMap) => (sectorMap.get(item.key) ?? 0) > 0),
  )

  const rows = RIGI_GEO_IDS.map((geoId) => {
    const sectorMap = bySector.get(geoId)
    const fullLabel = PROVINCIA_NOMBRE[geoId] ?? geoId
    return {
      id: geoId,
      label: rigiProvinciaChartLabel(geoId),
      fullLabel,
      inversion: inversion.get(geoId) ?? 0,
      proyectos: proyectos.get(geoId) ?? 0,
      sectors: series.map((item) => ({
        key: item.key,
        label: item.label,
        inversion: sectorMap?.get(item.key) ?? 0,
      })),
    }
  })
    .filter((row) => row.inversion > 0)
    .sort(
      (a, b) => b.inversion - a.inversion || a.fullLabel.localeCompare(b.fullLabel, 'es'),
    )

  return { rows, series, unmatched }
}

/** Walk matched provinces, splitting investment equally. Returns unmatched names. */
function forEachAllocatedProvince(
  projects: readonly RigiProyecto[],
  visit: (
    geoId: string,
    share: number,
    project: RigiProyecto,
    firstForProvince: boolean,
  ) => void,
): string[] {
  const unmatched = new Set<string>()

  for (const project of projects) {
    const names = uniqueProvinciaNames(project.provincias)
    if (names.length === 0) continue
    const share = Number.isFinite(project.inversion)
      ? project.inversion / names.length
      : 0
    const seen = new Set<string>()
    for (const name of names) {
      const geoId = geoIdForProvinciaName(name)
      if (!geoId) {
        unmatched.add(name.trim())
        continue
      }
      const firstForProvince = !seen.has(geoId)
      visit(geoId, share, project, firstForProvince)
      seen.add(geoId)
    }
  }

  return [...unmatched].sort((a, b) => a.localeCompare(b, 'es'))
}

export function mapValuesByProvincia(
  rows: readonly RigiProvinceInvestment[],
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const row of rows) {
    values[row.geoId] = row.inversion > 0 ? row.inversion : null
  }
  return values
}

export function isHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function formatProvincias(provincias: readonly string[]): string {
  const names = uniqueProvinciaNames(provincias)
  return names.length > 0 ? names.join(', ') : '—'
}

/** Approved projects that list this Georef province, including multi-province deals. */
export function proyectosForProvincia(
  projects: readonly RigiProyecto[],
  geoId: string,
): RigiProyecto[] {
  return projects
    .filter((project) =>
      uniqueProvinciaNames(project.provincias).some(
        (name) => geoIdForProvinciaName(name) === geoId,
      ),
    )
    .slice()
    .sort((a, b) => b.inversion - a.inversion || a.nombre.localeCompare(b.nombre, 'es'))
}

function uniqueProvinciaNames(provincias: readonly string[]): string[] {
  const seen = new Set<string>()
  const names: string[] = []
  for (const raw of provincias) {
    const name = raw.trim()
    if (!name) continue
    const key = normalizeText(name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }
  return names
}
