import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const ComercioExteriorPaisSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  iso3: z.string().nullable(),
  iso2: z.string().nullable(),
})
export type ComercioExteriorPais = z.infer<typeof ComercioExteriorPaisSchema>

export const ComercioExteriorRubroSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  tipo: z.string(),
})
export type ComercioExteriorRubro = z.infer<typeof ComercioExteriorRubroSchema>

export const ComercioExteriorUsoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  tipo: z.string(),
})
export type ComercioExteriorUso = z.infer<typeof ComercioExteriorUsoSchema>

export const ComercioExteriorCatalogoSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  unidad: z.string(),
  paises: z.array(ComercioExteriorPaisSchema),
  rubros: z.array(ComercioExteriorRubroSchema),
  usos: z.array(ComercioExteriorUsoSchema),
  ultimo: z.object({
    periodo: z.string(),
  }),
})
export type ComercioExteriorCatalogo = z.infer<typeof ComercioExteriorCatalogoSchema>

export const ComercioExteriorAnualPaisSchema = z.object({
  anio: z.number(),
  paisId: z.string(),
  exportaciones: optionalNullableNumber,
  importaciones: optionalNullableNumber,
  saldo: optionalNullableNumber,
  parcial: z.boolean().optional(),
  mesHasta: z.number().optional(),
})
export type ComercioExteriorAnualPais = z.infer<typeof ComercioExteriorAnualPaisSchema>
export const ComercioExteriorAnualPaisesSchema = z.array(ComercioExteriorAnualPaisSchema)

export const ComercioExteriorMensualPaisSchema = z.object({
  periodo: z.string(),
  paisId: z.string(),
  exportaciones: optionalNullableNumber,
  importaciones: optionalNullableNumber,
})
export type ComercioExteriorMensualPais = z.infer<
  typeof ComercioExteriorMensualPaisSchema
>
export const ComercioExteriorMensualPaisesSchema = z.array(
  ComercioExteriorMensualPaisSchema,
)

export const ComercioExteriorRubroAnualSchema = z.object({
  anio: z.number(),
  tipo: z.enum(['exportacion', 'importacion']),
  rubroId: z.string().optional(),
  usoId: z.string().optional(),
  valor: optionalNullableNumber,
  parcial: z.boolean().optional(),
  mesHasta: z.number().optional(),
})
export type ComercioExteriorRubroAnual = z.infer<typeof ComercioExteriorRubroAnualSchema>
export const ComercioExteriorRubrosAnualSchema = z.array(ComercioExteriorRubroAnualSchema)

export const ComercioExteriorPaisRubroExportSchema = z.object({
  anio: z.number(),
  rubroId: z.string(),
  valor: optionalNullableNumber,
  parcial: z.boolean().optional(),
  mesHasta: z.number().optional(),
})
export type ComercioExteriorPaisRubroExport = z.infer<
  typeof ComercioExteriorPaisRubroExportSchema
>

export const ComercioExteriorPaisRubroImportSchema = z.object({
  anio: z.number(),
  usoId: z.string(),
  valor: optionalNullableNumber,
  parcial: z.boolean().optional(),
  mesHasta: z.number().optional(),
})
export type ComercioExteriorPaisRubroImport = z.infer<
  typeof ComercioExteriorPaisRubroImportSchema
>

export const ComercioExteriorPaisRubrosSchema = z.object({
  paisId: z.string(),
  nombre: z.string(),
  iso3: z.string().nullable(),
  iso2: z.string().nullable(),
  exportaciones: z.array(ComercioExteriorPaisRubroExportSchema),
  importaciones: z.array(ComercioExteriorPaisRubroImportSchema),
})
export type ComercioExteriorPaisRubros = z.infer<typeof ComercioExteriorPaisRubrosSchema>
