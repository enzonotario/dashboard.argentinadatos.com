import { z } from 'zod'

export const BcraSeriePuntoSchema = z.object({
  fecha: z.string(),
  valor: z.number(),
})
export type BcraSeriePunto = z.infer<typeof BcraSeriePuntoSchema>
export const BcraSerieSchema = z.array(BcraSeriePuntoSchema)

export const BcraSerieCatalogItemSchema = z
  .object({
    slug: z.string(),
    id: z.number(),
    descripcion: z.string(),
    categoria: z.string(),
    grupo: z.string(),
    unidad: z.string(),
    moneda: z.string(),
    periodicidad: z.string(),
    desde: z.string(),
    hasta: z.string(),
    ultimoValor: z.number(),
  })
  .passthrough()
export type BcraSerieCatalogItem = z.infer<typeof BcraSerieCatalogItemSchema>
export const BcraSerieCatalogSchema = z.array(BcraSerieCatalogItemSchema)

/** Known ArgentinaDatos BCRA series slugs used by the dashboard. */
export const BCRA_SERIE_SLUGS = [
  'tipo-cambio-mayorista',
  'tipo-cambio-minorista',
  'banda-inferior',
  'banda-superior',
  'depositos-privados-pesos',
  'depositos-privados-usd',
  'depositos-cuentas-corrientes-pesos',
  'depositos-cajas-ahorro-pesos',
  'depositos-plazo-fijo-pesos',
  'depositos-plazo-fijo-tradicional-pesos',
  'depositos-plazo-fijo-uva-pesos',
  'depositos-cuentas-corrientes-usd',
  'depositos-cajas-ahorro-usd',
  'depositos-plazo-fijo-usd',
  'prestamos-privados-pesos',
  'prestamos-privados-usd',
  'prestamos-adelantos-pesos',
  'prestamos-documentos-pesos',
  'prestamos-descuento-documentos-pesos',
  'prestamos-hipotecarios-pesos',
  'prestamos-prendarios-pesos',
  'prestamos-personales-pesos',
  'prestamos-tarjetas-pesos',
  'prestamos-otros-pesos',
  'prestamos-efectivo-pesos',
  'tasa-adelantos-empresas',
  'tasa-personales',
  'tasa-baibar',
  'tasa-adelantos',
  'tasa-documentos',
  'tasa-hipotecarios',
  'tasa-hipotecarios-uva',
  'tasa-prendarios',
  'tasa-personales-fija',
  'tasa-tarjetas',
] as const

export type BcraSerieSlug = (typeof BCRA_SERIE_SLUGS)[number]
