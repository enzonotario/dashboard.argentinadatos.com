import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const MercadoCambiosConceptMetaSchema = z
  .object({
    codigo: z.number(),
    concepto: z.string(),
    codigoPadre: z.number().nullable().optional(),
    nivel: z.number(),
    hoja: z.boolean().optional(),
    signo: z.string().optional(),
  })
  .passthrough()
export type MercadoCambiosConceptMeta = z.infer<
  typeof MercadoCambiosConceptMetaSchema
>

export const MercadoCambiosSectorMetaSchema = z
  .object({
    sector: z.number(),
    nombre: z.string(),
  })
  .passthrough()
export type MercadoCambiosSectorMeta = z.infer<
  typeof MercadoCambiosSectorMetaSchema
>

export const MercadoCambiosMetaSchema = z
  .object({
    fuente: z.string(),
    fuenteUrl: z.string().optional(),
    apiUrl: z.string().optional(),
    openapiUrl: z.string().optional(),
    unidad: z.string().optional(),
    frecuencia: z.string().optional(),
    desde: z.string().optional(),
    hasta: z.string().optional(),
    sectoresDesde: z.string().optional(),
    sectoresHasta: z.string().optional(),
    ultimaActualizacion: z.string().optional(),
    conceptos: z.array(MercadoCambiosConceptMetaSchema).optional(),
    sectores: z.array(MercadoCambiosSectorMetaSchema).optional(),
  })
  .passthrough()
export type MercadoCambiosMeta = z.infer<typeof MercadoCambiosMetaSchema>

export const MercadoCambiosRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    mes: z.number(),
    ingresos: z.number().nullable(),
    egresos: z.number().nullable(),
    neto: z.number().nullable(),
    resultado: optionalNullableNumber,
    cuentaCorriente: optionalNullableNumber,
    bienes: optionalNullableNumber,
    cobrosExportacionesBienes: optionalNullableNumber,
    pagosImportacionesBienes: optionalNullableNumber,
    servicios: optionalNullableNumber,
    serviciosIngresos: optionalNullableNumber,
    serviciosEgresos: optionalNullableNumber,
    ingresoPrimario: optionalNullableNumber,
    ingresoPrimarioIngresos: optionalNullableNumber,
    ingresoPrimarioEgresos: optionalNullableNumber,
    ingresoSecundario: optionalNullableNumber,
    ingresoSecundarioIngresos: optionalNullableNumber,
    ingresoSecundarioEgresos: optionalNullableNumber,
    cuentaCapital: optionalNullableNumber,
    cuentaCapitalIngresos: optionalNullableNumber,
    cuentaCapitalEgresos: optionalNullableNumber,
    cuentaFinanciera: optionalNullableNumber,
    inversionDirectaPortafolio: optionalNullableNumber,
    inversionDirectaPortafolioIngresos: optionalNullableNumber,
    inversionDirectaPortafolioEgresos: optionalNullableNumber,
    prestamosFinancieros: optionalNullableNumber,
    prestamosFinancierosIngresos: optionalNullableNumber,
    prestamosFinancierosEgresos: optionalNullableNumber,
    compraVentaBilletes: optionalNullableNumber,
    compraVentaBilletesIngresos: optionalNullableNumber,
    compraVentaBilletesEgresos: optionalNullableNumber,
    canjes: optionalNullableNumber,
    titulosValoresEntidades: optionalNullableNumber,
    suscripcionPrimaria: optionalNullableNumber,
    otrosMovimientosFinancieros: optionalNullableNumber,
    noInformado: optionalNullableNumber,
    memorandumTarjetas: optionalNullableNumber,
  })
  .passthrough()
export type MercadoCambiosRow = z.infer<typeof MercadoCambiosRowSchema>
export const MercadoCambiosSerieSchema = z.array(MercadoCambiosRowSchema)

export const MercadoCambiosConceptoRowSchema = z
  .object({
    fecha: z.string(),
    codigo: z.number(),
    concepto: z.string(),
    codigoPadre: z.number().nullable().optional(),
    nivel: z.number(),
    monto: z.number().nullable(),
    hoja: z.boolean().optional(),
    signo: z.string().optional(),
  })
  .passthrough()
export type MercadoCambiosConceptoRow = z.infer<
  typeof MercadoCambiosConceptoRowSchema
>
export const MercadoCambiosConceptosSchema = z.array(
  MercadoCambiosConceptoRowSchema,
)

export const MercadoCambiosSectorRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number().optional(),
    mes: z.number().optional(),
    sector: z.number(),
    sectorNombre: z.string(),
    cuentaCorriente: optionalNullableNumber,
    cuentaCapital: optionalNullableNumber,
    cuentaFinanciera: optionalNullableNumber,
    neto: z.number().nullable(),
    ingresos: z.number().nullable(),
    egresos: z.number().nullable(),
    noInformado: optionalNullableNumber,
  })
  .passthrough()
export type MercadoCambiosSectorRow = z.infer<
  typeof MercadoCambiosSectorRowSchema
>
export const MercadoCambiosSectoresSchema = z.array(
  MercadoCambiosSectorRowSchema,
)
