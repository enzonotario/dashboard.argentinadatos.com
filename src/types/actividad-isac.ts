import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const ActividadIsacPuntoSchema = z
  .object({
    fecha: z.string(),
    original: z.number(),
    desestacionalizado: z.number(),
    tendenciaCiclo: z.number(),
    variacionInteranual: optionalNullableNumber,
    variacionMensual: optionalNullableNumber,
  })
  .passthrough()
export type ActividadIsacPunto = z.infer<typeof ActividadIsacPuntoSchema>
export const ActividadIsacSerieSchema = z.array(ActividadIsacPuntoSchema)

export const ActividadIsacInsumoPuntoSchema = z
  .object({
    fecha: z.string(),
    insumoId: z.string(),
    insumo: z.string(),
    indice: z.number().nullable(),
    variacionInteranual: optionalNullableNumber,
  })
  .passthrough()
export type ActividadIsacInsumoPunto = z.infer<typeof ActividadIsacInsumoPuntoSchema>
export const ActividadIsacInsumoSerieSchema = z.array(ActividadIsacInsumoPuntoSchema)

export const ActividadIsacCatalogoItemSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    nombreCorto: z.string(),
  })
  .passthrough()
export type ActividadIsacCatalogoItem = z.infer<typeof ActividadIsacCatalogoItemSchema>

export const ActividadIsacMetaSchema = z
  .object({
    fuente: z.string(),
    actualizado: z.string().optional(),
    anioBase: z.number().optional(),
    ultimoMes: z.string().optional(),
    metodologia: z.string().optional(),
    insumos: z.array(ActividadIsacCatalogoItemSchema).optional(),
  })
  .passthrough()
export type ActividadIsacMeta = z.infer<typeof ActividadIsacMetaSchema>
