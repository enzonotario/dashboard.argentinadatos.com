import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()
const optionalEstado = z.string().nullable().optional()

export const SIPM_INDEX_IDS = ['ipim', 'ipib', 'ipp'] as const
export type SipmIndexId = (typeof SIPM_INDEX_IDS)[number]

export const SipmPuntoSchema = z
  .object({
    fecha: z.string(),
    indice: z.enum(SIPM_INDEX_IDS),
    valor: z.number().nullable(),
    variacionMensual: optionalNullableNumber,
    variacionInteranual: optionalNullableNumber,
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type SipmPunto = z.infer<typeof SipmPuntoSchema>
export const SipmSerieSchema = z.array(SipmPuntoSchema)

export const SipmAperturaRecienteSchema = z
  .object({
    fecha: z.string(),
    indice: z.enum(SIPM_INDEX_IDS),
    aperturaId: z.string(),
    apertura: z.string(),
    nivel: z.string(),
    parentId: z.string().nullable().optional(),
    valor: z.number().nullable(),
    variacionMensual: optionalNullableNumber,
    variacionInteranual: optionalNullableNumber,
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type SipmAperturaReciente = z.infer<typeof SipmAperturaRecienteSchema>
export const SipmAperturasRecientesSchema = z.array(SipmAperturaRecienteSchema)

export const SipmAperturaPuntoSchema = z
  .object({
    fecha: z.string(),
    indice: z.enum(SIPM_INDEX_IDS),
    valor: z.number().nullable(),
    variacionMensual: optionalNullableNumber,
    variacionInteranual: optionalNullableNumber,
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type SipmAperturaPunto = z.infer<typeof SipmAperturaPuntoSchema>
export const SipmAperturaSerieSchema = z.array(SipmAperturaPuntoSchema)

export const SipmCatalogoItemSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  nombreCorto: z.string(),
  nivel: z.string(),
  parentId: z.string().nullable().optional(),
})
export type SipmCatalogoItem = z.infer<typeof SipmCatalogoItemSchema>

export const SipmMetaSchema = z
  .object({
    fuente: z.string(),
    actualizado: z.string().optional(),
    periodoBase: z.string().optional(),
    anioBase: z.number().optional(),
    ultimoMes: z.string(),
    metodologia: z.string().optional(),
    indices: z
      .array(
        z.object({
          id: z.string(),
          nombre: z.string(),
          nombreCorto: z.string(),
        }),
      )
      .optional(),
    catalogo: z.array(SipmCatalogoItemSchema),
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type SipmMeta = z.infer<typeof SipmMetaSchema>

export const IccPuntoSchema = z
  .object({
    fecha: z.string(),
    aperturaId: z.string(),
    apertura: z.string(),
    nivel: z.string(),
    parentId: z.string().nullable().optional(),
    valor: z.number().nullable(),
    variacionMensual: optionalNullableNumber,
    variacionInteranual: optionalNullableNumber,
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type IccPunto = z.infer<typeof IccPuntoSchema>
export const IccSerieSchema = z.array(IccPuntoSchema)

export const IccCatalogoItemSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  nombreCorto: z.string(),
  nivel: z.string(),
  parentId: z.string().nullable().optional(),
})
export type IccCatalogoItem = z.infer<typeof IccCatalogoItemSchema>

export const IccMetaSchema = z
  .object({
    fuente: z.string(),
    actualizado: z.string().optional(),
    periodoBase: z.string().optional(),
    anioBase: z.number().optional(),
    ultimoMes: z.string(),
    metodologia: z.string().optional(),
    catalogo: z.array(IccCatalogoItemSchema),
    estado: optionalEstado,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type IccMeta = z.infer<typeof IccMetaSchema>
