import { z } from 'zod'

export const CensoEducacionCategoriaSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
})

export type CensoEducacionCategoria = z.infer<typeof CensoEducacionCategoriaSchema>

const CensoEducacionConteosSchema = z.record(z.string(), z.number())

export const CensoEducacionUnidadSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  total: z.number(),
  categorias: CensoEducacionConteosSchema,
})

export type CensoEducacionUnidad = z.infer<typeof CensoEducacionUnidadSchema>

export const CensoEducacionProvinciaSchema = CensoEducacionUnidadSchema

export type CensoEducacionProvincia = z.infer<typeof CensoEducacionProvinciaSchema>

export const CensoEducacionDepartamentoSchema = CensoEducacionUnidadSchema.extend({
  provincia: z.object({
    id: z.string().min(1),
    nombre: z.string().min(1),
  }),
})

export type CensoEducacionDepartamento = z.infer<typeof CensoEducacionDepartamentoSchema>

const CensoEducacionBaseSchema = z.object({
  fuente: z.string(),
  poblacionBase: z.string(),
  metodologia: z.string().optional(),
  categorias: z.array(CensoEducacionCategoriaSchema).min(1),
})

export const CensoEducacionNacionalSchema = CensoEducacionBaseSchema.extend({
  pais: z.object({
    total: z.number(),
    categorias: CensoEducacionConteosSchema,
  }),
  provincias: z.array(CensoEducacionProvinciaSchema),
})

export type CensoEducacionNacional = z.infer<typeof CensoEducacionNacionalSchema>

export const CensoEducacionDepartamentosSchema = CensoEducacionBaseSchema.extend({
  departamentos: z.array(CensoEducacionDepartamentoSchema),
})

export type CensoEducacionDepartamentos = z.infer<
  typeof CensoEducacionDepartamentosSchema
>

export const CENSO_EDUCACION_NIVELES = ['departamentos', 'provincias'] as const
export type CensoEducacionNivel = (typeof CENSO_EDUCACION_NIVELES)[number]

export const CENSO_EDUCACION_BASES = ['25', '5'] as const
export type CensoEducacionBase = (typeof CENSO_EDUCACION_BASES)[number]
export const DEFAULT_CENSO_EDUCACION_BASE: CensoEducacionBase = '25'
