import { alimentosLabel } from '@/features/economia/lib/alimentos'
import { lookupIpc, periodoToFecha, type IpcIndex } from '@/features/economia/lib/ipc'
import { formatArsPrice } from '@/lib/format'
import { IPC_APERTURA, type IpcApertura, type IpcRegionId } from '@/types/ipc'
import {
  PRECIOS_REGION_IDS,
  type PrecioProducto,
  type PrecioPromedioPunto,
  type PreciosRegionId,
} from '@/types/precios-promedio'

export const PRECIOS_FOOTNOTE =
  'Precios medios de artículos seleccionados relevados por INDEC para el IPC.'

export const PRECIOS_DEFAULT_PRODUCTO = 'asado'

export const PRECIOS_NACIONAL_NOTE =
  'Los precios promedio se publican por región. En el total nacional se muestran los de Gran Buenos Aires.'

export const PRECIOS_COMPARACION_NOTE =
  'INDEC advierte que la comparación de precios entre regiones puede no ser válida porque las especificaciones no están armonizadas.'

export interface PrecioIndex {
  byKey: Map<string, PrecioPromedioPunto>
  byProducto: Map<string, PrecioPromedioPunto[]>
  periodos: string[]
}

export interface PrecioTablaRow {
  productoId: string
  nombre: string
  unidad: string
  rubro: string | null
  rubroLabel: string
  precio: number | null
  vm: number | null
  via: number | null
}

export function precioRegionId(regionId: IpcRegionId): PreciosRegionId {
  return regionId === 'nacional' ? 'gba' : regionId
}

export function isPreciosRegionId(value: string): value is PreciosRegionId {
  return (PRECIOS_REGION_IDS as readonly string[]).includes(value)
}

export function precioKey(periodo: string, regionId: string, productoId: string): string {
  return `${periodo}|${regionId}|${productoId}`
}

export function indexPrecios(rows: readonly PrecioPromedioPunto[]): PrecioIndex {
  const byKey = new Map<string, PrecioPromedioPunto>()
  const byProducto = new Map<string, PrecioPromedioPunto[]>()
  const periodos = new Set<string>()
  for (const row of rows) {
    byKey.set(precioKey(row.periodo, row.regionId, row.productoId), row)
    const list = byProducto.get(row.productoId)
    if (list) list.push(row)
    else byProducto.set(row.productoId, [row])
    periodos.add(row.periodo)
  }
  return { byKey, byProducto, periodos: [...periodos].sort() }
}

export function lookupPrecio(
  index: PrecioIndex,
  periodo: string,
  regionId: string,
  productoId: string,
): number | null {
  const value = index.byKey.get(precioKey(periodo, regionId, productoId))?.precio
  return value != null && Number.isFinite(value) ? value : null
}

export function previousPeriodo(
  periodos: readonly string[],
  periodo: string,
  monthsBack: number,
): string | null {
  const index = periodos.indexOf(periodo)
  if (index < monthsBack) return null
  return periodos[index - monthsBack] ?? null
}

export function pctChange(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null) return null
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return ((current - previous) / Math.abs(previous)) * 100
}

export function productosDeRegion(
  productos: readonly PrecioProducto[],
  regionId: string,
): PrecioProducto[] {
  return productos.filter((producto) => producto.regiones.includes(regionId))
}

export function rubroLabel(
  rubro: string | undefined,
  aperturas: readonly IpcApertura[],
): string {
  if (!rubro) return 'Sin rubro'
  return alimentosLabel(rubro, aperturas)
}

export function tablaPrecios(args: {
  productos: readonly PrecioProducto[]
  index: PrecioIndex
  periodo: string
  regionId: string
  aperturas: readonly IpcApertura[]
}): PrecioTablaRow[] {
  const prev = previousPeriodo(args.index.periodos, args.periodo, 1)
  const yearAgo = previousPeriodo(args.index.periodos, args.periodo, 12)
  return productosDeRegion(args.productos, args.regionId).map((producto) => {
    const precio = lookupPrecio(args.index, args.periodo, args.regionId, producto.id)
    const precioPrev = prev
      ? lookupPrecio(args.index, prev, args.regionId, producto.id)
      : null
    const precioYear = yearAgo
      ? lookupPrecio(args.index, yearAgo, args.regionId, producto.id)
      : null
    return {
      productoId: producto.id,
      nombre: producto.nombre,
      unidad: producto.unidad,
      rubro: producto.rubro ?? null,
      rubroLabel: rubroLabel(producto.rubro, args.aperturas),
      precio,
      vm: pctChange(precio, precioPrev),
      via: pctChange(precio, precioYear),
    }
  })
}

export function rankingVia(
  rows: readonly PrecioTablaRow[],
  limit = 5,
): { top: PrecioTablaRow[]; bottom: PrecioTablaRow[] } {
  const ranked = rows
    .filter((row) => row.via != null)
    .slice()
    .sort((a, b) => (b.via ?? 0) - (a.via ?? 0))
  return {
    top: ranked.slice(0, limit),
    bottom: ranked.slice(-limit).reverse(),
  }
}

export function resolveProductoId(
  requested: string | undefined,
  productos: readonly PrecioProducto[],
  regionId: string,
): string | null {
  const available = productosDeRegion(productos, regionId)
  if (requested && available.some((item) => item.id === requested)) return requested
  if (available.some((item) => item.id === PRECIOS_DEFAULT_PRODUCTO)) {
    return PRECIOS_DEFAULT_PRODUCTO
  }
  return available[0]?.id ?? null
}

export function seriePrecio(args: {
  index: PrecioIndex
  productoId: string
  regionId: string
}): Array<{ fecha: string; value: number }> {
  return (args.index.byProducto.get(args.productoId) ?? [])
    .filter((row) => row.regionId === args.regionId)
    .slice()
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .flatMap((row) => {
      if (row.precio == null || !Number.isFinite(row.precio)) return []
      return [{ fecha: periodoToFecha(row.periodo), value: row.precio }]
    })
}

/** Deflate nominal prices with the regional headline CPI index. */
export function seriePrecioReal(args: {
  precios: PrecioIndex
  ipc: IpcIndex
  productoId: string
  regionId: string
}): Array<{ fecha: string; value: number }> {
  const nominal = seriePrecio({
    index: args.precios,
    productoId: args.productoId,
    regionId: args.regionId,
  })
  // GBA prices can start before the IPC index (2016-04 vs 2016-12).
  let baseIpc: number | null = null
  for (const point of nominal) {
    const ipc = lookupIpc(
      args.ipc,
      point.fecha.slice(0, 7),
      args.regionId,
      IPC_APERTURA.nivelGeneral,
    )?.indice
    if (ipc != null && Number.isFinite(ipc) && ipc !== 0) {
      baseIpc = ipc
      break
    }
  }
  if (baseIpc == null) return []

  return nominal.flatMap((point) => {
    const periodo = point.fecha.slice(0, 7)
    const ipc = lookupIpc(
      args.ipc,
      periodo,
      args.regionId,
      IPC_APERTURA.nivelGeneral,
    )?.indice
    if (ipc == null || !Number.isFinite(ipc) || ipc === 0) return []
    return [{ fecha: point.fecha, value: (point.value / ipc) * baseIpc }]
  })
}

export function preciosPorRegion(args: {
  productos: readonly PrecioProducto[]
  index: PrecioIndex
  periodo: string
  productoId: string
}): Array<{ regionId: PreciosRegionId; precio: number }> {
  const producto = args.productos.find((item) => item.id === args.productoId)
  if (!producto) return []
  return PRECIOS_REGION_IDS.flatMap((regionId) => {
    if (!producto.regiones.includes(regionId)) return []
    const precio = lookupPrecio(args.index, args.periodo, regionId, args.productoId)
    return precio == null ? [] : [{ regionId, precio }]
  })
}

export function formatPrecio(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatArsPrice(value)
}

export function matchesProducto(row: PrecioTablaRow, query: string): boolean {
  const q = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
  if (!q) return true
  const haystack = `${row.nombre} ${row.unidad} ${row.rubroLabel}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  return haystack.includes(q)
}
