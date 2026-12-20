import { z } from 'zod'

const nullableNumber = z.number().nullable()

export const EPH_TIPOS = ['total', 'region', 'aglomerado'] as const
export type EphTipo = (typeof EPH_TIPOS)[number]

export const EphPobrezaUltimoSchema = z.object({
  periodo: z.string().min(1),
  pobrezaPersonas: nullableNumber,
  pobrezaHogares: nullableNumber,
  indigenciaPersonas: nullableNumber,
  indigenciaHogares: nullableNumber,
})

export type EphPobrezaUltimo = z.infer<typeof EphPobrezaUltimoSchema>

export const EphTrabajoUltimoSchema = z.object({
  periodo: z.string().min(1),
  actividad: nullableNumber,
  empleo: nullableNumber,
  desocupacion: nullableNumber,
  empleoInformal: nullableNumber,
  subocupacion: nullableNumber,
})

export type EphTrabajoUltimo = z.infer<typeof EphTrabajoUltimoSchema>

const EphUnidadBaseSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  tipo: z.enum(EPH_TIPOS),
  provinciaId: z.string().nullable(),
  lat: z.number().nullable(),
  lon: z.number().nullable(),
  departamentos: z.array(z.string().min(1)),
})

export const EphPobrezaUnidadSchema = EphUnidadBaseSchema.extend({
  ultimo: EphPobrezaUltimoSchema,
})

export type EphPobrezaUnidad = z.infer<typeof EphPobrezaUnidadSchema>

export const EphTrabajoUnidadSchema = EphUnidadBaseSchema.extend({
  ultimo: EphTrabajoUltimoSchema,
})

export type EphTrabajoUnidad = z.infer<typeof EphTrabajoUnidadSchema>

const EphSnapshotBaseSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  metodologia: z.string().optional(),
})

export const EphPobrezaSnapshotSchema = EphSnapshotBaseSchema.extend({
  aglomerados: z.array(EphPobrezaUnidadSchema),
})

export type EphPobrezaSnapshot = z.infer<typeof EphPobrezaSnapshotSchema>

export const EphTrabajoSnapshotSchema = EphSnapshotBaseSchema.extend({
  aglomerados: z.array(EphTrabajoUnidadSchema),
})

export type EphTrabajoSnapshot = z.infer<typeof EphTrabajoSnapshotSchema>

export const EphPobrezaSeriePuntoSchema = z.object({
  aglomeradoId: z.string().min(1),
  periodo: z.string().min(1),
  anio: z.number().int(),
  semestre: z.number().int(),
  pobrezaPersonas: nullableNumber,
  pobrezaHogares: nullableNumber,
  indigenciaPersonas: nullableNumber,
  indigenciaHogares: nullableNumber,
})

export type EphPobrezaSeriePunto = z.infer<typeof EphPobrezaSeriePuntoSchema>

export const EphTrabajoSeriePuntoSchema = z.object({
  aglomeradoId: z.string().min(1),
  periodo: z.string().min(1),
  anio: z.number().int(),
  trimestre: z.number().int(),
  actividad: nullableNumber,
  empleo: nullableNumber,
  empleoFormal: nullableNumber.optional(),
  empleoInformal: nullableNumber,
  desocupacion: nullableNumber,
  subocupacion: nullableNumber,
})

export type EphTrabajoSeriePunto = z.infer<typeof EphTrabajoSeriePuntoSchema>

export const EphPobrezaSeriesSchema = z.array(EphPobrezaSeriePuntoSchema)
export const EphTrabajoSeriesSchema = z.array(EphTrabajoSeriePuntoSchema)
