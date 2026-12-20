import { z } from 'zod'

export const IPC_REGION_IDS = [
  'nacional',
  'gba',
  'pampeana',
  'noreste',
  'noroeste',
  'cuyo',
  'patagonia',
] as const
export type IpcRegionId = (typeof IPC_REGION_IDS)[number]

export const IpcPonderacionesSchema = z
  .object({
    nacional: z.number().optional(),
    gba: z.number().optional(),
    pampeana: z.number().optional(),
    noreste: z.number().optional(),
    noroeste: z.number().optional(),
    cuyo: z.number().optional(),
    patagonia: z.number().optional(),
  })
  .passthrough()

export const IpcAperturaSchema = z.object({
  id: z.string(),
  clasificador: z.string(),
  nivel: z.string(),
  codigo: z.string(),
  descripcion: z.string(),
  padreId: z.string().nullable(),
  ponderaciones: IpcPonderacionesSchema.optional(),
})
export type IpcApertura = z.infer<typeof IpcAperturaSchema>

export const IpcRegionSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})
export type IpcRegion = z.infer<typeof IpcRegionSchema>

export const IpcMetaSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  metodologia: z.string(),
  regiones: z.array(IpcRegionSchema),
  aperturas: z.array(IpcAperturaSchema),
  ultimo: z.object({ periodo: z.string() }),
})
export type IpcMeta = z.infer<typeof IpcMetaSchema>

export const IpcSeriePuntoSchema = z.object({
  periodo: z.string(),
  regionId: z.string(),
  aperturaId: z.string(),
  indice: z.number().nullable(),
  vm: z.number().nullable(),
  via: z.number().nullable(),
  vacum: z.number().nullable(),
  incidencia: z.number().nullable().optional(),
  incidencias: z.number().nullable().optional(),
})
export type IpcSeriePunto = z.infer<typeof IpcSeriePuntoSchema>
export const IpcSeriesSchema = z.array(IpcSeriePuntoSchema)

export const IPC_APERTURA = {
  nivelGeneral: 'ipc-0',
  bienes: 'bienes-y-servicios-b',
  servicios: 'bienes-y-servicios-s',
  nucleo: 'estacionales-nucleo-y-regulados-n',
  regulados: 'estacionales-nucleo-y-regulados-r',
  estacionales: 'estacionales-nucleo-y-regulados-e',
} as const

export const IPC_DIVISION_IDS = [
  'coicop-argentina-2019-01',
  'coicop-argentina-2019-02',
  'coicop-argentina-2019-03',
  'coicop-argentina-2019-04',
  'coicop-argentina-2019-05',
  'coicop-argentina-2019-06',
  'coicop-argentina-2019-07',
  'coicop-argentina-2019-08',
  'coicop-argentina-2019-09',
  'coicop-argentina-2019-10',
  'coicop-argentina-2019-11',
  'coicop-argentina-2019-12',
] as const
