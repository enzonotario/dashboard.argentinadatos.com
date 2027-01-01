/**
 * Pure builders for everything agents and crawlers read without JavaScript:
 * page text (HTML and Markdown from one model), llms.txt, sitemap, OpenAPI,
 * API catalog and the JSON files under /api/.
 *
 * A document is `{ title, paragraphs, data?, sections: [{ heading, items }] }` and
 * an item is `{ text, href?, note? }`. Site links are root-relative. `data` holds
 * the values read at build time (`PageSnapshot` in `src/features/og/snapshot.ts`).
 */

export const SITE_NAME = 'ArgentinaDatos Dashboard'

const DATA_API = {
  base: 'https://api.argentinadatos.com/v1/',
  openapi: 'https://argentinadatos.com/openapi.json',
  docs: 'https://argentinadatos.com/docs/',
  llms: 'https://argentinadatos.com/llms.txt',
}

const liveValuesNote = (builtOn) =>
  `Esta es la versión de la página sin JavaScript. Es una copia estática generada el ${builtOn} y se renueva con cada publicación del sitio. Con JavaScript, la página lee los datos de las fuentes en el momento. Para consultarlos sin navegador, use los endpoints.`

const noValuesNote = (builtOn) =>
  `Esta copia se generó el ${builtOn} sin valores, porque la fuente no respondió o la página no tiene una serie propia. Con JavaScript, la página lee los datos de las fuentes en el momento. Para consultarlos sin navegador, use los endpoints del catálogo de datos.`

const AGENT_LINKS = [
  { text: 'llms.txt', href: '/llms.txt', note: 'índice del sitio para agentes' },
  {
    text: 'OpenAPI',
    href: '/openapi.json',
    note: 'catálogo de páginas y conjuntos de datos en JSON',
  },
  {
    text: 'Conjuntos de datos en JSON',
    href: '/api/datasets.json',
    note: 'fuente y endpoint de cada uno',
  },
  {
    text: 'OpenAPI de ArgentinaDatos',
    href: DATA_API.openapi,
    note: 'API principal con las series de datos',
  },
  { text: 'Mapa del sitio', href: '/sitemap.xml' },
]

export function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeMarkdown(value) {
  return value.replace(/[\\`*_[\]<>]/g, '\\$&')
}

/** A cell must stay on one line and cannot hold a bare column separator. */
function markdownCell(value) {
  return escapeMarkdown(value).replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
}

const DATA_HEADING = 'Datos al'

function kpiText({ value, change, caption }) {
  return [change ? `${value} (variación: ${change})` : value, caption]
    .filter(Boolean)
    .join(' · ')
}

function dataNotes({ dataDate, note }) {
  return [dataDate && `Último dato: ${dataDate}.`, note].filter(Boolean)
}

/** Values, charts and tables. The SVG markup comes from our own generators. */
function dataHtml({ builtOn, endpoints, ...snapshot }) {
  const row = (cells, tag) =>
    `<tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`
  return [
    `<section data-snapshot>`,
    `<h2>${DATA_HEADING} ${escapeHtml(builtOn)}</h2>`,
    ...dataNotes(snapshot).map((text) => `<p>${escapeHtml(text)}</p>`),
    snapshot.kpis.length > 0
      ? `<dl>${snapshot.kpis
          .map(
            (kpi) =>
              `<dt>${escapeHtml(kpi.label)}</dt><dd>${escapeHtml(kpiText(kpi))}</dd>`,
          )
          .join('')}</dl>`
      : '',
    ...snapshot.figures.map(
      ({ svg, label }) =>
        `<figure>${svg}<figcaption>${escapeHtml(label)}</figcaption></figure>`,
    ),
    ...snapshot.tables.map(
      ({ caption, columns, rows }) =>
        `<div><table><caption>${escapeHtml(caption)}</caption><thead>${row(columns, 'th')}</thead><tbody>${rows.map((cells) => row(cells, 'td')).join('')}</tbody></table></div>`,
    ),
    endpoints.length > 0
      ? `<p>Endpoints de estos datos:</p><ul>${endpoints
          .map((url) => `<li><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></li>`)
          .join('')}</ul>`
      : '',
    `</section>`,
  ]
    .filter(Boolean)
    .join('\n')
}

function dataMarkdown({ builtOn, endpoints, ...snapshot }) {
  const row = (cells) => `| ${cells.map(markdownCell).join(' | ')} |`
  return [
    `## ${DATA_HEADING} ${escapeMarkdown(builtOn)}`,
    ...dataNotes(snapshot).map(escapeMarkdown),
    snapshot.kpis
      .map((kpi) => `- **${escapeMarkdown(kpi.label)}**: ${escapeMarkdown(kpiText(kpi))}`)
      .join('\n'),
    ...snapshot.tables.flatMap(({ caption, columns, rows }) => [
      `${escapeMarkdown(caption)}:`,
      [row(columns), row(columns.map(() => '---')), ...rows.map(row)].join('\n'),
    ]),
    endpoints.length > 0
      ? `Endpoints de estos datos:\n\n${endpoints.map((url) => `- <${url}>`).join('\n')}`
      : '',
  ].filter(Boolean)
}

function absoluteUrl(href, siteUrl) {
  return href.startsWith('/') ? `${siteUrl}${href}` : href
}

export function renderDocHtml(doc) {
  const item = ({ text, href, note }) => {
    const label = href
      ? `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`
      : escapeHtml(text)
    return `<li>${label}${note ? `: ${escapeHtml(note)}` : ''}</li>`
  }
  return [
    `<h1>${escapeHtml(doc.title)}</h1>`,
    ...doc.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`),
    ...(doc.data ? [dataHtml(doc.data)] : []),
    ...doc.sections.flatMap(({ heading, items }) => [
      `<h2>${escapeHtml(heading)}</h2>`,
      `<ul>${items.map(item).join('')}</ul>`,
    ]),
  ].join('\n')
}

export function renderDocMarkdown(doc, siteUrl) {
  const item = ({ text, href, note }) => {
    const label = href
      ? `[${escapeMarkdown(text)}](<${absoluteUrl(href, siteUrl)}>)`
      : escapeMarkdown(text)
    return `- ${label}${note ? `: ${escapeMarkdown(note)}` : ''}`
  }
  const blocks = [
    `# ${escapeMarkdown(doc.title)}`,
    ...doc.paragraphs.map(escapeMarkdown),
    ...(doc.data ? dataMarkdown(doc.data) : []),
    ...doc.sections.flatMap(({ heading, items }) => [
      `## ${escapeMarkdown(heading)}`,
      items.map(item).join('\n'),
    ]),
  ]
  return `${blocks.join('\n\n')}\n`
}

function section(heading, items) {
  return items.length > 0 ? [{ heading, items }] : []
}

function pageLinks(pages) {
  return pages.map((page) => ({ text: page.title, href: page.path }))
}

function topSegment(path) {
  return path.split('/')[1]
}

function childrenOf(page, pages) {
  return pages.filter((other) => other.path.startsWith(`${page.path}/`))
}

/**
 * Data block of a page. `page.snapshot` is null when the card has no values;
 * `page.endpoints` are the URLs read to build it.
 */
function snapshotOf(page) {
  return page.snapshot
    ? {
        note: liveValuesNote(page.builtOn),
        data: {
          ...page.snapshot,
          builtOn: page.builtOn,
          endpoints: page.endpoints ?? [],
        },
      }
    : { note: noValuesNote(page.builtOn) }
}

function homeDoc(page, pages) {
  const { note, data } = snapshotOf(page)
  const roots = pages.filter((p) => p.path !== '/' && p.path.lastIndexOf('/') === 0)
  return {
    title: SITE_NAME,
    paragraphs: [
      'Dashboard de datos públicos de Argentina. Reúne series, mapas y tablas de economía, mercados, gobierno, sociedad y territorio, con la fuente de cada dato.',
      'Es un proyecto no oficial. Los datos provienen de organismos y servicios como INDEC, BCRA, datos.gob.ar, ArgentinaDatos y DolarApi.',
      note,
    ],
    data,
    sections: [
      ...section(
        'Secciones',
        roots.map((root) => ({
          text: root.title,
          href: root.path,
          note: childrenOf(root, pages)
            .slice(0, 8)
            .map((child) => child.title)
            .join(', '),
        })),
      ),
      ...section(
        'Indicadores',
        page.cards.map((text) => ({ text })),
      ),
      ...section(
        'Paneles y gráficos',
        page.panels.map((text) => ({ text })),
      ),
      ...section('Acceso para agentes', AGENT_LINKS),
    ],
  }
}

function datasetDoc(page, pages) {
  const { dataset } = page
  const { note, data } = snapshotOf(page)
  return {
    title: page.title,
    paragraphs: [dataset.description, note],
    // The dataset endpoint is already listed below.
    data: data && { ...data, endpoints: [] },
    sections: [
      ...section('Acceso a los datos', [
        { text: 'Endpoint', href: dataset.endpointUrl, note: dataset.endpointUrl },
        { text: 'Documentación', href: dataset.docsUrl },
        { text: 'Ficha en JSON', href: `/api/datasets/${dataset.id}.json` },
      ]),
      ...section('Ficha', [
        { text: 'Categoría', note: dataset.category },
        { text: 'Proveedor', note: dataset.agency },
        { text: 'Fuente original', note: dataset.originalSource },
        { text: 'Frecuencia', note: dataset.frequency },
        { text: 'Unidad', note: dataset.unit },
        { text: 'Cobertura', note: dataset.coverage },
      ]),
      ...section(
        'Conjuntos de datos relacionados',
        pageLinks(
          pages.filter((p) => p !== page && p.dataset?.category === dataset.category),
        ),
      ),
    ],
  }
}

/** Readable content of one page. `pages` is the full site, used for links. */
export function buildPageDoc(page, pages) {
  if (page.path === '/') return homeDoc(page, pages)
  if (page.dataset) return datasetDoc(page, pages)

  const { note, data } = snapshotOf(page)
  const children = childrenOf(page, pages)
  const siblings = pages.filter(
    (other) =>
      other !== page &&
      other.path !== '/' &&
      topSegment(other.path) === topSegment(page.path),
  )
  return {
    title: page.title,
    paragraphs: [
      `${page.title}: datos públicos de Argentina. Sección: ${page.section}.`,
      note,
    ],
    data,
    sections: [
      ...section(
        'Indicadores',
        page.cards.map((text) => ({ text })),
      ),
      ...section(
        'Paneles y gráficos',
        page.panels.map((text) => ({ text })),
      ),
      ...(children.length > 0
        ? section(
            'Páginas de la sección',
            children.map((child) => ({
              text: child.title,
              href: child.path,
              note: child.dataset?.description,
            })),
          )
        : section('Páginas relacionadas', pageLinks(siblings))),
      ...section('Datos', [
        { text: 'Catálogo de datos', href: '/datos', note: 'fuentes y endpoints' },
        { text: 'Conjuntos de datos en JSON', href: '/api/datasets.json' },
      ]),
    ],
  }
}

export function buildEmbedDoc() {
  return {
    title: 'Widget de ArgentinaDatos Dashboard',
    paragraphs: [
      'Esta dirección muestra un panel del dashboard dentro de otro sitio. Requiere JavaScript y los parámetros path y panel.',
    ],
    sections: [{ heading: 'Enlaces', items: [{ text: SITE_NAME, href: '/' }] }],
  }
}

export function buildNotFoundDoc() {
  return {
    title: 'Página no encontrada',
    paragraphs: [
      'Error 404: no existe una página en esta dirección. Revise la ruta o use uno de estos índices para encontrar el contenido.',
    ],
    sections: [
      {
        heading: 'Dónde seguir',
        items: [
          { text: 'Inicio', href: '/' },
          { text: 'Catálogo de datos', href: '/datos' },
          ...AGENT_LINKS,
        ],
      },
    ],
  }
}

export function buildNotFoundProblem() {
  return {
    type: 'about:blank',
    title: 'Not Found',
    status: 404,
    detail: 'No existe un recurso en esta ruta.',
    code: 'not_found',
    hint: 'Consulte /llms.txt o /sitemap.xml para ver las páginas y /openapi.json para la API.',
  }
}

export function buildLlmsTxt(pages, siteUrl) {
  const link = (page) => {
    const url = `${siteUrl}${page.path === '/' ? '/index' : page.path}.md`
    const note = page.dataset?.description
    return `- [${escapeMarkdown(page.title)}](${url})${note ? `: ${escapeMarkdown(note)}` : ''}`
  }
  const home = pages.find((page) => page.path === '/')
  const roots = pages.filter((p) => p.path !== '/' && p.path.lastIndexOf('/') === 0)
  const lines = [
    `# ${SITE_NAME}`,
    '',
    '> Dashboard de datos públicos de Argentina: economía, mercados, gobierno, sociedad y territorio.',
    '',
    'Cada página está disponible en Markdown con `Accept: text/markdown` o con la extensión `.md`. Cada una incluye una copia de sus valores principales con la fecha en que se generó. Los datos actualizados se leen desde los endpoints que indica cada página.',
    '',
    '## API',
    '',
    `- [OpenAPI del catálogo](${siteUrl}/openapi.json): páginas y conjuntos de datos de este sitio`,
    `- [Conjuntos de datos en JSON](${siteUrl}/api/datasets.json): fuente y endpoint de cada uno`,
    `- [Catálogo de APIs](${siteUrl}/.well-known/api-catalog): linkset RFC 9727`,
    `- [OpenAPI de ArgentinaDatos](${DATA_API.openapi}): API principal con las series de datos`,
    `- [llms.txt de ArgentinaDatos](${DATA_API.llms}): documentación de la API principal`,
    '',
    '## General',
    '',
    link(home),
  ]
  for (const root of roots) {
    lines.push(
      '',
      `## ${root.title}`,
      '',
      ...[root, ...childrenOf(root, pages)].map(link),
    )
  }
  return `${lines.join('\n')}\n`
}

export function buildSitemap(pages, siteUrl) {
  const urls = pages.map(
    (page) => `  <url><loc>${escapeHtml(siteUrl + page.path)}</loc></url>`,
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildRobotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
}

export function buildPagesCatalog(pages, siteUrl) {
  return {
    count: pages.length,
    pages: pages.map((page) => ({
      path: page.path,
      title: page.path === '/' ? SITE_NAME : page.title,
      section: page.section,
      url: siteUrl + page.path,
      markdownUrl: `${siteUrl}${page.path === '/' ? '/index' : page.path}.md`,
    })),
  }
}

export function buildDatasetEntry(dataset, siteUrl) {
  return {
    id: dataset.id,
    name: dataset.name,
    category: dataset.category,
    description: dataset.description,
    agency: dataset.agency,
    originalSource: dataset.originalSource,
    endpointUrl: dataset.endpointUrl,
    docsUrl: dataset.docsUrl,
    frequency: dataset.frequency,
    unit: dataset.unit,
    coverage: dataset.coverage,
    pageUrl: `${siteUrl}/datos/${dataset.id}`,
    url: `${siteUrl}/api/datasets/${dataset.id}.json`,
  }
}

export function buildDatasetsCatalog(datasets, siteUrl) {
  return {
    count: datasets.length,
    datasets: datasets.map((dataset) => buildDatasetEntry(dataset, siteUrl)),
  }
}

/** RFC 9727 API catalog, in RFC 9264 linkset format. */
export function buildApiCatalog(siteUrl) {
  return {
    linkset: [
      {
        anchor: `${siteUrl}/api/`,
        'service-desc': [{ href: `${siteUrl}/openapi.json`, type: 'application/json' }],
        'service-doc': [{ href: `${siteUrl}/llms.txt`, type: 'text/plain' }],
      },
      {
        anchor: DATA_API.base,
        'service-desc': [{ href: DATA_API.openapi, type: 'application/json' }],
        'service-doc': [{ href: DATA_API.docs, type: 'text/html' }],
      },
    ],
  }
}

const stringFields = (names, uris = []) => ({
  ...Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
  ...Object.fromEntries(uris.map((name) => [name, { type: 'string', format: 'uri' }])),
})

function objectSchema(properties) {
  return { type: 'object', required: Object.keys(properties), properties }
}

export function buildOpenApi(siteUrl, exampleDatasetId) {
  const ref = (name) => ({ $ref: `#/components/schemas/${name}` })
  const problem = (description) => ({
    description,
    content: { 'application/problem+json': { schema: ref('Problem') } },
  })
  const get = (operationId, summary, description, schema, extra = {}) => ({
    get: {
      operationId,
      summary,
      description,
      tags: ['Catálogo'],
      ...extra,
      responses: {
        200: {
          description: summary,
          content: { 'application/json': { schema: ref(schema) } },
        },
        404: { $ref: '#/components/responses/NotFound' },
        405: { $ref: '#/components/responses/MethodNotAllowed' },
      },
    },
  })
  return {
    openapi: '3.1.0',
    info: {
      title: 'ArgentinaDatos Dashboard: catálogo',
      version: '1.0.0',
      description: `Catálogo de solo lectura de las páginas y los conjuntos de datos del dashboard. Se genera en cada despliegue. No incluye los valores: cada conjunto de datos indica en \`endpointUrl\` dónde leerlos. La API principal está descrita en ${DATA_API.openapi}.`,
      license: {
        name: 'Uso de los datos',
        url: 'https://argentinadatos.com/docs/uso.html',
      },
    },
    servers: [{ url: siteUrl }],
    security: [],
    externalDocs: {
      description: 'Documentación de la API de ArgentinaDatos',
      url: DATA_API.docs,
    },
    tags: [
      { name: 'Catálogo', description: 'Páginas y conjuntos de datos del dashboard.' },
    ],
    paths: {
      '/api/pages.json': get(
        'listPages',
        'Lista de páginas',
        'Devuelve todas las páginas del sitio con su versión en Markdown.',
        'PageList',
      ),
      '/api/datasets.json': get(
        'listDatasets',
        'Lista de conjuntos de datos',
        'Devuelve la ficha de todos los conjuntos de datos.',
        'DatasetList',
      ),
      '/api/datasets/{id}.json': get(
        'getDataset',
        'Ficha de un conjunto de datos',
        'Devuelve la fuente, el endpoint y la frecuencia de un conjunto de datos.',
        'Dataset',
        {
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Identificador incluido en `/api/datasets.json`.',
              schema: { type: 'string' },
              example: exampleDatasetId,
            },
          ],
        },
      ),
    },
    components: {
      responses: {
        NotFound: problem('No existe el recurso.'),
        MethodNotAllowed: problem('Método no permitido. Solo se aceptan GET y HEAD.'),
      },
      schemas: {
        Page: objectSchema(
          stringFields(['path', 'title', 'section'], ['url', 'markdownUrl']),
        ),
        PageList: objectSchema({
          count: { type: 'integer' },
          pages: { type: 'array', items: ref('Page') },
        }),
        Dataset: objectSchema(
          stringFields(
            [
              'id',
              'name',
              'category',
              'description',
              'agency',
              'originalSource',
              'frequency',
              'unit',
              'coverage',
            ],
            ['endpointUrl', 'docsUrl', 'pageUrl', 'url'],
          ),
        ),
        DatasetList: objectSchema({
          count: { type: 'integer' },
          datasets: { type: 'array', items: ref('Dataset') },
        }),
        Problem: objectSchema({
          type: { type: 'string', format: 'uri-reference' },
          title: { type: 'string' },
          status: { type: 'integer' },
          detail: { type: 'string' },
          code: { type: 'string', enum: ['not_found', 'method_not_allowed'] },
          hint: { type: 'string', description: 'Cómo resolver el error.' },
        }),
      },
    },
  }
}
