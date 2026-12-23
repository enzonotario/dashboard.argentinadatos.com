/** Grouped pages inside a header section (sidebar + mobile sheet). */
export interface SiteNavLink {
  to: string
  label: string
  exact?: boolean
}

export type SectionNavIcon =
  | 'tag'
  | 'currency'
  | 'bank'
  | 'chart'
  | 'globe'
  | 'factory'
  | 'buildings'
  | 'wallet'
  | 'flag'
  | 'briefcase'
  | 'users'
  | 'map'
  | 'bars'
  | 'lightning'
  | 'cloud'

export interface SectionNavGroup {
  id: string
  label: string
  icon: SectionNavIcon
  items: readonly SiteNavLink[]
}

export interface SectionNavConfig {
  path: string
  label: string
  dashboard: SiteNavLink
  groups: readonly SectionNavGroup[]
}

/** Dashboard first, then every group item in sidebar order. */
export function flattenSectionNav(
  dashboard: SiteNavLink,
  groups: readonly SectionNavGroup[],
): SiteNavLink[] {
  return [dashboard, ...groups.flatMap((group) => [...group.items])]
}
