const COLLAPSED_KEY = 'ad-section-nav-collapsed'
const GROUPS_KEY = 'ad-section-nav-groups'

export function groupPrefKey(sectionPath: string, groupId: string): string {
  return `${sectionPath}:${groupId}`
}

export function readNavCollapsed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export function writeNavCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function readGroupOpenMap(): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(GROUPS_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const next: Record<string, boolean> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'boolean') next[key] = value
    }
    return next
  } catch {
    return {}
  }
}

export function writeGroupOpenMap(map: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(GROUPS_KEY, JSON.stringify(map))
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function notifyChartsResize(): void {
  window.dispatchEvent(new Event('resize'))
}
