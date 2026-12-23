import { useRouterState } from '@tanstack/react-router'
import { CaretRight } from '@phosphor-icons/react'
import { useMobileNav } from '@/components/layout/mobile-nav-context'
import { sectionCrumb } from '@/components/layout/site-pages'

export function SectionMobileCrumb() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const crumb = sectionCrumb(pathname)
  const { open, setOpen } = useMobileNav()
  if (!crumb) return null

  return (
    <div className="border-border bg-background sticky top-11 z-30 border-b px-3 py-1.5 lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Abrir navegación de ${crumb.section.label}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="text-muted-foreground hover:text-foreground flex w-full min-w-0 items-center gap-1 font-mono text-[10px] tracking-wider uppercase"
      >
        <span className="truncate">{crumb.groupLabel}</span>
        <CaretRight className="size-3 shrink-0" aria-hidden />
        <span className="text-foreground truncate">{crumb.pageLabel}</span>
      </button>
    </div>
  )
}
