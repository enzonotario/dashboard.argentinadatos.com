import { useEffect, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { List } from '@phosphor-icons/react'
import { useMobileNav } from '@/components/layout/mobile-nav-context'
import { SectionNavGroups } from '@/components/layout/SectionNavGroups'
import {
  groupPrefKey,
  readGroupOpenMap,
  writeGroupOpenMap,
} from '@/components/layout/section-nav-prefs'
import {
  SITE_SECTIONS,
  groupForPath,
  isNavLinkActive,
  sectionNavForPath,
} from '@/components/layout/site-pages'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

export function MobileNavSheet() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { open, setOpen } = useMobileNav()
  const [seenPath, setSeenPath] = useState(pathname)
  const [openMap, setOpenMap] = useState(readGroupOpenMap)
  if (pathname !== seenPath) {
    setSeenPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const onChange = () => {
      if (media.matches) setOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [setOpen])

  const toggleGroup = (sectionPath: string, groupId: string) => {
    const key = groupPrefKey(sectionPath, groupId)
    setOpenMap((current) => {
      const section = sectionNavForPath(sectionPath)
      const activeId = section ? groupForPath(section, pathname)?.id : undefined
      const currentlyOpen = current[key] ?? activeId === groupId
      const next = { ...current, [key]: !currentlyOpen }
      writeGroupOpenMap(next)
      return next
    })
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        aria-label="Abrir menú de navegación"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <List />
      </Button>
      <SheetContent side="right" className="w-[min(20rem,calc(100%-2.5rem))] gap-0 p-0">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Navegación</SheetTitle>
          <SheetDescription className="sr-only">
            Secciones y páginas del dashboard
          </SheetDescription>
        </SheetHeader>
        <nav
          aria-label="Secciones"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2"
        >
          <ul className="flex flex-col gap-3">
            {SITE_SECTIONS.map((section) => {
              const hasSubpages = section.pages.length > 1
              return (
                <li key={section.path}>
                  {hasSubpages ? (
                    <p className="text-muted-foreground px-2 pb-1 font-mono text-[10px] tracking-wider uppercase">
                      {section.label}
                    </p>
                  ) : null}
                  {section.groups && section.dashboard ? (
                    <SectionNavGroups
                      section={{
                        path: section.path,
                        label: section.label,
                        dashboard: section.dashboard,
                        groups: section.groups,
                      }}
                      pathname={pathname}
                      openMap={openMap}
                      onToggle={(groupId) => toggleGroup(section.path, groupId)}
                      onNavigate={() => setOpen(false)}
                      idPrefix={`sheet-${section.path}`}
                    />
                  ) : (
                    <ul className="flex flex-col gap-0.5">
                      {(hasSubpages
                        ? section.pages
                        : [{ to: section.path, label: section.label, exact: true }]
                      ).map((page) => {
                        const active = isNavLinkActive(pathname, page)
                        return (
                          <li key={page.to}>
                            <Link
                              to={page.to}
                              activeOptions={{
                                exact: Boolean(page.exact) || page.to === '/',
                              }}
                              aria-current={active ? 'page' : undefined}
                              className={cn(
                                'block rounded-md px-2 py-1.5 text-sm',
                                active
                                  ? 'bg-dashboard-accent/12 text-dashboard-accent font-semibold shadow-[inset_2px_0_0_var(--color-dashboard-accent)]'
                                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                              )}
                              onClick={() => setOpen(false)}
                            >
                              {hasSubpages ? page.label : section.label}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  )
}
