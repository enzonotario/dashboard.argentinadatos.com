import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { MobileNavContext } from '@/components/layout/mobile-nav-context'

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState(false)
  const setOpen = useCallback((next: boolean) => {
    setOpenState(next)
  }, [])
  const value = useMemo(() => ({ open, setOpen }), [open, setOpen])
  return <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>
}
