/**
 * Static search registry.
 *
 * Pages come from the header nav and each section sub-nav (dashboard links that
 * repeat the section root are skipped). Datasets come from the catalog.
 * Panels and cards are listed in `registerBlocks`.
 *
 * To add a panel or card:
 * 1. Use the visible title (`DashboardPanel` `title`, or `MetricCard` / `KpiSlot` `label`).
 * 2. Pass the page path and a section label (usually the page name).
 * 3. Omit `panelKey` to use slug(title). Set it when the component passes `panelKey`,
 *    or when two blocks on the same page would otherwise share a slug.
 * 4. Add keywords only for words that are not already in the title, the section,
 *    or the synonym list in `match.ts`.
 */
import { APP_NAV_ITEMS } from '@/components/layout/app-nav'
import { DATASETS } from '@/features/datasets/catalog'
import { groupLabelForPath } from '@/components/layout/site-pages'
import { ECONOMIA_NAV } from '@/features/economia/economia-nav'
import { GOBIERNO_NAV } from '@/features/gobierno/gobierno-nav'
import {
  ELECCION_PROVINCIAS,
  eleccionProvinciaPath,
} from '@/features/gobierno/lib/elecciones-provincias'
import { SOCIEDAD_NAV } from '@/features/sociedad/sociedad-nav'
import { TERRITORIO_NAV } from '@/features/territorio/territorio-nav'
import { slugifyPanelKey } from '@/lib/panel-key'
import { BCRA_MONETARIA_VARS } from '@/services/economia'
import type { BcraMonetariaKey } from '@/types/economia'

export type SearchKind = 'page' | 'panel' | 'card' | 'dataset'

export interface SearchEntry {
  id: string
  kind: SearchKind
  title: string
  /** Shown as secondary text: area, page, or dataset category. */
  section: string
  path: string
  panelKey?: string
  datasetId?: string
  keywords: string[]
}

interface BlockSpec {
  title: string
  panelKey?: string
  keywords?: string[]
}

type BlockInput = string | BlockSpec

const PAGE_KEYWORDS: Record<string, string[]> = {
  '/': ['inicio', 'resumen'],
  '/economia': ['dashboard'],
  '/gobierno': ['dashboard', 'congreso', 'presidente'],
  '/sociedad': ['dashboard'],
  '/territorio': ['dashboard', 'mapa'],
  '/datos': ['dataset', 'catalogo'],
  '/economia/inflacion': ['ipc', 'precios'],
  '/economia/ipc': ['ipc', 'indec', 'nucleo', 'regulados', 'divisiones', 'coicop'],
  '/economia/precios-mayoristas': [
    'sipm',
    'ipim',
    'ipib',
    'ipp',
    'icc',
    'mayoristas',
    'construccion',
    'indec',
  ],
  '/economia/alimentos': [
    'alimentos',
    'ipc',
    'indec',
    'comida',
    'carnes',
    'verduras',
    'lacteos',
    'precios promedio',
    'asado',
  ],
  '/economia/salario-real': ['salarios', 'poder adquisitivo', 'indec', 'ipc'],
  '/economia/canastas': [
    'cba',
    'cbt',
    'indigencia',
    'pobreza',
    'canasta',
    'crianza',
    'indec',
    'gba',
  ],
  '/economia/consumo': [
    'supermercados',
    'mayoristas',
    'consumo masivo',
    'ventas reales',
    'indec',
    'online',
  ],
  '/economia/comercio-exterior': [
    'exportaciones',
    'importaciones',
    'comercio',
    'indec',
    'fob',
    'cif',
    'paises',
  ],
  '/economia/exportaciones-provincias': [
    'exportaciones',
    'provincias',
    'opex',
    'origen provincial',
    'indec',
    'fob',
    'mapa',
  ],
  '/economia/pbg-provincias': [
    'pbg',
    'vab',
    'valor agregado',
    'provincias',
    'cepal',
    'producto bruto geografico',
    'mapa',
  ],
  '/economia/rem': ['expectativas', 'bcra', 'relevamiento'],
  '/economia/tipo-de-cambio': ['dolar', 'blue', 'mep', 'ccl'],
  '/economia/ahorro': ['plazo fijo', 'tasas', 'billetera', 'cuenta remunerada'],
  '/economia/depositos-prestamos': [
    'depositos',
    'prestamos',
    'bcra',
    'plazos fijos',
    'cajas de ahorro',
    'credito',
    'dolarizacion',
  ],
  '/economia/tasas-activas': [
    'tna',
    'bcra',
    'prestamos',
    'hipotecarios',
    'tarjetas',
    'personales',
    'adelantos',
    'baibar',
    'uva',
  ],
  '/economia/creditos': ['prestamo', 'personal', 'cft'],
  '/economia/fci': ['fondo', 'cuotaparte', 'patrimonio'],
  '/economia/mercado': ['broker', 'comision', 'cobro', 'fal', 'mcp'],
  '/economia/letras': ['lecap', 'boncap'],
  '/economia/balances-empresas': [
    'balance',
    'estados contables',
    'estados financieros',
    'cnv',
    'empresa',
    'cuit',
    'activo',
    'pasivo',
    'patrimonio neto',
    'ingresos',
    'ebit',
    'ebitda',
    'resultado operativo',
    'estado de resultados',
    'ganancias',
    'roe',
    'roa',
    'ypf',
    'bancos',
    'seguros',
  ],
  '/economia/riesgo-pais': ['embi', 'rp'],
  '/economia/reservas': ['bcra'],
  '/economia/actividad-economica': ['emae', 'sector', 'sectores', 'industria'],
  '/economia/industria-mineria': [
    'ipi',
    'industria',
    'mineria',
    'manufacturero',
    'minero',
    'indec',
    'litio',
    'petroleo',
    'isac',
    'construccion',
    'insumos',
  ],
  '/economia/turismo': [
    'turismo',
    'hoteleria',
    'hotel',
    'eoh',
    'eti',
    'viajeros',
    'indec',
    'receptivo',
    'emisivo',
    'mapa',
  ],
  '/economia/puestos-trabajo': [
    'empleo',
    'asalariados',
    'registrados',
    'informalidad',
    'participacion salarial',
    'generacion del ingreso',
    'valor agregado',
    'sectores',
    'indec',
  ],
  '/economia/rigi': [
    'rigi',
    'grandes inversiones',
    'incentivo',
    'proyectos',
    'mineria',
    'vaca muerta',
    'boletin oficial',
    'mapa',
  ],
  '/economia/balanza-pagos': [
    'balanza',
    'pagos',
    'cuenta corriente',
    'deuda externa',
    'pii',
    'posicion de inversion',
    'indec',
    'sector externo',
  ],
  '/economia/balance-cambiario': [
    'balance cambiario',
    'bcra',
    'cuenta corriente',
    'dolarizacion',
    'billetes',
    'fmi',
    'reservas',
    'mercado de cambios',
    'sector externo',
  ],
  '/economia/mercado-cambios': [
    'mercado de cambios',
    'mulc',
    'ingresos',
    'egresos',
    'bcra',
    'liquidacion',
    'sectores',
    'sector externo',
  ],
  '/economia/energia': [
    'energia',
    'electricidad',
    'cammesa',
    'sadi',
    'demanda',
    'generacion',
    'mw',
    'gwh',
    'mapa',
    'provincias',
    'embalses',
    'cuencas',
    'Limay',
    'Neuquén',
    'AIC',
    'Chocón',
  ],
  '/economia/bonos': ['cer'],
  '/economia/bonos-usd': ['al30', 'gd30', 'mep'],
  '/economia/ons': ['obligaciones negociables'],
  '/economia/cedears': ['cedear'],
  '/economia/monetario': ['badlar', 'tamar', 'cer', 'uva', 'base monetaria'],
  '/economia/agregados-monetarios': [
    'm1',
    'm2',
    'm3',
    'base monetaria',
    'agregados',
    'bcra',
    'circulante',
  ],
  '/economia/balance-bcra': [
    'reservas',
    'leliq',
    'pases',
    'adelantos',
    'tesoro',
    'factores',
    'base monetaria',
    'bcra',
  ],
  '/gobierno/diputados': ['congreso', 'bancas'],
  '/gobierno/senadores': ['congreso', 'senado'],
  '/gobierno/votaciones': ['actas'],
  '/gobierno/presupuesto': ['fiscal'],
  '/gobierno/presupuesto-nacional': [
    'gasto',
    'finalidad',
    'devengado',
    'ejecucion',
    'pib',
  ],
  '/gobierno/presupuesto-proyecto': [
    'proyecto',
    'presupuesto',
    '2027',
    'ley',
    'ninez',
    'onp',
  ],
  '/gobierno/ingresos-gastos': ['fiscal', 'imig'],
  '/gobierno/presidencia': ['presidente', 'icg', 'confianza', 'mandato'],
  '/gobierno/elecciones': [
    'elecciones',
    '2027',
    'polymarket',
    'predicciones',
    'milei',
    'kicillof',
    'apuestas',
    'presidente',
    'calendario',
    'cronograma',
    'hitos',
  ],
  '/gobierno/elecciones/encuestas': [
    'elecciones',
    'encuestas',
    'encuestadoras',
    'sondeos',
    'intencion de voto',
    'presidente',
    'candidatos',
    'milei',
    'kicillof',
  ],
  '/gobierno/elecciones/resultados': [
    'elecciones',
    'resultados',
    'escrutinio',
    'votos',
    'paso',
    'balotaje',
    'presidente',
    'gobernador',
    'diputados',
    'senadores',
    'participacion',
  ],
  '/sociedad/empleo': [
    'desempleo',
    'desocupacion',
    'trabajo',
    'informalidad',
    'subocupacion',
    'mercado de trabajo',
    'eph',
  ],
  '/sociedad/pobreza': ['indigencia'],
  '/sociedad/distribucion-ingreso': [
    'gini',
    'deciles',
    'desigualdad',
    'ingresos',
    'eph',
    'brecha',
    'indec',
  ],
  '/sociedad/poblacion': ['habitantes'],
  '/sociedad/feriados': ['calendario', 'feriado', 'bancario'],
  '/territorio/provincias': ['mapa', 'poblacion'],
  '/territorio/mapa-fiscal': [
    'mapa',
    'fiscal',
    'provincias',
    'deficit',
    'superavit',
    'hacienda',
    'ejecucion',
  ],
  '/territorio/mapa-gasto': [
    'mapa',
    'gasto',
    'presupuesto',
    'provincias',
    'devengado',
    'nacional',
  ],
  '/territorio/delitos': ['mapa', 'delito', 'snic', 'seguridad', 'crimen'],
  '/territorio/nivel-educativo': [
    'mapa',
    'educacion',
    'censo',
    'indec',
    'instruccion',
    'escolaridad',
  ],
  '/territorio/servicios': [
    'mapa',
    'censo',
    'indec',
    'cloacas',
    'agua',
    'gas',
    'internet',
    'renabap',
    'barrios populares',
    'infraestructura',
  ],
  '/territorio/demografia': [
    'mapa',
    'censo',
    'indec',
    'poblacion',
    'densidad',
    'crecimiento',
    'envejecimiento',
    'masculinidad',
  ],
  '/territorio/trabajo': [
    'mapa',
    'censo',
    'indec',
    'desocupacion',
    'empleo',
    'actividad',
    'jubilacion',
    'pension',
    'prevision',
    'salud',
    'obra social',
  ],
  '/territorio/clima': [
    'clima',
    'tiempo',
    'smn',
    'temperatura',
    'pronostico',
    'estaciones',
    'humedad',
    'viento',
    'lluvia',
    'mapa',
  ],
  '/territorio/pobreza': [
    'mapa',
    'eph',
    'indec',
    'pobreza',
    'indigencia',
    'desocupacion',
    'empleo',
    'aglomerado',
    'trabajo',
  ],
}

const MONETARIO_CARD_KEYS = [
  'badlar',
  'tamar',
  'depositos30d',
  'cer',
  'uva',
  'baseMonetaria',
  'depositos',
  'prestamos',
] as const satisfies readonly BcraMonetariaKey[]

const MONETARIO_STOCK_KEYS = [
  'baseMonetaria',
  'depositos',
  'prestamos',
] as const satisfies readonly BcraMonetariaKey[]

function page(title: string, path: string, section: string): SearchEntry {
  return {
    id: `page:${path}`,
    kind: 'page',
    title,
    section,
    path,
    keywords: PAGE_KEYWORDS[path] ?? [],
  }
}

function block(
  kind: 'panel' | 'card',
  path: string,
  section: string,
  input: BlockInput,
): SearchEntry {
  const spec = typeof input === 'string' ? { title: input } : input
  const panelKey = spec.panelKey ?? slugifyPanelKey(spec.title)
  return {
    id: `${kind}:${path}:${panelKey}`,
    kind,
    title: spec.title,
    section,
    path,
    panelKey,
    keywords: spec.keywords ?? [],
  }
}

function pagesFromNav(): SearchEntry[] {
  const entries: SearchEntry[] = APP_NAV_ITEMS.map((item) =>
    page(item.label, item.to, 'Principal'),
  )

  const areas = [
    { links: ECONOMIA_NAV, section: 'Economía' },
    { links: GOBIERNO_NAV, section: 'Gobierno' },
    { links: SOCIEDAD_NAV, section: 'Sociedad' },
    { links: TERRITORIO_NAV, section: 'Territorio' },
  ] as const

  for (const area of areas) {
    for (const link of area.links) {
      if ('exact' in link && link.exact) continue
      const group = groupLabelForPath(link.to)
      entries.push(
        page(link.label, link.to, group ? `${area.section} · ${group}` : area.section),
      )
    }
  }

  return entries
}

function registerBlocks(): SearchEntry[] {
  const entries: SearchEntry[] = []
  const add = (
    kind: 'panel' | 'card',
    path: string,
    section: string,
    items: BlockInput[],
  ) => {
    for (const item of items) entries.push(block(kind, path, section, item))
  }

  add('card', '/', 'Overview', [
    'Dólar oficial',
    'Dólar blue',
    'MEP',
    'CCL / brecha',
    'Inflación mensual',
    'Inflación YoY',
    'EMAE YoY (original)',
    'Riesgo país',
    'Reservas BCRA',
    'Mejor plazo fijo',
    {
      title: 'Mejor cuenta / billetera',
      panelKey: 'mejor-billetera-ars',
      keywords: ['cuenta remunerada', 'T+0', 'ARS'],
    },
    'Mejor dólar (venta)',
    'AL30D',
    'GD30D',
    'Spread GD30\u2212AL30',
    'Mejor LECAP (TEM)',
    'Desempleo',
    'Pobreza',
    'Salario real',
    'Población',
  ])
  add('panel', '/', 'Overview', [
    'Cotizaciones vs. oficial',
    'Cotizaciones USD',
    'Tipo de cambio',
    'Inflación',
    'EMAE',
    { title: 'Riesgo país', panelKey: 'riesgo-pais-chart' },
    'Reservas',
    { title: 'Bonos USD', panelKey: 'bonos-usd-tabla' },
    'AL vs GD por vencimiento',
    'Diputados',
    'Senado',
    'Resultado fiscal',
    'Últimas votaciones',
    'Provincias · top 10',
  ])

  add('card', '/economia', 'Economía', [
    'Dólar oficial',
    'Dólar blue',
    'MEP / CCL',
    'Inflación mensual',
    'Inflación YoY',
    'EMAE YoY (original)',
    'Riesgo país',
    'Reservas',
    'AL30D',
    'GD30D',
    'Spread GD30\u2212AL30',
    'BADLAR',
  ])
  add('panel', '/economia', 'Economía', [
    'Cotizaciones vs. oficial',
    'Cotizaciones USD',
    'Tipo de cambio',
    'Inflación',
    'EMAE',
    { title: 'Riesgo país', panelKey: 'riesgo-pais-chart' },
    { title: 'Reservas', panelKey: 'reservas-chart' },
    'Bonos CER',
    'Bonos USD',
    'Tasas hoy',
    'Monetario y tasas',
    'Mercado · gainers',
    'Mercado · losers',
  ])

  add('panel', '/economia/inflacion', 'Inflación', [
    'Inflación',
    {
      title: 'Inflación acumulada por presidente',
      panelKey: 'inflacion-acumulada-presidentes',
      keywords: ['mandato', 'presidente', 'acumulada'],
    },
  ])
  add('card', '/economia/ipc', 'IPC detallado', [
    { title: 'Nivel general', panelKey: 'ipc-kpi-ipc-0' },
    { title: 'Núcleo', panelKey: 'ipc-kpi-estacionales-nucleo-y-regulados-n' },
    { title: 'Regulados', panelKey: 'ipc-kpi-estacionales-nucleo-y-regulados-r' },
    { title: 'Estacionales', panelKey: 'ipc-kpi-estacionales-nucleo-y-regulados-e' },
    { title: 'Bienes', panelKey: 'ipc-kpi-bienes-y-servicios-b' },
    { title: 'Servicios', panelKey: 'ipc-kpi-bienes-y-servicios-s' },
  ])
  add('panel', '/economia/ipc', 'IPC detallado', [
    { title: 'Núcleo, regulados y estacionales', panelKey: 'ipc-nucleo-regulados' },
    { title: 'Bienes y servicios', panelKey: 'ipc-bienes-servicios' },
    {
      title: 'Variación mensual por división',
      panelKey: 'ipc-heatmap-divisiones',
      keywords: ['heatmap', 'coicop'],
    },
    { title: 'Contribución por división', panelKey: 'ipc-contribucion' },
    { title: 'Ranking de aperturas', panelKey: 'ipc-ranking-aperturas' },
    {
      title: 'Comparación regional',
      panelKey: 'ipc-mapa-regional',
      keywords: ['mapa', 'region', 'gba'],
    },
  ])
  add('card', '/economia/alimentos', 'Inflación de alimentos', [
    { title: 'Alimentos y bebidas', panelKey: 'alimentos-kpi-division' },
    { title: 'Vs nivel general', panelKey: 'alimentos-kpi-vs-general' },
    { title: 'Interanual', panelKey: 'alimentos-kpi-via' },
    { title: 'Rubro que más subió', panelKey: 'alimentos-kpi-mas-subio' },
    { title: 'Rubro que más frenó', panelKey: 'alimentos-kpi-mas-freno' },
    { title: 'Los que más subieron en 12 meses', panelKey: 'alimentos-kpi-precios-top' },
    {
      title: 'Los que menos subieron en 12 meses',
      panelKey: 'alimentos-kpi-precios-bottom',
    },
  ])
  add('panel', '/economia/alimentos', 'Inflación de alimentos', [
    {
      title: 'Variación por rubro',
      panelKey: 'alimentos-variacion-rubro',
      keywords: ['mensual', 'interanual', 'clases'],
    },
    {
      title: 'Incidencia por rubro',
      panelKey: 'alimentos-incidencia-rubro',
      keywords: ['ponderacion', 'puntos'],
    },
    {
      title: 'Rubro × región',
      panelKey: 'alimentos-heatmap-region',
      keywords: ['heatmap', 'region'],
    },
    {
      title: 'Serie por rubro',
      panelKey: 'alimentos-serie-rubros',
      keywords: ['indice', 'interanual'],
    },
    {
      title: 'Precios promedio',
      panelKey: 'alimentos-precios-tabla',
      keywords: ['precio', 'producto', 'asado', 'indec'],
    },
    {
      title: 'Ranking de precios',
      panelKey: 'alimentos-precios-ranking',
      keywords: ['ranking', 'interanual', 'subieron'],
    },
    {
      title: 'Detalle de producto',
      panelKey: 'alimentos-precios-detalle',
      keywords: ['serie', 'real', 'region'],
    },
  ])
  add('card', '/economia/salario-real', 'Salario real', [
    { title: 'Total · real interanual', panelKey: 'salario-real-kpi-total' },
    {
      title: 'Privado registrado · real interanual',
      panelKey: 'salario-real-kpi-privadoRegistrado',
    },
    { title: 'Público · real interanual', panelKey: 'salario-real-kpi-publico' },
    {
      title: 'No registrado · real interanual',
      panelKey: 'salario-real-kpi-noRegistrado',
    },
  ])
  add('panel', '/economia/salario-real', 'Salario real', [
    { title: 'Índice de salario real', panelKey: 'salario-real-indice' },
    { title: 'Salario e IPC interanual', panelKey: 'salario-real-tabla' },
  ])
  add('card', '/economia/canastas', 'Canastas básicas', [
    { title: 'CBA adulto', panelKey: 'canastas-kpi-cba-adulto' },
    { title: 'CBT adulto', panelKey: 'canastas-kpi-cbt-adulto' },
    { title: 'CBT hogar tipo 2', panelKey: 'canastas-kpi-cbt-hogar-2' },
  ])
  add('panel', '/economia/canastas', 'Canastas básicas', [
    {
      title: 'Calculadora de hogar',
      panelKey: 'canastas-calculadora',
      keywords: ['adulto equivalente', 'integrantes', 'ingreso'],
    },
    { title: 'CBA y CBT por adulto equivalente', panelKey: 'canastas-serie-adulto' },
    {
      title: '¿Las canastas suben más que la inflación?',
      panelKey: 'canastas-vs-ipc',
      keywords: ['ipc', 'interanual'],
    },
    { title: 'Canasta de crianza por tramo', panelKey: 'canastas-crianza-tramos' },
    { title: 'Canasta de crianza en el tiempo', panelKey: 'canastas-crianza-serie' },
  ])
  add('card', '/economia/consumo', 'Consumo masivo', [
    { title: 'Supermercados reales', panelKey: 'consumo-kpi-super-reales' },
    { title: 'Mayoristas reales', panelKey: 'consumo-kpi-mayor-reales' },
    { title: 'Online', panelKey: 'consumo-kpi-online' },
    { title: 'Tarjeta de crédito', panelKey: 'consumo-kpi-credito' },
  ])
  add('panel', '/economia/consumo', 'Consumo masivo', [
    {
      title: 'Índice de ventas reales',
      panelKey: 'consumo-indice-reales',
      keywords: ['constantes', 'inflacion', 'interanual'],
    },
    { title: 'Participación por rubro', panelKey: 'consumo-rubros-share' },
    { title: 'Variación nominal por rubro', panelKey: 'consumo-rubros-yoy' },
    { title: 'Medios de pago', panelKey: 'consumo-medios-pago' },
    { title: 'Canal online', panelKey: 'consumo-canal-online' },
    {
      title: 'Mapa por jurisdicción',
      panelKey: 'consumo-mapa-provincias',
      keywords: ['mapa', 'provincias', 'bocas'],
    },
  ])
  add('card', '/economia/comercio-exterior', 'Comercio exterior', [
    { title: 'Exportaciones', panelKey: 'ce-kpi-exportaciones' },
    { title: 'Importaciones', panelKey: 'ce-kpi-importaciones' },
    { title: 'Saldo', panelKey: 'ce-kpi-saldo' },
  ])
  add('panel', '/economia/comercio-exterior', 'Comercio exterior', [
    { title: 'Mapa por país', panelKey: 'ce-mapa-paises', keywords: ['mapa', 'mundo'] },
    { title: 'Principales destinos', panelKey: 'ce-ranking-destinos' },
    { title: 'Principales orígenes', panelKey: 'ce-ranking-origenes' },
    { title: 'Serie anual', panelKey: 'ce-serie-anual' },
    { title: 'Exportaciones por rubro', panelKey: 'ce-rubros-exportacion' },
    { title: 'Importaciones por uso económico', panelKey: 'ce-usos-importacion' },
    { title: 'Detalle de país', panelKey: 'ce-detalle-pais' },
  ])
  add('card', '/economia/exportaciones-provincias', 'Exportaciones por provincia', [
    { title: 'Total nacional', panelKey: 'opex-kpi-nacional' },
    { title: 'Principal provincia', panelKey: 'opex-kpi-principal' },
    { title: 'Total semestral', panelKey: 'opex-kpi-semestre' },
  ])
  add('panel', '/economia/exportaciones-provincias', 'Exportaciones por provincia', [
    {
      title: 'Mapa por provincia',
      panelKey: 'opex-mapa-provincias',
      keywords: ['mapa', 'provincias'],
    },
    { title: 'Ranking de provincias', panelKey: 'opex-ranking-provincias' },
    { title: 'Composición por rubro', panelKey: 'opex-composicion-rubros' },
    { title: 'Serie anual provincial', panelKey: 'opex-serie-provincia' },
    { title: 'Principales productos', panelKey: 'opex-productos-provincia' },
    { title: 'Principales destinos', panelKey: 'opex-destinos-provincia' },
  ])
  add('card', '/economia/pbg-provincias', 'Valor agregado por provincia', [
    { title: 'Crecimiento real nacional', panelKey: 'pbg-kpi-nacional' },
    { title: 'Crecimiento real nacional previo', panelKey: 'pbg-kpi-nacional-previo' },
    { title: 'Mayor participación', panelKey: 'pbg-kpi-principal' },
    { title: 'Mayor crecimiento', panelKey: 'pbg-kpi-crecimiento' },
  ])
  add('panel', '/economia/pbg-provincias', 'Valor agregado por provincia', [
    {
      title: 'Mapa por provincia',
      panelKey: 'pbg-mapa-provincias',
      keywords: ['mapa', 'provincias', 'vab'],
    },
    {
      title: 'Peso de cada provincia en el valor agregado',
      panelKey: 'pbg-cartograma-vab',
      keywords: ['cartograma', 'participacion', 'vab'],
    },
    { title: 'Ranking de provincias', panelKey: 'pbg-ranking-provincias' },
    { title: 'Composición por sector', panelKey: 'pbg-composicion-sectores' },
    { title: 'Índice de valor agregado', panelKey: 'pbg-serie-provincia' },
    { title: 'Principales ramas', panelKey: 'pbg-ramas-provincia' },
    { title: 'Crecimiento por sector', panelKey: 'pbg-crecimiento-sectores' },
  ])
  add('panel', '/economia/rem', 'REM', [
    {
      title: 'Inflación: expectativas versus realidad',
      panelKey: 'rem-inflacion-expectativas',
      keywords: ['ipc', 'rem', 'expectativas'],
    },
    {
      title: 'Dashboard REM',
      panelKey: 'rem-dashboard',
      keywords: ['ultimo', 'informe', 'expectativas'],
    },
  ])
  add('panel', '/economia/tipo-de-cambio', 'Tipo de cambio', [
    'Tipo de cambio',
    'Últimas cotizaciones',
    'Dólar por proveedor',
    'Histórico proveedor',
    {
      title: 'Cotizaciones de otras monedas',
      panelKey: 'cotizaciones-otras-monedas',
      keywords: ['euro', 'real', 'peso uruguayo', 'peso chileno', 'eur', 'brl'],
    },
    {
      title: 'Mayorista dentro de la banda',
      panelKey: 'bandas-cambiarias',
      keywords: ['banda', 'mayorista', 'bcra', 'flotacion'],
    },
  ])
  add('card', '/economia/tipo-de-cambio', 'Tipo de cambio', [
    { title: 'Mayorista', panelKey: 'bandas-kpi-mayorista' },
    { title: 'Techo de la banda', panelKey: 'bandas-kpi-techo' },
    { title: 'Distancia al techo', panelKey: 'bandas-kpi-distancia' },
    { title: 'Posición en la banda', panelKey: 'bandas-kpi-posicion' },
  ])
  add('card', '/economia/depositos-prestamos', 'Depósitos y préstamos', [
    { title: 'Depósitos privados · ARS', panelKey: 'dep-prest-kpi-depositos-pesos' },
    { title: 'Depósitos privados · USD', panelKey: 'dep-prest-kpi-depositos-usd' },
    { title: 'Préstamos privados · ARS', panelKey: 'dep-prest-kpi-prestamos-pesos' },
    { title: 'Préstamos privados · USD', panelKey: 'dep-prest-kpi-prestamos-usd' },
  ])
  add('panel', '/economia/depositos-prestamos', 'Depósitos y préstamos', [
    {
      title: 'Depósitos en pesos por tipo',
      panelKey: 'dep-prest-depositos-pesos',
      keywords: ['cuentas corrientes', 'cajas de ahorro', 'plazo fijo'],
    },
    {
      title: 'Depósitos en USD',
      panelKey: 'dep-prest-depositos-usd',
      keywords: ['dolarizacion', 'usd'],
    },
    {
      title: 'Préstamos en pesos por línea',
      panelKey: 'dep-prest-prestamos-pesos',
      keywords: ['hipotecarios', 'personales', 'tarjetas'],
    },
    {
      title: 'Préstamos privados en USD',
      panelKey: 'dep-prest-prestamos-usd',
      keywords: ['usd', 'prestamos'],
    },
    {
      title: 'Préstamos / depósitos (pesos)',
      panelKey: 'dep-prest-ratio',
      keywords: ['ratio', 'credito'],
    },
  ])
  add('card', '/economia/tasas-activas', 'Tasas activas', [
    { title: 'Personales', panelKey: 'tasas-activas-kpi-personales' },
    { title: 'Tarjetas', panelKey: 'tasas-activas-kpi-tarjetas' },
    {
      title: 'Hipotecarios UVA',
      panelKey: 'tasas-activas-kpi-hipotecarios-uva',
    },
    {
      title: 'Adelantos empresas',
      panelKey: 'tasas-activas-kpi-adelantos-empresas',
    },
  ])
  add('panel', '/economia/tasas-activas', 'Tasas activas', [
    {
      title: 'Tasa por línea',
      panelKey: 'tasas-activas-por-linea',
      keywords: ['ranking', 'mensual'],
    },
    {
      title: 'Evolución',
      panelKey: 'tasas-activas-evolucion',
      keywords: ['mensual', 'tna'],
    },
    {
      title: 'Tasas diarias',
      panelKey: 'tasas-activas-diarias',
      keywords: ['baibar', 'adelantos'],
    },
    {
      title: 'Tasa real',
      panelKey: 'tasas-activas-real',
      keywords: ['inflacion', 'interanual'],
    },
  ])
  add('card', '/economia/ahorro', 'Ahorro y tasas', [
    'Mejor PF TNA',
    'Mediana PF TNA',
    {
      title: 'Mejor cuenta / billetera',
      panelKey: 'mejor-billetera',
      keywords: ['cuenta remunerada', 'T+0', 'ARS'],
    },
    'Mejor money market',
    'Inflación mensual',
    'Mejor hipotecario UVA',
  ])
  add('panel', '/economia/ahorro', 'Ahorro y tasas', [
    'Tasa real hoy',
    'Plazo fijo por banco',
    {
      title: 'Cuentas remuneradas y billeteras (ARS)',
      panelKey: 'billeteras-cuentas-remuneradas-ars',
      keywords: ['cuenta remunerada', 'T+0', 'TNA', 'tope'],
    },
    { title: 'Billeteras cripto (APY)', keywords: ['exchange'] },
    'Cuentas remuneradas USD',
    'FCI money market (ARS)',
    'Histórico fondo',
    'Créditos hipotecarios UVA',
    'Tabla hipotecarios UVA',
    'Tasa real — fórmula',
    {
      title: 'Plazo fijo UVA con pago periódico',
      panelKey: 'plazo-fijo-uva-pago-periodico',
      keywords: ['uva', 'plazo fijo', 'periodico'],
    },
    {
      title: 'Plazo fijo precancelable',
      panelKey: 'plazo-fijo-precancelable',
      keywords: ['precancelable', 'plazo fijo'],
    },
    {
      title: 'Plazo fijo en dólares',
      panelKey: 'plazo-fijo-usd',
      keywords: ['usd', 'plazo fijo'],
    },
    {
      title: 'Cauciones',
      panelKey: 'cauciones',
      keywords: ['caución', 'caución bursátil', 'tasa'],
    },
    {
      title: 'Criptopesos',
      panelKey: 'criptopesos',
      keywords: ['token', 'peso tokenizado'],
    },
    {
      title: 'Rendimientos por entidad',
      panelKey: 'rendimientos-por-entidad',
      keywords: ['apy', 'exchange'],
    },
    {
      title: 'Remesas y cuentas del exterior',
      panelKey: 'remesas',
      keywords: ['remesa', 'cuenta usd'],
    },
  ])
  add('panel', '/economia/creditos', 'Créditos', [
    {
      title: 'Préstamos personales',
      panelKey: 'prestamos-personales',
      keywords: ['prestamo', 'cft', 'tna'],
    },
    {
      title: 'Préstamos personales · catálogo',
      panelKey: 'prestamos-personales-bcra',
      keywords: ['catalogo', 'tea maxima'],
    },
  ])
  add('panel', '/economia/fci', 'FCI', [
    {
      title: 'FCI por categoría',
      panelKey: 'fci-categoria',
      keywords: ['mercado de dinero', 'renta fija', 'renta variable'],
    },
    {
      title: 'FCI · patrimonio histórico',
      panelKey: 'fci-mercado-historico',
      keywords: ['industria', 'patrimonio'],
    },
    {
      title: 'Fondos comunes de inversión',
      panelKey: 'fci-fondos',
      keywords: ['listado', 'fondos'],
    },
    {
      title: 'Histórico de fondo',
      panelKey: 'fci-fondo-historico',
      keywords: ['cuotaparte', 'vcp'],
    },
    {
      title: 'Comparación de tasas FCI',
      panelKey: 'fci-comparatasas',
      keywords: ['comparatasas', 'tna'],
    },
  ])
  add('panel', '/economia/mercado', 'Mercado', [
    {
      title: 'Comisiones de brokers',
      panelKey: 'brokers-comisiones',
      keywords: ['broker', 'arancel'],
    },
    {
      title: 'Comisiones de cobro',
      panelKey: 'cobros-comisiones',
      keywords: ['cobro', 'qr', 'pos'],
    },
    {
      title: 'Fondo de asistencia laboral',
      panelKey: 'fal',
      keywords: ['fal', 'asistencia laboral'],
    },
    {
      title: 'Proveedores MCP',
      panelKey: 'mcp',
      keywords: ['mcp'],
    },
  ])
  add('card', '/economia/letras', 'Letras', [
    'Mejor TEM',
    'TEM mediana',
    'Cantidad',
    'Más corta',
    'Más larga',
  ])
  add('panel', '/economia/letras', 'Letras', ['Curva de rendimientos', 'Tabla de letras'])
  add('card', '/economia/balances-empresas', 'Balances de empresas', [
    { title: 'Entidades con balances', panelKey: 'balances-kpi-entidades' },
    { title: 'Presentaciones', panelKey: 'balances-kpi-presentaciones' },
    { title: 'Cierre más reciente', panelKey: 'balances-kpi-cierre-reciente' },
    { title: 'Cierre más frecuente', panelKey: 'balances-kpi-cierre-frecuente' },
    { title: 'Activo', panelKey: 'balances-empresa-activo' },
    { title: 'Pasivo', panelKey: 'balances-empresa-pasivo' },
    { title: 'Patrimonio neto', panelKey: 'balances-empresa-patrimonio' },
    { title: 'Ingresos', panelKey: 'balances-empresa-ingresos', keywords: ['ventas'] },
    {
      title: 'EBIT',
      panelKey: 'balances-empresa-ebit',
      keywords: ['resultado operativo', 'margen'],
    },
    { title: 'EBITDA', panelKey: 'balances-empresa-ebitda', keywords: ['margen'] },
    { title: 'Resultado', panelKey: 'balances-empresa-resultado' },
    { title: 'ROE', panelKey: 'balances-empresa-roe' },
    { title: 'ROA', panelKey: 'balances-empresa-roa' },
  ])
  add('panel', '/economia/balances-empresas', 'Balances de empresas', [
    {
      title: 'Ranking de empresas',
      panelKey: 'balances-ranking',
      keywords: [
        'activo',
        'patrimonio neto',
        'ebitda',
        'ebit',
        'resultado',
        'roe',
        'bancos',
        'seguros',
      ],
    },
    {
      title: 'Activo, pasivo y patrimonio neto',
      panelKey: 'balances-historia-patrimonio',
      keywords: ['historia', 'evolucion', 'empresa'],
    },
    {
      title: 'Resultado',
      panelKey: 'balances-historia-resultado',
      keywords: ['ganancia', 'perdida', 'ejercicio', 'empresa'],
    },
    {
      title: 'EBIT y EBITDA',
      panelKey: 'balances-historia-ebitda',
      keywords: ['resultado operativo', 'depreciaciones', 'amortizaciones', 'empresa'],
    },
    {
      title: 'Estado de resultados',
      panelKey: 'balances-estado-resultados',
      keywords: ['ebit', 'ebitda', 'resultado operativo', 'ingresos', 'costos', 'ventas'],
    },
    {
      title: 'ROE y ROA',
      panelKey: 'balances-historia-rentabilidad',
      keywords: ['rentabilidad', 'empresa'],
    },
    {
      title: 'Presentaciones de la empresa',
      panelKey: 'balances-presentaciones',
      keywords: ['cnv', 'auditor', 'cuentas'],
    },
    {
      title: 'Últimos balances',
      panelKey: 'balances-ultimos',
      keywords: ['cnv', 'tabla', 'cierre', 'empresas'],
    },
  ])
  add('card', '/economia/riesgo-pais', 'Riesgo país', [
    'Actual (intradía)',
    {
      title: 'Riesgo país · último',
      panelKey: 'riesgo-pais-ultimo',
      keywords: ['cierre', 'ultimo'],
    },
  ])
  add('panel', '/economia/riesgo-pais', 'Riesgo país', ['Riesgo país'])
  add('panel', '/economia/reservas', 'Reservas', ['Reservas internacionales'])
  add('panel', '/economia/actividad-economica', 'Actividad', [
    'Actividad económica',
    'EMAE YoY',
    {
      title: 'Variación interanual por sector',
      panelKey: 'emae-variacion-sector',
      keywords: ['emae', 'sector', 'interanual'],
    },
    {
      title: 'Mapa de calor sectorial',
      panelKey: 'emae-heatmap-sectorial',
      keywords: ['heatmap', 'mapa de calor', 'emae', 'sector'],
    },
    {
      title: 'Evolución por sector',
      panelKey: 'emae-evolucion-sector',
      keywords: ['emae', 'sector', 'indice'],
    },
  ])
  add('card', '/economia/precios-mayoristas', 'Precios mayoristas', [
    { title: 'IPIM mensual', panelKey: 'sipm-kpi-ipim-mm' },
    { title: 'IPIM interanual', panelKey: 'sipm-kpi-ipim-yoy' },
    { title: 'ICC mensual', panelKey: 'sipm-kpi-icc-mm' },
    { title: 'ICC interanual', panelKey: 'sipm-kpi-icc-yoy' },
    {
      title: 'ICC mano de obra vs materiales',
      panelKey: 'sipm-kpi-icc-mo-mat',
    },
    { title: 'IPC del mismo mes', panelKey: 'sipm-kpi-ipc-mm' },
  ])
  add('panel', '/economia/precios-mayoristas', 'Precios mayoristas', [
    {
      title: 'Mayoristas vs. consumidor',
      panelKey: 'sipm-mayoristas-vs-ipc',
      keywords: ['ipim', 'ipp', 'ipc', 'interanual'],
    },
    {
      title: 'Precios mayoristas por rubro',
      panelKey: 'sipm-rubro',
      keywords: ['sipm', 'division', 'ipim'],
    },
    {
      title: 'Mapa de calor mayorista',
      panelKey: 'sipm-heatmap',
      keywords: ['heatmap', 'sipm', 'division'],
    },
    {
      title: 'Costo de la construcción',
      panelKey: 'sipm-icc-costo',
      keywords: ['icc', 'materiales', 'mano de obra'],
    },
    {
      title: 'Construcción por capítulo',
      panelKey: 'sipm-icc-capitulo',
      keywords: ['icc', 'capitulo', 'item'],
    },
    {
      title: 'Evolución por rubro',
      panelKey: 'sipm-evolucion-rubro',
      keywords: ['sipm', 'division', 'interanual'],
    },
  ])
  add('card', '/economia/industria-mineria', 'Industria, construcción y minería', [
    { title: 'IPI manufacturero interanual', panelKey: 'ipi-kpi-man-yoy' },
    { title: 'IPI manufacturero mensual', panelKey: 'ipi-kpi-man-mm' },
    { title: 'IPI minero interanual', panelKey: 'ipi-kpi-min-yoy' },
    { title: 'IPI minero mensual', panelKey: 'ipi-kpi-min-mm' },
    { title: 'Mayor suba industrial', panelKey: 'ipi-kpi-mayor-suba' },
    { title: 'Mayor caída industrial', panelKey: 'ipi-kpi-mayor-caida' },
    { title: 'ISAC interanual', panelKey: 'isac-kpi-yoy' },
    { title: 'ISAC mensual', panelKey: 'isac-kpi-mm' },
  ])
  add('panel', '/economia/industria-mineria', 'Industria, construcción y minería', [
    {
      title: 'Producción industrial y minera',
      panelKey: 'ipi-produccion',
      keywords: ['ipi', 'manufacturero', 'minero'],
    },
    {
      title: 'Industria por división',
      panelKey: 'ipi-industria-division',
      keywords: ['ipi', 'division'],
    },
    {
      title: 'Mapa de calor industrial',
      panelKey: 'ipi-heatmap-industrial',
      keywords: ['heatmap', 'ipi', 'division'],
    },
    {
      title: 'Minería por producto',
      panelKey: 'ipi-mineria-producto',
      keywords: ['mineria', 'litio', 'petroleo'],
    },
    {
      title: 'Evolución por división',
      panelKey: 'ipi-evolucion-division',
      keywords: ['ipi', 'division', 'indice'],
    },
    {
      title: 'Nivel del ISAC',
      panelKey: 'isac-nivel',
      keywords: ['isac', 'construccion', 'indice'],
    },
    {
      title: 'Insumos de la construcción',
      panelKey: 'isac-insumos-yoy',
      keywords: ['isac', 'insumos', 'cemento', 'hierro'],
    },
    {
      title: 'Mapa de calor de insumos',
      panelKey: 'isac-heatmap-insumos',
      keywords: ['heatmap', 'isac', 'insumos'],
    },
  ])
  add('card', '/economia/turismo', 'Turismo', [
    { title: 'Viajeros hoteleros', panelKey: 'turismo-kpi-viajeros' },
    { title: 'Ocupación de habitaciones', panelKey: 'turismo-kpi-ocupacion' },
    { title: 'Turistas receptivos', panelKey: 'turismo-kpi-receptivo' },
    { title: 'Turistas emisivos', panelKey: 'turismo-kpi-emisivo' },
  ])
  add('panel', '/economia/turismo', 'Turismo', [
    {
      title: 'Mapa por provincia',
      panelKey: 'turismo-mapa-provincias',
      keywords: ['turismo', 'provincia', 'viajeros', 'ocupacion'],
    },
    {
      title: 'Principales destinos',
      panelKey: 'turismo-ranking-destinos',
      keywords: ['turismo', 'destino', 'ranking'],
    },
    {
      title: 'Viajeros residentes y no residentes',
      panelKey: 'turismo-serie-residentes',
      keywords: ['turismo', 'residentes', 'serie'],
    },
    {
      title: 'Receptivo, emisivo y saldo',
      panelKey: 'turismo-serie-internacional',
      keywords: ['turismo', 'internacional', 'saldo'],
    },
    {
      title: 'Turistas por vía de acceso',
      panelKey: 'turismo-pasos',
      keywords: ['turismo', 'via', 'aerea', 'terrestre'],
    },
  ])
  add('card', '/economia/puestos-trabajo', 'Puestos de trabajo', [
    { title: 'Puestos de trabajo', panelKey: 'puestos-kpi-total' },
    { title: 'Asalariados registrados', panelKey: 'puestos-kpi-registrados' },
    { title: 'Asalariados no registrados', panelKey: 'puestos-kpi-no-registrados' },
    { title: 'No asalariados', panelKey: 'puestos-kpi-no-asalariados' },
    {
      title: 'Participación salarial en el valor agregado',
      panelKey: 'puestos-kpi-participacion-salarial',
    },
  ])
  add('panel', '/economia/puestos-trabajo', 'Puestos de trabajo', [
    { title: 'Puestos de trabajo por tipo', panelKey: 'puestos-serie-tipo' },
    {
      title: 'Participación salarial',
      panelKey: 'puestos-participacion-salarial',
      keywords: ['valor agregado', 'remuneracion'],
    },
    {
      title: 'Ranking de sectores',
      panelKey: 'puestos-ranking-sectores',
      keywords: ['sector', 'no registrados'],
    },
    { title: 'Detalle de sectores', panelKey: 'puestos-detalle-sectores' },
  ])
  add('card', '/economia/rigi', 'RIGI', [
    { title: 'Proyectos aprobados', panelKey: 'rigi-kpi-aprobados' },
    { title: 'Inversión aprobada', panelKey: 'rigi-kpi-inversion' },
    { title: 'Empleos aprobados', panelKey: 'rigi-kpi-empleos' },
    { title: 'Proyectos en evaluación', panelKey: 'rigi-kpi-eval-cantidad' },
    { title: 'Inversión en evaluación', panelKey: 'rigi-kpi-eval-inversion' },
    { title: 'Empleos en evaluación', panelKey: 'rigi-kpi-eval-empleos' },
  ])
  add('panel', '/economia/rigi', 'RIGI', [
    {
      title: 'Inversión por sector',
      panelKey: 'rigi-inversion-sector',
      keywords: ['sector', 'mineria', 'petroleo'],
    },
    {
      title: 'Proyectos por sector',
      panelKey: 'rigi-cantidad-sector',
      keywords: ['sector', 'evaluacion', 'aprobados'],
    },
    {
      title: 'Inversión aprobada por provincia',
      panelKey: 'rigi-mapa-provincias',
      keywords: ['mapa', 'provincias', 'coropleta'],
    },
    {
      title: 'Inversión por provincia',
      panelKey: 'rigi-inversion-provincia',
      keywords: ['provincia', 'ranking', 'sector', 'barras'],
    },
    {
      title: 'Proyectos RIGI aprobados',
      panelKey: 'rigi-tabla-proyectos',
      keywords: ['tabla', 'resolucion', 'boletin'],
    },
  ])
  add('card', '/economia/balanza-pagos', 'Balanza de pagos', [
    { title: 'Cuenta corriente', panelKey: 'balanza-kpi-cuenta-corriente' },
    { title: 'Bienes', panelKey: 'balanza-kpi-bienes' },
    { title: 'Variación de reservas', panelKey: 'balanza-kpi-reservas' },
    { title: 'Deuda externa bruta', panelKey: 'balanza-kpi-deuda' },
    { title: 'PII neta', panelKey: 'balanza-kpi-pii' },
  ])
  add('panel', '/economia/balanza-pagos', 'Balanza de pagos', [
    {
      title: 'Cuenta corriente por componente',
      panelKey: 'balanza-cuenta-corriente',
      keywords: ['cuenta corriente', 'bienes', 'servicios', 'ingreso'],
    },
    {
      title: 'Saldo de servicios por categoría',
      panelKey: 'balanza-servicios',
      keywords: ['servicios', 'viajes', 'transporte'],
    },
    {
      title: 'Deuda externa por sector',
      panelKey: 'balanza-deuda-sector',
      keywords: ['deuda', 'sector', 'gobierno'],
    },
    {
      title: 'Participación por sector',
      panelKey: 'balanza-deuda-share',
      keywords: ['deuda', 'participacion'],
    },
    {
      title: 'Activos, pasivos y posición neta',
      panelKey: 'balanza-pii',
      keywords: ['pii', 'activos', 'pasivos'],
    },
  ])
  add('card', '/economia/balance-cambiario', 'Balance cambiario', [
    { title: 'Cuenta corriente', panelKey: 'bc-kpi-cuenta-corriente' },
    { title: 'Billetes sector privado', panelKey: 'bc-kpi-billetes' },
    { title: 'Operaciones con el FMI', panelKey: 'bc-kpi-fmi' },
    { title: 'Variación de reservas', panelKey: 'bc-kpi-reservas' },
  ])
  add('panel', '/economia/balance-cambiario', 'Balance cambiario', [
    {
      title: 'Cuenta corriente por componente',
      panelKey: 'bc-cuenta-corriente',
      keywords: ['cuenta corriente', 'bienes', 'servicios', 'cambiario'],
    },
    {
      title: 'Compra-venta de billetes',
      panelKey: 'bc-billetes',
      keywords: ['dolarizacion', 'billetes', 'privado'],
    },
    {
      title: 'Cuenta financiera',
      panelKey: 'bc-cuenta-financiera',
      keywords: ['financiera', 'fmi', 'inversion'],
    },
    {
      title: 'Variación de reservas por transacciones',
      panelKey: 'bc-variacion-reservas',
      keywords: ['reservas', 'bcra'],
    },
    {
      title: 'Detalle mensual',
      panelKey: 'bc-detalle',
      keywords: ['detalle', 'conceptos', 'mes'],
    },
    {
      title: 'Flujos brutos',
      panelKey: 'bc-flujos-brutos',
      keywords: ['exportaciones', 'importaciones', 'fmi', 'brutos'],
    },
  ])
  add('card', '/economia/mercado-cambios', 'Mercado de cambios', [
    { title: 'Ingresos', panelKey: 'mc-kpi-ingresos' },
    { title: 'Egresos', panelKey: 'mc-kpi-egresos' },
    { title: 'Neto', panelKey: 'mc-kpi-neto' },
  ])
  add('panel', '/economia/mercado-cambios', 'Mercado de cambios', [
    {
      title: 'Conceptos',
      panelKey: 'mc-desglose',
      keywords: ['bienes', 'servicios', 'conceptos', 'desglose'],
    },
    {
      title: 'Ingresos, egresos y neto',
      panelKey: 'mc-historia',
      keywords: ['historia', 'flujos', 'neto'],
    },
    {
      title: 'Ranking por neto',
      panelKey: 'mc-sectores-ranking',
      keywords: ['sectores', 'ranking', 'oleaginosos'],
    },
    {
      title: 'Neto del sector',
      panelKey: 'mc-sector-serie',
      keywords: ['sector', 'serie'],
    },
  ])
  add('card', '/economia/energia', 'Energía', [
    { title: 'Demanda ahora', panelKey: 'energia-kpi-demanda' },
    { title: 'Vs ayer', panelKey: 'energia-kpi-vs-ayer' },
    { title: 'Vs semana anterior', panelKey: 'energia-kpi-vs-semana' },
    { title: 'Demanda prevista', panelKey: 'energia-kpi-prevista' },
    { title: 'Temperatura', panelKey: 'energia-kpi-temp' },
    { title: 'Pico de la serie', panelKey: 'energia-kpi-pico' },
    { title: 'Demanda máxima', panelKey: 'energia-kpi-pico-hoy' },
    { title: 'Energía', panelKey: 'energia-kpi-energia' },
    {
      title: 'Embalses en rango normal',
      panelKey: 'energia-kpi-embalses-rango',
      keywords: ['embalses', 'cuencas', 'AIC'],
    },
    {
      title: 'Debajo del mínimo normal',
      panelKey: 'energia-kpi-embalses-minimo',
      keywords: ['embalses', 'Alicurá', 'mínimo'],
    },
    {
      title: 'Turbinado Limay vs Neuquén',
      panelKey: 'energia-kpi-embalses-turbinado',
      keywords: ['turbinado', 'Limay', 'Neuquén'],
    },
  ])
  add('panel', '/economia/energia', 'Energía', [
    {
      title: 'Demanda del día',
      panelKey: 'energia-live-demanda',
      keywords: ['cammesa', 'intradia', 'prevista'],
    },
    {
      title: 'Generación del día',
      panelKey: 'energia-live-generacion',
      keywords: ['hidraulica', 'termica', 'nuclear', 'renovable'],
    },
    {
      title: 'Participación actual',
      panelKey: 'energia-live-participacion',
      keywords: ['mix', 'fuentes'],
    },
    {
      title: 'Demanda máxima',
      panelKey: 'energia-serie-demanda',
      keywords: ['pico', 'serie'],
    },
    {
      title: 'Energía diaria',
      panelKey: 'energia-serie-energia',
      keywords: ['gwh'],
    },
    {
      title: 'Temperatura máxima',
      panelKey: 'energia-serie-temp',
      keywords: ['temperatura'],
    },
    {
      title: 'Demanda eléctrica por provincia',
      panelKey: 'energia-mapa-demanda',
      keywords: ['mapa', 'provincias', 'coropleta', 'gba'],
    },
    {
      title: 'Demanda máxima por región',
      panelKey: 'energia-regiones-barras',
      keywords: ['regiones', 'gba', 'nea'],
    },
    {
      title: 'Provincias y distribuidoras',
      panelKey: 'energia-regiones-tabla',
      keywords: ['provincias', 'edenor', 'edesur'],
    },
    {
      title: 'Generación por fuente',
      panelKey: 'energia-serie-generacion',
      keywords: ['generacion', 'fuentes'],
    },
    {
      title: 'Nivel de embalses',
      panelKey: 'energia-embalses-niveles',
      keywords: ['embalses', 'nivel', 'Limay', 'Neuquén', 'Chocón', 'AIC'],
    },
    {
      title: 'Caudales',
      panelKey: 'energia-embalses-caudales',
      keywords: ['caudal', 'turbinado', 'erogado', 'vertido'],
    },
    {
      title: 'Caudales programados',
      panelKey: 'energia-embalses-programados',
      keywords: ['programado', 'erogacion', 'AIC'],
    },
    {
      title: 'Serie de nivel',
      panelKey: 'energia-embalses-serie',
      keywords: ['serie', 'nivel', 'embalse'],
    },
  ])
  add('card', '/economia/actividad-economica', 'Actividad', [
    {
      title: 'Mayor suba',
      panelKey: 'emae-kpi-mayor-suba',
      keywords: ['emae', 'sector'],
    },
    {
      title: 'Mayor caída',
      panelKey: 'emae-kpi-mayor-caida',
      keywords: ['emae', 'sector'],
    },
    {
      title: 'Sectores en alza y en baja',
      panelKey: 'emae-kpi-alza-baja',
      keywords: ['emae', 'sector'],
    },
  ])
  add('panel', '/economia/bonos', 'Bonos CER', ['Bonos CER'])
  add('panel', '/economia/bonos-usd', 'Bonos USD', [
    'Bonares (ley local)',
    'Globales (ley NY)',
    'AL vs GD por vencimiento',
    'Precio por vencimiento',
    'Spread GD \u2212 AL %',
    'Pares AL/AE vs GD',
    {
      title: 'Histórico de bono',
      panelKey: 'historico-bono',
      keywords: ['al30', 'gd30'],
    },
  ])
  add('card', '/economia/ons', 'ONs', [
    'Operadas',
    'Mayor suba',
    'Mayor baja',
    'Volumen total',
  ])
  add('panel', '/economia/ons', 'ONs', ['Tabla de ONs'])
  add('card', '/economia/cedears', 'CEDEARs', [
    'Cantidad',
    '% en suba',
    'Mayor suba',
    'Mayor baja',
  ])
  add('panel', '/economia/cedears', 'CEDEARs', [
    'Mayores subas',
    'Mayores bajas',
    'Tabla de CEDEARs',
  ])
  add('card', '/economia/agregados-monetarios', 'Agregados monetarios', [
    { title: 'Base monetaria', panelKey: 'agregados-kpi-base' },
    { title: 'M2 privado', panelKey: 'agregados-kpi-m2-privado' },
    { title: 'M3', panelKey: 'agregados-kpi-m3' },
    {
      title: 'M2 privado var. interanual',
      panelKey: 'agregados-kpi-m2-var',
    },
  ])
  add('panel', '/economia/agregados-monetarios', 'Agregados monetarios', [
    {
      title: 'Evolución nominal',
      panelKey: 'agregados-evolucion-nominal',
      keywords: ['m1', 'm2', 'm3', 'base'],
    },
    {
      title: 'Términos reales',
      panelKey: 'agregados-terminos-reales',
      keywords: ['cer', 'deflactado'],
    },
    {
      title: 'M2 privado var. interanual',
      panelKey: 'agregados-m2-var',
      keywords: ['interanual', 'm2'],
    },
  ])
  add('card', '/economia/balance-bcra', 'Balance del BCRA', [
    { title: 'Reservas internacionales', panelKey: 'balance-bcra-kpi-reservas' },
    { title: 'Adelantos transitorios', panelKey: 'balance-bcra-kpi-adelantos' },
    { title: 'Depósitos del Tesoro', panelKey: 'balance-bcra-kpi-tesoro' },
    { title: 'Pasivos remunerados', panelKey: 'balance-bcra-kpi-pasivos' },
  ])
  add('panel', '/economia/balance-bcra', 'Balance del BCRA', [
    {
      title: 'Pasivos remunerados',
      panelKey: 'balance-bcra-pasivos',
      keywords: ['leliq', 'pases', 'letras', 'lefi'],
    },
    {
      title: 'Factores de explicación de la base',
      panelKey: 'balance-bcra-factores',
      keywords: ['factores', 'base monetaria'],
    },
    {
      title: 'Adelantos y depósitos del Tesoro',
      panelKey: 'balance-bcra-tesoro',
      keywords: ['adelantos', 'tesoro'],
    },
  ])
  add(
    'card',
    '/economia/monetario',
    'Monetario',
    MONETARIO_CARD_KEYS.map((key) => BCRA_MONETARIA_VARS[key].shortLabel),
  )
  add('panel', '/economia/monetario', 'Monetario', [
    'Tasas hoy',
    'Tasas',
    'CER y UVA',
    ...MONETARIO_STOCK_KEYS.map((key) => BCRA_MONETARIA_VARS[key].label),
  ])

  add('card', '/gobierno', 'Gobierno', [
    'Bloque mayoritario · Diputados',
    'Bloque mayoritario · Senado',
    { title: 'Votaciones', panelKey: 'votaciones-anio', keywords: ['actas'] },
    {
      title: 'Elecciones 2027 · Polymarket',
      panelKey: 'elecciones-2027-polymarket',
      keywords: ['predicciones', 'apuestas', 'milei', 'kicillof', 'presidente'],
    },
    'Resultado primario · último mes',
  ])
  add('panel', '/gobierno', 'Gobierno', [
    'Diputados · composición',
    'Senado · composición',
    'Últimas votaciones',
    'Ingresos y gastos · 12m',
    'Resultado fiscal',
    {
      title: 'Eventos presidenciales',
      panelKey: 'eventos-presidenciales',
      keywords: ['asuncion', 'elecciones', 'presidente', 'cronologia'],
    },
  ])
  add('panel', '/gobierno/diputados', 'Diputados', [
    'Composición por bloque',
    'Bancas por bloque',
    { title: 'Distribución por provincia', panelKey: 'distribucion-provincia' },
    {
      title: 'Matriz provincia × bloque',
      panelKey: 'matriz-provincia-bloque',
      keywords: ['heatmap', 'mapa de calor'],
    },
    'Nómina',
  ])
  add('panel', '/gobierno/senadores', 'Senadores', [
    'Composición por bloque',
    'Bancas por bloque',
    { title: 'Distribución por provincia', panelKey: 'distribucion-provincia' },
    {
      title: 'Matriz provincia × bloque',
      panelKey: 'matriz-provincia-bloque',
      keywords: ['heatmap', 'mapa de calor'],
    },
    'Nómina vigente',
  ])
  add('panel', '/gobierno/votaciones', 'Votaciones', [
    { title: 'Actas', panelKey: 'actas' },
    {
      title: 'Detalle de votación',
      keywords: ['voto por provincia', 'voto por bloque', 'heatmap', 'senado'],
    },
  ])
  add('panel', '/gobierno/presupuesto', 'Presupuesto', [
    'Ingresos y gastos · 12m',
    'Resultado primario y financiero',
    'Serie mensual',
    'Metadatos de fuente',
  ])
  add('card', '/gobierno/presupuesto-nacional', 'Presupuesto nacional', [
    { title: 'Devengado último cerrado', panelKey: 'devengado-ultimo-cerrado' },
    { title: 'Variación real', panelKey: 'variacion-real-devengado' },
    { title: 'Servicios sociales', panelKey: 'share-servicios-sociales' },
    { title: 'Año parcial', panelKey: 'devengado-parcial' },
  ])
  add('panel', '/gobierno/presupuesto-nacional', 'Presupuesto nacional', [
    'Presupuesto nacional',
    {
      title: 'Funciones de la finalidad',
      panelKey: 'funciones-finalidad',
      keywords: ['funcion', 'finalidad'],
    },
    {
      title: 'Presupuesto y ejecución',
      panelKey: 'presupuesto-vs-ejecucion',
      keywords: ['vigente', 'presupuestado', 'devengado'],
    },
    {
      title: 'Recursos y gasto',
      panelKey: 'recursos-vs-gasto',
      keywords: ['resultado', 'recursos'],
    },
  ])
  add('card', '/gobierno/presupuesto-proyecto', 'Presupuesto 2027', [
    { title: 'Gasto total', panelKey: 'proyecto-gasto-total' },
    { title: 'Recursos', panelKey: 'proyecto-recursos' },
    { title: 'Resultado', panelKey: 'proyecto-resultado' },
    { title: 'Seguridad social', panelKey: 'proyecto-seguridad-social' },
    { title: 'Niñez ponderado', panelKey: 'proyecto-ninez-pct', keywords: ['ninez'] },
  ])
  add('panel', '/gobierno/presupuesto-proyecto', 'Presupuesto 2027', [
    'Presupuesto 2027',
    'Proyecto de presupuesto 2027',
    {
      title: 'Composición por finalidad',
      panelKey: 'proyecto-finalidad',
      keywords: ['finalidad', 'funcion'],
    },
    {
      title: 'Composición por jurisdicción',
      panelKey: 'proyecto-jurisdicciones',
      keywords: ['jurisdiccion', 'ministerio'],
    },
    {
      title: 'Composición por inciso',
      panelKey: 'proyecto-incisos',
      keywords: ['inciso'],
    },
    {
      title: 'Recursos del proyecto',
      panelKey: 'proyecto-recursos-tipo',
      keywords: ['recursos', 'tributarios'],
    },
    {
      title: 'Niñez y adolescencia 2027',
      panelKey: 'proyecto-ninez',
      keywords: ['ninez', 'adolescencia'],
    },
  ])
  add('panel', '/gobierno/ingresos-gastos', 'Ingresos/gastos', ['Flujo fiscal'])
  add('card', '/gobierno/presidencia', 'Presidencia', [
    {
      title: 'ICG · último',
      panelKey: 'confianza-gobierno-ultimo',
      keywords: ['icg', 'confianza', 'gobierno'],
    },
  ])
  add('panel', '/gobierno/presidencia', 'Presidencia', [
    {
      title: 'Índice de confianza en el gobierno',
      panelKey: 'confianza-gobierno',
      keywords: ['icg', 'utdt', 'confianza'],
    },
    {
      title: 'Presidentes',
      panelKey: 'presidentes-mandatos',
      keywords: ['mandato', 'timeline', 'presidente'],
    },
  ])
  const ELECCIONES_KEYWORDS = [
    'polymarket',
    'predicciones',
    'apuestas',
    'milei',
    'kicillof',
  ]
  add('card', '/gobierno/elecciones', 'Elecciones 2027', [
    {
      title: 'Favorito · Presidente 2027',
      panelKey: 'elecciones-candidato-1',
      keywords: [...ELECCIONES_KEYWORDS, 'candidato'],
    },
    {
      title: '2.º candidato · Presidente 2027',
      panelKey: 'elecciones-candidato-2',
      keywords: ['polymarket', 'kicillof', 'candidato'],
    },
  ])
  add('panel', '/gobierno/elecciones', 'Elecciones 2027', [
    {
      title: 'Estado de las elecciones provinciales',
      panelKey: 'elecciones-mapa-calendario',
      keywords: ['mapa', 'provincias', 'fechas'],
    },
    {
      title: 'Hitos electorales',
      panelKey: 'elecciones-hitos',
      keywords: ['cronograma', 'padron', 'alianzas', 'listas'],
    },
    {
      title: 'Calendario de votación 2027',
      panelKey: 'elecciones-calendario',
      keywords: ['fechas', 'calendario', 'paso'],
    },
    {
      title: 'PASO 2027 por distrito',
      panelKey: 'elecciones-paso',
      keywords: ['paso', 'primarias', 'internas'],
    },
    {
      title: 'Ganador presidencial 2027',
      panelKey: 'elecciones-probabilidades',
      keywords: ELECCIONES_KEYWORDS,
    },
    {
      title: 'Evolución de las probabilidades',
      panelKey: 'elecciones-evolucion',
      keywords: ELECCIONES_KEYWORDS,
    },
    {
      title: 'Otros mercados sobre Argentina',
      panelKey: 'elecciones-otros-mercados',
      keywords: ['polymarket', 'predicciones', 'apuestas', 'dolarizacion', 'inflacion'],
    },
  ])
  add('panel', '/gobierno/elecciones/encuestas', 'Encuestas 2027', [
    {
      title: 'Encuestas en el tiempo',
      panelKey: 'encuestas-grafico',
      keywords: ['encuestas', 'intencion de voto', 'candidatos'],
    },
    {
      title: 'Detalle de encuestas',
      panelKey: 'encuestas-tabla',
      keywords: ['encuestadoras', 'sondeos', 'muestra'],
    },
  ])
  add('panel', '/gobierno/elecciones/resultados', 'Resultados electorales', [
    {
      title: 'Primera fuerza por provincia',
      panelKey: 'resultados-mapa',
      keywords: ['mapa', 'ganador', 'elecciones'],
    },
    {
      title: 'Votos por agrupación',
      panelKey: 'resultados-agrupaciones',
      keywords: ['partidos', 'votos', 'listas'],
    },
    {
      title: 'Resultados por provincia',
      panelKey: 'resultados-provincias',
      keywords: ['provincias', 'margen'],
    },
    {
      title: 'Participación en elecciones presidenciales',
      panelKey: 'resultados-participacion',
      keywords: ['participacion', 'votantes'],
    },
  ])

  add('card', '/sociedad', 'Sociedad', [
    'Desocupación',
    'Empleo',
    'Actividad',
    'Pobreza (personas)',
    'Línea indigencia',
    'Población',
    'Salario real (idx)',
  ])
  add('panel', '/sociedad', 'Sociedad', [
    'Mercado de trabajo (último trimestre)',
    'Mercado laboral',
    'Empleo · historial',
    'Pobreza',
    'Pobreza · historial',
    'Salarios',
    'Indicadores sociales',
  ])
  add('card', '/sociedad/empleo', 'Empleo', [
    { title: 'Personas desocupadas', panelKey: 'empleo-kpi-desocupadas' },
    { title: 'Personas ocupadas', panelKey: 'empleo-kpi-ocupadas' },
    { title: 'Tasa de informalidad', panelKey: 'empleo-kpi-informalidad' },
    { title: 'Subocupación', panelKey: 'empleo-kpi-subocupacion' },
  ])
  add('panel', '/sociedad/empleo', 'Empleo', [
    'Empleo',
    {
      title: 'Desocupación por grupo',
      panelKey: 'empleo-desocupacion-grupos',
      keywords: ['sexo', 'edad', 'mujeres', 'varones'],
    },
    {
      title: 'Evolución de la desocupación por sexo y edad',
      panelKey: 'empleo-desocupacion-grupos-serie',
    },
    { title: 'Evolución de la informalidad', panelKey: 'empleo-informalidad-serie' },
    {
      title: 'Informalidad por categoría ocupacional',
      panelKey: 'empleo-informalidad-categorias',
    },
    {
      title: 'Perfil de las personas ocupadas',
      panelKey: 'empleo-perfil-ocupados',
      keywords: ['rama', 'nivel educativo', 'calificacion'],
    },
    {
      title: 'Perfil de las personas desocupadas',
      panelKey: 'empleo-perfil-desocupados',
      keywords: ['busqueda de empleo'],
    },
  ])
  add('panel', '/sociedad/pobreza', 'Pobreza', [
    'Pobreza',
    'Líneas de pobreza e indigencia',
  ])
  add('card', '/sociedad/distribucion-ingreso', 'Distribución del ingreso', [
    { title: 'Gini', panelKey: 'ingresos-kpi-gini' },
    { title: 'Brecha decil 10/1', panelKey: 'ingresos-kpi-brecha' },
    { title: 'Ingreso medio', panelKey: 'ingresos-kpi-medio' },
    { title: 'Ingreso mediano', panelKey: 'ingresos-kpi-mediano' },
  ])
  add('panel', '/sociedad/distribucion-ingreso', 'Distribución del ingreso', [
    {
      title: 'Coeficiente de Gini',
      panelKey: 'ingresos-gini',
      keywords: ['gini', 'desigualdad', 'eph'],
    },
    {
      title: 'Participación por decil',
      panelKey: 'ingresos-participacion',
      keywords: ['deciles', 'participacion', 'ingresos'],
    },
    {
      title: 'Ingreso medio por decil',
      panelKey: 'ingresos-medio-decil',
      keywords: ['deciles', 'ingreso medio'],
    },
  ])
  add('panel', '/sociedad/poblacion', 'Población', ['Población'])
  add('panel', '/sociedad/feriados', 'Feriados', [
    {
      title: 'Feriados del año',
      panelKey: 'feriados-anio',
      keywords: ['calendario', 'inamovible', 'puente'],
    },
    {
      title: 'Feriados bancarios',
      panelKey: 'feriados-bancarios',
      keywords: ['banco', 'calendario'],
    },
  ])

  add('panel', '/territorio', 'Territorio', [
    'Mapa · población provincial',
    'Detalle provincia',
    'Ranking poblacional',
  ])
  add('panel', '/territorio/provincias', 'Provincias', ['Provincias', 'Detalle'])
  add('panel', '/territorio/mapa-fiscal', 'Mapa fiscal', [
    {
      title: 'Mapa fiscal provincial',
      panelKey: 'mapa-fiscal-provincial',
      keywords: ['coropleta', 'deficit', 'superavit', 'ingresos', 'gastos'],
    },
    {
      title: 'Ranking provincial',
      panelKey: 'ranking-fiscal-provincial',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/mapa-gasto', 'Mapa del gasto', [
    { title: 'Mayor valor', panelKey: 'mayor-valor-gasto-nacional' },
    { title: 'Menor valor', panelKey: 'menor-valor-gasto-nacional' },
    { title: 'Jurisdicciones', panelKey: 'jurisdicciones-gasto-nacional' },
  ])
  add('panel', '/territorio/mapa-gasto', 'Mapa del gasto', [
    {
      title: 'Mapa del gasto nacional',
      panelKey: 'mapa-gasto-nacional',
      keywords: ['coropleta', 'provincias', 'devengado'],
    },
    {
      title: 'Ranking provincial',
      panelKey: 'ranking-gasto-nacional',
      keywords: ['ranking'],
    },
    {
      title: 'Fuera del mapa',
      panelKey: 'gasto-nacional-fuera-mapa',
      keywords: ['nacional', 'interprovincial', 'no clasificado', 'caba'],
    },
  ])
  add('card', '/territorio/delitos', 'Delitos', [
    { title: 'Total país', panelKey: 'total-pais-delitos', keywords: ['hechos'] },
    { title: 'Mayor valor', panelKey: 'mayor-valor-delitos' },
    {
      title: 'Sin ubicación',
      panelKey: 'residual-delitos',
      keywords: ['residual', 'sin ubicacion'],
    },
  ])
  add('panel', '/territorio/delitos', 'Delitos', [
    {
      title: 'Mapa de delitos',
      panelKey: 'mapa-delitos',
      keywords: ['coropleta', 'mapa'],
    },
    {
      title: 'Ranking de delitos',
      panelKey: 'ranking-delitos',
      keywords: ['ranking'],
    },
    {
      title: 'Serie de la unidad',
      panelKey: 'serie-delitos',
      keywords: ['serie', 'historial'],
    },
  ])
  add('card', '/territorio/nivel-educativo', 'Nivel educativo', [
    { title: 'Promedio país', panelKey: 'promedio-pais-educacion' },
    { title: 'Personas', panelKey: 'personas-educacion' },
  ])
  add('panel', '/territorio/nivel-educativo', 'Nivel educativo', [
    {
      title: 'Mapa de nivel educativo',
      panelKey: 'mapa-nivel-educativo',
      keywords: ['coropleta', 'mapa', 'censo'],
    },
    {
      title: 'Ranking de nivel educativo',
      panelKey: 'ranking-nivel-educativo',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/servicios', 'Servicios', [
    { title: 'Promedio país', panelKey: 'promedio-pais-servicios' },
    { title: 'Hogares', panelKey: 'hogares-servicios' },
  ])
  add('panel', '/territorio/servicios', 'Servicios', [
    {
      title: 'Mapa de servicios e infraestructura',
      panelKey: 'mapa-servicios',
      keywords: ['coropleta', 'mapa', 'censo', 'cloacas', 'renabap'],
    },
    {
      title: 'Ranking de servicios',
      panelKey: 'ranking-servicios',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/demografia', 'Demografía', [
    { title: 'País', panelKey: 'promedio-pais-demografia' },
    { title: 'Población', panelKey: 'poblacion-demografia' },
  ])
  add('panel', '/territorio/demografia', 'Demografía', [
    {
      title: 'Mapa demográfico',
      panelKey: 'mapa-demografia',
      keywords: ['coropleta', 'mapa', 'censo', 'poblacion', 'densidad'],
    },
    {
      title: 'Ranking demográfico',
      panelKey: 'ranking-demografia',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/trabajo', 'Trabajo', [
    { title: 'País', panelKey: 'promedio-pais-trabajo' },
    { title: 'Población 14+', panelKey: 'base-trabajo' },
  ])
  add('panel', '/territorio/trabajo', 'Trabajo', [
    {
      title: 'Mapa de trabajo y previsión',
      panelKey: 'mapa-trabajo',
      keywords: ['coropleta', 'mapa', 'censo', 'desocupacion', 'prevision'],
    },
    {
      title: 'Ranking de trabajo',
      panelKey: 'ranking-trabajo',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/clima', 'Clima', [
    { title: 'Observación', panelKey: 'clima-kpi-observacion' },
    { title: 'Más cálida', panelKey: 'clima-kpi-max' },
    { title: 'Más fría', panelKey: 'clima-kpi-min' },
    { title: 'Mediana nacional', panelKey: 'clima-kpi-mediana' },
    { title: 'Viento máximo', panelKey: 'clima-kpi-viento' },
    { title: 'Día más cálido', panelKey: 'clima-kpi-record-max' },
    { title: 'Día más frío', panelKey: 'clima-kpi-record-min' },
    { title: 'Promedio de máximas', panelKey: 'clima-kpi-prom-max' },
    { title: 'Promedio de mínimas', panelKey: 'clima-kpi-prom-min' },
  ])
  add('panel', '/territorio/clima', 'Clima', [
    {
      title: 'Condiciones actuales',
      panelKey: 'clima-mapa',
      keywords: ['mapa', 'estaciones', 'temperatura', 'humedad', 'viento'],
    },
    {
      title: 'Estado del tiempo por estación',
      panelKey: 'clima-tabla-observaciones',
      keywords: ['tabla', 'observaciones'],
    },
    {
      title: 'Pronóstico a 5 días',
      panelKey: 'clima-pronostico',
      keywords: ['pronostico', 'lluvia', '5 dias'],
    },
    {
      title: 'Temperaturas diarias',
      panelKey: 'clima-serie-temperaturas',
      keywords: ['maxima', 'minima', 'serie'],
    },
    {
      title: 'Máximas de los últimos 7 días',
      panelKey: 'clima-ranking-max-7d',
      keywords: ['ranking', 'calor'],
    },
    {
      title: 'Mínimas de los últimos 7 días',
      panelKey: 'clima-ranking-min-7d',
      keywords: ['ranking', 'frio'],
    },
  ])
  add('card', '/territorio/pobreza', 'Pobreza EPH', [
    { title: 'Total 31 aglomerados', panelKey: 'total-eph' },
    { title: 'Período', panelKey: 'periodo-eph' },
  ])
  add('panel', '/territorio/pobreza', 'Pobreza EPH', [
    {
      title: 'Mapa de pobreza y trabajo (EPH)',
      panelKey: 'mapa-eph',
      keywords: ['coropleta', 'mapa', 'eph', 'pobreza', 'desocupacion'],
    },
    {
      title: 'Ranking de aglomerados',
      panelKey: 'ranking-eph',
      keywords: ['ranking'],
    },
  ])

  add('panel', '/datos', 'Datos', ['Catálogo'])

  return entries
}

function datasets(): SearchEntry[] {
  return DATASETS.map((dataset) => ({
    id: `dataset:${dataset.id}`,
    kind: 'dataset' as const,
    title: dataset.name,
    section: dataset.category,
    path: `/datos/${dataset.id}`,
    datasetId: dataset.id,
    keywords: [dataset.id.replaceAll('-', ' '), dataset.description],
  }))
}

function assertUnique(entries: SearchEntry[]) {
  const seen = new Set<string>()
  for (const entry of entries) {
    const key = entry.panelKey
      ? `${entry.path}#${entry.panelKey}`
      : `${entry.kind}:${entry.path}`
    if (seen.has(key)) {
      throw new Error(`Duplicate search target ${key} (${entry.title})`)
    }
    seen.add(key)
  }
}

/** One page per province; also feeds the prerender. */
function eleccionesProvinciaPages(): SearchEntry[] {
  return ELECCION_PROVINCIAS.map((provincia) => ({
    ...page(
      `Elecciones en ${provincia.nombre}`,
      eleccionProvinciaPath(provincia.slug),
      'Gobierno · Política',
    ),
    keywords: ['elecciones', 'resultados', 'gobernador', provincia.slug.replaceAll('-', ' ')],
  }))
}

export const SEARCH_INDEX: SearchEntry[] = [
  ...pagesFromNav(),
  ...eleccionesProvinciaPages(),
  ...registerBlocks(),
  ...datasets(),
]

assertUnique(SEARCH_INDEX)

export function hrefFor(entry: SearchEntry): { href: string; resetScroll: boolean } {
  if (!entry.panelKey) return { href: entry.path, resetScroll: true }
  return {
    href: `${entry.path}?panel=${encodeURIComponent(entry.panelKey)}`,
    resetScroll: false,
  }
}
