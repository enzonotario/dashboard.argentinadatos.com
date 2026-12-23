import type { ReactNode } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { AppHeader } from '@/components/layout/AppHeader'
import { MobileNavProvider } from '@/components/layout/mobile-nav'
import { OpinaPageFeedback } from '@/components/layout/OpinaPageFeedback'
import { PageNeighbors } from '@/components/layout/PageNeighbors'
import { SectionMobileCrumb } from '@/components/layout/SectionMobileCrumb'
import { SectionSidebar } from '@/components/layout/SectionSidebar'
import { sectionNavForPath } from '@/components/layout/site-pages'
import { useDocumentTitle } from '@/features/search/use-document-title'
import { usePanelFocus } from '@/features/search/use-panel-focus'
import { useOpina } from '@/lib/opina'

export function AppLayout({ children }: { children: ReactNode }) {
  usePanelFocus()
  useDocumentTitle()
  useOpina()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const section = sectionNavForPath(pathname)

  return (
    <MobileNavProvider>
      <div className="bg-background min-h-svh">
        <AppHeader />
        {section ? (
          <>
            <SectionMobileCrumb />
            <div className="flex min-w-0">
              <SectionSidebar />
              <div className="min-w-0 flex-1">
                <main className="px-3 py-3">{children}</main>
                <PageNeighbors />
                <OpinaPageFeedback />
              </div>
            </div>
          </>
        ) : (
          <>
            <main className="mx-auto max-w-[1400px] px-3 py-3">{children}</main>
            <PageNeighbors />
            <OpinaPageFeedback />
          </>
        )}
      </div>
    </MobileNavProvider>
  )
}
