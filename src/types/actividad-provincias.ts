import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()
const optionalNullableString = z.string().nullable().optional()

export const ActividadProvinciaEstadoSchema = z
  .enum(['provisorio', 'preliminar'])
  .nullable()
  .optional()
export type ActividadProvinciaEstado = z.infer<typeof ActividadProvinciaEstadoSchema>

export const ActividadProvinciaNamedIdSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})
export type ActividadProvinciaNamedId = z.infer<typeof ActividadProvinciaNamedIdSchema>

export const ActividadProvinciasCatalogoSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  actualizacion: z.string(),
  metodologia: z.string().optional(),
  unidad: z.string(),
  pagina: z.string().optional(),
  ultimoAnio: z.number(),
  provincias: z.array(ActividadProvinciaNamedIdSchema),
  sectores: z.array(ActividadProvinciaNamedIdSchema),
})
export type ActividadProvinciasCatalogo = z.infer<
  typeof ActividadProvinciasCatalogoSchema
>

export const ActividadProvinciaVabSchema = z.object({
  anio: z.number(),
  tipo: z.enum(['provincia', 'no-distribuido', 'total']),
  provinciaId: optionalNullableString,
  provincia: z.string(),
  valor: z.number(),
  participacion: z.number(),
  variacion: optionalNullableNumber,
  estado: ActividadProvinciaEstadoSchema,
})
export type ActividadProvinciaVab = z.infer<typeof ActividadProvinciaVabSchema>
export const ActividadProvinciasVabSchema = z.array(ActividadProvinciaVabSchema)

export const ActividadProvinciaSectorSchema = z.object({
  anio: z.number(),
  provinciaId: optionalNullableString,
  provincia: z.string(),
  sectorId: z.string(),
  sector: z.string(),
  valor: z.number(),
  estado: ActividadProvinciaEstadoSchema,
})
export type ActividadProvinciaSector = z.infer<typeof ActividadProvinciaSectorSchema>
export const ActividadProvinciasSectoresSchema = z.array(
  ActividadProvinciaSectorSchema,
)

export const ActividadProvinciaRamaPuntoSchema = z.object({
  anio: z.number(),
  ramaId: z.string(),
  rama: z.string(),
  sectorId: z.string(),
  valor: z.number(),
  estado: ActividadProvinciaEstadoSchema,
})
export type ActividadProvinciaRamaPunto = z.infer<
  typeof ActividadProvinciaRamaPuntoSchema
>

export const ActividadProvinciaRamasSchema = z.object({
  provinciaId: z.string(),
  provincia: z.string(),
  ramas: z.array(ActividadProvinciaRamaPuntoSchema),
})
export type ActividadProvinciaRamas = z.infer<typeof ActividadProvinciaRamasSchema>
