import { z } from 'zod'

const optionalNullableNumber = z.number().nullable().optional()

export const TURISMO_REGION_IDS = [
  'total',
  'caba',
  'buenos-aires',
  'cordoba',
  'cuyo',
  'litoral',
  'norte',
  'patagonia',
] as const
export type TurismoRegionId = (typeof TURISMO_REGION_IDS)[number]

export const TURISMO_INTL_TIPOS = ['receptivo', 'emisivo'] as const
export type TurismoIntlTipo = (typeof TURISMO_INTL_TIPOS)[number]

export const TurismoNamedItemSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
  })
  .passthrough()
export type TurismoNamedItem = z.infer<typeof TurismoNamedItemSchema>

export const TurismoRegionMetaSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    provincias: z.array(z.string()),
  })
  .passthrough()
export type TurismoRegionMeta = z.infer<typeof TurismoRegionMetaSchema>

export const TurismoDestinoMetaSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    provinciaId: z.string(),
    regionId: z.string(),
  })
  .passthrough()
export type TurismoDestinoMeta = z.infer<typeof TurismoDestinoMetaSchema>

export const TurismoMetaSchema = z
  .object({
    fuente: z.string(),
    actualizado: z.string().optional(),
    metodologia: z.string().optional(),
    paginas: z
      .object({
        eoh: z.string().optional(),
        eti: z.string().optional(),
      })
      .passthrough()
      .optional(),
    ultimoMes: z
      .object({
        hoteleriaRegiones: z.string().optional(),
        hoteleriaDestinos: z.string().optional(),
        internacional: z.string().optional(),
      })
      .passthrough(),
    cobertura: z.record(z.string(), z.unknown()).optional(),
    regiones: z.array(TurismoRegionMetaSchema),
    destinos: z.array(TurismoDestinoMetaSchema),
    pasos: z.array(TurismoNamedItemSchema),
    origenes: z.array(TurismoNamedItemSchema).optional(),
  })
  .passthrough()
export type TurismoMeta = z.infer<typeof TurismoMetaSchema>

export const TurismoHoteleriaRegionSchema = z
  .object({
    fecha: z.string(),
    regionId: z.string(),
    region: z.string(),
    viajeros: z.number().nullable(),
    viajerosResidentes: z.number().nullable(),
    viajerosNoResidentes: z.number().nullable(),
    pernoctaciones: z.number().nullable(),
    ocupacionHabitaciones: z.number().nullable(),
    ocupacionPlazas: z.number().nullable(),
    estadiaMedia: z.number().nullable(),
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type TurismoHoteleriaRegion = z.infer<typeof TurismoHoteleriaRegionSchema>
export const TurismoHoteleriaRegionesSchema = z.array(TurismoHoteleriaRegionSchema)

export const TurismoHoteleriaDestinoSchema = z
  .object({
    fecha: z.string(),
    destinoId: z.string(),
    destino: z.string(),
    provinciaId: z.string(),
    regionId: z.string(),
    viajeros: z.number().nullable(),
    viajerosResidentes: z.number().nullable(),
    viajerosNoResidentes: z.number().nullable(),
    pernoctaciones: z.number().nullable(),
    ocupacionHabitaciones: z.number().nullable(),
    ocupacionPlazas: z.number().nullable(),
    estadiaMedia: z.number().nullable(),
    provisorio: z.boolean().optional(),
  })
  .passthrough()
export type TurismoHoteleriaDestino = z.infer<typeof TurismoHoteleriaDestinoSchema>
export const TurismoHoteleriaDestinosSchema = z.array(TurismoHoteleriaDestinoSchema)

export const TurismoInternacionalSchema = z
  .object({
    fecha: z.string(),
    tipo: z.enum(TURISMO_INTL_TIPOS),
    turistas: z.number().nullable(),
    pasoId: z.string(),
    paso: z.string(),
    saldo: optionalNullableNumber,
    origenId: z.string().optional(),
    origen: z.string().optional(),
    pernoctaciones: optionalNullableNumber,
    estadiaMedia: optionalNullableNumber,
    gasto: optionalNullableNumber,
  })
  .passthrough()
export type TurismoInternacional = z.infer<typeof TurismoInternacionalSchema>
export const TurismoInternacionalSerieSchema = z.array(TurismoInternacionalSchema)
