import { z } from 'zod'

const NullableNumberSchema = z.number().nullable()

export const PresupuestoProyectoTotalSchema = z.object({
  anio: z.number(),
  tipo: z.string().optional(),
  gastoTotal: z.number(),
  recursosTotal: z.number(),
  resultado: z.number(),
  cerPromedioAnio: NullableNumberSchema,
  leyAprobada: z.boolean().nullable(),
  tramite: z.string().nullable().optional(),
  creditoInicialEjecucion: z.number().optional(),
  devengado: z.number().optional(),
})

export type PresupuestoProyectoTotal = z.infer<typeof PresupuestoProyectoTotalSchema>

export const PresupuestoProyectoIndexSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  nota: z.string().optional(),
  anios: z.array(z.number()),
  totales: z.array(PresupuestoProyectoTotalSchema),
})

export type PresupuestoProyectoIndex = z.infer<typeof PresupuestoProyectoIndexSchema>

export const PresupuestoProyectoFuncionSchema = z.object({
  id: z.number(),
  nombre: z.string(),
  credito: z.number(),
})

export type PresupuestoProyectoFuncion = z.infer<typeof PresupuestoProyectoFuncionSchema>

export const PresupuestoProyectoFinalidadItemSchema = z.object({
  id: z.number(),
  nombre: z.string(),
  credito: z.number(),
  funciones: z.array(PresupuestoProyectoFuncionSchema),
})

export type PresupuestoProyectoFinalidadItem = z.infer<
  typeof PresupuestoProyectoFinalidadItemSchema
>

export const PresupuestoProyectoFinalidadAnioSchema = z.object({
  anio: z.number(),
  cerPromedioAnio: NullableNumberSchema,
  finalidades: z.array(PresupuestoProyectoFinalidadItemSchema),
})

export type PresupuestoProyectoFinalidadAnio = z.infer<
  typeof PresupuestoProyectoFinalidadAnioSchema
>

export const PresupuestoProyectoFinalidadSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  serie: z.array(PresupuestoProyectoFinalidadAnioSchema),
})

export type PresupuestoProyectoFinalidad = z.infer<
  typeof PresupuestoProyectoFinalidadSchema
>

export const PresupuestoProyectoCreditoItemSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  credito: z.number(),
})

export type PresupuestoProyectoCreditoItem = z.infer<
  typeof PresupuestoProyectoCreditoItemSchema
>

export const PresupuestoProyectoJurisdiccionesAnioSchema = z.object({
  anio: z.number(),
  cerPromedioAnio: NullableNumberSchema,
  jurisdicciones: z.array(PresupuestoProyectoCreditoItemSchema),
})

export type PresupuestoProyectoJurisdiccionesAnio = z.infer<
  typeof PresupuestoProyectoJurisdiccionesAnioSchema
>

export const PresupuestoProyectoJurisdiccionesSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  serie: z.array(PresupuestoProyectoJurisdiccionesAnioSchema),
})

export type PresupuestoProyectoJurisdicciones = z.infer<
  typeof PresupuestoProyectoJurisdiccionesSchema
>

export const PresupuestoProyectoIncisosAnioSchema = z.object({
  anio: z.number(),
  cerPromedioAnio: NullableNumberSchema,
  incisos: z.array(PresupuestoProyectoCreditoItemSchema),
})

export type PresupuestoProyectoIncisosAnio = z.infer<
  typeof PresupuestoProyectoIncisosAnioSchema
>

export const PresupuestoProyectoIncisosSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  serie: z.array(PresupuestoProyectoIncisosAnioSchema),
})

export type PresupuestoProyectoIncisos = z.infer<typeof PresupuestoProyectoIncisosSchema>

export const PresupuestoProyectoRecursoTipoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  monto: z.number(),
})

export type PresupuestoProyectoRecursoTipo = z.infer<
  typeof PresupuestoProyectoRecursoTipoSchema
>

export const PresupuestoProyectoRecursosAnioSchema = z.object({
  anio: z.number(),
  cerPromedioAnio: NullableNumberSchema,
  tipos: z.array(PresupuestoProyectoRecursoTipoSchema),
  figurativas: z.number().optional(),
})

export type PresupuestoProyectoRecursosAnio = z.infer<
  typeof PresupuestoProyectoRecursosAnioSchema
>

export const PresupuestoProyectoRecursosSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  nota: z.string().optional(),
  serie: z.array(PresupuestoProyectoRecursosAnioSchema),
})

export type PresupuestoProyectoRecursos = z.infer<
  typeof PresupuestoProyectoRecursosSchema
>

export const PresupuestoNinezJurisdiccionRefSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})

export type PresupuestoNinezJurisdiccionRef = z.infer<
  typeof PresupuestoNinezJurisdiccionRefSchema
>

export const PresupuestoNinezSubprogramaSchema = z.object({
  id: z.number(),
  nombre: z.string(),
  credito: z.number().optional(),
  creditoPonderado: z.number(),
})

export const PresupuestoNinezProgramaSchema = z.object({
  saf: z.number(),
  programa: z.number(),
  ponderador: NullableNumberSchema,
  credito: z.number(),
  creditoPonderado: z.number(),
  actividad: z.number().optional(),
  programaNombre: z.string().optional(),
  safNombre: z.string().optional(),
  servicio: z.string().optional(),
  jurisdiccion: PresupuestoNinezJurisdiccionRefSchema.optional(),
  ponderadorMin: z.number().optional(),
  ponderadorMax: z.number().optional(),
  subprogramas: z.array(PresupuestoNinezSubprogramaSchema).optional(),
})

export type PresupuestoNinezPrograma = z.infer<typeof PresupuestoNinezProgramaSchema>

export const PresupuestoNinezJurisdiccionSchema = z.object({
  jurisdiccion: z.string(),
  creditoPonderado: z.number(),
})

export type PresupuestoNinezJurisdiccion = z.infer<
  typeof PresupuestoNinezJurisdiccionSchema
>

export const PresupuestoProyectoNinezSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  tipo: z.string(),
  nota: z.string().optional(),
  cerPromedioAnio: NullableNumberSchema,
  anio: z.number(),
  total: z.number(),
  totalPonderado: z.number(),
  pctGasto: z.number(),
  programas: z.array(PresupuestoNinezProgramaSchema),
  porJurisdiccion: z.array(PresupuestoNinezJurisdiccionSchema).optional(),
})

export type PresupuestoProyectoNinez = z.infer<typeof PresupuestoProyectoNinezSchema>
