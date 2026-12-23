import {
  flattenSectionNav,
  type SectionNavGroup,
  type SiteNavLink,
} from '../../components/layout/section-nav.ts'

export const TERRITORIO_DASHBOARD: SiteNavLink = {
  to: '/territorio',
  label: 'Dashboard',
  exact: true,
}

export const TERRITORIO_NAV_GROUPS: readonly SectionNavGroup[] = [
  {
    id: 'mapas',
    label: 'Mapas',
    icon: 'map',
    items: [
      { to: '/territorio/provincias', label: 'Provincias' },
      { to: '/territorio/mapa-fiscal', label: 'Mapa fiscal' },
      { to: '/territorio/mapa-gasto', label: 'Mapa del gasto' },
    ],
  },
  {
    id: 'indicadores',
    label: 'Indicadores provinciales',
    icon: 'bars',
    items: [
      { to: '/territorio/delitos', label: 'Delitos' },
      { to: '/territorio/nivel-educativo', label: 'Nivel educativo' },
      { to: '/territorio/servicios', label: 'Servicios' },
      { to: '/territorio/demografia', label: 'Demografía' },
      { to: '/territorio/trabajo', label: 'Trabajo' },
      { to: '/territorio/pobreza', label: 'Pobreza EPH' },
    ],
  },
  {
    id: 'ambiente',
    label: 'Ambiente',
    icon: 'cloud',
    items: [{ to: '/territorio/clima', label: 'Clima' }],
  },
]

/** Flat list kept for search, neighbors, OG and other existing consumers. */
export const TERRITORIO_NAV = flattenSectionNav(
  TERRITORIO_DASHBOARD,
  TERRITORIO_NAV_GROUPS,
)
