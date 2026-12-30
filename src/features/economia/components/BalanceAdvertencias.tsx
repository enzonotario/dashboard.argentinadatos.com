import { Warning } from '@phosphor-icons/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { advertenciaLabel } from '@/features/economia/lib/balances-empresas'

/** Compact marker for rows with source warnings; the full text is in the tooltip. */
export function BalanceAdvertencias({ codigos }: { codigos: readonly string[] }) {
  if (codigos.length === 0) return <span className="text-muted-foreground">—</span>
  const textos = codigos.map(advertenciaLabel)
  return (
    <Tooltip>
      <TooltipTrigger
        closeOnClick={false}
        render={
          <span
            tabIndex={0}
            role="note"
            aria-label={`Advertencias: ${textos.join('. ')}`}
            className="focus-visible:ring-ring/60 inline-flex cursor-help items-center gap-1 rounded-[1px] text-amber-700 outline-none focus-visible:ring-1 dark:text-amber-400"
          />
        }
      >
        <Warning aria-hidden className="size-3.5" />
        {codigos.length}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="flex max-w-[18rem] flex-col items-start gap-1 text-left leading-snug"
      >
        {textos.map((texto) => (
          <p key={texto}>{texto}.</p>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}
