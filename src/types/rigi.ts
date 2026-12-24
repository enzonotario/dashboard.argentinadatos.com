import { z } from 'zod'

export const RigiProyectoSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    empresa: z.string(),
    provincias: z.array(z.string()),
    sector: z.string(),
    inversion: z.number(),
    empleos: z.number().nullable(),
    descripcion: z.string(),
    resolucion: z.string().nullable(),
    impactoBalanzaComercial: z.string().nullable(),
  })
  .passthrough()
export type RigiProyecto = z.infer<typeof RigiProyectoSchema>
export const RigiProyectosSchema = z.array(RigiProyectoSchema)

export const RigiEvaluacionSectoresSchema = z
  .object({
    petroleoYGas: z.number(),
    mineria: z.number(),
    energiaElectrica: z.number(),
    infraestructura: z.number(),
    tecnologia: z.number(),
    siderurgia: z.number(),
  })
  .passthrough()
export type RigiEvaluacionSectores = z.infer<typeof RigiEvaluacionSectoresSchema>

export const RigiEvaluacionSchema = z
  .object({
    cantidad: z.number(),
    inversion: z.number(),
    empleos: z.number(),
    sectores: RigiEvaluacionSectoresSchema,
  })
  .passthrough()
export type RigiEvaluacion = z.infer<typeof RigiEvaluacionSchema>
