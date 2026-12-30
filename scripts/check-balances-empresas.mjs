/**
 * Pure-function checks for the company balances page.
 * Run: node --experimental-strip-types --no-warnings scripts/check-balances-empresas.mjs
 */
import {
  cierreMasFrecuente,
  cierreMasReciente,
  cierresConHuecos,
  coincideEntidad,
  describirExcluidas,
  formatCuenta,
  formatCuit,
  formatMonto,
  formatMontoCorto,
  formatRatio,
  historialEmpresa,
  normalizeCuit,
  advertenciaLabel,
  presentacionesDeTipo,
  puntosDeResultado,
  rankingBalances,
  resolverTipo,
  roeValido,
  serieDeCierres,
  tiposDisponibles,
} from '../src/features/economia/lib/balances-empresas.ts'
import {
  balancesEmpresasSearchDefaults,
  balancesEmpresasSearchSchema,
  parseMapSearch,
  serializeMapSearch,
} from '../src/components/map-explorer/map-search.ts'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function assertEqual(actual, expected, message) {
  const left = JSON.stringify(actual)
  const right = JSON.stringify(expected)
  if (left !== right) throw new Error(`${message}: got ${left}, want ${right}`)
}

let nextId = 1
function balance(overrides = {}) {
  return {
    id: nextId++,
    cuit: '30000000001',
    nombre: 'Empresa S.A.',
    tipo: 'consolidado',
    fechaCierre: '2026-09-30',
    periodicidad: 'trimestral',
    fechaPublicacion: '2026-11-10T10:00:00-03:00',
    formulario: 'niif',
    norma: 'NIIF',
    moneda: 'ARS',
    unidadOriginal: '$',
    vigente: true,
    advertencias: [],
    activo: 100,
    pasivo: 60,
    patrimonioNeto: 40,
    resultado: 4,
    resultadoIntegral: 4,
    roe: 0.1,
    roa: 0.04,
    enlace: 'https://aif2.cnv.gov.ar/x',
    ...overrides,
  }
}

const sinCuentas = {
  advertencias: ['sin_cuentas'],
  activo: null,
  pasivo: null,
  patrimonioNeto: null,
  resultado: null,
  resultadoIntegral: null,
  roe: null,
  roa: null,
}

// Amounts: Spanish long scale.
assertEqual(formatMonto(26475398786000, 'ARS'), '$ 26,5 billones', 'billones')
assertEqual(formatMonto(455088057000, 'ARS'), '$ 455,1 mil millones', 'mil millones')
assertEqual(formatMonto(-41134104000, 'ARS'), '-$ 41,1 mil millones', 'negative')
assertEqual(formatMonto(1e12, 'ARS'), '$ 1 billón', 'singular billón')
assertEqual(formatMonto(1e9, 'USD'), 'US$ 1 mil millones', 'one thousand million')
assertEqual(formatMonto(999.96e9, 'ARS'), '$ 1 billón', 'rounds up to the next scale')
assertEqual(formatMonto(3200000, 'EUR'), 'EUR 3,2 millones', 'other currency code')
assertEqual(formatMonto(1500, 'ARS'), '$ 1.500', 'small amounts in full')
assertEqual(formatMonto(0, 'ARS'), '$ 0', 'zero')
assertEqual(formatMonto(null, 'ARS'), '—', 'missing amount')
assertEqual(formatMontoCorto(26475398786000, 'ARS'), '$ 26,48 B', 'short amount')
assertEqual(formatRatio(0.0676), '6,8 %', 'ratio')
assertEqual(formatRatio(null), '—', 'missing ratio')

// Accounts keep the filed value.
const cuenta = {
  codigo: '1',
  rubro: 'X',
  tipo: 'monto',
  monto: -1234.5,
  montoOriginal: '',
}
assertEqual(formatCuenta(cuenta, 'ARS'), '-$ 1.234,5', 'amount account')
assertEqual(
  formatCuenta({ ...cuenta, tipo: 'indice' }, 'ARS'),
  '-1.234,5',
  'ratio account',
)
assertEqual(
  formatCuenta({ ...cuenta, monto: null, montoOriginal: '12,,3' }, 'ARS'),
  '12,,3',
  'unreadable account shows the source text',
)

// Negative equity: no ROE.
assertEqual(roeValido(balance({ patrimonioNeto: -5, roe: 0.8 })), null, 'negative equity')
assertEqual(roeValido(balance({ patrimonioNeto: 0, roe: 0.8 })), null, 'zero equity')
assertEqual(roeValido(balance()), 0.1, 'positive equity')

// Ranking: currencies, old closings, warnings, missing values.
const ultimos = [
  balance({ nombre: 'Grande', activo: 900 }),
  balance({ nombre: 'Banco', activo: 500, formulario: 'bancos' }),
  balance({ nombre: 'Límite', activo: 300, fechaCierre: '2025-10-31' }),
  balance({ nombre: 'Octubre', activo: 50, fechaCierre: '2026-10-31' }),
  balance({ nombre: 'Vieja', activo: 99999, fechaCierre: '2019-12-31' }),
  balance({ nombre: 'Apenas vieja', activo: 99999, fechaCierre: '2025-10-30' }),
  balance({ nombre: 'Dólares', activo: 99999, moneda: 'USD' }),
  balance({ nombre: 'Unidad', activo: 99999, advertencias: ['unidad_sospechosa'] }),
  balance({ nombre: 'Moneda', activo: 99999, advertencias: ['moneda_sospechosa'] }),
  balance({ nombre: 'No cuadra', activo: 10, advertencias: ['no_cuadra'] }),
  balance({ nombre: 'Quebrada', activo: 200, patrimonioNeto: -10, roe: 5 }),
  balance({
    nombre: 'Futuro',
    activo: 99999,
    fechaCierre: '2031-12-31',
    advertencias: ['cierre_posterior_a_publicacion'],
  }),
]
assertEqual(
  cierreMasReciente(ultimos),
  '2026-10-31',
  'newest closing skips flagged dates',
)
assertEqual(
  cierreMasFrecuente(ultimos),
  { fecha: '2026-09-30', cantidad: 7 },
  'most common closing',
)
const porActivo = rankingBalances(ultimos, { metrica: 'activo', grupo: 'todas' })
assertEqual(
  porActivo.items.map((i) => i.row.nombre),
  ['Grande', 'Banco', 'Límite', 'Quebrada', 'Octubre', 'No cuadra'],
  'ranking order and exclusions',
)
assertEqual(porActivo.cierreDesde, '2025-10-31', 'twelve-month window')
assertEqual(
  porActivo.excluidas,
  { cierreAntiguo: 2, otraMoneda: 1, dudosas: 3, sinDato: 0 },
  'exclusion counts',
)
assertEqual(
  porActivo.comparables + Object.values(porActivo.excluidas).reduce((a, b) => a + b, 0),
  ultimos.length,
  'every company is ranked or counted as excluded',
)
assertEqual(
  describirExcluidas(porActivo.excluidas),
  'Quedaron afuera 6 empresas: 2 con cierre anterior, 1 en otra moneda, 3 con datos dudosos.',
  'exclusion text',
)
const porRoe = rankingBalances(ultimos, { metrica: 'roe', grupo: 'todas', limite: 2 })
assert(
  !porRoe.items.some((i) => i.row.nombre === 'Quebrada'),
  'negative equity has no ROE',
)
assertEqual(porRoe.items.length, 2, 'limit')
assertEqual(porRoe.excluidas.sinDato, 1, 'negative equity counted as missing')
assertEqual(
  rankingBalances(ultimos, { metrica: 'activo', grupo: 'bancos' }).items.map(
    (i) => i.row.nombre,
  ),
  ['Banco'],
  'group filter',
)
assert(
  !rankingBalances(ultimos, { metrica: 'activo', grupo: 'resto' }).items.some(
    (i) => i.row.nombre === 'Banco',
  ),
  'rest excludes banks',
)
assertEqual(
  rankingBalances([], { metrica: 'activo', grupo: 'todas' }).items,
  [],
  'empty ranking',
)

// History: duplicates, superseded filings, currencies, units, filings without accounts.
const presentaciones = [
  balance({ id: 101, fechaCierre: '2026-09-30', moneda: 'USD', activo: 7 }),
  balance({ id: 102, fechaCierre: '2026-06-30', activo: 60 }),
  balance({
    id: 103,
    fechaCierre: '2026-06-30',
    activo: 66,
    fechaPublicacion: '2026-08-20T10:00:00-03:00',
  }),
  balance({
    id: 104,
    fechaCierre: '2026-06-30',
    activo: 69,
    vigente: false,
    fechaPublicacion: '2026-12-01T10:00:00-03:00',
  }),
  balance({ id: 105, fechaCierre: '2025-12-31', periodicidad: 'anual', activo: 55 }),
  balance({
    id: 106,
    fechaCierre: '2025-09-30',
    activo: 0.05,
    advertencias: ['unidad_sospechosa'],
  }),
  balance({ id: 107, fechaCierre: '2025-06-30', ...sinCuentas }),
  balance({ id: 108, fechaCierre: '2025-03-31', periodicidad: 'especial', activo: 44 }),
  balance({ id: 109, fechaCierre: '2024-12-31', periodicidad: 'anual', activo: 40 }),
  balance({ id: 110, tipo: 'individual', activo: 1 }),
  balance({ id: 111, fechaCierre: null, advertencias: ['sin_fecha_cierre'] }),
]
assertEqual(
  tiposDisponibles([...presentaciones].reverse()),
  ['consolidado', 'individual'],
  'types with the same newest closing, consolidated first',
)
assertEqual(
  tiposDisponibles([
    balance({ id: 120, fechaCierre: '2024-03-31' }),
    balance({ id: 121, tipo: 'individual', fechaCierre: '2026-09-30' }),
  ]),
  ['individual', 'consolidado'],
  'a newer individual closing goes first',
)
assertEqual(
  resolverTipo(['consolidado', 'individual'], undefined),
  'consolidado',
  'default',
)
assertEqual(resolverTipo(['individual'], 'consolidado'), 'individual', 'unavailable type')
assertEqual(resolverTipo([], 'consolidado'), null, 'no filings')

const historial = historialEmpresa(presentaciones, 'consolidado')
// 2026-06-30 was published first as 103 (August) and again as 102 (November).
assertEqual(
  historial.puntos.map((p) => p.id),
  [109, 108, 105, 102],
  'one current filing per closing, one currency, oldest first',
)
assertEqual(historial.moneda, 'ARS', 'most frequent currency')
assertEqual(historial.monedas, ['ARS', 'USD'], 'available currencies')
assertEqual(historial.omitidos, { otraMoneda: 1, unidad: 1 }, 'omitted closings')
assertEqual(historial.ultimo.id, 101, 'latest closing keeps its own currency')
assertEqual(
  historialEmpresa(presentaciones, 'consolidado', 'USD').puntos.map((p) => p.id),
  [101],
  'currency on request',
)
assertEqual(
  historialEmpresa(presentaciones, 'consolidado', 'XXX').moneda,
  'ARS',
  'unknown currency falls back',
)
assertEqual(
  historialEmpresa([balance(sinCuentas)], 'consolidado').ultimo,
  null,
  'company with documents only',
)
const conEspecial = historialEmpresa(
  [
    balance({
      id: 131,
      fechaCierre: '2026-06-30',
      periodicidad: 'especial',
      fechaPublicacion: '2026-09-24T10:00:00-03:00',
    }),
    balance({
      id: 130,
      fechaCierre: '2026-06-30',
      periodicidad: 'trimestral',
      fechaPublicacion: '2026-08-27T10:00:00-03:00',
    }),
    balance({ id: 132, fechaCierre: '2026-08-31', periodicidad: 'especial' }),
  ],
  'consolidado',
)
assertEqual(
  conEspecial.puntos.map((p) => p.id),
  [130, 132],
  'a special statement does not hide the regular one of the same closing',
)
assertEqual(conEspecial.ultimo.id, 130, 'the latest closing is a regular one')
const filas = presentacionesDeTipo(presentaciones, 'consolidado')
assert(
  filas.some((p) => p.id === 107),
  'the filings table keeps filings without accounts',
)
assert(!filas.some((p) => p.id === 104), 'superseded filings are not listed')

// Result: annual closings by default; partial closings only when accumulated.
assertEqual(
  puntosDeResultado(historial.puntos, 'anual').map((p) => p.id),
  [109, 105],
  'annual result',
)
assertEqual(
  puntosDeResultado(historial.puntos, 'acumulado').map((p) => p.id),
  [109, 105, 102],
  'accumulated result leaves special statements out',
)

// Gaps.
assertEqual(
  cierresConHuecos(['2025-03-31', '2025-06-30', '2025-09-30', '2026-03-31']),
  ['2025-03-31', '2025-06-30', '2025-09-30', '2025-12-31', '2026-03-31'],
  'missing quarter',
)
assertEqual(cierresConHuecos(['2025-12-31']), ['2025-12-31'], 'single closing')
assertEqual(cierresConHuecos([]), [], 'no closings')
assert(
  Number.isNaN(
    serieDeCierres(
      ['2022-12-31', '2023-12-31', '2024-12-31', '2026-12-31'].map((fechaCierre) =>
        balance({ fechaCierre }),
      ),
      (p) => p.activo,
    )[3].value,
  ),
  'a missing year is blank, not zero',
)

// Search.
const telefonica = { cuit: '30639453738', nombre: 'Telefónica Argentina S.A.' }
for (const query of [
  '',
  'telefonica',
  'TELEFÓNICA arg',
  'argentina telef',
  'telefonica sa',
  '30639453738',
  '30-63945373-8',
  '6394',
]) {
  assert(coincideEntidad(telefonica, query), `search should match "${query}"`)
}
for (const query of ['ypf', 'telefonica ypf', '999']) {
  assert(!coincideEntidad(telefonica, query), `search should not match "${query}"`)
}
assertEqual(normalizeCuit('30-54668997-9'), '30546689979', 'CUIT with dashes')
assertEqual(normalizeCuit('../ultimos'), null, 'not a CUIT')
assertEqual(normalizeCuit('123'), null, 'short CUIT')
assertEqual(formatCuit('30546689979'), '30-54668997-9', 'CUIT format')

// Warnings.
assert(advertenciaLabel('no_cuadra').includes('pasivo'), 'known warning')
assertEqual(
  advertenciaLabel('codigo_nuevo'),
  'codigo nuevo',
  'unknown warning is readable',
)

// URL state.
const parsed = parseMapSearch(
  balancesEmpresasSearchSchema,
  { cuit: 30500010084, tipo: 'individual', panel: 'balances-ranking' },
  balancesEmpresasSearchDefaults,
)
assertEqual(parsed.cuit, '30500010084', 'cuit from the URL')
assertEqual(
  serializeMapSearch(parsed, balancesEmpresasSearchDefaults),
  { cuit: '30500010084', tipo: 'individual' },
  'URL round trip',
)

console.log('check-balances-empresas: ok')
