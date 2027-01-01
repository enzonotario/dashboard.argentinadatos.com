/**
 * Agent-facing HTTP behavior against a running server (container or production).
 * Run: node scripts/check-agent-http.mjs http://localhost:8080
 */
import assert from 'node:assert/strict'

const base = (process.argv[2] ?? '').replace(/\/+$/, '')
if (!base) {
  console.error('usage: node scripts/check-agent-http.mjs <baseUrl>')
  process.exit(1)
}

const MISSING = '/some-path-that-does-not-exist'
const CONCURRENCY = 8
/** Lists of people, events or places: a table with nothing to chart. */
const TABLE_ONLY = [
  'diputados',
  'senadores',
  'presidentes',
  'eventos-presidenciales',
  'provincias',
].map((id) => `/datos/${id}`)
/** Same limit as MAX_FALLBACK_SHARE in prerender.mjs. */
const MAX_FALLBACK_SHARE = 0.25
const BUILD_DATE = /Datos al \d{2}\/\d{2}\/\d{4}/

async function request(path, accept = '*/*', method = 'GET') {
  const response = await fetch(base + path, {
    method,
    headers: { Accept: accept },
    redirect: 'manual',
  })
  return {
    status: response.status,
    type: response.headers.get('content-type') ?? '',
    headers: response.headers,
    body: await response.text(),
  }
}

function assertNegotiated(response, path) {
  const vary = (response.headers.get('vary') ?? '').toLowerCase().split(/\s*,\s*/)
  assert.ok(vary.includes('accept'), `${path}: Vary includes Accept (got "${vary}")`)
}

function staticText(html, path) {
  const main = /<main data-static-page>([\s\S]*?)<\/main>/.exec(html)
  assert.ok(main, `${path}: static content in the raw HTML`)
  return main[1]
}

function assertProblem(response, status, code) {
  assert.equal(response.status, status)
  assert.match(response.type, /^application\/problem\+json/)
  const problem = JSON.parse(response.body)
  assert.equal(problem.status, status)
  assert.equal(problem.code, code)
  for (const key of ['type', 'title', 'detail', 'hint'])
    assert.ok(problem[key], `problem.${key}`)
}

/** Returns whether the page has values. */
function checkData(content, markdown, path) {
  const data = /<section data-snapshot>([\s\S]*?)<\/section>/.exec(content)?.[1]
  if (!data) {
    assert.match(content, /sin valores/, `${path}: says it has no values`)
    assert.doesNotMatch(markdown, BUILD_DATE, `${path}: no data in Markdown either`)
    return false
  }
  assert.match(data, BUILD_DATE, `${path}: build date in HTML`)
  assert.match(data, /<td>[^<]+<\/td>/, `${path}: table in HTML`)
  if (!TABLE_ONLY.includes(path)) {
    assert.match(data, /<(dd|td)>[^<]*\d/, `${path}: value in HTML`)
    assert.match(data, /<svg role="img" aria-label="[^"]+"/, `${path}: labelled SVG`)
  }
  assert.match(markdown, BUILD_DATE, `${path}: build date in Markdown`)
  assert.match(markdown, /^\|( --- \|)+\n\| \S/m, `${path}: table in Markdown`)
  assert.doesNotMatch(markdown, /<svg/, `${path}: no SVG in Markdown`)
  return true
}

async function checkPage(path) {
  const html = await request(path, 'text/html')
  assert.equal(html.status, 200, `${path}: HTML status`)
  assert.match(html.type, /^text\/html/, `${path}: HTML type`)
  assertNegotiated(html, path)
  const content = staticText(html.body, path)
  const levels = [...content.matchAll(/<h([1-6])>/g)].map((match) => Number(match[1]))
  assert.equal(levels.filter((level) => level === 1).length, 1, `${path}: one h1`)
  levels.forEach((level, i) => {
    assert.ok(level <= (levels[i - 1] ?? 0) + 1, `${path}: heading level skipped`)
  })
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const minimum = path === '/' ? 500 : 200
  assert.ok(text.length >= minimum, `${path}: only ${text.length} characters of text`)

  const markdown = await request(path, 'text/markdown')
  assert.equal(markdown.status, 200, `${path}: Markdown status`)
  assert.match(markdown.type, /^text\/markdown/, `${path}: Markdown type`)
  assertNegotiated(markdown, path)
  assert.match(markdown.body, /^# \S/, `${path}: Markdown body`)
  return checkData(content, markdown.body, path)
}

async function getJson(path, type = /^application\/json/) {
  const response = await request(path)
  assert.equal(response.status, 200, `${path}: status`)
  assert.match(response.type, type, `${path}: type`)
  assert.equal(response.headers.get('access-control-allow-origin'), '*', `${path}: CORS`)
  return JSON.parse(response.body)
}

// Pages
const sitemap = await request('/sitemap.xml')
assert.equal(sitemap.status, 200)
assert.match(sitemap.type, /xml/)
const paths = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
)
assert.ok(paths.includes('/') && paths.length > 50, `sitemap has ${paths.length} pages`)
const queue = [...paths]
const withoutData = []
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length > 0) {
      const path = queue.shift()
      if (!(await checkPage(path))) withoutData.push(path)
    }
  }),
)

assert.ok(
  withoutData.length / paths.length <= MAX_FALLBACK_SHARE,
  `too many pages without values: ${withoutData.join(', ')}`,
)

const home = await request('/')
assert.match(home.type, /^text\/html/, 'default format is HTML')
const alternate = /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(
  home.body,
)
assert.match((await request(alternate[1])).type, /^text\/markdown/, 'alternate link')
for (const path of ['/', '/economia']) {
  assertProblem(await request(path, 'application/json'), 406, 'not_acceptable')
}
await checkPage('/economia/')

const embed = await request('/embed?path=/economia&panel=x', 'text/html')
assert.equal(embed.status, 200, 'embed status')
assert.match(embed.body, /<script type="module"/, 'embed loads the app')
assert.equal(embed.headers.get('x-frame-options'), null, 'embed can be framed')

// Errors
for (const path of [
  MISSING,
  `${MISSING}/`,
  '/datos/no-existe',
  '/_errors/404',
  '/_errors/404.html',
]) {
  const html = await request(path, 'text/html')
  assert.equal(html.status, 404, `${path}: HTML status`)
  assert.match(html.type, /^text\/html/)
  assertNegotiated(html, path)
  assert.match(html.body, /<script type="module"/, 'the 404 page keeps the app')
  assert.match(html.body, /name="robots" content="noindex"/)

  const markdown = await request(path, 'text/markdown')
  assert.equal(markdown.status, 404, `${path}: Markdown status`)
  assert.match(markdown.type, /^text\/markdown/)
  assertNegotiated(markdown, path)
  assert.match(markdown.body, /llms\.txt/)
  assert.match(markdown.body, /sitemap\.xml/)

  const json = await request(path, 'application/json')
  assertProblem(json, 404, 'not_found')
  assertNegotiated(json, path)
}
assertProblem(await request(MISSING, 'application/json', 'POST'), 404, 'not_found')
assertProblem(await request('/api/no-existe', 'text/html'), 404, 'not_found')
assertProblem(await request('/api/datasets/no-existe.json'), 404, 'not_found')
for (const method of ['POST', 'PUT', 'DELETE']) {
  const response = await request('/api/datasets.json', '*/*', method)
  assertProblem(response, 405, 'method_not_allowed')
  assert.equal(response.headers.get('allow'), 'GET, HEAD')
}

// Machine-readable files
const openapi = await getJson('/openapi.json')
assert.equal(openapi.openapi, '3.1.0')
const pageList = await getJson('/api/pages.json')
assert.equal(pageList.count, paths.length)
const datasetList = await getJson('/api/datasets.json')
assert.equal(datasetList.count, datasetList.datasets.length)
for (const dataset of datasetList.datasets) {
  assert.deepEqual(await getJson(`/api/datasets/${dataset.id}.json`), dataset)
}
const catalog = await getJson(
  '/.well-known/api-catalog',
  /^application\/linkset\+json; profile="https:\/\/www\.rfc-editor\.org\/info\/rfc9727"/,
)
assert.equal(catalog.linkset.length, 2)
const catalogHead = await request('/.well-known/api-catalog', '*/*', 'HEAD')
assert.match(catalogHead.headers.get('link') ?? '', /rel="api-catalog"/)
const llms = await request('/llms.txt')
assert.equal(llms.status, 200)
assert.match(llms.type, /^text\/plain; charset=utf-8/i)
assert.match(llms.body, /^# /)
const robots = await request('/robots.txt')
assert.equal(robots.status, 200)
assert.match(robots.type, /^text\/plain/)
assert.match(robots.body, /^Sitemap: https?:/m)

// Unchanged static behavior
const asset = /src="(\/assets\/[^"]+)"/.exec(home.body)[1]
assert.match((await request(asset)).headers.get('cache-control'), /immutable/)
const missingAsset = await request('/assets/no-existe.js')
assert.equal(missingAsset.status, 404)
assert.doesNotMatch(missingAsset.headers.get('cache-control') ?? '', /immutable/)
assert.equal((await request('/healthz')).body, 'ok')

if (withoutData.length > 0) console.log(`without values: ${withoutData.join(', ')}`)
console.log(`ok ${paths.length} pages and ${datasetList.count} datasets at ${base}`)
