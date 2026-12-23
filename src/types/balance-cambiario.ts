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
    cobrosExportacionesBienes: optionalNullableNumber,
    pagosImportacionesBienes: optionalNullableNumber,
    servicios: z.number().nullable(),
    serviciosIngresos: optionalNullableNumber,
    serviciosEgresos: optionalNullableNumber,
    ingresoPrimario: z.number().nullable(),
    interesesIngresos: optionalNullableNumber,
    interesesEgresos: optionalNullableNumber,
    utilidadesIngresos: optionalNullableNumber,
    utilidadesEgresos: optionalNullableNumber,
    ingresoSecundario: z.number().nullable(),
    ingresoSecundarioIngresos: optionalNullableNumber,
    ingresoSecundarioEgresos: optionalNullableNumber,
    cuentaCapital: optionalNullableNumber,
    cuentaFinanciera: optionalNullableNumber,
    inversionDirecta: optionalNullableNumber,
    inversionDirectaIngresos: optionalNullableNumber,
    inversionDirectaEgresos: optionalNullableNumber,
    inversionPortafolio: optionalNullableNumber,
    inversionPortafolioIngresos: optionalNullableNumber,
    inversionPortafolioEgresos: optionalNullableNumber,
    prestamosFinancieros: optionalNullableNumber,
    prestamosFinancierosIngresos: optionalNullableNumber,
    prestamosFinancierosEgresos: optionalNullableNumber,
    fmi: optionalNullableNumber,
    fmiIngresos: optionalNullableNumber,
    fmiEgresos: optionalNullableNumber,
    otrosOrganismos: optionalNullableNumber,
    otrosOrganismosIngresos: optionalNullableNumber,
    otrosOrganismosEgresos: optionalNullableNumber,
    compraVentaBilletesPrivado: optionalNullableNumber,
    compraVentaBilletesIngresos: optionalNullableNumber,
    compraVentaBilletesEgresos: optionalNullableNumber,
    formacionActivosSectorFinanciero: optionalNullableNumber,
    formacionActivosSectorPublico: optionalNullableNumber,
    otrosMovimientos: optionalNullableNumber,
    variacionReservas: optionalNullableNumber,
    variacionContableReservas: optionalNullableNumber,
    ajusteValuacion: optionalNullableNumber,
    pagosInteresesFmi: optionalNullableNumber,
    pagosInteresesOtrosOrganismos: optionalNullableNumber,
    otrosPagosIntereses: optionalNullableNumber,
    otrosPagosGobiernoNacional: optionalNullableNumber,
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
