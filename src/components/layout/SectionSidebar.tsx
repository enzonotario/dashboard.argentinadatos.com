import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  CaretDoubleLeft,
  CaretDoubleRight,
  SquaresFour,
} from '@phosphor-icons/react'
import { SECTION_NAV_ICONS } from '@/components/layout/section-nav-icons'
import {
  groupPrefKey,
  notifyChartsResize,
  readGroupOpenMap,
  readNavCollapsed,
  writeGroupOpenMap,
  writeNavCollapsed,
} from '@/components/layout/section-nav-prefs'
import { SectionNavGroups } from '@/components/layout/SectionNavGroups'
import {
  isNavLinkActive,
  sectionNavForPath,
} from '@/components/layout/site-pages'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

function currentlyOpen(
  stored: boolean | undefined,
  fallback: boolean,
): boolean {
  return stored ?? fallback
}

export function SectionSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const section = sectionNavForPath(pathname)
  const [collapsed, setCollapsed] = useState(readNavCollapsed)
  const [openMap, setOpenMap] = useState(readGroupOpenMap)
  const [flyout, setFlyout] = useState<{ id: string; path: string } | null>(null)
  const closeTimer = useRef<number>(0)
  const flyoutId =
    collapsed && flyout?.path === pathname ? flyout.id : null

  useEffect(() => {
    if (!flyoutId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFlyout(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [flyoutId])

  const openFlyout = (groupId: string) => {
    window.clearTimeout(closeTimer.current)
    setFlyout({ id: groupId, path: pathname })
  }

  const scheduleCloseFlyout = () => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setFlyout(null), 120)
  }

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current
      writeNavCollapsed(next)
      requestAnimationFrame(() => notifyChartsResize())
      return next
    })
  }

  const toggleGroup = (groupId: string) => {
    if (!section) return
    const key = groupPrefKey(section.path, groupId)
    setOpenMap((current) => {
      const group = section.groups.find((item) => item.id === groupId)
      const fallback = Boolean(
        group?.items.some((item) => isNavLinkActive(pathname, item)),
      )
      const next = { ...current, [key]: !currentlyOpen(current[key], fallback) }
      writeGroupOpenMap(next)
      return next
    })
  }

  const flyoutGroup = useMemo(
    () => section?.groups.find((group) => group.id === flyoutId),
    [flyoutId, section],
  )

  if (!section) return null

  const dashboardActive = isNavLinkActive(pathname, section.dashboard)

  return (
    <aside
      className={cn(
        'border-sidebar-border bg-sidebar text-sidebar-foreground sticky top-11 z-20 hidden h-[calc(100svh-2.75rem)] max-h-[calc(100svh-2.75rem)] shrink-0 flex-col self-start border-r lg:flex',
        collapsed ? 'w-14' : 'w-60',
      )}
    >
      <nav
        aria-label={section.label}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 py-2"
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-1">
            <Tooltip>
              <TooltipTrigger
                delay={200}
                render={
                  <Link
                    to={section.dashboard.to}
                    aria-label={section.dashboard.label}
                    aria-current={dashboardActive ? 'page' : undefined}
                    className={cn(
                      'flex size-9 items-center justify-center rounded',
                      dashboardActive
                        ? 'bg-dashboard-accent/12 text-dashboard-accent'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  />
                }
              >
                <SquaresFour className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="right">{section.dashboard.label}</TooltipContent>
            </Tooltip>

            {section.groups.map((group) => {
              const Icon = SECTION_NAV_ICONS[group.icon]
              const active = group.items.some((item) => isNavLinkActive(pathname, item))
              const open = flyoutId === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  aria-label={group.label}
                  aria-expanded={open}
                  aria-haspopup="true"
                  onMouseEnter={() => openFlyout(group.id)}
                  onMouseLeave={scheduleCloseFlyout}
                  onFocus={() => openFlyout(group.id)}
                  onClick={() =>
                    setFlyout((current) =>
                      current?.id === group.id && current.path === pathname
                        ? null
                        : { id: group.id, path: pathname },
                    )
                  }
                  className={cn(
                    'flex size-9 items-center justify-center rounded',
                    active
                      ? 'bg-dashboard-accent/12 text-dashboard-accent'
                      : open
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" />
                </button>
              )
            })}
          </div>
        ) : (
          <SectionNavGroups
            section={section}
            pathname={pathname}
            openMap={openMap}
            onToggle={toggleGroup}
            idPrefix="section-sidebar"
          />
        )}
      </nav>

      {collapsed && flyoutGroup ? (
        <div
          className="border-border bg-popover text-popover-foreground absolute top-2 left-full z-30 ml-1 w-52 rounded-md border p-1 shadow-md"
          onMouseEnter={() => openFlyout(flyoutGroup.id)}
          onMouseLeave={scheduleCloseFlyout}
        >
          <p className="text-muted-foreground px-2 py-1 font-mono text-[10px] tracking-wider uppercase">
            {flyoutGroup.label}
          </p>
          <ul className="flex flex-col gap-0.5">
            {flyoutGroup.items.map((item) => {
              const active = isNavLinkActive(pathname, item)
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'block rounded px-2 py-1 font-mono text-[10px] tracking-wider uppercase',
                      active
                        ? 'bg-dashboard-accent/12 text-dashboard-accent font-semibold shadow-[inset_2px_0_0_var(--color-dashboard-accent)]'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                    onClick={() => setFlyout(null)}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      <div className="border-sidebar-border border-t p-1.5">
        <Tooltip>
          <TooltipTrigger
            delay={200}
            render={
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-pressed={collapsed}
                aria-label={collapsed ? 'Expandir navegación' : 'Contraer navegación'}
                className="text-muted-foreground hover:bg-muted/60 hover:text-foreground flex h-8 w-full items-center justify-center gap-1.5 rounded"
              />
            }
          >
            {collapsed ? (
              <CaretDoubleRight className="size-3.5" />
            ) : (
              <>
                <CaretDoubleLeft className="size-3.5" />
                <span className="font-mono text-[10px] tracking-wider uppercase">
                  Contraer
                </span>
              </>
            )}
          </TooltipTrigger>
          {collapsed ? (
            <TooltipContent side="right">Expandir navegación</TooltipContent>
          ) : null}
        </Tooltip>
      </div>
    </aside>
  )
}
