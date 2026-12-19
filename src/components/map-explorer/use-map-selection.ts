import { useCallback, useState } from 'react'

export interface MapSelection {
  selectedId: string | null
  open: boolean
  detailOpen: boolean
  select: (id: string) => void
  toggle: (id: string) => void
  close: () => void
  clear: () => void
  onOpenChange: (open: boolean) => void
}

export interface MapSelectionControl {
  selectedId: string | null
  onSelectedIdChange: (id: string | null) => void
}

/**
 * Shared selection for map units and ranking rows.
 * Selecting a unit opens the detail sheet; clicking the same unit again closes it.
 * Pass `control` to keep `sel` in the URL: a present id opens the sheet, closing clears it.
 */
export function useMapSelection(control?: MapSelectionControl): MapSelection {
  const [uncontrolledId, setUncontrolledId] = useState<string | null>(null)
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const controlledId = control?.selectedId
  const onSelectedIdChange = control?.onSelectedIdChange
  const controlled = onSelectedIdChange != null

  const selectedId = controlled ? (controlledId ?? null) : uncontrolledId
  const open = controlled ? selectedId != null : uncontrolledOpen

  const select = useCallback(
    (id: string) => {
      if (onSelectedIdChange) {
        onSelectedIdChange(id)
        return
      }
      setUncontrolledId(id)
      setUncontrolledOpen(true)
    },
    [onSelectedIdChange],
  )

  const close = useCallback(() => {
    if (onSelectedIdChange) {
      onSelectedIdChange(null)
      return
    }
    setUncontrolledOpen(false)
  }, [onSelectedIdChange])

  const clear = useCallback(() => {
    if (onSelectedIdChange) {
      onSelectedIdChange(null)
      return
    }
    setUncontrolledId(null)
    setUncontrolledOpen(false)
  }, [onSelectedIdChange])

  const toggle = useCallback(
    (id: string) => {
      if (selectedId === id && open) {
        close()
        return
      }
      select(id)
    },
    [close, open, select, selectedId],
  )

  const onOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        close()
        return
      }
      if (!onSelectedIdChange) setUncontrolledOpen(true)
    },
    [close, onSelectedIdChange],
  )

  return {
    selectedId,
    open,
    detailOpen: open && selectedId != null,
    select,
    toggle,
    close,
    clear,
    onOpenChange,
  }
}
