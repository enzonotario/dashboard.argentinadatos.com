import type {
  Agrupacion,
  ResultadoElectoral,
  ResultadosElectorales,
} from '@/types/elecciones'

type ColorParty = Pick<Agrupacion, 'nombre' | 'color'>

export type PartyColorFn = (party: ColorParty) => string

/**
 * Most recent color published by the API for each party name, taken from the
 * 2011-2023 results of /v1/elecciones/{id}/resultados/{cargo}. Used only when
 * the current results carry no color for that name. Keys come from `partyColorKey`.
 */
const HISTORICAL_COLORS: Record<string, string> = {
  'ACCION CHAQUENA': '#f42362',
  'ACCION CIUDADANA': '#54d07d',
  'AHORA PATRIA': '#f984ef',
  'ARRIBA NEUQUEN': '#a16717',
  'AUTODETERMINACION Y LIBERTAD': '#4d2e6e',
  AUTONOMISTA: '#7e7668',
  'CAMBIA JUJUY': '#bd3b8b',
  'CAMBIA MENDOZA': '#901a7b',
  'CAMBIA SANTA CRUZ': '#9f0630',
  'CHACO CAMBIA JUNTOS POR EL CAMBIO': '#fcd200',
  'CIUDADANOS A GOBERNAR': '#f2dddc',
  'COALICION CIVICA AFIRMACION PARA UNA REPUBLICA IGUALITARIA ARI': '#00678d',
  'COALICION CIVICA ARI': '#c15533',
  'COMPROMISO FEDERAL': '#203e9b',
  'CONSERVADOR POPULAR': '#000677',
  CREO: '#07ad0b',
  'DE LOS TRABAJADORES SOCIALISTAS': '#e46d0a',
  'DEL CAMPO POPULAR': '#7d33b2',
  'DEL OBRERO': '#df3f3b',
  'DEL TRABAJO Y DEL PUEBLO': '#ffccff',
  DEMOCRATA: '#97b7c3',
  'ECO VAMOS CORRIENTES': '#66ab3c',
  'EL MOVIMIENTO': '#f3f733',
  'ENCUENTRO POR CORRIENTES': '#00cd00',
  FE: '#064eaa',
  FEDERAL: '#c33330',
  'FRENTE CIVICO POR SANTIAGO': '#0175b8',
  'FRENTE DE IZQUIERDA Y DE TRABAJADORES UNIDAD': '#f95461',
  'FRENTE DE LA VICTORIA': '#c7ff15',
  'FRENTE DE TODOS': '#00a9e8',
  'FRENTE DE TODOS TODOS SAN JUAN': '#00a9e8',
  'FRENTE INTEGRADOR': '#97152d',
  'FRENTE JUNTOS POR EL CAMBIO': '#fcd200',
  'FRENTE JUSTICIALISTA': '#9d7fa5',
  'FRENTE JUSTICIALISTA PARA LA VICTORIA': '#dcfb45',
  'FRENTE PAMPEANO CIVICO Y SOCIAL FREPAM': '#cc1e28',
  'FRENTE PARA LA VICTORIA RIOJANA': '#4db0e9',
  'FRENTE PARA LA VICTORIA SANTACRUCENA': '#4db0e9',
  'FRENTE PRIMERO JUJUY': '#a5306d',
  'FRENTE PROGRESISTA': '#ec1c24',
  'FRENTE PROGRESISTA CIVICO Y SOCIAL': '#80331c',
  'FRENTE PROGRESISTA POPULAR': '#5426b3',
  'FRENTE RENOVADOR': '#bec187',
  'FRENTE RENOVADOR AUTENTICO': '#0e3c60',
  'FRENTE RENOVADOR DE LA CONCORDIA': '#1e4a83',
  'FRENTE UNION PRO': '#fcd200',
  'FUERZA REPUBLICANA': '#015aaa',
  GEN: '#ffff00',
  HUMANISTA: '#7ecad6',
  'INDEPENDIENTE DEL CHUBUT': '#288cb3',
  'INSTRUMENTO ELECTORAL POR LA UNIDAD POPULAR': '#ccc0da',
  'IZQUIERDA POR UNA OPCION SOCIALISTA': '#00b0f0',
  JUNTOS: '#fcd200',
  'JUNTOS POR EL CAMBIO': '#fedd00',
  'JUNTOS POR EL CAMBIO CHUBUT': '#fcd200',
  'JUNTOS POR EL CAMBIO TIERRA DEL FUEGO': '#fcd200',
  'JUNTOS POR ENTRE RIOS': '#fcd200',
  'JUNTOS SOMOS RIO NEGRO': '#45a53e',
  'LA LIBERTAD AVANZA': '#753bbd',
  'MOVIMIENTO AL SOCIALISMO': '#dc0c1a',
  'MOVIMIENTO AVANZADA SOCIALISTA': '#bd030e',
  'MOVIMIENTO DE ACCION VECINAL': '#21b31a',
  'MOVIMIENTO DE PARTICIPACION CIUDADANA': '#e19c02',
  'MOVIMIENTO INDEPENDIENTE RENOVADOR': '#a20e1d',
  'MOVIMIENTO LIBRES DEL SUR': '#395a94',
  'MOVIMIENTO POLITICO SOCIAL Y CULTURAL PROYECTO SUR': '#8a4e3b',
  'MOVIMIENTO POPULAR FUEGUINO': '#f48534',
  'MOVIMIENTO POPULAR NEUQUINO': '#cc99ee',
  'MOVIMIENTO SOCIALISTA DE LOS TRABAJADORES': '#f79646',
  'NACIONALISTA CONSTITUCIONAL UNIR': '#23f681',
  'NUEVA DIRIGENCIA': '#aa6d14',
  'NUEVA IZQUIERDA': '#ab2828',
  'NUEVO OCTUBRE': '#993366',
  OBRERO: '#ab2828',
  'PARTIDO AUTONOMISTA': '#f6243a',
  'PARTIDO DIGNIDAD POPULAR': '#90b2dc',
  'PARTIDO HUMANISTA': '#ff5900',
  'PARTIDO SOCIAL PATAGONICO': '#d32016',
  'PARTIDO SOCIALISTA': '#ab2828',
  'POLITICA ABIERTA PARA LA INTEGRIDAD SOCIAL': '#73e036',
  'POLITICA OBRERA': '#ab2828',
  POPULAR: '#fe1abb',
  'POR SANTA CRUZ': '#f1ddd8',
  'PRINCIPIOS Y CONVICCION': '#2eb8d5',
  'PRO PROPUESTA REPUBLICANA': '#fcd200',
  'PROYECTO SUR': '#389b00',
  'RENACER POLITICO Y SOCIAL': '#9b7727',
  'RENOVADOR FEDERAL': '#2e0960',
  'REPUBLICANOS UNIDOS': '#631e77',
  'SALTA SOMOS TODOS': '#ccff66',
  'SOCIALISTA AUTENTICO': '#42a988',
  'TODOS POR BUENOS AIRES': '#538ed5',
  'UNIDOS POR SAN LUIS': '#5fade3',
  'UNION CELESTE Y BLANCO': '#ff5050',
  'UNION CIVICA RADICAL': '#da0018',
  'UNION DEL CENTRO DEMOCRATICO': '#167a32',
  'UNION PARA EL DESARROLLO SOCIAL': '#e10019',
  'UNION PARA EL DESARROLLO SOCIAL UDESO': '#e10019',
  'UNION PARA VIVIR MEJOR': '#1a1a1a',
  'UNION POPULAR': '#c00000',
  'UNION POPULAR FEDERAL': '#ef4073',
  'UNION POR CORDOBA': '#2cc003',
  'UNION POR LA PATRIA': '#009cde',
  'UNION Y LIBERTAD': '#ff9066',
  'UNITE POR LA LIBERTAD Y LA DIGNIDAD': '#68bade',
}

/** Fallback colors for parties without a published or historical color. */
const FALLBACK_PALETTE = [
  '#1e6fd9',
  '#f07c00',
  '#1f9d55',
  '#d7263d',
  '#00a6a6',
  '#e8b800',
  '#8d5524',
  '#e0529c',
  '#457b9d',
  '#e76f51',
  '#b0306a',
  '#6d597a',
  '#00b4d8',
  '#9d0208',
  '#00c49a',
  '#c97b63',
  '#588157',
  '#f4a261',
  '#3d5a80',
  '#a4161a',
  '#4caf50',
  '#ff4f79',
  '#00897b',
  '#9c6644',
  '#b5a300',
  '#3a86ff',
  '#ef476f',
  '#118ab2',
  '#7b2cbf',
  '#d4a373',
]

/** Minimum OKLab distance between two parties shown in the same map. */
export const MIN_COLOR_DISTANCE = 0.1

/** Looser distance used for minor parties that only appear in tables. */
const MINOR_COLOR_DISTANCE = 0.06

/** Parties ranked this high in a province get the full map separation. */
const PROMINENT_RANK = 8

/** Comparison key for colors only: ignores case, accents, punctuation and "ALIANZA ". */
export function partyColorKey(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
  return normalized.replace(/^ALIANZA (?=.)/, '')
}

function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function normalizeHex(color: string | null | undefined): string | null {
  if (!color) return null
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(color.trim())
  if (!match) return null
  const hex = match[1]!.toLowerCase()
  return `#${hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex}`
}

type Lab = [number, number, number]
const labCache = new Map<string, Lab>()

function toOklab(hex: string): Lab {
  const cached = labCache.get(hex)
  if (cached) return cached
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const r = channel(1)
  const g = channel(3)
  const b = channel(5)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const lab: Lab = [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
  labCache.set(hex, lab)
  return lab
}

/** Perceptual distance between two hex colors in OKLab. */
export function colorDistance(a: string, b: string): number {
  const [l1, a1, b1] = toOklab(a)
  const [l2, a2, b2] = toOklab(b)
  const distance = Math.hypot(l1 - l2, a1 - a2, b1 - b2)
  // Two saturated colors of the same hue read as the same party even when
  // their lightness differs, so that case is penalized.
  const c1 = Math.hypot(a1, b1)
  const c2 = Math.hypot(a2, b2)
  if (c1 > 0.05 && c2 > 0.05) {
    const cosine = (a1 * a2 + b1 * b2) / (c1 * c2)
    if (cosine > 0.9 && Math.abs(l1 - l2) < 0.22) return distance * 0.6
  }
  return distance
}

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Extra candidates used when the fixed palette has no free slot. */
const EXTENDED_PALETTE = [0.35, 0.45, 0.55, 0.65, 0.75].flatMap((l) =>
  [0.5, 0.85].flatMap((sat) =>
    Array.from({ length: 36 }, (_, i) => hslToHex(i * 10, sat, l)),
  ),
)

function minDistance(color: string, others: readonly string[]): number {
  let min = Infinity
  for (const other of others) {
    const d = colorDistance(color, other)
    if (d < min) min = d
  }
  return min
}

function pickColor(
  key: string,
  preferred: string | null,
  others: readonly string[],
  threshold: number,
  reserved: readonly string[] = [],
): string {
  if (preferred && minDistance(preferred, others) >= threshold) return preferred
  const start = hashString(key)
  const ordered = FALLBACK_PALETTE.map(
    (_, step) => FALLBACK_PALETTE[(start + step) % FALLBACK_PALETTE.length]!,
  )
  // First free palette color that also leaves known colors of other parties free.
  for (const candidate of ordered) {
    if (
      minDistance(candidate, others) >= threshold &&
      minDistance(candidate, reserved) >= threshold
    ) {
      return candidate
    }
  }
  const candidates = [...ordered, ...EXTENDED_PALETTE]
  let best = preferred ?? ordered[0]!
  let bestScore = -Infinity
  for (const candidate of candidates) {
    const distance = minDistance(candidate, others)
    const spare = minDistance(candidate, reserved)
    // Valid candidates rank above invalid ones; among valid ones prefer the
    // one that keeps reserved colors free and is most separated.
    const score =
      distance >= threshold
        ? 10 + (spare >= threshold ? 5 : 0) + Math.min(distance, 1)
        : distance
    if (score > bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return best
}

function byVotes(result: ResultadoElectoral): Agrupacion[] {
  return [...result.agrupaciones].sort((a, b) => b.votos - a.votos)
}

interface Entry {
  key: string
  own: Map<string, number>
  rank: number
  votos: number
  groups: Set<number>
}

/**
 * Name variants of national coalitions, used when a key has no exact
 * historical color. Local parties fall back to the palette.
 */
const FAMILY_COLORS: ReadonlyArray<readonly [RegExp, string]> = [
  [/(^| )(JUNTOS POR EL CAMBIO|JXC)( |$)/, '#fedd00'],
  [/(^| )(UNION POR LA PATRIA|FRENTE DE TODOS|FUERZA PATRIA)( |$)/, '#009cde'],
  [/(^| )(LA LIBERTAD AVANZA|LLA)( |$)/, '#753bbd'],
  [/(^| )(FRENTE DE IZQUIERDA|FIT|FITU)( |$)/, '#f95461'],
  [/(^| )(PROPUESTA REPUBLICANA|PRO(?! VIDA))( |$)/, '#fcd200'],
  [/(^| )(UNION CIVICA RADICAL|UCR)( |$)/, '#da0018'],
  [/^(PARTIDO )?JUSTICIALISTA( |$)/, '#009cde'],
  [/^(PARTIDO )?OBRERO$|^PO$/, '#ab2828'],
  [/^MAS$/, '#dc0c1a'],
  [/^LIBRES DEL SUR$/, '#395a94'],
  [/^PARTIDO DEMOCRATA$/, '#97b7c3'],
]

const MAIN_FAMILIES = 4

/** Secondary aliases yield their color to the main coalition when both run. */
function isSecondaryAlias(key: string): boolean {
  if (HISTORICAL_COLORS[key]) return false
  const index = FAMILY_COLORS.findIndex(([pattern]) => pattern.test(key))
  return index >= MAIN_FAMILIES
}

function historicalColor(key: string): string | null {
  const exact = HISTORICAL_COLORS[key] ?? HISTORICAL_COLORS[key.replace(/^FRENTE /, '')]
  if (exact) return exact
  return FAMILY_COLORS.find(([pattern]) => pattern.test(key))?.[1] ?? null
}

function preferredColor(entry: Entry) {
  let own: string | null = null
  let weight = -1
  for (const [color, votes] of entry.own) {
    if (votes > weight) {
      own = color
      weight = votes
    }
  }
  return own ?? historicalColor(entry.key)
}

function assignColors(
  groups: ReadonlyArray<readonly ColorParty[]>,
  leaders: ReadonlySet<string>,
  weights?: ReadonlyArray<readonly Agrupacion[]>,
): PartyColorFn {
  const entries = new Map<string, Entry>()
  const leaderCounts = new Map<string, number>()
  groups.forEach((group, g) => {
    group.forEach((party, rank) => {
      const key = partyColorKey(party.nombre)
      let entry = entries.get(key)
      if (!entry) {
        entry = { key, own: new Map(), rank, votos: 0, groups: new Set() }
        entries.set(key, entry)
      }
      const votes = weights?.[g]?.[rank]?.votos ?? 1
      const color = normalizeHex(party.color)
      if (color) entry.own.set(color, (entry.own.get(color) ?? 0) + votes)
      entry.rank = Math.min(entry.rank, rank)
      entry.votos += votes
      entry.groups.add(g)
      if (rank === 0 && leaders.has(key)) {
        leaderCounts.set(key, (leaderCounts.get(key) ?? 0) + 1)
      }
    })
  })

  const all = [...entries.values()].map((entry) => ({
    entry,
    preferred: preferredColor(entry),
  }))
  const compare = (a: (typeof all)[number], b: (typeof all)[number]) =>
    Number(b.preferred != null) - Number(a.preferred != null) ||
    Number(isSecondaryAlias(a.entry.key)) - Number(isSecondaryAlias(b.entry.key)) ||
    (leaderCounts.get(b.entry.key) ?? 0) - (leaderCounts.get(a.entry.key) ?? 0) ||
    b.entry.votos - a.entry.votos ||
    a.entry.key.localeCompare(b.entry.key)

  const assigned = new Map<string, string>()
  const groupKeys = groups.map((group) => group.map((p) => partyColorKey(p.nombre)))
  const known = new Map(
    all.flatMap((e) => (e.preferred ? [[e.entry.key, e.preferred]] : [])),
  )
  const reservedFor = (entry: Entry) => {
    const colors = new Set<string>()
    for (const g of entry.groups) {
      for (const key of groupKeys[g]!.slice(0, PROMINENT_RANK)) {
        const color = known.get(key)
        if (color && key !== entry.key && !assigned.has(key)) colors.add(color)
      }
    }
    return [...colors]
  }
  const leaderColors: string[] = []
  for (const { entry, preferred } of all
    .filter((e) => leaders.has(e.entry.key))
    .sort(compare)) {
    const color = pickColor(
      entry.key,
      preferred,
      leaderColors,
      MIN_COLOR_DISTANCE,
      reservedFor(entry),
    )
    assigned.set(entry.key, color)
    leaderColors.push(color)
  }

  const rest = all
    .filter((e) => !leaders.has(e.entry.key))
    .sort(
      (a, b) =>
        Number(a.entry.rank >= PROMINENT_RANK) - Number(b.entry.rank >= PROMINENT_RANK) ||
        Number(b.preferred != null) - Number(a.preferred != null) ||
        Number(isSecondaryAlias(a.entry.key)) - Number(isSecondaryAlias(b.entry.key)) ||
        b.entry.groups.size - a.entry.groups.size ||
        a.entry.rank - b.entry.rank ||
        b.entry.votos - a.entry.votos ||
        a.entry.key.localeCompare(b.entry.key),
    )
  for (const { entry, preferred } of rest) {
    const prominent = entry.rank < PROMINENT_RANK
    const others = new Set<string>()
    for (const g of entry.groups) {
      const keys = groupKeys[g]!
      if (prominent && keys.indexOf(entry.key) >= PROMINENT_RANK) continue
      const limit = prominent ? Math.min(keys.length, PROMINENT_RANK) : keys.length
      for (let i = 0; i < limit; i++) {
        const color = assigned.get(keys[i]!)
        if (color) others.add(color)
      }
    }
    assigned.set(
      entry.key,
      pickColor(
        entry.key,
        preferred,
        [...others],
        prominent ? MIN_COLOR_DISTANCE : MINOR_COLOR_DISTANCE,
        prominent ? reservedFor(entry) : [],
      ),
    )
  }

  return (party) => {
    const key = partyColorKey(party.nombre)
    return (
      assigned.get(key) ??
      normalizeHex(party.color) ??
      historicalColor(key) ??
      FALLBACK_PALETTE[hashString(key) % FALLBACK_PALETTE.length]!
    )
  }
}

/**
 * One color per party for a whole results payload. Province leaders are kept
 * apart from each other, and the main parties of each province are kept apart
 * from one another, so department maps stay distinct.
 */
export function resultsPartyColors(
  data: Pick<ResultadosElectorales, 'nacional' | 'resultados'>,
): PartyColorFn {
  const provinces = data.resultados.map(byVotes)
  const leaders = new Set(
    provinces.flatMap((parties) =>
      parties[0] ? [partyColorKey(parties[0].nombre)] : [],
    ),
  )
  const groups = data.nacional ? [...provinces, byVotes(data.nacional)] : provinces
  return assignColors(groups, leaders, groups)
}

/** Colors for a single list of parties shown together. */
export function partyColors(parties: readonly ColorParty[]): PartyColorFn {
  const leaders = new Set(
    parties.slice(0, PROMINENT_RANK).map((p) => partyColorKey(p.nombre)),
  )
  return assignColors([parties], leaders)
}
