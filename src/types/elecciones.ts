import { z } from 'zod'

export const EleccionAmbitoSchema = z.enum(['nacional', 'provincial'])
export type EleccionAmbito = z.infer<typeof EleccionAmbitoSchema>

export const EleccionTipoSchema = z.enum(['paso', 'general', 'balotaje'])
export type EleccionTipo = z.infer<typeof EleccionTipoSchema>

export const EleccionEstadoSchema = z.enum([
  'prevista',
  'convocada',
  'realizada',
  'suspendida',
])
export type EleccionEstado = z.infer<typeof EleccionEstadoSchema>

export const EleccionRecuentoSchema = z.enum(['provisorio', 'definitivo'])
export type EleccionRecuento = z.infer<typeof EleccionRecuentoSchema>

export const EleccionProvinciaSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nombre: z.string(),
})
export type EleccionProvincia = z.infer<typeof EleccionProvinciaSchema>

export const EleccionFuenteSchema = z.object({
  nombre: z.string(),
  url: z.string(),
  consultado: z.string().nullish(),
})
export type EleccionFuente = z.infer<typeof EleccionFuenteSchema>

export const EleccionResultadoRefSchema = z.object({
  cargo: z.string(),
  recuento: EleccionRecuentoSchema,
  ruta: z.string(),
})
export type EleccionResultadoRef = z.infer<typeof EleccionResultadoRefSchema>

const eleccionBase = {
  ambito: EleccionAmbitoSchema,
  provincia: EleccionProvinciaSchema.nullable(),
  tipo: EleccionTipoSchema,
  fecha: z.string().nullable(),
  fechaConfirmada: z.boolean(),
  estado: EleccionEstadoSchema,
  cargos: z.array(z.string()),
  simultaneaConNacional: z.boolean().nullable(),
}

export const EleccionSchema = z.object({
  id: z.string(),
  anio: z.number(),
  ...eleccionBase,
  resultados: z.array(EleccionResultadoRefSchema),
  /** Route of the polls compiled for this election. */
  encuestas: z.string().nullish(),
})
export type Eleccion = z.infer<typeof EleccionSchema>
export const EleccionesSchema = z.array(EleccionSchema)

export const EleccionDetalleSchema = EleccionSchema.extend({
  nota: z.string().nullable(),
  fuentes: z.array(EleccionFuenteSchema),
})
export type EleccionDetalle = z.infer<typeof EleccionDetalleSchema>

export const CalendarioJornadaSchema = z.object({
  eleccionId: z.string(),
  ...eleccionBase,
  nota: z.string().nullable(),
  fuente: EleccionFuenteSchema,
})
export type CalendarioJornada = z.infer<typeof CalendarioJornadaSchema>

export const CalendarioHitoSchema = z.object({
  eleccionId: z.string(),
  fecha: z.string(),
  fechaConfirmada: z.boolean(),
  descripcion: z.string(),
  fuente: EleccionFuenteSchema,
})
export type CalendarioHito = z.infer<typeof CalendarioHitoSchema>

export const SinEleccionProvincialSchema = z.object({
  provincia: EleccionProvinciaSchema,
  motivo: z.string(),
  fuente: EleccionFuenteSchema,
})
export type SinEleccionProvincial = z.infer<typeof SinEleccionProvincialSchema>

export const PasoEstadoSchema = z.enum([
  'convocada',
  'vigente',
  'suspendida',
  'sin-paso',
  'sin-datos',
])
export type PasoEstado = z.infer<typeof PasoEstadoSchema>

export const CalendarioPasoSchema = z.object({
  ambito: EleccionAmbitoSchema,
  provincia: EleccionProvinciaSchema.nullable(),
  estado: PasoEstadoSchema,
  eleccionId: z.string().nullable(),
  nota: z.string().nullish(),
  fuente: EleccionFuenteSchema.nullish(),
})
export type CalendarioPaso = z.infer<typeof CalendarioPasoSchema>

export const CalendarioElectoralSchema = z.object({
  anio: z.number(),
  actualizado: z.string(),
  nota: z.string(),
  jornadas: z.array(CalendarioJornadaSchema),
  hitos: z.array(CalendarioHitoSchema),
  sinEleccionProvincial: z.array(SinEleccionProvincialSchema),
  paso: z.array(CalendarioPasoSchema).optional(),
})
export type CalendarioElectoral = z.infer<typeof CalendarioElectoralSchema>

export const ListaInternaSchema = z.object({
  numero: z.string().nullable(),
  nombre: z.string(),
  candidato: z.string().nullish(),
  votos: z.number(),
  porcentaje: z.number(),
})
export type ListaInterna = z.infer<typeof ListaInternaSchema>

export const AgrupacionSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  candidato: z.string().nullish(),
  color: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
  votos: z.number(),
  porcentaje: z.number(),
  listas: z
    .array(ListaInternaSchema)
    .nullish()
    .transform((value) => value ?? []),
})
export type Agrupacion = z.infer<typeof AgrupacionSchema>

/** Counts that a source may not publish; missing values are read as null. */
const count = z
  .number()
  .nullish()
  .transform((value) => value ?? null)

export const ResultadoElectoralSchema = z.object({
  electores: count,
  mesas: count,
  mesasEscrutadas: count,
  votantes: count,
  participacion: count,
  votosPositivos: count,
  votosEnBlanco: count,
  votosNulos: count,
  votosRecurridos: count,
  votosImpugnados: count,
  votosComando: count,
  porcentajeEnBlanco: count,
  agrupaciones: z.array(AgrupacionSchema),
})
export type ResultadoElectoral = z.infer<typeof ResultadoElectoralSchema>

export const ResultadoProvinciaSchema = ResultadoElectoralSchema.extend({
  provinciaId: z.string(),
  provinciaNombre: z.string(),
})
export type ResultadoProvincia = z.infer<typeof ResultadoProvinciaSchema>

export const ResultadoDepartamentoSchema = ResultadoElectoralSchema.extend({
  departamentoId: z.string().nullable(),
  departamentoNombre: z.string().nullable(),
  provinciaId: z.string(),
  secciones: z.array(z.number()),
})
export type ResultadoDepartamento = z.infer<typeof ResultadoDepartamentoSchema>

export const BasePorcentajeSchema = z.enum(['votos-validos', 'votos-positivos'])
export type BasePorcentaje = z.infer<typeof BasePorcentajeSchema>

const resultadosMeta = {
  eleccionId: z.string(),
  cargo: z.string(),
  cargoNombre: z.string(),
  recuento: EleccionRecuentoSchema.nullable(),
  basePorcentaje: BasePorcentajeSchema,
  fuente: EleccionFuenteSchema.nullable(),
  licencia: z.string().nullable(),
  actualizado: z.string().nullable(),
  nota: z.string().nullish(),
}

export const ResultadosElectoralesSchema = z.object({
  ...resultadosMeta,
  nacional: ResultadoElectoralSchema.nullable(),
  resultados: z.array(ResultadoProvinciaSchema),
})
export type ResultadosElectorales = z.infer<typeof ResultadosElectoralesSchema>

export const ResultadosDepartamentosSchema = z.object({
  ...resultadosMeta,
  resultados: z.array(ResultadoDepartamentoSchema),
})
export type ResultadosDepartamentos = z.infer<typeof ResultadosDepartamentosSchema>

export const EncuestaPreguntaSchema = z.enum(['candidato', 'espacio'])
export type EncuestaPregunta = z.infer<typeof EncuestaPreguntaSchema>

export const EncuestaResultadoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  espacio: z.string().nullable(),
  porcentaje: z.number(),
  inhabilitado: z.boolean().optional(),
})
export type EncuestaResultado = z.infer<typeof EncuestaResultadoSchema>

export const EncuestaOtroSchema = z.object({
  nombre: z.string(),
  espacio: z.string().nullable(),
  porcentaje: z.number(),
})
export type EncuestaOtro = z.infer<typeof EncuestaOtroSchema>

export const EncuestaSchema = z.object({
  id: z.string(),
  pregunta: EncuestaPreguntaSchema,
  escenario: z.number(),
  desde: z.string(),
  hasta: z.string(),
  encuestadora: z.string(),
  muestra: z.number().nullable(),
  modalidad: z.string().nullable(),
  url: z.string().nullable(),
  resultados: z.array(EncuestaResultadoSchema),
  otros: z.number().nullable(),
  otrosDetalle: z
    .array(EncuestaOtroSchema)
    .nullish()
    .transform((value) => value ?? []),
  blancoOIndeciso: z.number().nullable(),
})
export type Encuesta = z.infer<typeof EncuestaSchema>

export const EncuestasSchema = z.object({
  eleccionId: z.string(),
  fuente: EleccionFuenteSchema.extend({
    revision: z.union([z.number(), z.string()]).nullish(),
  }),
  licencia: z.string().nullable(),
  actualizado: z.string().nullable(),
  encuestas: z.array(EncuestaSchema),
})
export type Encuestas = z.infer<typeof EncuestasSchema>
