import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const BalanceCambiarioConceptMetaSchema = z
  .object({
    codigo: z.number(),
    concepto: z.string(),
    codigoPadre: z.number().nullable().optional(),
    nivel: z.number(),
  })
  .passthrough()
export type BalanceCambiarioConceptMeta = z.infer<
  typeof BalanceCambiarioConceptMetaSchema
>

export const BalanceCambiarioMetaSchema = z
  .object({
    fuente: z.string(),
    fuenteUrl: z.string().optional(),
    apiUrl: z.string().optional(),
    openapiUrl: z.string().optional(),
    unidad: z.string().optional(),
    frecuencia: z.string().optional(),
    desde: z.string().optional(),
    hasta: z.string().optional(),
    ultimaActualizacion: z.string().optional(),
    conceptos: z.array(BalanceCambiarioConceptMetaSchema).optional(),
  })
  .passthrough()
export type BalanceCambiarioMeta = z.infer<typeof BalanceCambiarioMetaSchema>

export const BalanceCambiarioRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    mes: z.number(),
    cuentaCorriente: z.number().nullable(),
    bienes: z.number().nullable(),
    servicios: z.number().nullable(),
    ingresoPrimario: z.number().nullable(),
    ingresoSecundario: z.number().nullable(),
    cuentaCapital: optionalNullableNumber,
    cuentaFinanciera: optionalNullableNumber,
    inversionDirecta: optionalNullableNumber,
    inversionPortafolio: optionalNullableNumber,
    prestamosFinancieros: optionalNullableNumber,
    fmi: optionalNullableNumber,
    otrosOrganismos: optionalNullableNumber,
    compraVentaBilletesPrivado: optionalNullableNumber,
    formacionActivosSectorFinanciero: optionalNullableNumber,
    formacionActivosSectorPublico: optionalNullableNumber,
    otrosMovimientos: optionalNullableNumber,
    variacionReservas: optionalNullableNumber,
    variacionContableReservas: optionalNullableNumber,
    ajusteValuacion: optionalNullableNumber,
  })
  .passthrough()
export type BalanceCambiarioRow = z.infer<typeof BalanceCambiarioRowSchema>
export const BalanceCambiarioSerieSchema = z.array(BalanceCambiarioRowSchema)

export const BalanceCambiarioConceptoRowSchema = z
  .object({
    fecha: z.string(),
    codigo: z.number(),
    concepto: z.string(),
    codigoPadre: z.number().nullable().optional(),
    nivel: z.number(),
    valor: z.number().nullable(),
  })
  .passthrough()
export type BalanceCambiarioConceptoRow = z.infer<
  typeof BalanceCambiarioConceptoRowSchema
>
export const BalanceCambiarioConceptosSchema = z.array(
  BalanceCambiarioConceptoRowSchema,
)
