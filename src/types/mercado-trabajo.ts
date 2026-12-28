import { z } from 'zod'

/** Missing and null values both normalize to null ("no dato"). */
const nullableNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null)

const periodFields = {
  periodo: z.string(),
  anio: z.number(),
  trimestre: z.number(),
}

const NamedIdSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})

export const MercadoTrabajoDimensionSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  base: z.string().nullish(),
  categorias: z.array(NamedIdSchema),
})
export type MercadoTrabajoDimension = z.infer<typeof MercadoTrabajoDimensionSchema>

const InformalidadDimensionSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  categorias: z.array(
    NamedIdSchema.extend({
      campo: z.string(),
      padre: z.string().nullish(),
    }),
  ),
})

const CoberturaSchema = z.object({ desde: z.string(), hasta: z.string() })

export const MercadoTrabajoPerfilSchema = z.object({
  fuente: z.string().nullish(),
  fuenteUrl: z.string().nullish(),
  metodologia: z.string().nullish(),
  actualizado: z.string().nullish(),
  ultimoPeriodo: z.string().nullish(),
  periodosProvisorios: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
  cobertura: z.record(z.string(), CoberturaSchema.nullish()).nullish(),
  recursos: z
    .array(
      z.object({
        id: z.string(),
        ruta: z.string().nullish(),
        nombre: z.string().nullish(),
        cuadros: z.array(z.string()).nullish(),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  grupos: z.array(NamedIdSchema),
  dimensiones: z.object({
    ocupados: z.array(MercadoTrabajoDimensionSchema),
    desocupados: z.array(MercadoTrabajoDimensionSchema),
    informalidad: z
      .array(InformalidadDimensionSchema)
      .nullish()
      .transform((value) => value ?? []),
  }),
  notas: z
    .array(
      z.object({
        texto: z.string(),
        cuadros: z
          .array(z.string())
          .nullish()
          .transform((value) => value ?? []),
        referencias: z
          .array(z.string())
          .nullish()
          .transform((value) => value ?? []),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
})
export type MercadoTrabajoPerfil = z.infer<typeof MercadoTrabajoPerfilSchema>

const NumberRecordSchema = z
  .record(z.string(), nullableNumber)
  .nullish()
  .transform((value) => value ?? {})

export const MercadoTrabajoPoblacionRowSchema = z.object({
  ...periodFields,
  poblacionTotal: nullableNumber,
  economicamenteActiva: nullableNumber,
  ocupada: nullableNumber,
  ocupadaInformal: nullableNumber,
  desocupada: nullableNumber,
  ocupadaDemandante: nullableNumber,
  subocupada: nullableNumber,
  tasas: z
    .object({
      actividad: nullableNumber,
      empleo: nullableNumber,
      empleoFormal: nullableNumber,
      empleoInformal: nullableNumber,
      desocupacion: nullableNumber,
      ocupadosDemandantes: nullableNumber,
      subocupacion: nullableNumber,
      subocupacionDemandante: nullableNumber,
      subocupacionNoDemandante: nullableNumber,
    })
    .nullish(),
  presion: NumberRecordSchema,
})
export type MercadoTrabajoPoblacionRow = z.infer<typeof MercadoTrabajoPoblacionRowSchema>
export const MercadoTrabajoPoblacionSchema = z.array(MercadoTrabajoPoblacionRowSchema)

export const MercadoTrabajoGrupoRowSchema = z.object({
  ...periodFields,
  grupo: z.string(),
  actividad: nullableNumber,
  empleo: nullableNumber,
  desocupacion: nullableNumber,
})
export type MercadoTrabajoGrupoRow = z.infer<typeof MercadoTrabajoGrupoRowSchema>
export const MercadoTrabajoGruposSchema = z.array(MercadoTrabajoGrupoRowSchema)

export const MercadoTrabajoPerfilRowSchema = z.object({
  ...periodFields,
  dimension: z.string(),
  categoria: z.string(),
  participacion: nullableNumber,
  tasa: nullableNumber,
})
export type MercadoTrabajoPerfilRow = z.infer<typeof MercadoTrabajoPerfilRowSchema>
export const MercadoTrabajoPerfilRowsSchema = z.array(MercadoTrabajoPerfilRowSchema)

/** Nested blocks mix numbers and one level of category records. */
const NestedBlockSchema = z
  .record(z.string(), z.union([nullableNumber, z.record(z.string(), nullableNumber)]))
  .nullish()

export const MercadoTrabajoInformalidadRowSchema = z.object({
  ...periodFields,
  tasaInformalidad: nullableNumber,
  tasasPorCategoria: NumberRecordSchema,
  distribucion: NumberRecordSchema,
  composicionEmpleo: NestedBlockSchema,
  empleoPorSector: NestedBlockSchema,
  sectorPorEmpleo: NestedBlockSchema,
})
export type MercadoTrabajoInformalidadRow = z.infer<
  typeof MercadoTrabajoInformalidadRowSchema
>
export const MercadoTrabajoInformalidadSchema = z.array(
  MercadoTrabajoInformalidadRowSchema,
)
