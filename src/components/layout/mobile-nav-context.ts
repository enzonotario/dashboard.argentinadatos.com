import { createContext, useContext } from 'react'

export interface MobileNavContextValue {
  open: boolean
  setOpen: (open: boolean) => void
}

export const MobileNavContext = createContext<MobileNavContextValue | null>(null)

export function useMobileNav(): MobileNavContextValue {
  const value = useContext(MobileNavContext)
  if (!value) {
    throw new Error('useMobileNav must be used within MobileNavProvider')
  }
  return value
}
