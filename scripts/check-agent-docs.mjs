/**
 * Builders for the agent-facing files.
 * Run: node scripts/check-agent-docs.mjs
 */
import assert from 'node:assert/strict'
import {
  buildApiCatalog,
  buildDatasetsCatalog,
  buildLlmsTxt,
  buildNotFoundDoc,
  buildOpenApi,
  buildPageDoc,
  buildPagesCatalog,
  buildRobotsTxt,
  buildSitemap,
  renderDocHtml,
  renderDocMarkdown,
} from './agent-docs.mjs'

const SITE = 'https://example.test'
const BUILT_ON = '31/12/2026'

const dataset = {
  id: 'dolar-blue',
  name: 'Dólar blue',
  category: 'Economía',
  description: 'Cotización <histórica> & actual',
  agency: 'ArgentinaDatos',
  originalSource: 'Ámbito',
  endpointUrl: 'https://api.test/v1/dolar?a=1&b=2',
  docsUrl: 'https://docs.test/',
  frequency: 'Diaria',
  unit: 'ARS',
  coverage: 'Nacional',
  fetcher: () => {},
}
const page = (path, title, extra = {}) => ({
  path,
  title,
  section: 'Principal',
  cards: [],
  panels: [],
  snapshot: null,
  endpoints: [],
  builtOn: BUILT_ON,
  ...extra,
})
const snapshot = {
  kpis: [{ label: 'Dólar <blue>', value: '1.715 ARS', change: '+1%', caption: 'venta' }],
  figures: [
    { label: 'Dólar & más', svg: '<svg role="img" aria-label="Dólar"><path/></svg>' },
  ],
  tables: [
    {
      caption: 'Dólar: 2 filas',
      columns: ['Fecha', 'Valor'],
      rows: [
        ['30/12/2026', '1.715'],
        ['29/12/2026', 'a|b <c>\nd'],
      ],
    },
  ],
  dataDate: '30/12/2026',
  note: 'Nota *propia*',
}
const pages = [
  page('/', 'ArgentinaDatos Dashboard', {
    cards: ['Dólar oficial'],
    panels: ['Inflación'],
  }),
  page('/economia', 'Economía', {
    snapshot,
    endpoints: ['https://api.test/v1/x?a=1&b=2'],
  }),
  page('/economia/inflacion', 'Inflación', { panels: ['IPC *mensual*'] }),
  page('/datos', 'Datos'),
  page('/datos/dolar-blue', 'Dólar blue', { dataset }),
]

for (const item of pages) {
  const doc = buildPageDoc(item, pages)
  const html = renderDocHtml(doc)
  const markdown = renderDocMarkdown(doc, SITE)
  assert.equal(html.match(/<h1>/g).length, 1, `${item.path}: one h1`)
  assert.equal(markdown.match(/^# /gm).length, 1, `${item.path}: one Markdown h1`)
  assert.equal(
    html.match(/<h2>/g).length,
    markdown.match(/^## /gm).length,
    `${item.path}: same sections in both formats`,
  )
  assert.ok(!/\]\(<\//.test(markdown), `${item.path}: Markdown links are absolute`)
  assert.ok(
    !/undefined|\[object/.test(html + markdown),
    `${item.path}: no missing values`,
  )
}

const homeText = renderDocHtml(buildPageDoc(pages[0], pages)).replace(/<[^>]+>/g, '')
assert.ok(homeText.length >= 500, `home text too short (${homeText.length})`)

const datasetHtml = renderDocHtml(buildPageDoc(pages[4], pages))
assert.ok(
  datasetHtml.includes('Cotización &lt;histórica&gt; &amp; actual'),
  'HTML is escaped',
)
assert.ok(
  datasetHtml.includes('href="https://api.test/v1/dolar?a=1&amp;b=2"'),
  'endpoint link',
)
assert.ok(
  renderDocMarkdown(buildPageDoc(pages[2], pages), SITE).includes('IPC \\*mensual\\*'),
  'Markdown is escaped',
)

// Values read at build time
const dataDoc = buildPageDoc(pages[1], pages)
const dataHtml = renderDocHtml(dataDoc)
const dataMarkdown = renderDocMarkdown(dataDoc, SITE)
for (const text of [dataHtml, dataMarkdown]) {
  assert.ok(text.includes(`Datos al ${BUILT_ON}`), 'build date')
  assert.ok(text.includes('Último dato: 30/12/2026.'), 'date of the data')
  assert.ok(text.includes('1.715 ARS (variación: +1%) · venta'), 'current value')
}
assert.ok(dataHtml.includes('<dt>Dólar &lt;blue&gt;</dt>'), 'labels are escaped')
assert.ok(dataHtml.includes(`<figure>${snapshot.figures[0].svg}`), 'SVG is kept as is')
assert.ok(dataHtml.includes('<figcaption>Dólar &amp; más</figcaption>'))
assert.ok(dataHtml.includes('<th>Valor</th>') && dataHtml.includes('<td>1.715</td>'))
assert.ok(dataHtml.includes('href="https://api.test/v1/x?a=1&amp;b=2"'))
assert.ok(
  dataMarkdown.includes(
    '| Fecha | Valor |\n| --- | --- |\n| 30/12/2026 | 1.715 |\n| 29/12/2026 | a\\|b \\<c\\> d |',
  ),
  'Markdown cells stay on one line and escape the separator',
)
assert.ok(dataMarkdown.includes('Nota \\*propia\\*'), 'the note is escaped')
assert.ok(!dataMarkdown.includes('<svg'), 'no SVG in Markdown')
assert.ok(dataMarkdown.includes('<https://api.test/v1/x?a=1&b=2>'), 'live endpoint')

const emptyHtml = renderDocHtml(buildPageDoc(pages[2], pages))
assert.ok(emptyHtml.includes(`${BUILT_ON} sin valores`), 'a fallback page says so')
assert.ok(!emptyHtml.includes('data-snapshot'), 'a fallback page has no data block')

const notFound = renderDocMarkdown(buildNotFoundDoc(), SITE)
for (const file of ['/llms.txt', '/sitemap.xml', '/openapi.json']) {
  assert.ok(notFound.includes(SITE + file), `404 links ${file}`)
}

const sitemap = buildSitemap(pages, SITE)
const llms = buildLlmsTxt(pages, SITE)
for (const item of pages) {
  assert.ok(
    sitemap.includes(`<loc>${SITE}${item.path}</loc>`),
    `sitemap has ${item.path}`,
  )
  const file = item.path === '/' ? '/index.md' : `${item.path}.md`
  assert.ok(llms.includes(`(${SITE}${file})`), `llms.txt has ${file}`)
}
assert.ok(llms.startsWith('# '), 'llms.txt starts with an h1')
assert.ok(buildRobotsTxt(SITE).includes(`Sitemap: ${SITE}/sitemap.xml`))

const openapi = buildOpenApi(SITE, 'dolar-blue')
const { schemas } = openapi.components
const sameKeys = (value, schema, name) =>
  assert.deepEqual(Object.keys(value).sort(), [...schema.required].sort(), name)
const datasets = buildDatasetsCatalog([dataset], SITE)
sameKeys(datasets, schemas.DatasetList, 'DatasetList matches the spec')
sameKeys(datasets.datasets[0], schemas.Dataset, 'Dataset matches the spec')
const catalog = buildPagesCatalog(pages, SITE)
sameKeys(catalog, schemas.PageList, 'PageList matches the spec')
sameKeys(catalog.pages[0], schemas.Page, 'Page matches the spec')

for (const link of buildApiCatalog(SITE).linkset) {
  assert.ok(link.anchor && link['service-desc'][0].href && link['service-doc'][0].href)
}

console.log(`ok agent docs for ${pages.length} pages`)
