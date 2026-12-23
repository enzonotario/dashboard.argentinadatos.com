import {
  flattenSectionNav,
  type SectionNavGroup,
  type SiteNavLink,
} from '../../components/layout/section-nav.ts'

export const SOCIEDAD_DASHBOARD: SiteNavLink = {
  to: '/sociedad',
  label: 'Dashboard',
  exact: true,
}

export const SOCIEDAD_NAV_GROUPS: readonly SectionNavGroup[] = [
  {
    id: 'trabajo',
    label: 'Trabajo e ingresos',
    icon: 'briefcase',
    items: [
      { to: '/sociedad/empleo', label: 'Empleo' },
      { to: '/sociedad/pobreza', label: 'Pobreza' },
      { to: '/sociedad/distribucion-ingreso', label: 'Distribución del ingreso' },
    ],
  },
  {
    id: 'poblacion',
    label: 'Población y calendario',
    icon: 'users',
    items: [
      { to: '/sociedad/poblacion', label: 'Población' },
      { to: '/sociedad/feriados', label: 'Feriados' },
    ],
  },
]

/** Flat list kept for search, neighbors, OG and other existing consumers. */
export const SOCIEDAD_NAV = flattenSectionNav(SOCIEDAD_DASHBOARD, SOCIEDAD_NAV_GROUPS)
