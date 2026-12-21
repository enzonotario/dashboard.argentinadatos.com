import { Tray, WarningCircle } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface DashboardPanelContentProps {
  children?: ReactNode
  className?: string
  loading?: boolean
  error?: string | null
  empty?: boolean
  emptyMessage?: string
  skeletonRows?: number
}

export function DashboardPanelContent({
  children,
  className,
  loading = false,
  error = null,
  empty = false,
  emptyMessage = 'Sin datos',
  skeletonRows = 4,
}: DashboardPanelContentProps) {
  if (loading) {
    return (
      // Padding lives on an inner wrapper so a caller's `p-0` (used by
      // full-bleed content such as maps) does not collapse the skeleton.
      <div className={className} aria-busy="true">
        <div className="space-y-2 p-2">
          {Array.from({ length: skeletonRows }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={className} role="alert">
        <div className="text-negative flex items-start gap-2 p-3 text-xs">
          <WarningCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    )
  }

  if (empty) {
    return (
      <div className={className}>
        <div className="text-muted-foreground flex items-center gap-2 p-3 text-xs">
          <Tray className="size-3.5 shrink-0" />
          <span>{emptyMessage}</span>
        </div>
      </div>
    )
  }

  return <div className={cn('p-2', className)}>{children}</div>
}
