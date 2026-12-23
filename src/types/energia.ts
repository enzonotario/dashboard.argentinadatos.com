import { z } from 'zod'

/** Accept numbers that CAMMESA or our API may send as strings or omit. */
const looseNumber = z.preprocess((value) => {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}, z.number().nullable())

const requiredLooseNumber = z.preprocess((value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}, z.number())

export const ENERGIA_SADI_ID = 1002

export const ENERGIA_BIG_REGION_IDS = [
  418, 419, 426, 422, 111, 417, 420, 425, 429,
] as const

export const ENERGIA_LIVE_REGION_IDS = [
  ENERGIA_SADI_ID,
  ...ENERGIA_BIG_REGION_IDS,
] as const

export const EnergiaDemandaRowSchema = z
  .object({
    fecha: z.string(),
    region: requiredLooseNumber,
    regionNombre: z.string().optional().default(''),
    demandaMaxima: looseNumber,
    horaDemandaMaxima: z.string().nullable().optional(),
    demandaMedia: looseNumber,
    energia: looseNumber,
    temperaturaMedia: looseNumber,
    temperaturaMaxima: looseNumber,
    temperaturaMinima: looseNumber,
    muestras: looseNumber,
  })
  .passthrough()
export type EnergiaDemandaRow = z.infer<typeof EnergiaDemandaRowSchema>
export const EnergiaDemandaSerieSchema = z.array(EnergiaDemandaRowSchema)

export const EnergiaParticipacionSchema = z
  .object({
    hidraulica: looseNumber,
    termica: looseNumber,
    nuclear: looseNumber,
    renovable: looseNumber,
    importacion: looseNumber,
  })
  .passthrough()
export type EnergiaParticipacion = z.infer<typeof EnergiaParticipacionSchema>

export const EnergiaGeneracionRowSchema = z
  .object({
    fecha: z.string(),
    region: requiredLooseNumber,
    regionNombre: z.string().optional().default(''),
    hidraulica: looseNumber,
    termica: looseNumber,
    nuclear: looseNumber,
    renovable: looseNumber,
    importacion: looseNumber,
    total: looseNumber,
    participacion: EnergiaParticipacionSchema.optional(),
    potenciaMaxima: looseNumber,
    muestras: looseNumber,
    completo: z.boolean().optional(),
  })
  .passthrough()
export type EnergiaGeneracionRow = z.infer<typeof EnergiaGeneracionRowSchema>
export const EnergiaGeneracionSerieSchema = z.array(EnergiaGeneracionRowSchema)

export const EnergiaRegionSchema = z
  .object({
    id: requiredLooseNumber,
    nombre: z.string(),
    slug: z.string().optional(),
    tipo: z.string().optional(),
    idPadre: looseNumber,
  })
  .passthrough()
export type EnergiaRegion = z.infer<typeof EnergiaRegionSchema>
export const EnergiaRegionesSchema = z.array(EnergiaRegionSchema)

export const EnergiaMetaSchema = z
  .object({
    fuente: z.string().optional(),
    fuenteUrl: z.string().optional(),
    documentacionApi: z.string().optional(),
    actualizado: z.string().optional(),
    frecuencia: z.string().optional(),
    demandaDesde: z.string().optional(),
    demandaHasta: z.string().optional(),
    generacionDesde: z.string().optional(),
    generacionHasta: z.string().optional(),
    regiones: z.number().optional(),
    demandaPrincipal: z.array(z.number()).optional(),
    notas: z.array(z.string()).optional(),
  })
  .passthrough()
export type EnergiaMeta = z.infer<typeof EnergiaMetaSchema>

export const CammesaDemandaPointSchema = z
  .object({
    fecha: z.string(),
    demHoy: looseNumber,
    demAyer: looseNumber,
    demSemanaAnt: looseNumber,
    demPrevista: looseNumber,
    tempHoy: looseNumber,
    tempAyer: looseNumber,
    tempSemanaAnt: looseNumber,
  })
  .passthrough()
export type CammesaDemandaPoint = z.infer<typeof CammesaDemandaPointSchema>

export const CammesaGeneracionPointSchema = z
  .object({
    fecha: z.string(),
    sumTotal: looseNumber,
    hidraulico: looseNumber,
    termico: looseNumber,
    nuclear: looseNumber,
    renovable: looseNumber,
    importacion: looseNumber,
  })
  .passthrough()
export type CammesaGeneracionPoint = z.infer<typeof CammesaGeneracionPointSchema>
export const CammesaParticipacionSchema = CammesaGeneracionPointSchema
export type CammesaParticipacion = CammesaGeneracionPoint

const nullableString = z.preprocess((value) => {
  if (value == null || value === '') return null
  return typeof value === 'string' ? value : String(value)
}, z.string().nullable())

export const EnergiaEmbalseSnapshotSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    rio: z.string(),
    lat: looseNumber,
    lon: looseNumber,
    fecha: z.string(),
    hora: nullableString,
    coronamiento: looseNumber,
    nivelMaximo: looseNumber,
    nivelMaximoNormal: looseNumber,
    nivelActual: looseNumber,
    nivelMinimoNormal: looseNumber,
    nivelMinimoExtraordinario: looseNumber,
    caudalEntrante: looseNumber,
    caudalTurbinado: looseNumber,
    caudalVertido: looseNumber,
    caudalErogado: looseNumber,
    caudalDerivado: looseNumber,
    destino: nullableString,
    posicionNormal: looseNumber,
    posicionBase: nullableString,
    estado: nullableString,
  })
  .passthrough()
export type EnergiaEmbalseSnapshot = z.infer<typeof EnergiaEmbalseSnapshotSchema>
export const EnergiaEmbalsesSnapshotSchema = z.array(EnergiaEmbalseSnapshotSchema)

export const EnergiaEmbalseSerieRowSchema = z
  .object({
    fecha: z.string(),
    id: z.string(),
    nombre: z.string().optional().default(''),
    nivelActual: looseNumber,
    caudalEntrante: looseNumber,
    caudalTurbinado: looseNumber,
    caudalVertido: looseNumber,
    caudalErogado: looseNumber,
    posicionNormal: looseNumber,
  })
  .passthrough()
export type EnergiaEmbalseSerieRow = z.infer<typeof EnergiaEmbalseSerieRowSchema>
export const EnergiaEmbalsesSerieSchema = z.array(EnergiaEmbalseSerieRowSchema)

export const EnergiaEmbalseErogadoActualSchema = z
  .object({
    fecha: z.string(),
    valor: looseNumber,
  })
  .passthrough()

export const EnergiaEmbalseCaudalProgramadoDiaSchema = z
  .object({
    fecha: z.string(),
    maximo: looseNumber,
    minimo: looseNumber,
  })
  .passthrough()

export const EnergiaEmbalseCaudalesProgramadosRowSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    erogadoActual: EnergiaEmbalseErogadoActualSchema.nullable().optional(),
    programado: z.array(EnergiaEmbalseCaudalProgramadoDiaSchema).optional().default([]),
  })
  .passthrough()
export type EnergiaEmbalseCaudalesProgramadosRow = z.infer<
  typeof EnergiaEmbalseCaudalesProgramadosRowSchema
>

export const EnergiaEmbalsesCaudalesProgramadosSchema = z
  .object({
    fechaPublicacion: z.string().optional(),
    embalses: z.array(EnergiaEmbalseCaudalesProgramadosRowSchema),
  })
  .passthrough()
export type EnergiaEmbalsesCaudalesProgramados = z.infer<
  typeof EnergiaEmbalsesCaudalesProgramadosSchema
>

export const EnergiaEmbalsesMetaSchema = z
  .object({
    fuente: z.string().optional(),
    fuenteUrl: z.string().optional(),
    caudalesUrl: z.string().optional(),
    actualizado: z.string().optional(),
    hora: z.string().optional(),
    frecuencia: z.string().optional(),
    serieDesde: z.string().optional(),
    serieHasta: z.string().optional(),
    embalses: z.number().optional(),
    notas: z.array(z.string()).optional(),
  })
  .passthrough()
export type EnergiaEmbalsesMeta = z.infer<typeof EnergiaEmbalsesMetaSchema>
