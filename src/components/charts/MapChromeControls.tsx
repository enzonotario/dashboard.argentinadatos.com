import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'

/** Reset-zoom + hide-labels chrome. Excluded from panel image capture. */
export function MapChromeControls({
  onResetZoom,
  labelsVisible,
  onLabelsVisibleChange,
}: {
  onResetZoom: () => void
  labelsVisible: boolean
  onLabelsVisibleChange: (visible: boolean) => void
}) {
  return (
    <div
      {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
      className="absolute top-2 right-2 z-10 flex max-w-[calc(100%-0.75rem)] flex-col items-end gap-1"
    >
      <button
        type="button"
        onClick={onResetZoom}
        className="border-border bg-background/90 text-muted-foreground hover:text-foreground rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase"
      >
        Restablecer zoom
      </button>
      <label
        className={cn(
          'border-border bg-background/90 text-muted-foreground hover:text-foreground',
          'flex max-w-full cursor-pointer items-center gap-1 rounded-sm border px-1.5 py-0.5',
          'font-mono text-[10px] leading-none',
        )}
      >
        <input
          type="checkbox"
          checked={!labelsVisible}
          onChange={(event) => onLabelsVisibleChange(!event.target.checked)}
          className="accent-foreground size-3 shrink-0"
        />
        <span className="min-w-0">Ocultar etiquetas</span>
      </label>
    </div>
  )
}
