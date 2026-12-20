import { z } from 'zod'

const nullableNumber = z.number().nullable()

export const CensoPoblacionCamposSchema = z.object({
  poblacion: nullableNumber,
  poblacion2010: nullableNumber,
  varones: nullableNumber,
  mujeres: nullableNumber,
  poblacion0a14: nullableNumber,
  poblacion15a64: nullableNumber,
  poblacion65ymas: nullableNumber,
  superficieKm2: nullableNumber,
  densidad: nullableNumber,
  viviendas: nullableNumber,
})

export type CensoPoblacionCampos = z.infer<typeof CensoPoblacionCamposSchema>

export const CensoPoblacionProvinciaSchema = CensoPoblacionCamposSchema.extend({
  id: z.string().min(1),
  nombre: z.string().min(1),
})

export type CensoPoblacionProvincia = z.infer<typeof CensoPoblacionProvinciaSchema>

export const CensoPoblacionDepartamentoSchema = CensoPoblacionCamposSchema.extend({
  id: z.string().min(1),
  nombre: z.string().min(1),
  provincia: z.object({
    id: z.string().min(1),
    nombre: z.string().min(1),
  }),
})

export type CensoPoblacionDepartamento = z.infer<typeof CensoPoblacionDepartamentoSchema>

const CensoPoblacionBaseSchema = z.object({
  fuente: z.string(),
  metodologia: z.string().optional(),
})

export const CensoPoblacionNacionalSchema = CensoPoblacionBaseSchema.extend({
  pais: CensoPoblacionCamposSchema,
  provincias: z.array(CensoPoblacionProvinciaSchema),
})

export type CensoPoblacionNacional = z.infer<typeof CensoPoblacionNacionalSchema>

export const CensoPoblacionDepartamentosSchema = CensoPoblacionBaseSchema.extend({
  departamentos: z.array(CensoPoblacionDepartamentoSchema),
})

export type CensoPoblacionDepartamentos = z.infer<
  typeof CensoPoblacionDepartamentosSchema
>

export const CENSO_POBLACION_NIVELES = ['departamentos', 'provincias'] as const
export type CensoPoblacionNivel = (typeof CENSO_POBLACION_NIVELES)[number]
