import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface RigiDescripcionCellProps {
  nombre: string
  descripcion: string
  impactoBalanzaComercial: string | null
}

/** Project name; full description (and trade-balance impact) on hover/focus. */
export function RigiDescripcionCell({
  nombre,
  descripcion,
  impactoBalanzaComercial,
}: RigiDescripcionCellProps) {
  const extra = [descripcion.trim(), impactoBalanzaComercial?.trim()]
    .filter((part): part is string => Boolean(part))
    .join(' · ')

  if (!extra) {
    return <span className="font-medium">{nombre}</span>
  }

  return (
    <Tooltip>
      <TooltipTrigger
        delay={200}
        closeOnClick={false}
        render={
          <span
            tabIndex={0}
            className="focus-visible:ring-ring/60 block max-w-[18rem] cursor-help truncate font-medium outline-none focus-visible:ring-1"
          />
        }
      >
        {nombre}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="max-w-[22rem] px-2.5 py-1.5 text-left leading-snug"
      >
        <p>{descripcion.trim() || nombre}</p>
        {impactoBalanzaComercial?.trim() ? (
          <p className="mt-1 opacity-80">
            Balanza comercial: {impactoBalanzaComercial.trim()}
          </p>
        ) : null}
      </TooltipContent>
    </Tooltip>
  )
}
