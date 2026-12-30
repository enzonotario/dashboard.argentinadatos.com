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
  filasEstadoResultados,
  formatCuenta,
  formatCuit,
  formatMonto,
  formatMontoCorto,
  formatRatio,
  historialEmpresa,
  informaOperativo,
  margen,
  motivoSinEbit,
  normalizeCuit,
  notaOperativa,
  advertenciaLabel,
  presentacionesDeTipo,
  puntosDeResultado,
  rankingBalances,
  resolverTipo,
  roeValido,
  rubroLegible,
  serieDeCierres,
  tiposDisponibles,
} from '../src/features/economia/lib/balances-empresas.ts'
import {
  balancesEmpresasSearchDefaults,
  balancesEmpresasSearchSchema,
  parseMapSearch,
  serializeMapSearch,
} from '../src/components/map-explorer/map-search.ts'
import { BalancePresentacionSchema } from '../src/types/balances-empresas.ts'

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
    ingresos: 50,
    ebit: 8,
    ebitda: 11,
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
  ingresos: null,
  ebit: null,
  ebitda: null,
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
assertEqual(formatRatio(-0.0004), '0,0 %', 'no negative zero')
assertEqual(formatRatio(-0.0006), '-0,1 %', 'small negative ratio')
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

// Operating figures: margins and missing values.
assertEqual(margen(6664008, 26117379)?.toFixed(4), '0.2552', 'margin')
assertEqual(margen(-5, 50), -0.1, 'negative margin')
assertEqual(margen(0, 50), 0, 'zero is a value')
assertEqual(margen(5, 0), null, 'no margin without revenue')
assertEqual(margen(5, -10), null, 'no margin over negative revenue')
assertEqual(margen(null, 50), null, 'no margin without a value')
assertEqual(margen(5, null), null, 'no margin when revenue is unknown')
assertEqual(notaOperativa(8, 50), 'Margen 16,0 % · acumulado', 'margin footer')
assertEqual(notaOperativa(8, 0), 'Acumulado del ejercicio', 'footer without margin')
assertEqual(notaOperativa(null, 50), 'No informado', 'missing figure footer')
const banco = balance({ formulario: 'bancos', ingresos: null, ebit: null, ebitda: null })
assert(!informaOperativo(banco), 'banks report no operating figures')
assert(informaOperativo(balance({ ebitda: null })), 'one missing figure keeps the others')
assert(informaOperativo({ ingresos: 0, ebit: null, ebitda: null }), 'zero revenue counts')
assert(motivoSinEbit('bancos').includes('no se aplican'), 'bank reason')
assert(motivoSinEbit('seguros').includes('aseguradoras'), 'insurer reason')
assert(motivoSinEbit('comerciales').includes('no informa'), 'not itemized reason')
assert(motivoSinEbit(null).includes('no informa'), 'unknown form reason')
const { ingresos: _i, ebit: _e, ebitda: _d, ...anterior } = balance()
const leida = BalancePresentacionSchema.parse(anterior)
assertEqual(
  [leida.ingresos, leida.ebit, leida.ebitda],
  [null, null, null],
  'an older response without the new fields is read as null',
)
assertEqual(BalancePresentacionSchema.parse(balance()).ebitda, 11, 'EBITDA is read')

// Income statement rows.
const monto = (codigo, rubro, valor, tipo = 'monto') => ({
  codigo,
  rubro,
  tipo,
  monto: valor,
  montoOriginal: String(valor),
})
const cuentasNiif = [
  monto('1122500', 'EFECTIVO', 9),
  monto('3000100', 'INGRESOS', 50),
  monto('3000200', 'COSTO', -30),
  monto('3009999', 'BRUTA', 20),
  monto('3011301', 'HONORARIOS', -2),
  monto('3011300', 'ADMINISTRACION', null),
  monto('3019999', 'OPERATIVO', 8),
  monto('3029999', 'ANTES DE IMPUESTOS', 6),
  monto('3049999', 'NETO', 4),
  monto('3061999', 'OTRO INTEGRAL', 1),
  monto('3099999', 'INTEGRAL', 5),
  monto('3240000', 'FLUJO DE EFECTIVO', 7),
  monto('3000900', 'INDICE', 1.5, 'indice'),
]
const estado = filasEstadoResultados({ cuentas: cuentasNiif, ingresos: 50, ebitda: 11 })
assertEqual(
  estado.map((f) => f.rubro),
  [
    'INGRESOS',
    'COSTO',
    'BRUTA',
    'HONORARIOS',
    'ADMINISTRACION',
    'OPERATIVO',
    'EBITDA',
    'ANTES DE IMPUESTOS',
    'NETO',
    'OTRO INTEGRAL',
    'INTEGRAL',
  ],
  'statement rows keep the filing order, with EBITDA after the operating result',
)
assertEqual(
  estado.filter((f) => f.destacada).map((f) => f.rubro),
  ['BRUTA', 'OPERATIVO', 'EBITDA', 'ANTES DE IMPUESTOS', 'NETO', 'INTEGRAL'],
  'emphasized rows',
)
assertEqual(
  estado.filter((f) => f.calculado).map((f) => [f.codigo, f.monto, f.porcentajeIngresos]),
  [[null, 11, 0.22]],
  'only EBITDA is computed',
)
assertEqual(estado[1].porcentajeIngresos, -0.6, 'costs keep their sign')
assertEqual(estado[4].porcentajeIngresos, null, 'unreadable amount has no share')
const estadoBanco = filasEstadoResultados({
  cuentas: cuentasNiif.filter((c) => c.codigo !== '3019999'),
  ingresos: null,
  ebitda: null,
})
assert(
  estadoBanco.length === 9 && estadoBanco.every((f) => f.porcentajeIngresos == null),
  'banks: accounts only, without shares or EBITDA',
)
assertEqual(
  filasEstadoResultados({ cuentas: [], ingresos: null, ebitda: null }),
  [],
  'filing without accounts',
)
assertEqual(
  rubroLegible('RESULTADO POR MEDICI\uFFFDN DE INSTRUMENTOS'),
  'RESULTADO POR MEDICIÓN DE INSTRUMENTOS',
  'lost accent',
)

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
const porEbitda = rankingBalances(
  [balance({ nombre: 'A', ebitda: 5 }), balance({ nombre: 'B', ebitda: -1 }), banco],
  { metrica: 'ebitda', grupo: 'todas' },
)
assertEqual(
  [porEbitda.items.map((i) => i.valor), porEbitda.excluidas.sinDato],
  [[5, -1], 1],
  'EBITDA ranking counts banks as missing',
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
assertEqual(
  conEspecial.cierres.map((p) => p.id),
  [130, 132],
  'the income statement selector offers special statements too',
)
assertEqual(
  historial.cierres.map((p) => p.id),
  [109, 108, 106, 105, 102, 101],
  'selector closings: any currency or unit, but not filings without accounts',
)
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
