import {
  flattenSectionNav,
  type SectionNavGroup,
  type SiteNavLink,
} from '../../components/layout/section-nav.ts'

export const ECONOMIA_DASHBOARD: SiteNavLink = {
  to: '/economia',
  label: 'Dashboard',
  exact: true,
}

export const ECONOMIA_NAV_GROUPS: readonly SectionNavGroup[] = [
  {
    id: 'precios',
    label: 'Precios y salarios',
    icon: 'tag',
    items: [
      { to: '/economia/inflacion', label: 'Inflación' },
      { to: '/economia/ipc', label: 'IPC detallado' },
      { to: '/economia/precios-mayoristas', label: 'Precios mayoristas' },
      { to: '/economia/alimentos', label: 'Inflación de alimentos' },
      { to: '/economia/canastas', label: 'Canastas básicas' },
      { to: '/economia/consumo', label: 'Consumo masivo' },
      { to: '/economia/salario-real', label: 'Salario real' },
      { to: '/economia/rem', label: 'REM' },
    ],
  },
  {
    id: 'dolar',
    label: 'Dólar y cambio',
    icon: 'currency',
    items: [
      { to: '/economia/tipo-de-cambio', label: 'Tipo de cambio' },
      { to: '/economia/mercado-cambios', label: 'Mercado de cambios' },
      { to: '/economia/balance-cambiario', label: 'Balance cambiario' },
      { to: '/economia/reservas', label: 'Reservas' },
    ],
  },
  {
    id: 'dinero',
    label: 'Dinero y bancos',
    icon: 'bank',
    items: [
      { to: '/economia/monetario', label: 'Monetario' },
      { to: '/economia/agregados-monetarios', label: 'Agregados monetarios' },
      { to: '/economia/balance-bcra', label: 'Balance del BCRA' },
      { to: '/economia/depositos-prestamos', label: 'Depósitos y préstamos' },
      { to: '/economia/creditos', label: 'Créditos' },
      { to: '/economia/tasas-activas', label: 'Tasas activas' },
      { to: '/economia/ahorro', label: 'Ahorro y tasas' },
      { to: '/economia/fci', label: 'FCI' },
    ],
  },
  {
    id: 'mercados',
    label: 'Mercados',
    icon: 'chart',
    items: [
      { to: '/economia/mercado', label: 'Mercado' },
      { to: '/economia/riesgo-pais', label: 'Riesgo país' },
      { to: '/economia/bonos', label: 'Bonos CER' },
      { to: '/economia/bonos-usd', label: 'Bonos USD' },
      { to: '/economia/ons', label: 'ONs' },
      { to: '/economia/cedears', label: 'CEDEARs' },
      { to: '/economia/letras', label: 'Letras' },
      { to: '/economia/balances-empresas', label: 'Balances de empresas' },
    ],
  },
  {
    id: 'externo',
    label: 'Sector externo',
    icon: 'globe',
    items: [
      { to: '/economia/comercio-exterior', label: 'Comercio exterior' },
      { to: '/economia/balanza-pagos', label: 'Balanza de pagos' },
      { to: '/economia/exportaciones-provincias', label: 'Exportaciones por provincia' },
    ],
  },
  {
    id: 'actividad',
    label: 'Actividad',
    icon: 'factory',
    items: [
      { to: '/economia/actividad-economica', label: 'Actividad' },
      { to: '/economia/industria-mineria', label: 'Industria, construcción y minería' },
      { to: '/economia/turismo', label: 'Turismo' },
      { to: '/economia/pbg-provincias', label: 'Valor agregado por provincia' },
      { to: '/economia/rigi', label: 'RIGI' },
      { to: '/economia/puestos-trabajo', label: 'Puestos de trabajo' },
    ],
  },
  {
    id: 'energia',
    label: 'Energía',
    icon: 'lightning',
    items: [{ to: '/economia/energia', label: 'Energía' }],
  },
]

/** Flat list kept for search, neighbors, OG and other existing consumers. */
export const ECONOMIA_NAV = flattenSectionNav(ECONOMIA_DASHBOARD, ECONOMIA_NAV_GROUPS)
