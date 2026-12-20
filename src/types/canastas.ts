import { z } from 'zod'

export const CanastaSexoSchema = z.enum(['mujer', 'varon'])
export type CanastaSexo = z.infer<typeof CanastaSexoSchema>

export const CanastaPuntoSchema = z.object({
  fecha: z.string(),
  region: z.string(),
  cba: z.number(),
  cbt: z.number(),
  inversaCoeficienteEngel: z.number(),
})
export type CanastaPunto = z.infer<typeof CanastaPuntoSchema>
export const CanastasSchema = z.array(CanastaPuntoSchema)

export const CanastaHogarPuntoSchema = z.object({
  fecha: z.string(),
  region: z.string(),
  hogar: z.string(),
  adultosEquivalentes: z.number(),
  cba: z.number(),
  cbt: z.number(),
})
export type CanastaHogarPunto = z.infer<typeof CanastaHogarPuntoSchema>
export const CanastasHogaresSchema = z.array(CanastaHogarPuntoSchema)

export const CanastaUnidadConsumidoraSchema = z.object({
  edad: z.string(),
  etiqueta: z.string(),
  mujer: z.number(),
  varon: z.number(),
})
export type CanastaUnidadConsumidora = z.infer<typeof CanastaUnidadConsumidoraSchema>

export const CanastaHogarIntegranteSchema = z.object({
  sexo: CanastaSexoSchema,
  edad: z.number(),
  unidades: z.number(),
})
export type CanastaHogarIntegrante = z.infer<typeof CanastaHogarIntegranteSchema>

export const CanastaHogarMetaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  integrantes: z.number(),
  adultosEquivalentes: z.number(),
  descripcion: z.string(),
  composicion: z.array(CanastaHogarIntegranteSchema),
})
export type CanastaHogarMeta = z.infer<typeof CanastaHogarMetaSchema>

export const CanastasMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  unidad: z.string(),
  regiones: z.array(z.object({ id: z.string(), nombre: z.string() })),
  hogares: z.array(CanastaHogarMetaSchema),
  unidadesConsumidoras: z.array(CanastaUnidadConsumidoraSchema),
  fuenteUnidadesConsumidoras: z.string(),
  ultimo: z.object({ fecha: z.string() }),
})
export type CanastasMeta = z.infer<typeof CanastasMetaSchema>

export const CANASTA_CRIANZA_TRAMOS = ['menor-1', '1-3', '4-5', '6-12'] as const
export type CanastaCrianzaTramo = (typeof CANASTA_CRIANZA_TRAMOS)[number]

export const CanastaCrianzaPuntoSchema = z.object({
  fecha: z.string(),
  tramo: z.string(),
  bienesServicios: z.number(),
  cuidado: z.number(),
  total: z.number(),
})
export type CanastaCrianzaPunto = z.infer<typeof CanastaCrianzaPuntoSchema>
export const CanastaCrianzaSchema = z.array(CanastaCrianzaPuntoSchema)
