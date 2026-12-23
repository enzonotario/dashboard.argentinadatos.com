import { Link, useRouterState } from '@tanstack/react-router'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import {
  formatPageCrumb,
  neighborsForPath,
  sectionNavForPath,
  type SitePage,
} from '@/components/layout/site-pages'
import { cn } from '@/lib/utils'

function NeighborCard({
  page,
  direction,
}: {
  page: SitePage
  direction: 'prev' | 'next'
}) {
  const isPrev = direction === 'prev'
  return (
    <Link
      to={page.path}
      className={cn(
        'border-border bg-card hover:bg-muted/50 flex min-w-0 flex-col gap-1 rounded-lg border px-3 py-3 transition-colors',
        isPrev ? 'items-start text-left' : 'items-end text-right md:col-start-2',
      )}
    >
      <span className="text-muted-foreground flex items-center gap-1 font-mono text-[10px] tracking-wider uppercase">
        {isPrev ? <CaretLeft className="size-3.5" /> : null}
        {isPrev ? 'Anterior' : 'Siguiente'}
        {isPrev ? null : <CaretRight className="size-3.5" />}
      </span>
      <span className="text-foreground text-sm font-medium wrap-break-word">
        {formatPageCrumb(page)}
      </span>
    </Link>
  )
}

export function PageNeighbors() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const neighbors = neighborsForPath(pathname)
  if (!neighbors) return null

  const { prev, next } = neighbors
  if (!prev && !next) return null
  const inSection = Boolean(sectionNavForPath(pathname))

  return (
    <nav
      aria-label="Páginas anterior y siguiente"
      className={cn(
        'mt-8 grid grid-cols-1 gap-3 px-3 md:grid-cols-2',
        inSection ? 'w-full' : 'mx-auto max-w-[1400px]',
      )}
    >
      {prev ? <NeighborCard page={prev} direction="prev" /> : null}
      {next ? <NeighborCard page={next} direction="next" /> : null}
    </nav>
  )
}
