/**
 * Values, order and wording of the page text built from a card, with fixtures.
 * Runs the real TypeScript through Vite; any request fails the check.
 * Run: node scripts/check-snapshot.mjs
 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

process.env.TZ = 'America/Argentina/Buenos_Aires'
const requests = []
globalThis.fetch = async (input) => {
  requests.push(String(input))
  throw new Error('no network in this check')
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  logLevel: 'error',
})
const load = (file) => server.ssrLoadModule(`/src/features/og/${file}.ts`)
const { buildSnapshot } = await load('snapshot')
const pages = await load('resolve-pages')
const { cedearsCard } = await load('resolve-card')
const { datasetRanking } = await load('dataset-cards')
const { clearOgFetchCache, memoFetch, setOgFetchTracker } = await load('cache')

const snapshotOf = (card) => buildSnapshot(card, { title: 'Página', accent: '#123456' })
const column = (table, index) => table.rows.map((row) => row[index])

/* ------------------------------------------------------------ buildSnapshot */

const series = snapshotOf({
  kind: 'series',
  kpi: { label: 'Reservas', valueText: '52,8 mil M', changeText: '-0,4%' },
  points: [
    { date: '2026-12-23', value: 52978.25 },
    { date: '2026-12-28', value: -0.0386 },
  ],
  stroke: '#000',
  periodLabel: '',
  minText: '',
  maxText: '',
  pointUnit: 'millones de USD',
  pointStatus: (date) => (date === '2026-12-28' ? 'provisorio' : null),
  extraKpis: [{ label: 'Otra', valueText: '5', unit: 'ARS', caption: 'nota' }],
})
assert.deepEqual(series.kpis, [
  {
    label: 'Reservas',
    value: '-0,0386 millones de USD',
    change: '-0,4% respecto del dato anterior',
    caption: undefined,
  },
  { label: 'Otra', value: '5 ARS', change: undefined, caption: 'nota' },
])
assert.deepEqual(series.tables[0].columns, ['Fecha', 'Reservas (millones de USD)'])
assert.deepEqual(series.tables[0].rows, [
  ['28/12/2026 (provisorio)', '-0,0386'],
  ['23/12/2026', '52.978,25'],
])
assert.equal(series.dataDate, '28/12/2026 (provisorio)')

const line = (label, points) => ({ label, valueText: '', points, stroke: '#000' })
const gaps = snapshotOf({
  kind: 'multiSeries',
  periodLabel: '',
  series: [
    line('A', [
      { date: '2026-01-05', value: 1 },
      { date: '2026-01-06', value: 2 },
    ]),
    line('B', [
      { date: '2026-01-04', value: 7 },
      { date: '2026-01-05', value: 8 },
    ]),
  ],
})
assert.deepEqual(
  gaps.tables[0].rows.map((row) => row.slice(1)),
  [
    ['2', '—'],
    ['1', '8'],
    ['—', '7'],
  ],
  'a missing value is a dash, not a zero',
)

const hostile = `A$& "B" $' <c>`
const ranking = snapshotOf({
  kind: 'ranking',
  items: [
    { label: 'corto', name: hostile, value: 1_500_000, note: '1,5 M' },
    { label: 'x', value: -3.456, note: '-3%' },
  ],
  caption: 'Orden',
  valueUnit: 'ARS',
  total: 9,
})
const { svg } = ranking.figures[0]
assert.equal(svg.match(/<svg /g).length, 1, '`$` in a name is not a pattern')
assert.ok(
  svg.includes(`aria-label="Orden: A$&amp; &quot;B&quot; $' &lt;c&gt; 1,5 M;`),
  svg,
)
assert.deepEqual(ranking.tables[0], {
  caption: 'Orden: primeros 2 de 9',
  columns: ['Nombre', 'Valor (ARS)'],
  rows: [
    [hostile, '1.500.000'],
    ['x', '-3,46'],
  ],
})

const map = snapshotOf({
  kind: 'map',
  regions: [
    { id: '06', value: 40 },
    { id: '02', value: 1 },
    { id: '14', value: null },
  ],
  items: [],
  palette: 'blues',
  valueUnit: '%',
  regionValue: (value) => 100 - value,
})
assert.deepEqual(column(map.tables[0], 1), ['99', '60'], 'real values, sorted, no nulls')

assert.equal(snapshotOf({ kind: 'text' }), null)

/* ---------------------------------------------------------------- datasets */

const dataset = (id, extra = {}) => ({
  id,
  name: 'Conjunto',
  unit: '%',
  frequency: 'Diaria',
  ...extra,
})
const bonds = Array.from({ length: 40 }, (_, index) => ({
  fecha: '2026-12-30',
  ticker: `T${index}`,
  tirPorcentaje: index < 35 ? index - 5 : null,
}))
const bondTable = datasetRanking(dataset('bonos-cer'), bonds).table
assert.equal(
  bondTable.caption,
  'Conjunto · primeras 30 de 35 filas, por TIR (%), de mayor a menor',
  'the total counts only the rows that were ranked',
)
assert.equal(bondTable.rows.length, 30)
assert.deepEqual(bondTable.rows[0], ['30/12/2026', 'T34', '29'])

const votes = Array.from({ length: 31 }, (_, index) => ({
  fecha: `2026-12-${String(index + 1).padStart(2, '0')}`,
  titulo: `Acta ${index}`,
  afirmativos: 100 - index,
}))
const voteTable = datasetRanking(dataset('senado-actas'), votes).table
assert.ok(voteTable.caption.includes('30 más recientes de 31 filas'), voteTable.caption)
assert.equal(voteTable.rows[0][0], '31/12/2026')

const periods = [2024, 2025].flatMap((anio) =>
  ['A', 'B'].map((finalidad, index) => ({
    fecha: `${anio}-01-01`,
    finalidad,
    devengado: anio + index,
  })),
)
const periodTable = datasetRanking(
  dataset('presupuesto-finalidad', { frequency: 'Anual' }),
  periods,
).table
assert.ok(periodTable.caption.includes('2 filas del último período'), periodTable.caption)
assert.deepEqual(column(periodTable, 1), ['B', 'A'])

/* --------------------------------------------------------------- resolvers */

const quote = (symbol, change) => ({ symbol, c: 100, v: 10, pct_change: change })
const falling = cedearsCard([quote('AAPL', -2.5), quote('MSFT', -1.25)], 5)
assert.deepEqual(
  snapshotOf(falling).tables[0].rows,
  [
    ['MSFT', '-1,25'],
    ['AAPL', '-2,5'],
  ],
  'falls keep their sign',
)
assert.ok(!falling.caption.includes('subas'), falling.caption)
assert.ok(cedearsCard([quote('AAPL', 2)], 5).caption.includes('mayores subas'))

// With the market closed Data912 sends a null book and no volume.
const { Data912QuoteSchema } = await server.ssrLoadModule('/src/types/economia.ts')
const { bidAskSpreadPct } = await server.ssrLoadModule('/src/services/economia.ts')
const closed = (symbol, operations) =>
  Data912QuoteSchema.parse({
    ...quote(symbol, 2),
    v: 0,
    px_bid: null,
    px_ask: null,
    q_bid: null,
    q_ask: null,
    q_op: operations,
  })
assert.deepEqual(
  cedearsCard([closed('AAPL', 7), closed('MSFT', 0)], 5).items.map((item) => item.label),
  ['AAPL'],
  'closed market keeps the traded quotes only',
)
assert.equal(bidAskSpreadPct(null, null), null)

const candidate = (id, porcentaje, inhabilitado) => ({
  id,
  nombre: id,
  espacio: null,
  porcentaje,
  inhabilitado,
})
const poll = (escenario, resultados) => ({
  id: `p${escenario}`,
  pregunta: 'candidato',
  escenario,
  desde: '2026-12-02',
  hasta: '2026-12-11',
  encuestadora: 'Encuestadora',
  muestra: null,
  modalidad: null,
  url: null,
  resultados,
  otros: null,
  otrosDetalle: [],
  blancoOIndeciso: null,
})
const polls = pages.encuestasCard([
  poll(2, [candidate('Uno', 30)]),
  poll(1, [candidate('Uno', 24), candidate('Dos', 31.5, true)]),
])
const pollText = snapshotOf(polls)
assert.equal(pollText.kpis[0].label, 'Última encuesta · Encuestadora, Escenario 1 de 2')
assert.equal(pollText.kpis[0].value, '31,5 %')
assert.equal(pollText.kpis[0].caption, 'Dos *')
assert.match(pollText.note, /publicó 2 escenarios y aquí se muestra el 1\./)
assert.match(pollText.note, /\* Inhabilitado para ser candidato: Dos\./)
assert.deepEqual(
  polls.items.map((item) => item.label),
  ['Dos *', 'Uno'],
)
assert.doesNotMatch(
  pages.encuestasCard([poll(1, [candidate('Uno', 24)])]).note,
  /\*|escen/,
)

const quarters = (pick) =>
  [2025, 2026].flatMap((anio) => [1, 2].map((trimestre) => pick(anio, trimestre)))
const jobs = quarters((anio, trimestre) => ({
  periodo: `${anio}-T${trimestre}`,
  anio,
  trimestre,
  sectorId: 'total',
  puestos: anio === 2025 ? 200 : 210,
}))
const meta = {
  sectores: [],
  notas: [],
  estados: [
    { anio: 2025, estado: 'definitivo' },
    { anio: 2026, estado: 'preliminar' },
  ],
}
const jobsText = snapshotOf(pages.puestosCard(jobs, [], meta))
assert.equal(jobsText.kpis[0].label, 'Puestos de trabajo (preliminar)')
assert.equal(jobsText.kpis[0].value, '210 miles de puestos')
assert.equal(jobsText.kpis[0].change, '+5% interanual', 'a percent, not the 0.05 ratio')
assert.deepEqual(column(jobsText.tables[0], 0), [
  '2° trimestre 2026 (preliminar)',
  '1° trimestre 2026 (preliminar)',
  '2° trimestre 2025',
  '1° trimestre 2025',
])
assert.match(snapshotOf(pages.puestosCard(jobs, [], null)).note, /no informó/)

const balance = snapshotOf(
  pages.balanzaPagosCard(
    quarters((anio, trimestre) => ({
      fecha: `${anio}-Q${trimestre}`,
      anio,
      trimestre,
      cuentaCorriente: anio === 2025 ? 100 : -50,
      provisorio: anio === 2026 && trimestre === 2,
    })),
  ),
)
assert.equal(balance.kpis[0].label, 'Cuenta corriente (provisorio)')
assert.equal(balance.kpis[0].value, '-50 millones de USD')
assert.match(balance.kpis[0].change, /^-.*150.* interanual$/, 'a difference across zero')
assert.deepEqual(
  column(balance.tables[0], 0).map((label) => label.includes('provisorio')),
  [true, false, false, false],
)

const incomeText = snapshotOf(
  pages.distribucionCard(
    [1, 2].map((quarter) => ({
      periodo: `2026-T${quarter}`,
      tipo: 'per-capita-familiar',
      gini: 0.42 + quarter / 1000,
      brecha: 13,
      ingresoMedio: 900_000.4,
      ingresoMediano: null,
    })),
  ),
)
assert.deepEqual(
  incomeText.kpis.map((kpi) => [kpi.label, kpi.value]),
  [
    ['Coeficiente de Gini', '0,422 de 0 a 1'],
    ['Brecha entre deciles 10 y 1, 2° trimestre 2026', '13'],
    ['Ingreso medio, 2° trimestre 2026', '$ 900.000'],
  ],
  'a null metric is left out',
)

const days = (...values) =>
  values.map(([fecha, valor]) => ({
    fecha,
    valor,
  }))
const [stock, growth] = pages.privateM2Kpis(
  days(['2025-12-28', 100], ['2026-12-28', 121]),
  days(['2026-11-28', 20], ['2026-12-28', 21.4]),
)
assert.deepEqual(
  [stock.valueText, stock.unit, stock.changeText],
  ['121', 'millones de ARS', '+21%'],
)
assert.deepEqual([growth.valueText, growth.changeText], ['21,4%', '+1,4 pp'])
const liabilities = [days(['2026-12-28', 5]), days(['2026-12-27', 7], ['2026-12-28', 8])]
assert.equal(pages.remuneratedLiabilitiesKpi(liabilities)[0].valueText, '13')
assert.deepEqual(pages.remuneratedLiabilitiesKpi([...liabilities, null]), [])

const election = (anio, extra = {}) => ({
  id: String(anio),
  anio,
  ambito: 'nacional',
  provincia: null,
  tipo: 'general',
  fecha: `${anio}-10-22`,
  fechaConfirmada: true,
  estado: 'realizada',
  cargos: ['presidente'],
  simultaneaConNacional: null,
  resultados: [{ cargo: 'presidente', recuento: 'definitivo', ruta: `/r/${anio}` }],
  ...extra,
})
const votesOf = (porcentaje) => ({
  recuento: 'definitivo',
  basePorcentaje: 'votos-positivos',
  nacional: null,
  resultados: [
    {
      provinciaId: '66',
      provinciaNombre: 'Salta',
      agrupaciones: [
        { id: 'b', nombre: 'B', votos: 1, porcentaje: 1, listas: [] },
        { id: 'a', nombre: 'A', votos: 9, porcentaje, listas: [] },
      ],
    },
  ],
})
const elections = [
  election(2023),
  election(2019),
  election(2025, {
    ambito: 'provincial',
    provincia: { id: '66', nombre: 'Salta' },
    resultados: [],
  }),
]
const plan = pages.provinceElections('66', elections)
assert.deepEqual(
  plan.past.map(({ eleccion }) => eleccion.anio),
  [2019, 2023],
)
const provinceCard = (byYear) =>
  pages.provinceCard(
    '66',
    plan,
    plan.past.map((item) => ({ ...item, data: byYear[item.eleccion.anio] })),
  )
const current = provinceCard({ 2019: null, 2023: votesOf(60) })
assert.equal(current.dataDate, '22/10/2023', 'an older failure does not matter')
assert.equal(current.table.rows[0][2], '9', 'sorted by votes')
assert.match(current.note, /2025 · .*22\/10\/2025: sin resultados publicados\./)
assert.equal(
  provinceCard({ 2019: votesOf(50), 2023: null }),
  null,
  'a failed latest election is not replaced by an older one',
)

/* ------------------------------------------------------------------- cache */

let aborted = 0
setOgFetchTracker({
  hit: () => {},
  run: (_key, fn, signal) => {
    signal.addEventListener('abort', () => (aborted += 1))
    return fn()
  },
})
const { warn } = console
console.warn = () => {}
assert.equal(await memoFetch('slow', () => new Promise(() => {}), 10), null)
console.warn = warn
assert.equal(aborted, 2, 'every attempt that times out is aborted')
setOgFetchTracker(null)
clearOgFetchCache()

await server.close()
assert.deepEqual(requests, [], 'no network')
console.log('ok snapshots and resolvers')
