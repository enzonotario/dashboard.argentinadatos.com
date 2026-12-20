import { z } from 'zod'

const nullableNumber = z.number().nullable()

export const CensoTrabajoActividadSchema = z.object({
  base: nullableNumber,
  ocupados: nullableNumber,
  desocupados: nullableNumber,
  inactivos: nullableNumber,
})

export type CensoTrabajoActividad = z.infer<typeof CensoTrabajoActividadSchema>

export const CensoTrabajoPrevisionSchema = z.object({
  base: nullableNumber,
  perciben: nullableNumber,
  noPerciben: nullableNumber,
})

export type CensoTrabajoPrevision = z.infer<typeof CensoTrabajoPrevisionSchema>

export const CensoTrabajoSaludSchema = z.object({
  base: nullableNumber,
  obraSocialPrepaga: nullableNumber,
  programasEstatales: nullableNumber,
  sinCobertura: nullableNumber,
})

export type CensoTrabajoSalud = z.infer<typeof CensoTrabajoSaludSchema>

export const CensoTrabajoCamposSchema = z.object({
  actividad: CensoTrabajoActividadSchema,
  prevision: CensoTrabajoPrevisionSchema,
  salud: CensoTrabajoSaludSchema,
})

export type CensoTrabajoCampos = z.infer<typeof CensoTrabajoCamposSchema>

export const CensoTrabajoPaisSchema = CensoTrabajoCamposSchema

export type CensoTrabajoPais = z.infer<typeof CensoTrabajoPaisSchema>

export const CensoTrabajoProvinciaSchema = CensoTrabajoCamposSchema.extend({
  id: z.string().min(1),
  nombre: z.string().min(1),
})

export type CensoTrabajoProvincia = z.infer<typeof CensoTrabajoProvinciaSchema>

export const CensoTrabajoDepartamentoSchema = CensoTrabajoCamposSchema.extend({
  id: z.string().min(1),
  nombre: z.string().min(1),
  provincia: z.object({
    id: z.string().min(1),
    nombre: z.string().min(1),
  }),
})

export type CensoTrabajoDepartamento = z.infer<typeof CensoTrabajoDepartamentoSchema>

const CensoTrabajoBaseSchema = z.object({
  fuente: z.string(),
  metodologia: z.string().optional(),
})

export const CensoTrabajoNacionalSchema = CensoTrabajoBaseSchema.extend({
  pais: CensoTrabajoPaisSchema,
  provincias: z.array(CensoTrabajoProvinciaSchema),
})

export type CensoTrabajoNacional = z.infer<typeof CensoTrabajoNacionalSchema>

export const CensoTrabajoDepartamentosSchema = CensoTrabajoBaseSchema.extend({
  departamentos: z.array(CensoTrabajoDepartamentoSchema),
})

export type CensoTrabajoDepartamentos = z.infer<typeof CensoTrabajoDepartamentosSchema>

export const CENSO_TRABAJO_NIVELES = ['departamentos', 'provincias'] as const
export type CensoTrabajoNivel = (typeof CENSO_TRABAJO_NIVELES)[number]
