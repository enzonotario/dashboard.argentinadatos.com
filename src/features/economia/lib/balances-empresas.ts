import { normalizeText } from '../../gobierno/lib/provincias.ts'
import {
  formatDate,
  formatMillionScale,
  formatNumber,
  formatProbability,
} from '../../../lib/format.ts'
import type {
  BalanceCuenta,
  BalanceDetalle,
  BalanceEntidad,
  BalancePresentacion,
  BalanceUltimo,
} from '@/types/balances-empresas'

export const BALANCES_CNV_URL = 'https://www.cnv.gov.ar/SitioWeb'
export const BALANCES_NOMINAL_NOTE =
  'Montos nominales, sin ajuste por inflación: los cierres de distintas fechas no son directamente comparables.'
export const BALANCES_ACUMULADO_NOTE =
  'El resultado se acumula desde el inicio del ejercicio hasta cada cierre; no es la ganancia del trimestre.'
export const BALANCES_ESCALA_NOTE =
  'M = millones; mil M = miles de millones; B = billones (millones de millones).'

/** YPF. */
export const BALANCES_CUIT_DEFAULT = '30546689979'
export const RANKING_LIMITE = 15
export const RANKING_VENTANA_MESES = 12

// ---------------------------------------------------------------------------
// Labels

const TIPO_LABEL: Record<string, string> = {
  consolidado: 'Consolidado',
  individual: 'Individual',
}

export const FORMULARIO_LABEL: Record<string, string> = {
  niif: 'General (NIIF)',
  bancos: 'Bancos',
  pymes: 'PyMEs',
  // Mostly mutual guarantee companies (SGR), plus an insurance holding.
  seguros: 'Seguros y SGR',
  comerciales: 'Comerciales',
  otro: 'Otro',
}

const PERIODICIDAD_LABEL: Record<string, string> = {
  anual: 'Anual',
  semestral: 'Semestral',
  trimestral: 'Trimestral',
  especial: 'Especial',
}

const ADVERTENCIA_LABEL: Record<string, string> = {
  sin_cuentas: 'La fuente no publica las cuentas, solo el documento',
  unidad_desconocida: 'No se reconoce la unidad de los montos',
  moneda_sospechosa:
    'La empresa declaró una moneda extranjera, aunque los montos podrían estar en pesos',
  unidad_sospechosa:
    'El activo difiere más de 100 veces del de cierres cercanos: la unidad declarada podría ser incorrecta',
  monto_ilegible: 'Algún monto no se pudo interpretar',
  no_cuadra: 'El activo no coincide con la suma del pasivo y el patrimonio neto',
  sin_fecha_cierre: 'Falta la fecha de cierre',
  cierre_no_es_fin_de_mes: 'La fecha de cierre informada no es fin de mes',
  cierre_posterior_a_publicacion:
    'La fecha de cierre informada es posterior a la publicación',
}

function labelOf(map: Record<string, string>, value: string | null, empty: string) {
  if (!value) return empty
  return map[value] ?? value.replace(/_/g, ' ')
}

export const tipoLabel = (value: string | null) =>
  labelOf(TIPO_LABEL, value, 'Sin especificar')
export const formularioLabel = (value: string | null) =>
  labelOf(FORMULARIO_LABEL, value, '—')
export const periodicidadLabel = (value: string | null) =>
  labelOf(PERIODICIDAD_LABEL, value, '—')
export const advertenciaLabel = (codigo: string) =>
  labelOf(ADVERTENCIA_LABEL, codigo, 'Advertencia')

// ---------------------------------------------------------------------------
// Formatting

const ESCALAS = [
  { valor: 1e6, singular: 'millón', plural: 'millones' },
  { valor: 1e9, singular: 'mil millones', plural: 'mil millones' },
  { valor: 1e12, singular: 'billón', plural: 'billones' },
  { valor: 1e18, singular: 'trillón', plural: 'trillones' },
] as const

export function monedaPrefijo(moneda: string | null): string {
  if (moneda === 'ARS') return '$'
  if (moneda === 'USD') return 'US$'
  return moneda ?? ''
}

function conPrefijo(moneda: string | null, negativo: boolean, texto: string): string {
  const prefijo = monedaPrefijo(moneda)
  return `${negativo ? '-' : ''}${prefijo ? `${prefijo} ` : ''}${texto}`
}

/** Long-scale amount: "$ 26,5 billones", "-$ 41,1 mil millones", "US$ 3 millones". */
export function formatMonto(value: number | null | undefined, moneda: string | null) {
  if (value == null || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const negativo = value < 0
  let texto = formatNumber(abs, { maximumFractionDigits: abs < 1000 ? 2 : 0 })
  for (const escala of ESCALAS) {
    // Compare after rounding, so 999,96 mil millones reads as 1 billón.
    const redondeado = Math.round((abs / escala.valor) * 10) / 10
    if (redondeado < 1) break
    const unidad = redondeado === 1 ? escala.singular : escala.plural
    texto = `${formatNumber(redondeado, { maximumFractionDigits: 1 })} ${unidad}`
  }
  return conPrefijo(moneda, negativo, texto)
}

/** Bar labels: "$ 26,48 B", "$ 455,09 mil M". */
export function formatMontoCorto(value: number, moneda: string | null): string {
  if (!Number.isFinite(value)) return '—'
  return conPrefijo(moneda, value < 0, formatMontoEje(Math.abs(value)))
}

/** Axis ticks, without the currency: "26,5 B". */
export function formatMontoEje(value: number): string {
  if (value === 0) return '0'
  return formatMillionScale(value / 1e6)
}

/** Decimal ratio as a percentage: 0.0676 → "6,8 %". */
export function formatRatio(value: number | null | undefined): string {
  if (value == null) return '—'
  // Avoids "-0,0 %".
  return formatProbability(Math.abs(value) < 0.0005 ? 0 : value)
}

/** Date part only: publication times carry the Argentine offset. */
export function formatFecha(value: string | null | undefined): string {
  return value ? formatDate(value.slice(0, 10)) : '—'
}

/** Some source names lost an accented letter: "MEDICI\uFFFDN". */
export function rubroLegible(rubro: string): string {
  return rubro.replace(/I\uFFFDN(?![A-Z])/g, 'IÓN')
}

/** Account value as filed: full amounts, ratios and per-share figures. */
export function formatCuenta(
  cuenta: Pick<BalanceCuenta, 'tipo' | 'monto' | 'montoOriginal'>,
  moneda: string | null,
): string {
  if (cuenta.monto == null) return cuenta.montoOriginal ?? '—'
  if (cuenta.tipo === 'indice') return formatNumber(cuenta.monto)
  return conPrefijo(moneda, cuenta.monto < 0, formatNumber(Math.abs(cuenta.monto)))
}

// ---------------------------------------------------------------------------
// Row predicates

type ConAdvertencias = Pick<BalancePresentacion, 'advertencias'>

/** Amounts whose currency or unit cannot be trusted; kept out of rankings. */
export function montoDudoso(row: ConAdvertencias): boolean {
  return (
    row.advertencias.includes('moneda_sospechosa') ||
    row.advertencias.includes('unidad_sospechosa') ||
    row.advertencias.includes('unidad_desconocida')
  )
}

function unidadDudosa(row: ConAdvertencias): boolean {
  return (
    row.advertencias.includes('unidad_sospechosa') ||
    row.advertencias.includes('unidad_desconocida')
  )
}

function cierreDudoso(row: ConAdvertencias): boolean {
  return (
    row.advertencias.includes('cierre_posterior_a_publicacion') ||
    row.advertencias.includes('cierre_no_es_fin_de_mes')
  )
}

export function tieneCifras(row: BalancePresentacion): boolean {
  return row.activo != null || row.patrimonioNeto != null
}

/** ROE is meaningless when equity is zero or negative. */
export function roeValido(
  row: Pick<BalancePresentacion, 'roe' | 'patrimonioNeto'>,
): number | null {
  return row.patrimonioNeto != null && row.patrimonioNeto > 0 ? row.roe : null
}

// ---------------------------------------------------------------------------
// Income statement

/** Share of revenue. Meaningless without positive revenue. */
export function margen(
  valor: number | null | undefined,
  ingresos: number | null | undefined,
): number | null {
  return valor != null && ingresos != null && ingresos > 0 ? valor / ingresos : null
}

/** Banks and insurers report none of the three. */
export function informaOperativo(
  row: Pick<BalancePresentacion, 'ingresos' | 'ebit' | 'ebitda'>,
): boolean {
  return row.ingresos != null || row.ebit != null || row.ebitda != null
}

/** Footer of the operating KPIs. */
export function notaOperativa(
  valor: number | null | undefined,
  ingresos: number | null | undefined,
): string {
  if (valor == null) return 'No informado'
  const proporcion = margen(valor, ingresos)
  return proporcion == null
    ? 'Acumulado del ejercicio'
    : `Margen ${formatRatio(proporcion)} · acumulado`
}

/** Why a company has no EBIT in any closing. */
export function motivoSinEbit(formulario: string | null | undefined): string {
  return formulario === 'bancos' || formulario === 'seguros'
    ? 'El EBIT y el EBITDA no se aplican a bancos, aseguradoras ni SGR: su actividad es financiera y no tienen un resultado operativo comparable con el de otras empresas.'
    : 'La empresa no informa el resultado operativo por separado en sus balances.'
}

const CUENTA_OPERATIVO = '3019999'
/** Gross, operating, before tax, net and total result, across every form. */
const SUBTOTALES = new Set(['3009999', CUENTA_OPERATIVO, '3029999', '3049999', '3099999'])

export interface FilaEstadoResultados {
  /** Null for a computed row. */
  codigo: string | null
  rubro: string
  tipo: string
  monto: number | null
  montoOriginal: string | null
  /** Decimal share of revenue. */
  porcentajeIngresos: number | null
  destacada: boolean
  calculado: boolean
}

/**
 * Accounts 30xxxxx in filing order, which is the order of the statement (codes
 * are not sorted). EBITDA goes right after the operating result.
 */
export function filasEstadoResultados(
  detalle: Pick<BalanceDetalle, 'cuentas' | 'ingresos' | 'ebitda'>,
): FilaEstadoResultados[] {
  const { cuentas, ingresos, ebitda } = detalle
  return cuentas
    .filter((c) => c.codigo.startsWith('30') && c.tipo === 'monto')
    .flatMap((c) => {
      const fila: FilaEstadoResultados = {
        codigo: c.codigo,
        rubro: rubroLegible(c.rubro),
        tipo: c.tipo,
        monto: c.monto,
        montoOriginal: c.montoOriginal,
        porcentajeIngresos: margen(c.monto, ingresos),
        destacada: SUBTOTALES.has(c.codigo),
        calculado: false,
      }
      if (c.codigo !== CUENTA_OPERATIVO || ebitda == null) return [fila]
      return [
        fila,
        {
          codigo: null,
          rubro: 'EBITDA',
          tipo: 'monto',
          monto: ebitda,
          montoOriginal: null,
          porcentajeIngresos: margen(ebitda, ingresos),
          destacada: true,
          calculado: true,
        },
      ]
    })
}

// ---------------------------------------------------------------------------
// Entities

/** Eleven digits, or null. Accepts "30-54668997-9". */
export function normalizeCuit(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/[\s.-]/g, '')
  return /^\d{11}$/.test(digits) ? digits : null
}

export function formatCuit(cuit: string): string {
  return /^\d{11}$/.test(cuit)
    ? `${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}`
    : cuit
}

/** Match by name (ignoring accents, case and punctuation) or by CUIT. */
export function coincideEntidad(
  entidad: Pick<BalanceEntidad, 'cuit' | 'nombre'>,
  query: string,
): boolean {
  const needle = normalizeText(query)
  if (!needle) return true
  if (/^[\d\s.-]+$/.test(query)) {
    const digits = query.replace(/\D/g, '')
    if (entidad.cuit.includes(digits)) return true
  }
  const nombre = normalizeText(entidad.nombre)
  // "S.A." normalizes to "s a"; the squashed form lets "ypf sa" match it.
  const compacto = nombre.replace(/ /g, '')
  return needle.split(' ').every((t) => nombre.includes(t) || compacto.includes(t))
}

// ---------------------------------------------------------------------------
// Latest statements: groups, KPIs and ranking

export const GRUPOS = [
  { id: 'todas', label: 'Todas' },
  { id: 'bancos', label: 'Bancos' },
  { id: 'seguros', label: 'Seguros y SGR' },
  { id: 'resto', label: 'Resto' },
] as const
export type GrupoId = (typeof GRUPOS)[number]['id']

export function enGrupo(formulario: string | null, grupo: GrupoId): boolean {
  if (grupo === 'todas') return true
  if (grupo === 'resto') return formulario !== 'bancos' && formulario !== 'seguros'
  return formulario === grupo
}

/** Newest closing date, ignoring closings the source flags as doubtful. */
export function cierreMasReciente(rows: readonly BalanceUltimo[]): string | null {
  let best: string | null = null
  for (const row of rows) {
    if (!row.fechaCierre || cierreDudoso(row)) continue
    if (best == null || row.fechaCierre > best) best = row.fechaCierre
  }
  return best
}

export function cierreMasFrecuente(
  rows: readonly BalanceUltimo[],
): { fecha: string; cantidad: number } | null {
  const counts = new Map<string, number>()
  for (const { fechaCierre } of rows) {
    if (fechaCierre) counts.set(fechaCierre, (counts.get(fechaCierre) ?? 0) + 1)
  }
  let best: { fecha: string; cantidad: number } | null = null
  for (const [fecha, cantidad] of counts) {
    if (
      !best ||
      cantidad > best.cantidad ||
      (cantidad === best.cantidad && fecha > best.fecha)
    ) {
      best = { fecha, cantidad }
    }
  }
  return best
}

export const METRICAS = [
  { id: 'activo', label: 'Activo' },
  { id: 'patrimonioNeto', label: 'Patrimonio neto' },
  { id: 'ebitda', label: 'EBITDA' },
  { id: 'ebit', label: 'EBIT' },
  { id: 'resultado', label: 'Resultado' },
  { id: 'roe', label: 'ROE' },
] as const
export type MetricaId = (typeof METRICAS)[number]['id']

export function valorMetrica(
  row: BalancePresentacion,
  metrica: MetricaId,
): number | null {
  return metrica === 'roe' ? roeValido(row) : row[metrica]
}

function restarMeses(fecha: string, meses: number): string {
  const total = Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1 - meses
  const month = String((total % 12) + 1).padStart(2, '0')
  return `${Math.floor(total / 12)}-${month}-${fecha.slice(8, 10)}`
}

export interface RankingBalances {
  items: { row: BalanceUltimo; valor: number }[]
  /** Companies that meet every rule, before the top-N cut. */
  comparables: number
  cierreDesde: string | null
  cierreHasta: string | null
  /** Left out, each company counted once under the first rule it fails. */
  excluidas: {
    cierreAntiguo: number
    otraMoneda: number
    dudosas: number
    sinDato: number
  }
}

/**
 * Top companies by one metric. Only peso statements that closed within twelve
 * months of the newest closing are compared.
 */
export function rankingBalances(
  rows: readonly BalanceUltimo[],
  options: { metrica: MetricaId; grupo: GrupoId; limite?: number },
): RankingBalances {
  const cierreHasta = cierreMasReciente(rows)
  const cierreDesde = cierreHasta && restarMeses(cierreHasta, RANKING_VENTANA_MESES)
  const excluidas = { cierreAntiguo: 0, otraMoneda: 0, dudosas: 0, sinDato: 0 }
  const items: RankingBalances['items'] = []

  for (const row of rows) {
    if (!enGrupo(row.formulario, options.grupo)) continue
    if (!row.fechaCierre || !cierreDesde || row.fechaCierre < cierreDesde) {
      excluidas.cierreAntiguo += 1
      continue
    }
    if (row.moneda !== 'ARS') {
      excluidas.otraMoneda += 1
      continue
    }
    if (montoDudoso(row) || row.advertencias.includes('cierre_posterior_a_publicacion')) {
      excluidas.dudosas += 1
      continue
    }
    const valor = valorMetrica(row, options.metrica)
    if (valor == null) {
      excluidas.sinDato += 1
      continue
    }
    items.push({ row, valor })
  }

  items.sort(
    (a, b) => b.valor - a.valor || a.row.nombre.localeCompare(b.row.nombre, 'es'),
  )
  return {
    items: items.slice(0, options.limite ?? RANKING_LIMITE),
    comparables: items.length,
    cierreDesde,
    cierreHasta,
    excluidas,
  }
}

export function describirExcluidas(excluidas: RankingBalances['excluidas']): string {
  const partes = [
    [excluidas.cierreAntiguo, 'con cierre anterior'],
    [excluidas.otraMoneda, 'en otra moneda'],
    [excluidas.dudosas, 'con datos dudosos'],
    [excluidas.sinDato, 'sin dato para esta métrica'],
  ] as const
  const total = partes.reduce((sum, [n]) => sum + n, 0)
  if (total === 0) return 'No quedaron empresas afuera.'
  const detalle = partes
    .filter(([n]) => n > 0)
    .map(([n, texto]) => `${formatNumber(n)} ${texto}`)
    .join(', ')
  return `${total === 1 ? 'Quedó afuera 1 empresa' : `Quedaron afuera ${formatNumber(total)} empresas`}: ${detalle}.`
}

// ---------------------------------------------------------------------------
// One company: type, currency and history

/**
 * Types with current filings; the first one is the default. Same rule as the API's
 * `ultimos`: newest closing with figures, and consolidated when the dates match.
 */
export function tiposDisponibles(rows: readonly BalancePresentacion[]): string[] {
  const tipos = [...new Set(rows.filter((r) => r.vigente).map((r) => r.tipo ?? ''))]
  const cierres = new Map(
    tipos.map((tipo) => [tipo, historialEmpresa(rows, tipo).ultimo?.fechaCierre ?? '']),
  )
  const orden = (tipo: string) =>
    tipo === 'consolidado' ? 0 : tipo === 'individual' ? 1 : 2
  return tipos.sort(
    (a, b) =>
      cierres.get(b)!.localeCompare(cierres.get(a)!) ||
      orden(a) - orden(b) ||
      a.localeCompare(b),
  )
}

export function resolverTipo(
  disponibles: readonly string[],
  pedido: string | undefined,
): string | null {
  if (pedido != null && disponibles.includes(pedido)) return pedido
  return disponibles[0] ?? null
}

/** Current filings of one type, newest closing first. */
export function presentacionesDeTipo(
  rows: readonly BalancePresentacion[],
  tipo: string | null,
): BalancePresentacion[] {
  return rows
    .filter((r) => r.vigente && (r.tipo ?? '') === tipo)
    .sort((a, b) => (b.fechaCierre ?? '').localeCompare(a.fechaCierre ?? ''))
}

const esEspecial = (row: BalancePresentacion) => row.periodicidad === 'especial'

function tienePrioridad(a: BalancePresentacion, b: BalancePresentacion): boolean {
  if (a.vigente !== b.vigente) return a.vigente
  if (esEspecial(a) !== esEspecial(b)) return esEspecial(b)
  const at = Date.parse(a.fechaPublicacion ?? '') || 0
  const bt = Date.parse(b.fechaPublicacion ?? '') || 0
  return at === bt ? a.id > b.id : at > bt
}

/**
 * One filing per closing: the current one, then a regular one over a special
 * statement, then the last published. Oldest first.
 */
export function unaPorCierre(
  rows: readonly BalancePresentacion[],
): BalancePresentacion[] {
  const porCierre = new Map<string, BalancePresentacion>()
  for (const row of rows) {
    if (!row.fechaCierre) continue
    const actual = porCierre.get(row.fechaCierre)
    if (!actual || tienePrioridad(row, actual)) porCierre.set(row.fechaCierre, row)
  }
  return [...porCierre.values()].sort((a, b) =>
    a.fechaCierre!.localeCompare(b.fechaCierre!),
  )
}

export interface HistorialEmpresa {
  /** Every closing with figures, in any currency or unit, oldest first. */
  cierres: BalancePresentacion[]
  /** Comparable closings in one currency, oldest first. */
  puntos: BalancePresentacion[]
  moneda: string | null
  /** Currencies with data, most frequent first. */
  monedas: string[]
  /** Newest regular closing with figures, in whatever currency it was filed. */
  ultimo: BalancePresentacion | null
  omitidos: { otraMoneda: number; unidad: number }
}

/** Closings of one type that can share a chart: one per date, a single currency. */
export function historialEmpresa(
  rows: readonly BalancePresentacion[],
  tipo: string | null,
  monedaPedida?: string,
): HistorialEmpresa {
  const cierres = unaPorCierre(
    rows.filter(
      (r) =>
        r.vigente &&
        (r.tipo ?? '') === tipo &&
        tieneCifras(r) &&
        !r.advertencias.includes('cierre_posterior_a_publicacion'),
    ),
  )
  const conteo = new Map<string, number>()
  for (const { moneda } of cierres) {
    conteo.set(moneda ?? '', (conteo.get(moneda ?? '') ?? 0) + 1)
  }
  const monedas = [...conteo].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const moneda =
    monedaPedida != null && monedas.includes(monedaPedida)
      ? monedaPedida
      : (monedas[0] ?? null)
  const mismaMoneda = cierres.filter((r) => (r.moneda ?? '') === moneda)
  const puntos = mismaMoneda.filter((r) => !unidadDudosa(r))
  return {
    cierres,
    puntos,
    moneda,
    monedas,
    ultimo: cierres.filter((r) => !esEspecial(r)).at(-1) ?? cierres.at(-1) ?? null,
    omitidos: {
      otraMoneda: cierres.length - mismaMoneda.length,
      unidad: mismaMoneda.length - puntos.length,
    },
  }
}

export type ModoResultado = 'anual' | 'acumulado'

/**
 * `anual` keeps full fiscal years. `acumulado` adds the partial closings, whose
 * result runs from the start of the fiscal year.
 */
export function puntosDeResultado(
  puntos: readonly BalancePresentacion[],
  modo: ModoResultado,
): BalancePresentacion[] {
  return puntos.filter((p) =>
    modo === 'anual' ? p.periodicidad === 'anual' : p.periodicidad !== 'especial',
  )
}

const mesIndice = (fecha: string) =>
  Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1

function finDeMes(indice: number): string {
  const year = Math.floor(indice / 12)
  const month = (indice % 12) + 1
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${year}-${String(month).padStart(2, '0')}-${day}`
}

/** Closing dates plus the missing ones, so a chart shows the gap. */
export function cierresConHuecos(fechas: readonly string[]): string[] {
  const saltos = fechas.slice(1).map((f, i) => mesIndice(f) - mesIndice(fechas[i]!))
  const paso = [...saltos].sort((a, b) => a - b)[Math.floor(saltos.length / 2)] ?? 0
  if (paso <= 0) return [...fechas]
  return fechas.flatMap((fecha, i) => {
    const previa = fechas[i - 1]
    if (!previa) return [fecha]
    const faltantes: string[] = []
    for (let m = mesIndice(previa) + paso; m < mesIndice(fecha); m += paso) {
      faltantes.push(finDeMes(m))
    }
    return [...faltantes, fecha]
  })
}

/** Chart points; a missing closing or value is NaN, which the chart leaves blank. */
export function serieDeCierres(
  puntos: readonly BalancePresentacion[],
  valor: (row: BalancePresentacion) => number | null,
): { date: string; value: number }[] {
  const porFecha = new Map(puntos.map((p) => [p.fechaCierre!, valor(p)]))
  return cierresConHuecos(puntos.map((p) => p.fechaCierre!)).map((date) => ({
    date,
    value: porFecha.get(date) ?? Number.NaN,
  }))
}
