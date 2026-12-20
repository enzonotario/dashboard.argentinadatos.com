import { z } from 'zod'

export const SalarioSectorPuntoSchema = z.object({
  indice: z.number().nullable(),
  vm: z.number().nullable(),
  via: z.number().nullable(),
  vacum: z.number().nullable(),
})
export type SalarioSectorPunto = z.infer<typeof SalarioSectorPuntoSchema>

export const SALARIO_SECTORES = [
  'total',
  'privadoRegistrado',
  'publico',
  'noRegistrado',
] as const
export type SalarioSectorId = (typeof SALARIO_SECTORES)[number]

export const SalarioPeriodoSchema = z.object({
  periodo: z.string(),
  total: SalarioSectorPuntoSchema,
  registrado: SalarioSectorPuntoSchema.optional(),
  privadoRegistrado: SalarioSectorPuntoSchema,
  publico: SalarioSectorPuntoSchema,
  noRegistrado: SalarioSectorPuntoSchema,
})
export type SalarioPeriodo = z.infer<typeof SalarioPeriodoSchema>

export const SalariosIndexSchema = z.object({
  fuente: z.string(),
  metodologia: z.string(),
  actualizado: z.string(),
  series: z.array(SalarioPeriodoSchema),
})
export type SalariosIndex = z.infer<typeof SalariosIndexSchema>
