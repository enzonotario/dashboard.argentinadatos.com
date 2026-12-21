import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const ActividadEmaePuntoSchema = z.object({
  fecha: z.string(),
  original: z.number(),
  desestacionalizada: z.number(),
  tendenciaCiclo: z.number(),
  variacionInteranual: optionalNullableNumber,
  variacionMensual: optionalNullableNumber,
})
export type ActividadEmaePunto = z.infer<typeof ActividadEmaePuntoSchema>
export const ActividadEmaeSerieSchema = z.array(ActividadEmaePuntoSchema)

export const ActividadEmaeSectorPuntoSchema = z.object({
  fecha: z.string(),
  sectorId: z.string(),
  sector: z.string(),
  indice: z.number(),
  variacionInteranual: optionalNullableNumber,
})
export type ActividadEmaeSectorPunto = z.infer<typeof ActividadEmaeSectorPuntoSchema>
export const ActividadEmaeSectoresSchema = z.array(ActividadEmaeSectorPuntoSchema)

export const ActividadEmaeSectorMetaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  nombreCorto: z.string(),
})
export type ActividadEmaeSectorMeta = z.infer<typeof ActividadEmaeSectorMetaSchema>

export const ActividadEmaeMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  anioBase: z.number(),
  ultimoMes: z.string(),
  metodologia: z.string().optional(),
  sectores: z.array(ActividadEmaeSectorMetaSchema),
})
export type ActividadEmaeMeta = z.infer<typeof ActividadEmaeMetaSchema>
