import { createContext, useContext, useMemo } from 'react'
import { useEmbedMode } from '@/features/embed/EmbedModeContext'
import {
  partyColors,
  type PartyColorFn,
} from '@/features/gobierno/lib/elecciones-colores'
import type { Agrupacion } from '@/types/elecciones'

/** Shared color assignment so one party keeps its color across a view. */
export const PartyColorContext = createContext<PartyColorFn | null>(null)

export function usePartyColors(
  parties: readonly Pick<Agrupacion, 'nombre' | 'color'>[],
): PartyColorFn {
  const shared = useContext(PartyColorContext)
  return useMemo(() => shared ?? partyColors(parties), [shared, parties])
}

/** False when another panel is being embedded and this map would stay hidden. */
export function useMapVisible(panelKey: string): boolean {
  const embed = useEmbedMode()
  return !embed || embed.targetPanel === panelKey
}
