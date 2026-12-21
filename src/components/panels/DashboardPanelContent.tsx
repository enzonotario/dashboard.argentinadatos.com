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
      <div className={cn('space-y-3 p-4', className)} aria-busy="true">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div
        className={cn(
          'text-negative flex items-start gap-2 p-3 text-xs',
          className,
        )}
        role="alert"
      >
        <WarningCircle className="mt-0.5 size-3.5 shrink-0" />
        <span>{error}</span>
      </div>
    )
  }

  if (empty) {
    return (
      <div
        className={cn(
          'text-muted-foreground flex items-center gap-2 p-3 text-xs',
          className,
        )}
      >
        <Tray className="size-3.5 shrink-0" />
        <span>{emptyMessage}</span>
      </div>
    )
  }

  return <div className={cn('p-2', className)}>{children}</div>
}
