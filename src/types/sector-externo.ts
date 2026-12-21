import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const SectorExternoNamedItemSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    codigo: z.string().optional(),
  })
  .passthrough()
export type SectorExternoNamedItem = z.infer<typeof SectorExternoNamedItemSchema>

export const SectorExternoMetaSchema = z
  .object({
    fuente: z.string(),
    actualizado: z.string().optional(),
    unidad: z.string().optional(),
    metodologia: z.string().optional(),
    paginas: z
      .object({
        cuentasInternacionales: z.string().optional(),
        balanzaPagos: z.string().optional(),
        metodologia: z.string().optional(),
      })
      .passthrough()
      .optional(),
    ultimoTrimestre: z
      .object({
        balanzaPagos: z.string().optional(),
        servicios: z.string().optional(),
        deudaExterna: z.string().optional(),
        posicionInversion: z.string().optional(),
      })
      .passthrough(),
    cobertura: z.record(z.string(), z.unknown()).optional(),
    sectoresDeuda: z.array(SectorExternoNamedItemSchema).optional(),
    servicios: z.array(SectorExternoNamedItemSchema).optional(),
  })
  .passthrough()
export type SectorExternoMeta = z.infer<typeof SectorExternoMetaSchema>

export const BalanzaPagosRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    trimestre: z.number(),
    cuentaCorriente: z.number().nullable(),
    bienes: z.number().nullable(),
    servicios: z.number().nullable(),
    ingresoPrimario: z.number().nullable(),
    ingresoSecundario: z.number().nullable(),
    cuentaCapital: optionalNullableNumber,
    cuentaFinanciera: optionalNullableNumber,
    erroresOmisiones: optionalNullableNumber,
    variacionReservas: z.number().nullable(),
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type BalanzaPagosRow = z.infer<typeof BalanzaPagosRowSchema>
export const BalanzaPagosSerieSchema = z.array(BalanzaPagosRowSchema)

export const BalanzaServicioRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    trimestre: z.number(),
    servicioId: z.string(),
    servicio: z.string(),
    saldo: z.number().nullable(),
    credito: optionalNullableNumber,
    debito: optionalNullableNumber,
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type BalanzaServicioRow = z.infer<typeof BalanzaServicioRowSchema>
export const BalanzaServicioSerieSchema = z.array(BalanzaServicioRowSchema)

export const DeudaExternaRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    trimestre: z.number(),
    sectorId: z.string(),
    sector: z.string(),
    monto: z.number().nullable(),
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type DeudaExternaRow = z.infer<typeof DeudaExternaRowSchema>
export const DeudaExternaSerieSchema = z.array(DeudaExternaRowSchema)

export const PosicionInversionRowSchema = z
  .object({
    fecha: z.string(),
    anio: z.number(),
    trimestre: z.number(),
    activos: z.number().nullable(),
    pasivos: z.number().nullable(),
    neta: z.number().nullable(),
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type PosicionInversionRow = z.infer<typeof PosicionInversionRowSchema>
export const PosicionInversionSerieSchema = z.array(PosicionInversionRowSchema)
