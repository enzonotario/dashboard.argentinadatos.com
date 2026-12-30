import { z } from 'zod'

/**
 * CNV financial statements. Enumerated fields stay as plain strings so a new
 * value published by the source never rejects the whole response.
 */
const nullableString = z.string().nullable()
const nullableNumber = z.number().nullable()
/** Newer field: a cached older response may not carry it. */
const recentNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null)

export const BalancePresentacionSchema = z
  .object({
    id: z.number(),
    tipo: nullableString,
    fechaCierre: nullableString,
    periodicidad: nullableString,
    fechaPublicacion: nullableString,
    formulario: nullableString,
    norma: nullableString,
    moneda: nullableString,
    unidadOriginal: nullableString,
    vigente: z.boolean(),
    advertencias: z.array(z.string()),
    activo: nullableNumber,
    pasivo: nullableNumber,
    patrimonioNeto: nullableNumber,
    resultado: nullableNumber,
    resultadoIntegral: nullableNumber,
    roe: nullableNumber,
    roa: nullableNumber,
    ingresos: recentNumber,
    ebit: recentNumber,
    ebitda: recentNumber,
    enlace: nullableString,
  })
  .passthrough()
export type BalancePresentacion = z.infer<typeof BalancePresentacionSchema>

export const BalanceUltimoSchema = BalancePresentacionSchema.extend({
  cuit: z.string(),
  nombre: z.string(),
})
export type BalanceUltimo = z.infer<typeof BalanceUltimoSchema>
export const BalancesUltimosSchema = z.array(BalanceUltimoSchema)

export const BalanceEntidadSchema = z
  .object({
    cuit: z.string(),
    nombre: z.string(),
    categoria: nullableString,
    estado: nullableString,
    cantidadPresentaciones: z.number(),
    tipos: z.array(z.string()),
    ultimoCierre: nullableString,
  })
  .passthrough()
export type BalanceEntidad = z.infer<typeof BalanceEntidadSchema>
export const BalancesEntidadesSchema = z.array(BalanceEntidadSchema)

export const BalancesEmpresaSchema = z
  .object({
    cuit: z.string(),
    nombre: z.string(),
    categoria: nullableString,
    estado: nullableString,
    presentaciones: z.array(BalancePresentacionSchema),
  })
  .passthrough()
export type BalancesEmpresa = z.infer<typeof BalancesEmpresaSchema>

export const BalanceCuentaSchema = z
  .object({
    codigo: z.string(),
    rubro: z.string(),
    /** `monto`, `indice` or `por_accion`. */
    tipo: z.string(),
    monto: nullableNumber,
    montoOriginal: nullableString,
  })
  .passthrough()
export type BalanceCuenta = z.infer<typeof BalanceCuentaSchema>

export const BalanceDetalleSchema = BalanceUltimoSchema.extend({
  empleados: nullableNumber,
  cantidadAcciones: nullableNumber,
  auditor: nullableString,
  estudioAuditor: nullableString,
  cuentas: z.array(BalanceCuentaSchema),
})
export type BalanceDetalle = z.infer<typeof BalanceDetalleSchema>
