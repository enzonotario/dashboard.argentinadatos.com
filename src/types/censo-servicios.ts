import { z } from 'zod'

export const CENSO_SERVICIOS_INDICADOR_IDS = [
  'agua-red',
  'cloacas',
  'gas-red',
  'internet',
  'computadora',
] as const

export type CensoServiciosIndicadorId = (typeof CENSO_SERVICIOS_INDICADOR_IDS)[number]

export const CensoServiciosIndicadorSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  descripcion: z.string().optional(),
})

export type CensoServiciosIndicador = z.infer<typeof CensoServiciosIndicadorSchema>

const CensoServiciosConteosSchema = z.record(z.string(), z.number())

export const CensoServiciosUnidadSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  total: z.number(),
  indicadores: CensoServiciosConteosSchema,
})

export type CensoServiciosUnidad = z.infer<typeof CensoServiciosUnidadSchema>

export const CensoServiciosProvinciaSchema = CensoServiciosUnidadSchema

export type CensoServiciosProvincia = z.infer<typeof CensoServiciosProvinciaSchema>

export const CensoServiciosDepartamentoSchema = CensoServiciosUnidadSchema.extend({
  provincia: z.object({
    id: z.string().min(1),
    nombre: z.string().min(1),
  }),
})

export type CensoServiciosDepartamento = z.infer<typeof CensoServiciosDepartamentoSchema>

const CensoServiciosBaseSchema = z.object({
  fuente: z.string(),
  base: z.string(),
  metodologia: z.string().optional(),
  indicadores: z.array(CensoServiciosIndicadorSchema).min(1),
})

export const CensoServiciosNacionalSchema = CensoServiciosBaseSchema.extend({
  pais: z.object({
    total: z.number(),
    indicadores: CensoServiciosConteosSchema,
  }),
  provincias: z.array(CensoServiciosProvinciaSchema),
})

export type CensoServiciosNacional = z.infer<typeof CensoServiciosNacionalSchema>

export const CensoServiciosDepartamentosSchema = CensoServiciosBaseSchema.extend({
  departamentos: z.array(CensoServiciosDepartamentoSchema),
})

export type CensoServiciosDepartamentos = z.infer<
  typeof CensoServiciosDepartamentosSchema
>

export const CENSO_SERVICIOS_NIVELES = ['departamentos', 'provincias'] as const
export type CensoServiciosNivel = (typeof CENSO_SERVICIOS_NIVELES)[number]
