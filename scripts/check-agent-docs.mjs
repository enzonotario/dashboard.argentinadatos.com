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
  ...extra,
})
const pages = [
  page('/', 'ArgentinaDatos Dashboard', {
    cards: ['Dólar oficial'],
    panels: ['Inflación'],
  }),
  page('/economia', 'Economía'),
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
