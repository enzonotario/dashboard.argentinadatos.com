import { z } from 'zod'

export const PRECIOS_REGION_IDS = [
  'gba',
  'pampeana',
  'noreste',
  'noroeste',
  'cuyo',
  'patagonia',
] as const
export type PreciosRegionId = (typeof PRECIOS_REGION_IDS)[number]

export const PrecioProductoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  unidad: z.string(),
  rubro: z.string().optional(),
  regiones: z.array(z.string()),
})
export type PrecioProducto = z.infer<typeof PrecioProductoSchema>

export const PreciosPromedioMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  regiones: z.array(z.object({ id: z.string(), nombre: z.string() })),
  productos: z.array(PrecioProductoSchema),
  ultimo: z.object({ periodo: z.string() }),
})
export type PreciosPromedioMeta = z.infer<typeof PreciosPromedioMetaSchema>

export const PrecioPromedioPuntoSchema = z.object({
  periodo: z.string(),
  regionId: z.string(),
  productoId: z.string(),
  precio: z.number().nullable(),
})
export type PrecioPromedioPunto = z.infer<typeof PrecioPromedioPuntoSchema>
export const PreciosPromedioSeriesSchema = z.array(PrecioPromedioPuntoSchema)
