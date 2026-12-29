import {
  flattenSectionNav,
  type SectionNavGroup,
  type SiteNavLink,
} from '../../components/layout/section-nav.ts'

export const GOBIERNO_DASHBOARD: SiteNavLink = {
  to: '/gobierno',
  label: 'Dashboard',
  exact: true,
}

export const GOBIERNO_NAV_GROUPS: readonly SectionNavGroup[] = [
  {
    id: 'congreso',
    label: 'Congreso',
    icon: 'buildings',
    items: [
      { to: '/gobierno/diputados', label: 'Diputados' },
      { to: '/gobierno/senadores', label: 'Senadores' },
      { to: '/gobierno/votaciones', label: 'Votaciones' },
    ],
  },
  {
    id: 'presupuesto',
    label: 'Presupuesto',
    icon: 'wallet',
    items: [
      { to: '/gobierno/presupuesto', label: 'Presupuesto' },
      { to: '/gobierno/presupuesto-nacional', label: 'Presupuesto nacional' },
      { to: '/gobierno/presupuesto-proyecto', label: 'Presupuesto 2027' },
      { to: '/gobierno/ingresos-gastos', label: 'Ingresos/gastos' },
    ],
  },
  {
    id: 'politica',
    label: 'Política',
    icon: 'flag',
    items: [
      { to: '/gobierno/presidencia', label: 'Presidencia' },
      { to: '/gobierno/elecciones', label: 'Elecciones 2027' },
      { to: '/gobierno/elecciones/encuestas', label: 'Encuestas 2027' },
      { to: '/gobierno/elecciones/resultados', label: 'Resultados electorales' },
    ],
  },
]

/** Flat list kept for search, neighbors, OG and other existing consumers. */
export const GOBIERNO_NAV = flattenSectionNav(GOBIERNO_DASHBOARD, GOBIERNO_NAV_GROUPS)
