import { z } from 'zod'

const nullableNumber = z.number().nullable()

export const ConsumoNamedIdSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})
export type ConsumoNamedId = z.infer<typeof ConsumoNamedIdSchema>

export const ConsumoJurisdiccionMetaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  provinciaId: z.string(),
})
export type ConsumoJurisdiccionMeta = z.infer<typeof ConsumoJurisdiccionMetaSchema>

export const ConsumoMayoristasMetaSchema = z.object({
  fuente: z.string(),
  periodoDesde: z.string(),
  periodoHasta: z.string(),
  rubros: z.array(ConsumoNamedIdSchema),
})
export type ConsumoMayoristasMeta = z.infer<typeof ConsumoMayoristasMetaSchema>

export const ConsumoMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  unidad: z.string(),
  unidadConstantes: z.string(),
  unidadBocas: z.string(),
  unidadSuperficie: z.string(),
  periodoDesde: z.string(),
  periodoHasta: z.string(),
  rubros: z.array(ConsumoNamedIdSchema),
  mediosDePago: z.array(ConsumoNamedIdSchema),
  canales: z.array(ConsumoNamedIdSchema),
  jurisdicciones: z.array(ConsumoJurisdiccionMetaSchema),
  autoserviciosMayoristas: ConsumoMayoristasMetaSchema,
  ultimo: z.object({
    fecha: z.string(),
    ventasCorrientes: nullableNumber,
    ventasConstantes: nullableNumber,
    variacionInteranualConstantes: nullableNumber,
  }),
})
export type ConsumoMeta = z.infer<typeof ConsumoMetaSchema>

export const ConsumoCanalSchema = z.object({
  salon: nullableNumber,
  online: nullableNumber,
})
export type ConsumoCanal = z.infer<typeof ConsumoCanalSchema>

export const ConsumoVentasPuntoSchema = z.object({
  fecha: z.string(),
  ventasCorrientes: nullableNumber,
  ventasConstantes: nullableNumber,
  rubros: z.record(z.string(), nullableNumber),
  mediosDePago: z.record(z.string(), nullableNumber),
  canal: ConsumoCanalSchema,
})
export type ConsumoVentasPunto = z.infer<typeof ConsumoVentasPuntoSchema>
export const ConsumoVentasSchema = z.array(ConsumoVentasPuntoSchema)

export const ConsumoProvinciaPuntoSchema = z.object({
  fecha: z.string(),
  jurisdiccionId: z.string(),
  ventasCorrientes: nullableNumber,
  bocas: nullableNumber,
  superficie: nullableNumber,
})
export type ConsumoProvinciaPunto = z.infer<typeof ConsumoProvinciaPuntoSchema>
export const ConsumoProvinciasSchema = z.array(ConsumoProvinciaPuntoSchema)

export const CONSUMO_MEDIO_IDS = ['efectivo', 'debito', 'credito', 'otros'] as const
export type ConsumoMedioId = (typeof CONSUMO_MEDIO_IDS)[number]

export const CONSUMO_RUBRO_IDS = [
  'bebidas',
  'almacen',
  'panaderia',
  'lacteos',
  'carnes',
  'verduleria-fruteria',
  'alimentos-preparados-rotiseria',
  'limpieza-perfumeria',
  'indumentaria-calzado-textiles',
  'electronicos-hogar',
  'otros',
] as const
export type ConsumoRubroId = (typeof CONSUMO_RUBRO_IDS)[number]
