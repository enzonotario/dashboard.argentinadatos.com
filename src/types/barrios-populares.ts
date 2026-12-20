import { z } from 'zod'

const ProvinciaRefSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
})

export const BarriosPopularesProvinciaSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  barrios: z.number(),
  familias: z.number(),
})

export type BarriosPopularesProvincia = z.infer<typeof BarriosPopularesProvinciaSchema>

export const BarriosPopularesDepartamentoSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  provincia: ProvinciaRefSchema,
  barrios: z.number(),
  familias: z.number(),
})

export type BarriosPopularesDepartamento = z.infer<
  typeof BarriosPopularesDepartamentoSchema
>

export const BarriosPopularesNacionalSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  pais: z.object({
    barrios: z.number(),
    familias: z.number(),
  }),
  provincias: z.array(BarriosPopularesProvinciaSchema),
  departamentos: z.array(BarriosPopularesDepartamentoSchema),
})

export type BarriosPopularesNacional = z.infer<typeof BarriosPopularesNacionalSchema>

export const BarrioPopularPuntoSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  nombre: z.string().min(1),
  lat: z.number(),
  lon: z.number(),
  familias: z.number(),
  departamentoId: z.string().min(1),
  provinciaId: z.string().min(1),
})

export type BarrioPopularPunto = z.infer<typeof BarrioPopularPuntoSchema>

export const BarriosPopularesPuntosSchema = z.object({
  fuente: z.string(),
  actualizado: z.string().optional(),
  barrios: z.array(BarrioPopularPuntoSchema),
})

export type BarriosPopularesPuntos = z.infer<typeof BarriosPopularesPuntosSchema>
