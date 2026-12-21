import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const ActividadIpiPuntoSchema = z.object({
  fecha: z.string(),
  original: z.number(),
  desestacionalizada: z.number(),
  tendenciaCiclo: z.number(),
  variacionInteranual: optionalNullableNumber,
  variacionMensual: optionalNullableNumber,
})
export type ActividadIpiPunto = z.infer<typeof ActividadIpiPuntoSchema>
export const ActividadIpiSerieSchema = z.array(ActividadIpiPuntoSchema)

export const ActividadIpiAperturaPuntoSchema = z.object({
  fecha: z.string(),
  divisionId: z.string(),
  division: z.string(),
  nivel: z.string(),
  parentId: z.string().nullable().optional(),
  indice: z.number().nullable(),
  variacionInteranual: optionalNullableNumber,
})
export type ActividadIpiAperturaPunto = z.infer<typeof ActividadIpiAperturaPuntoSchema>
export const ActividadIpiAperturaSchema = z.array(ActividadIpiAperturaPuntoSchema)

export const ActividadIpiCatalogoItemSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  nombreCorto: z.string(),
  nivel: z.string(),
  parentId: z.string().nullable().optional(),
})
export type ActividadIpiCatalogoItem = z.infer<typeof ActividadIpiCatalogoItemSchema>

export const ActividadIpiMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  anioBase: z.object({
    manufacturero: z.number(),
    minero: z.number(),
  }),
  ultimoMes: z.object({
    manufacturero: z.string(),
    minero: z.string(),
  }),
  metodologia: z.string().optional(),
  manufacturero: z.array(ActividadIpiCatalogoItemSchema),
  minero: z.array(ActividadIpiCatalogoItemSchema),
})
export type ActividadIpiMeta = z.infer<typeof ActividadIpiMetaSchema>
