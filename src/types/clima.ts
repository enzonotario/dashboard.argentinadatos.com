import { z } from 'zod'

/** Accept numbers the SMN feed or our API may send as strings or omit. */
const looseNumber = z.preprocess((value) => {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}, z.number().nullable())

const looseString = z.preprocess((value) => {
  if (value == null) return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}, z.string().nullable())

const looseText = z.preprocess((value) => {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}, z.string())

export const ClimaEstadoRowSchema = z
  .object({
    estacion: looseText,
    slug: looseText,
    provincia: looseString,
    lat: looseNumber,
    lon: looseNumber,
    fecha: looseString,
    hora: looseString,
    estadoCielo: looseString,
    visibilidadKm: looseNumber,
    temperatura: looseNumber,
    sensacionTermica: looseNumber,
    humedad: looseNumber,
    vientoDireccion: looseString,
    vientoVelocidad: looseNumber,
    presion: looseNumber,
  })
  .passthrough()
export type ClimaEstadoRow = z.infer<typeof ClimaEstadoRowSchema>
export const ClimaEstadoSerieSchema = z.array(ClimaEstadoRowSchema)

export const ClimaPronosticoPuntoSchema = z
  .object({
    fecha: looseText,
    hora: looseText,
    temperatura: looseNumber,
    vientoDireccion: looseNumber,
    vientoVelocidad: looseNumber,
    precipitacion: looseNumber,
  })
  .passthrough()
export type ClimaPronosticoPunto = z.infer<typeof ClimaPronosticoPuntoSchema>

export const ClimaPronosticoEstacionSchema = z
  .object({
    estacion: looseText,
    slug: looseText,
    provincia: looseString,
    lat: looseNumber,
    lon: looseNumber,
    pronostico: z.array(ClimaPronosticoPuntoSchema).optional().default([]),
  })
  .passthrough()
export type ClimaPronosticoEstacion = z.infer<typeof ClimaPronosticoEstacionSchema>
export const ClimaPronosticoSerieSchema = z.array(ClimaPronosticoEstacionSchema)

export const ClimaEstacionSchema = z
  .object({
    estacion: looseText,
    slug: looseText,
    provincia: looseString,
    lat: looseNumber,
    lon: looseNumber,
    altitud: looseNumber,
    numero: looseNumber,
    oaci: looseString,
  })
  .passthrough()
export type ClimaEstacion = z.infer<typeof ClimaEstacionSchema>
export const ClimaEstacionesSchema = z.array(ClimaEstacionSchema)

export const ClimaTemperaturaDiaSchema = z
  .object({
    fecha: looseText,
    temperaturaMaxima: looseNumber,
    temperaturaMinima: looseNumber,
  })
  .passthrough()
export type ClimaTemperaturaDia = z.infer<typeof ClimaTemperaturaDiaSchema>

export const ClimaTemperaturaEstacionSchema = z
  .object({
    slug: looseText,
    estacion: looseText,
    provincia: looseString,
    lat: looseNumber,
    lon: looseNumber,
    serie: z.array(ClimaTemperaturaDiaSchema).optional().default([]),
  })
  .passthrough()
export type ClimaTemperaturaEstacion = z.infer<typeof ClimaTemperaturaEstacionSchema>
export const ClimaTemperaturasSchema = z.array(ClimaTemperaturaEstacionSchema)

export const ClimaMetaSchema = z
  .object({
    fuente: z.string().optional(),
    fuenteUrl: z.string().optional(),
    actualizado: z.string().optional(),
    hora: z.string().optional(),
    frecuencia: z.string().optional(),
    unidades: z.record(z.string(), z.string()).optional(),
    observacionFecha: z.string().optional(),
    observacionHora: z.string().optional(),
    estaciones: z.number().optional(),
    estadoTiempo: z.number().optional(),
    pronosticoEstaciones: z.number().optional(),
    temperaturasDesde: z.string().optional(),
    temperaturasHasta: z.string().optional(),
    temperaturasFilas: z.number().optional(),
  })
  .passthrough()
export type ClimaMeta = z.infer<typeof ClimaMetaSchema>
