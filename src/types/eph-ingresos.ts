import { z } from 'zod'

export const EphIngresosTipoSchema = z.enum(['per-capita-familiar', 'individual'])
export type EphIngresosTipo = z.infer<typeof EphIngresosTipoSchema>

export const EphIngresosDecilRowSchema = z
  .object({
    periodo: z.string(),
    tipo: EphIngresosTipoSchema,
    decil: z.number().int().min(1).max(10),
    ingresoMedio: z.number().nullable(),
    participacion: z.number().nullable(),
    limiteInferior: z.number().nullable().optional(),
    limiteSuperior: z.number().nullable().optional(),
  })
  .passthrough()
export type EphIngresosDecilRow = z.infer<typeof EphIngresosDecilRowSchema>
export const EphIngresosDecilesSchema = z.array(EphIngresosDecilRowSchema)

export const EphIngresosDesigualdadRowSchema = z
  .object({
    periodo: z.string(),
    tipo: EphIngresosTipoSchema,
    gini: z.number().nullable(),
    brecha: z.number().nullable(),
    ingresoMedio: z.number().nullable(),
    ingresoMediano: z.number().nullable(),
  })
  .passthrough()
export type EphIngresosDesigualdadRow = z.infer<typeof EphIngresosDesigualdadRowSchema>
export const EphIngresosDesigualdadSchema = z.array(EphIngresosDesigualdadRowSchema)

const latestTipoSchema = z
  .object({
    periodo: z.string(),
    tipo: EphIngresosTipoSchema,
    gini: z.number().nullable(),
    brecha: z.number().nullable(),
    ingresoMedio: z.number().nullable(),
    ingresoMediano: z.number().nullable(),
  })
  .passthrough()

export const EphIngresosMetaSchema = z
  .object({
    fuente: z.string(),
    metodologia: z.string().optional(),
    actualizado: z.string().optional(),
    pagina: z.string().optional(),
    ultimoPeriodo: z.string().optional(),
    cobertura: z.record(z.string(), z.unknown()).optional(),
    ultimo: z
      .object({
        perCapitaFamiliar: latestTipoSchema.optional(),
        individual: latestTipoSchema.optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()
export type EphIngresosMeta = z.infer<typeof EphIngresosMetaSchema>
