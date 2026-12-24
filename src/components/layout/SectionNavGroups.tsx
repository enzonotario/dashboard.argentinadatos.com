import { useId } from 'react'
import { Link } from '@tanstack/react-router'
import { CaretDown } from '@phosphor-icons/react'
import { SECTION_NAV_ICONS } from '@/components/layout/section-nav-icons'
import type { SectionNavConfig, SectionNavGroup } from '@/components/layout/section-nav'
import { isNavLinkActive } from '@/components/layout/site-pages'
import { cn } from '@/lib/utils'

interface SectionNavGroupsProps {
  section: SectionNavConfig
  pathname: string
  openMap: Record<string, boolean>
  onToggle: (groupId: string) => void
  onNavigate?: () => void
  idPrefix?: string
}

function groupIsOpen(
  section: SectionNavConfig,
  group: SectionNavGroup,
  pathname: string,
  openMap: Record<string, boolean>,
): boolean {
  const stored = openMap[`${section.path}:${group.id}`]
  if (stored !== undefined) return stored
  return group.items.some((item) => isNavLinkActive(pathname, item))
}

export function SectionNavGroups({
  section,
  pathname,
  openMap,
  onToggle,
  onNavigate,
  idPrefix,
}: SectionNavGroupsProps) {
  const autoId = useId()
  const prefix = idPrefix ?? autoId
  const dashboardActive = isNavLinkActive(pathname, section.dashboard)

  return (
    <div className="flex flex-col gap-1">
      <Link
        to={section.dashboard.to}
        activeOptions={{ exact: true }}
        aria-current={dashboardActive ? 'page' : undefined}
        onClick={onNavigate}
        className={cn(
          'rounded px-2 py-1.5 font-mono text-[10px] tracking-wider uppercase',
          dashboardActive
            ? 'bg-dashboard-accent/12 text-dashboard-accent font-semibold shadow-[inset_2px_0_0_var(--color-dashboard-accent)]'
            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
        )}
      >
        {section.dashboard.label}
      </Link>

      {section.groups.map((group) => {
        const Icon = SECTION_NAV_ICONS[group.icon]
        const open = groupIsOpen(section, group, pathname, openMap)
        const panelId = `${prefix}-${group.id}`
        const groupActive = group.items.some((item) => isNavLinkActive(pathname, item))

        return (
          <div key={group.id}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => onToggle(group.id)}
              className={cn(
                'flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left',
                groupActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono text-[10px] tracking-wider uppercase">
                {group.label}
              </span>
              <CaretDown
                className={cn('size-3 shrink-0 transition-transform', open ? 'rotate-0' : '-rotate-90')}
                aria-hidden
              />
            </button>
            {open ? (
              <ul id={panelId} className="mb-1 flex flex-col gap-0.5 pl-2">
                {group.items.map((item) => {
                  const active = isNavLinkActive(pathname, item)
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        activeOptions={{ exact: Boolean(item.exact) }}
                        aria-current={active ? 'page' : undefined}
                        onClick={onNavigate}
                        className={cn(
                          'block rounded px-2 py-1 font-mono text-[10px] tracking-wider uppercase',
                          active
                            ? 'bg-dashboard-accent/12 text-dashboard-accent font-semibold shadow-[inset_2px_0_0_var(--color-dashboard-accent)]'
                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <ul id={panelId} hidden />
            )}
          </div>
        )
      })}
    </div>
  )
}
