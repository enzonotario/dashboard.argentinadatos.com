import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()
const optionalNullableString = z.string().nullable().optional()

export const ComercioExteriorProvinciaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  region: z.string(),
})
export type ComercioExteriorProvincia = z.infer<typeof ComercioExteriorProvinciaSchema>

export const ComercioExteriorProvinciaNamedIdSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})
export type ComercioExteriorProvinciaNamedId = z.infer<
  typeof ComercioExteriorProvinciaNamedIdSchema
>

export const ComercioExteriorProvinciasCatalogoSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  unidad: z.string(),
  pagina: z.string().optional(),
  provincias: z.array(ComercioExteriorProvinciaSchema),
  regiones: z.array(ComercioExteriorProvinciaNamedIdSchema).optional(),
  destinos: z.array(ComercioExteriorProvinciaNamedIdSchema).optional(),
  productos: z.array(ComercioExteriorProvinciaNamedIdSchema).optional(),
  ultimo: z.object({
    anio: z.number(),
    semestre: z.string(),
    destinos: z.string().optional(),
  }),
})
export type ComercioExteriorProvinciasCatalogo = z.infer<
  typeof ComercioExteriorProvinciasCatalogoSchema
>

export const ComercioExteriorProvinciaAnualSchema = z.object({
  anio: z.number(),
  tipo: z.string(),
  provinciaId: optionalNullableString,
  provincia: z.string(),
  region: optionalNullableString,
  total: optionalNullableNumber,
  primarios: optionalNullableNumber,
  moa: optionalNullableNumber,
  moi: optionalNullableNumber,
  combustibles: optionalNullableNumber,
  provisorio: z.boolean().optional(),
})
export type ComercioExteriorProvinciaAnual = z.infer<
  typeof ComercioExteriorProvinciaAnualSchema
>
export const ComercioExteriorProvinciasAnualSchema = z.array(
  ComercioExteriorProvinciaAnualSchema,
)

export const ComercioExteriorProvinciaSemestralSchema = z.object({
  periodo: z.string(),
  anio: z.number(),
  semestre: z.number(),
  tipo: z.string(),
  provinciaId: optionalNullableString,
  provincia: z.string(),
  region: optionalNullableString,
  total: optionalNullableNumber,
  provisorio: z.boolean().optional(),
})
export type ComercioExteriorProvinciaSemestral = z.infer<
  typeof ComercioExteriorProvinciaSemestralSchema
>
export const ComercioExteriorProvinciasSemestralSchema = z.array(
  ComercioExteriorProvinciaSemestralSchema,
)

export const ComercioExteriorProvinciaDestinoSchema = z.object({
  periodo: z.string(),
  anio: z.number(),
  semestre: z.number(),
  tipo: z.string(),
  provinciaId: optionalNullableString,
  provincia: z.string(),
  region: optionalNullableString,
  destinoId: z.string(),
  destino: z.string(),
  valor: optionalNullableNumber,
  provisorio: z.boolean().optional(),
})
export type ComercioExteriorProvinciaDestino = z.infer<
  typeof ComercioExteriorProvinciaDestinoSchema
>
export const ComercioExteriorProvinciasDestinosSchema = z.array(
  ComercioExteriorProvinciaDestinoSchema,
)

export const ComercioExteriorProvinciaProductoPuntoSchema = z.object({
  anio: z.number(),
  productoId: z.string(),
  producto: z.string(),
  valor: optionalNullableNumber,
  provisorio: z.boolean().optional(),
})
export type ComercioExteriorProvinciaProductoPunto = z.infer<
  typeof ComercioExteriorProvinciaProductoPuntoSchema
>

export const ComercioExteriorProvinciaProductosSchema = z.object({
  provinciaId: z.string(),
  provincia: z.string(),
  region: z.string().nullable().optional(),
  productos: z.array(ComercioExteriorProvinciaProductoPuntoSchema),
})
export type ComercioExteriorProvinciaProductos = z.infer<
  typeof ComercioExteriorProvinciaProductosSchema
>
