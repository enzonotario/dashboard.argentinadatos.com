import { formatDate, formatNumber } from '@/lib/format'
import { eleccionProvinciaName } from '@/features/gobierno/lib/elecciones-provincias'
import type {
  Agrupacion,
  BasePorcentaje,
  CalendarioElectoral,
  CalendarioJornada,
  Eleccion,
  EleccionEstado,
  EleccionProvincia,
  EleccionRecuento,
  EleccionResultadoRef,
  EleccionTipo,
  PasoEstado,
  ResultadoDepartamento,
  ResultadoElectoral,
  ResultadoProvincia,
  ResultadosElectorales,
} from '@/types/elecciones'

export const ELECCIONES_RESULTADOS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de la Dirección Nacional Electoral.'

/** Placeholder for values that a source does not publish. */
export const NO_DATA = '–'

/* ------------------------------------------------------------------ labels */

const TIPO_LABELS: Record<EleccionTipo, string> = {
  paso: 'PASO',
  general: 'General',
  balotaje: 'Balotaje',
}

const TIPO_ORDER: Record<EleccionTipo, number> = { paso: 0, general: 1, balotaje: 2 }

export function tipoLabel(tipo: EleccionTipo): string {
  return TIPO_LABELS[tipo]
}

const ESTADO_LABELS: Record<EleccionEstado, string> = {
  prevista: 'Prevista',
  convocada: 'Convocada',
  realizada: 'Realizada',
  suspendida: 'Suspendida',
}

export function estadoLabel(estado: EleccionEstado): string {
  return ESTADO_LABELS[estado]
}

const CARGO_LABELS: Record<string, string> = {
  presidente: 'Presidencia',
  'senador-nacional': 'Senadores nacionales',
  'diputado-nacional': 'Diputados nacionales',
  gobernador: 'Gobernación',
  'senador-provincial': 'Senadores provinciales',
  'diputado-provincial': 'Diputados provinciales',
  'legisladores-provinciales': 'Legisladores provinciales',
}

const CARGO_ORDER = ['presidente', 'gobernador', 'diputado-nacional', 'senador-nacional']

export function cargoLabel(cargo: string, provinciaId?: string | null): string {
  if (cargo === 'gobernador' && provinciaId === '02') return 'Jefatura de Gobierno'
  const known = CARGO_LABELS[cargo]
  if (known) return known
  const text = cargo.replaceAll('-', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function cargosLabel(cargos: readonly string[], provinciaId?: string | null) {
  return cargos.map((cargo) => cargoLabel(cargo, provinciaId)).join(', ')
}

export function sortCargos(cargos: readonly string[]): string[] {
  const rank = (cargo: string) => {
    const index = CARGO_ORDER.indexOf(cargo)
    return index === -1 ? CARGO_ORDER.length : index
  }
  return [...cargos].sort((a, b) => rank(a) - rank(b))
}

export function distritoLabel(provincia: EleccionProvincia | null): string {
  return provincia ? eleccionProvinciaName(provincia.id, provincia.nombre) : 'Nación'
}

/** "2023 · Balotaje" or "2023 · General · Buenos Aires". */
export function eleccionLabel(eleccion: Eleccion): string {
  const base = `${eleccion.anio} · ${tipoLabel(eleccion.tipo)}`
  return eleccion.provincia ? `${base} · ${distritoLabel(eleccion.provincia)}` : base
}

export function recuentoLabel(recuento: EleccionRecuento): string {
  return recuento === 'definitivo' ? 'Escrutinio definitivo' : 'Escrutinio provisorio'
}

/** Label for a set of counts, e.g. "Escrutinio provisorio y definitivo". */
export function recuentosLabel(
  recuentos: ReadonlyArray<EleccionRecuento | null | undefined>,
): string | null {
  const kinds = new Set(recuentos.filter((r): r is EleccionRecuento => Boolean(r)))
  if (kinds.size === 0) return null
  if (kinds.size > 1) return 'Escrutinio provisorio y definitivo'
  return recuentoLabel([...kinds][0]!)
}

/** Source note for results, naming the count and the publishing body. */
export function resultadosFootnote(
  items: ReadonlyArray<Pick<ResultadosElectorales, 'recuento' | 'fuente'>>,
): string {
  const sources = [...new Set(items.flatMap((i) => (i.fuente ? [i.fuente.nombre] : [])))]
  const label = recuentosLabel(items.map((i) => i.recuento))
  const base =
    sources.length === 0 ||
    (sources.length === 1 && sources[0] === 'Dirección Nacional Electoral')
      ? ELECCIONES_RESULTADOS_FOOTNOTE
      : `Fuente: ArgentinaDatos, con datos de ${sources.join(', ')}.`
  return label ? `${label}. ${base}` : base
}

export function basePorcentajeLabel(base: BasePorcentaje): string {
  return base === 'votos-validos' ? 'votos válidos' : 'votos positivos'
}

export function formatEleccionDate(fecha: string | null | undefined): string {
  return fecha ? formatDate(fecha, 'dd/MM/yyyy') : 'A definir'
}

export function formatPct(value: number | null | undefined, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return `${formatNumber(value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} %`
}

export function formatMargin(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return `${formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} pp`
}

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return NO_DATA
  return formatNumber(value, { maximumFractionDigits: 0 })
}

/* -------------------------------------------------------------- party names */

const ACRONYMS = new Set([
  'ADN',
  'ARI',
  'CABA',
  'CC',
  'ECO',
  'FAP',
  'FIT',
  'FITU',
  'FPV',
  'FREPAM',
  'FREPAMU',
  'FR',
  'GEN',
  'GEM',
  'JXC',
  'LLA',
  'MATRAJU',
  'MID',
  'MOPOF',
  'MPN',
  'MST',
  'NEPAR',
  'PA',
  'PANU',
  'PAYS',
  'PD',
  'PJ',
  'PO',
  'PRO',
  'PRS',
  'PTS',
  'TDF',
  'UCD',
  'UCEDE',
  'UCR',
  'UDESO',
  'UNEN',
  'UP',
  'UPS',
])

const LOWER_WORDS = new Set([
  'a',
  'al',
  'con',
  'de',
  'del',
  'e',
  'el',
  'en',
  'la',
  'las',
  'los',
  'o',
  'para',
  'por',
  'sin',
  'u',
  'un',
  'una',
  'y',
])

/** Accents commonly dropped by the official uppercase records. */
const ACCENTS: Record<string, string> = {
  accion: 'acción',
  afirmacion: 'afirmación',
  autentico: 'auténtico',
  autodeterminacion: 'autodeterminación',
  civica: 'cívica',
  civico: 'cívico',
  coalicion: 'coalición',
  conviccion: 'convicción',
  cordoba: 'córdoba',
  democrata: 'demócrata',
  democratica: 'democrática',
  democratico: 'democrático',
  educacion: 'educación',
  evolucion: 'evolución',
  expresion: 'expresión',
  innovacion: 'innovación',
  integracion: 'integración',
  liberacion: 'liberación',
  mas: 'más',
  movilizacion: 'movilización',
  neuquen: 'neuquén',
  opcion: 'opción',
  organizacion: 'organización',
  pais: 'país',
  participacion: 'participación',
  patagonico: 'patagónico',
  patriotica: 'patriótica',
  patriotico: 'patriótico',
  politica: 'política',
  politico: 'político',
  posicion: 'posición',
  produccion: 'producción',
  reconstruccion: 'reconstrucción',
  renovacion: 'renovación',
  republica: 'república',
  rio: 'río',
  rios: 'ríos',
  soberania: 'soberanía',
  tucuman: 'tucumán',
  unificacion: 'unificación',
  union: 'unión',
  vocacion: 'vocación',
}

function capitalize(word: string): string {
  return word.charAt(0).toLocaleUpperCase('es') + word.slice(1)
}

/** Proper names whose leading article stays capitalized mid-name. */
const PROPER_NAMES = new Set(['LA RIOJA', 'LA PAMPA', 'LA LIBERTAD AVANZA'])

function isAcronym(word: string, parenthesized: boolean): boolean {
  if (ACRONYMS.has(word)) return true
  // Short parenthesized tags such as "(UNA)".
  if (parenthesized && word.length <= 4) return true
  // Vowel-less tokens and mixed letter-digit codes ("F3P", "1P").
  if (word.length > 1 && !/[AEIOUÁÉÍÓÚÜY]/.test(word)) return true
  return /\d/.test(word) && word.length <= 4
}

function formatWord(word: string, first: boolean, parenthesized: boolean): string {
  if (isAcronym(word, parenthesized)) return word
  const digits = /^(\d+)(\p{L}+)$/u.exec(word)
  if (digits) return `${digits[1]}${formatWord(digits[2]!, true, false)}`
  const lower = word.toLocaleLowerCase('es')
  if (!first && LOWER_WORDS.has(lower)) return lower
  return capitalize(ACCENTS[lower] ?? lower)
}

const TOKEN = /[\p{L}\d]+(?:\.[\p{L}\d]+)*\.?/gu

function plainUpper(word: string): string {
  return word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
}

/**
 * Readable display form of an official party or list name.
 * Only uppercase words are rewritten, so mixed-case names keep their casing.
 */
export function partyName(raw: string): string {
  const text = raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s+[-–]$/, '')
  const tokens = [...text.matchAll(TOKEN)].map((match) => match[0])
  let first = true
  let index = -1
  return text.replace(TOKEN, (token, offset: number) => {
    index += 1
    const before = text.slice(0, offset)
    const after = text.slice(offset + token.length)
    const previous = plainUpper(tokens[index - 1] ?? '')
    const next = plainUpper(tokens[index + 1] ?? '')
    const upper = plainUpper(token)
    if (
      /(^|\s)[-–+]\s*$/.test(before) ||
      /[-–+]\s+$/.test(before) ||
      /:\s*$/.test(before)
    )
      first = true
    const isFirst = first
    first = false
    // "Pro" in mixed-case records is the PRO party.
    if (token === 'Pro' && next !== 'VIDA') return 'PRO'
    if (upper === 'JXC') return 'JxC'
    if (token !== token.toLocaleUpperCase('es') || !/\p{L}/u.test(token)) return token
    if (/^(\p{L}\.)+\p{L}?\.?$/u.test(token)) return token
    if (token.includes('.') && !token.endsWith('.')) {
      return token
        .split('.')
        .map((part, i) => (i === 0 ? formatWord(part, true, false) : part.toLowerCase()))
        .join('.')
    }
    const trailingDot = token.endsWith('.')
    const word = trailingDot ? token.slice(0, -1) : token
    const parenthesized = before.endsWith('(') && after.startsWith(')')
    const last = index === tokens.length - 1

    // List letters ("LISTA A", "LETRA E") and acronyms used only in context.
    if (word.length === 1 && (last || previous === 'LISTA' || previous === 'LETRA')) {
      return token
    }
    if (upper === 'MAS' && last && /-\s*$/.test(before)) return token
    if (upper === 'SER' && (tokens.length === 1 || before.endsWith('-'))) return token
    if (upper === 'PRO' && next === 'VIDA') return 'Pro'

    const proper =
      PROPER_NAMES.has(`${upper} ${next}`) ||
      PROPER_NAMES.has(`${upper} ${next} ${plainUpper(tokens[index + 2] ?? '')}`)
    // "ALIANZA EL ..." keeps the article that opens the party's own name.
    const opensName = index === 1 && previous === 'ALIANZA'
    return `${formatWord(word, isFirst || proper || opensName, parenthesized)}${trailingDot ? '.' : ''}`
  })
}

/* ----------------------------------------------------------------- results */

export function sortedParties(result: ResultadoElectoral): Agrupacion[] {
  return [...result.agrupaciones].sort((a, b) => b.votos - a.votos)
}

export function leaderOf(result: ResultadoElectoral): Agrupacion | undefined {
  return sortedParties(result)[0]
}

export function marginOf(result: ResultadoElectoral): number | null {
  const [first, second] = sortedParties(result)
  if (!first || !second) return null
  return Math.round((first.porcentaje - second.porcentaje) * 100) / 100
}

export function mesasPct(result: Pick<ResultadoElectoral, 'mesas' | 'mesasEscrutadas'>) {
  const { mesas, mesasEscrutadas } = result
  if (mesas == null || mesasEscrutadas == null || mesas <= 0) return null
  return (mesasEscrutadas / mesas) * 100
}

/** "120 de 150 electores", or null when either count is missing. */
export function turnoutDetail(
  result: Pick<ResultadoElectoral, 'votantes' | 'electores'>,
): string | undefined {
  if (result.votantes == null || result.electores == null) return undefined
  return `${formatCount(result.votantes)} de ${formatCount(result.electores)} electores`
}

/** Candidate of a party or list, unless the party is already named after them. */
export function candidatoName(
  party: Pick<Agrupacion, 'candidato'> & { nombre?: string },
): string | null {
  const name = party.candidato?.trim()
  if (!name) return null
  if (
    party.nombre &&
    party.nombre.trim().toLocaleLowerCase('es') === name.toLocaleLowerCase('es')
  )
    return null
  return partyName(name)
}

/** Distinct notes of a registry record and its results payload. */
export function electionNotes(
  ...notes: ReadonlyArray<string | null | undefined>
): string[] {
  return [...new Set(notes.flatMap((note) => (note?.trim() ? [note.trim()] : [])))]
}

export function hasResults(
  data: ResultadosElectorales | null | undefined,
): data is ResultadosElectorales & { recuento: EleccionRecuento } {
  return Boolean(data && data.recuento && data.resultados.length > 0)
}

/** Fills a missing count type of a payload with the one of its registry entry. */
export function withRecuento(
  data: ResultadosElectorales | null | undefined,
  ref: EleccionResultadoRef | undefined,
): ResultadosElectorales | null {
  if (!data) return null
  return data.recuento || !ref ? data : { ...data, recuento: ref.recuento }
}

/**
 * Turnout and polling tables across provinces. Only these counts are summed;
 * party votes are never aggregated across provinces.
 */
export function turnoutTotals(rows: readonly ResultadoElectoral[]) {
  // A total is only meaningful when every province publishes the count.
  const sum = (key: 'electores' | 'votantes' | 'mesas' | 'mesasEscrutadas') => {
    let total = 0
    for (const row of rows) {
      const value = row[key]
      if (value == null) return null
      total += value
    }
    return total
  }
  const electores = sum('electores')
  const votantes = sum('votantes')
  return {
    electores,
    votantes,
    mesas: sum('mesas'),
    mesasEscrutadas: sum('mesasEscrutadas'),
    participacion:
      electores != null && votantes != null && electores > 0
        ? (votantes / electores) * 100
        : null,
  }
}

export interface PartyBar {
  key: string
  label: string
  votos: number
  porcentaje: number
  party: Agrupacion | null
}

/** Chart-only grouping of a long tail into "Otras". */
export function chartParties(result: ResultadoElectoral, limit = 6): PartyBar[] {
  const parties = sortedParties(result)
  const toBar = (party: Agrupacion): PartyBar => ({
    key: party.id,
    label: partyName(party.nombre),
    votos: party.votos,
    porcentaje: party.porcentaje,
    party,
  })
  if (parties.length <= limit + 1) return parties.map(toBar)
  const tail = parties.slice(limit)
  return [
    ...parties.slice(0, limit).map(toBar),
    {
      key: '__otras',
      label: `Otras (${tail.length})`,
      votos: tail.reduce((sum, p) => sum + p.votos, 0),
      porcentaje: Math.round(tail.reduce((sum, p) => sum + p.porcentaje, 0) * 100) / 100,
      party: null,
    },
  ]
}

export function departamentoName(row: ResultadoDepartamento): string {
  return row.departamentoNombre ?? `Sección ${row.secciones.join(', ')}`
}

export function departamentoKey(row: ResultadoDepartamento): string {
  return row.departamentoId ?? `seccion-${row.provinciaId}-${row.secciones.join('-')}`
}

/* ---------------------------------------------------------------- elections */

export function compareElections(a: Eleccion, b: Eleccion): number {
  if (a.anio !== b.anio) return a.anio - b.anio
  if (a.fecha && b.fecha && a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
  if (a.tipo !== b.tipo) return TIPO_ORDER[a.tipo] - TIPO_ORDER[b.tipo]
  if (a.ambito !== b.ambito) return a.ambito === 'nacional' ? -1 : 1
  return distritoLabel(a.provincia).localeCompare(distritoLabel(b.provincia), 'es')
}

export function isUpcoming(estado: EleccionEstado): boolean {
  return estado === 'prevista' || estado === 'convocada'
}

export function resultCargos(eleccion: Eleccion): string[] {
  return sortCargos([...new Set(eleccion.resultados.map((r) => r.cargo))])
}

/** Results entry to show for a cargo: the definitive count wins when both exist. */
export function resultRef(
  eleccion: Eleccion | undefined,
  cargo: string | null | undefined,
): EleccionResultadoRef | undefined {
  if (!eleccion || !cargo) return undefined
  const refs = eleccion.resultados.filter((r) => r.cargo === cargo)
  return refs.find((r) => r.recuento === 'definitivo') ?? refs[0]
}

export function hasPublishedResults(eleccion: Eleccion | undefined): boolean {
  return eleccion?.estado === 'realizada' && eleccion.resultados.length > 0
}

/** True once an election took place or has results. */
export function isPastElection(eleccion: Eleccion): boolean {
  return eleccion.estado === 'realizada' || eleccion.resultados.length > 0
}

/**
 * Elections offered by the results selector: national and provincial
 * elections that took place, newest first.
 */
export function selectableElections(elecciones: readonly Eleccion[]): Eleccion[] {
  return elecciones
    .filter(
      (e) =>
        isPastElection(e) &&
        (e.ambito === 'nacional' || e.resultados.length > 0 || e.estado === 'realizada'),
    )
    .sort((a, b) => compareElections(b, a))
}

export function defaultElection(elecciones: readonly Eleccion[]): Eleccion | undefined {
  const options = selectableElections(elecciones)
  return (
    options.find((e) => e.ambito === 'nacional' && e.resultados.length > 0) ?? options[0]
  )
}

export function electionCargos(eleccion: Eleccion): string[] {
  const withResults = resultCargos(eleccion)
  return withResults.length > 0 ? withResults : sortCargos(eleccion.cargos)
}

/* ---------------------------------------------------------------- calendar */

export type CalendarStatus = 'confirmada' | 'tentativa' | 'sin-fecha' | 'sin-eleccion'

export const CALENDAR_STATUS_LABELS: Record<CalendarStatus, string> = {
  confirmada: 'Fecha confirmada',
  tentativa: 'Fecha sin confirmar o anunciada',
  'sin-fecha': 'Sin fecha',
  'sin-eleccion': 'Sin elección provincial',
}

export function jornadaStatus(jornada: CalendarioJornada): CalendarStatus {
  if (!jornada.fecha) return 'sin-fecha'
  return jornada.fechaConfirmada ? 'confirmada' : 'tentativa'
}

/** Provincial general election used to color the calendar map. */
export function provinceJornada(
  calendario: CalendarioElectoral,
  provinciaId: string,
): CalendarioJornada | undefined {
  return calendario.jornadas.find(
    (j) =>
      j.provincia?.id === provinciaId &&
      j.tipo === 'general' &&
      j.estado !== 'suspendida',
  )
}

type ElectionLike = Pick<Eleccion, 'ambito' | 'tipo' | 'estado' | 'fecha'>

function isProvincialPaso(e: ElectionLike): boolean {
  return e.ambito === 'provincial' && e.tipo === 'paso'
}

/** Upcoming election that can be the next one: undated provincial PASO are ignored. */
export function isNextCandidate(e: ElectionLike): boolean {
  return isUpcoming(e.estado) && !(isProvincialPaso(e) && !e.fecha)
}

/**
 * Suspended or undated provincial PASO are listed only in the PASO panel
 * when that panel is available.
 */
export function inCalendarTable(e: ElectionLike, hasPasoPanel: boolean): boolean {
  if (!hasPasoPanel || !isProvincialPaso(e)) return true
  return e.estado !== 'suspendida' && Boolean(e.fecha)
}

export const PASO_STATUS_ORDER: PasoEstado[] = [
  'convocada',
  'vigente',
  'suspendida',
  'sin-paso',
  'sin-datos',
]

export const PASO_STATUS_LABELS: Record<PasoEstado, string> = {
  convocada: 'Con fecha',
  vigente: 'Vigente sin fecha',
  suspendida: 'Suspendida',
  'sin-paso': 'No tiene PASO',
  'sin-datos': 'Sin datos',
}

export function provinceCalendarStatus(
  calendario: CalendarioElectoral,
  provinciaId: string,
): CalendarStatus {
  if (calendario.sinEleccionProvincial.some((s) => s.provincia.id === provinciaId)) {
    return 'sin-eleccion'
  }
  const jornada = provinceJornada(calendario, provinciaId)
  return jornada ? jornadaStatus(jornada) : 'sin-fecha'
}

export function compareJornadas(a: CalendarioJornada, b: CalendarioJornada): number {
  const suspendedA = a.estado === 'suspendida' ? 1 : 0
  const suspendedB = b.estado === 'suspendida' ? 1 : 0
  if (suspendedA !== suspendedB) return suspendedA - suspendedB
  if (a.fecha && b.fecha && a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
  if (Boolean(a.fecha) !== Boolean(b.fecha)) return a.fecha ? -1 : 1
  if (a.ambito !== b.ambito) return a.ambito === 'nacional' ? -1 : 1
  return distritoLabel(a.provincia).localeCompare(distritoLabel(b.provincia), 'es')
}

/** Next election according to the API state; dated elections come first. */
export function nextJornada(
  jornadas: readonly CalendarioJornada[],
): CalendarioJornada | undefined {
  return jornadas.filter(isNextCandidate).sort(compareJornadas)[0]
}

const ARGENTINA_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Argentina/Buenos_Aires',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Calendar days from today in Argentina until `fecha`. */
export function daysUntil(fecha: string, now = new Date()): number {
  const today = Date.parse(`${ARGENTINA_DAY.format(now)}T00:00:00Z`)
  const target = Date.parse(`${fecha.slice(0, 10)}T00:00:00Z`)
  return Math.round((target - today) / 86_400_000)
}

/* --------------------------------------------------------------------- CSV */

export type CsvRow = Record<string, string | number | null | undefined>

export function hasCandidatos(result: ResultadoElectoral): boolean {
  return result.agrupaciones.some((party) => Boolean(party.candidato))
}

/** One row per party (and per internal list), keeping the raw official names. */
export function resultsCsvRows(
  meta: Pick<
    ResultadosElectorales,
    'eleccionId' | 'cargo' | 'recuento' | 'basePorcentaje'
  >,
  units: ReadonlyArray<{
    id: string
    nombre: string
    result: ResultadoElectoral | ResultadoProvincia
  }>,
  options: { candidato?: boolean } = {},
): CsvRow[] {
  const rows: CsvRow[] = []
  // CSV headers come from the first row, so the column is all or nothing.
  const withCandidato =
    options.candidato ?? units.some((unit) => hasCandidatos(unit.result))
  for (const unit of units) {
    const base = {
      eleccion: meta.eleccionId,
      cargo: meta.cargo,
      recuento: meta.recuento,
      basePorcentaje: meta.basePorcentaje,
      distritoId: unit.id,
      distrito: unit.nombre,
      electores: unit.result.electores,
      votantes: unit.result.votantes,
      participacion: unit.result.participacion,
      mesas: unit.result.mesas,
      mesasEscrutadas: unit.result.mesasEscrutadas,
      votosPositivos: unit.result.votosPositivos,
      votosEnBlanco: unit.result.votosEnBlanco,
      votosNulos: unit.result.votosNulos,
    }
    for (const party of sortedParties(unit.result)) {
      const partyRow = {
        ...base,
        agrupacionId: party.id,
        agrupacion: party.nombre,
        ...(withCandidato ? { candidato: party.candidato ?? null } : {}),
      }
      rows.push({
        ...partyRow,
        listaNumero: null,
        lista: null,
        votos: party.votos,
        porcentaje: party.porcentaje,
      })
      for (const lista of party.listas) {
        rows.push({
          ...partyRow,
          listaNumero: lista.numero,
          lista: lista.nombre,
          votos: lista.votos,
          porcentaje: lista.porcentaje,
        })
      }
    }
  }
  return rows
}

export function provinceCsvUnits(data: ResultadosElectorales) {
  return [
    ...(data.nacional
      ? [{ id: '', nombre: 'Total nacional', result: data.nacional }]
      : []),
    ...data.resultados.map((row) => ({
      id: row.provinciaId,
      nombre: row.provinciaNombre,
      result: row,
    })),
  ]
}
