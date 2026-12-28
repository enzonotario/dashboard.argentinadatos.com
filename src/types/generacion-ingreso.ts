import { z } from 'zod'

/** Missing and null values both normalize to null (not applicable in this source). */
const nullableNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null)

const periodFields = {
  periodo: z.string(),
  anio: z.number(),
  trimestre: z.number(),
  sectorId: z.string(),
}

export const GeneracionIngresoPuestosRowSchema = z.object({
  ...periodFields,
  puestos: nullableNumber,
  asalariadosRegistrados: nullableNumber,
  asalariadosNoRegistrados: nullableNumber,
  noAsalariados: nullableNumber,
  horas: nullableNumber,
  horasAsalariadosRegistrados: nullableNumber,
  horasAsalariadosNoRegistrados: nullableNumber,
  horasNoAsalariados: nullableNumber,
})
export type GeneracionIngresoPuestosRow = z.infer<
  typeof GeneracionIngresoPuestosRowSchema
>
export const GeneracionIngresoPuestosSchema = z.array(GeneracionIngresoPuestosRowSchema)

export const GeneracionIngresoIngresosRowSchema = z.object({
  ...periodFields,
  vab: nullableNumber,
  remuneracionAsalariados: nullableNumber,
  ingresoMixtoBruto: nullableNumber,
  otrosImpuestosNetos: nullableNumber,
  excedenteExplotacionBruto: nullableNumber,
  participacion: z
    .object({
      remuneracionAsalariados: nullableNumber,
      ingresoMixtoBruto: nullableNumber,
      otrosImpuestosNetos: nullableNumber,
      excedenteExplotacionBruto: nullableNumber,
    })
    .nullish(),
})
export type GeneracionIngresoIngresosRow = z.infer<
  typeof GeneracionIngresoIngresosRowSchema
>
export const GeneracionIngresoIngresosSchema = z.array(GeneracionIngresoIngresosRowSchema)

export const GeneracionIngresoSectorSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  nombreCorto: z.string().nullish(),
  tipo: z.string().nullish(),
  padre: z.string().nullish(),
})
export type GeneracionIngresoSector = z.infer<typeof GeneracionIngresoSectorSchema>

export const GeneracionIngresoMetaSchema = z.object({
  fuente: z.string().nullish(),
  fuenteUrl: z.string().nullish(),
  metodologia: z.string().nullish(),
  actualizado: z.string().nullish(),
  ultimoPeriodo: z.string().nullish(),
  cobertura: z.object({ desde: z.string(), hasta: z.string() }).nullish(),
  unidades: z.record(z.string(), z.string().nullish()).nullish(),
  estados: z
    .array(z.object({ anio: z.number(), estado: z.string().nullish() }))
    .nullish()
    .transform((value) => value ?? []),
  ultimo: z
    .object({
      puestos: GeneracionIngresoPuestosSchema.nullish(),
      ingresos: GeneracionIngresoIngresosSchema.nullish(),
    })
    .nullish(),
  sectores: z.array(GeneracionIngresoSectorSchema),
  notas: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
})
export type GeneracionIngresoMeta = z.infer<typeof GeneracionIngresoMetaSchema>
