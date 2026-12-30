import { Combobox } from '@base-ui/react/combobox'
import { CaretDown } from '@phosphor-icons/react'
import { coincideEntidad, formatCuit } from '@/features/economia/lib/balances-empresas'
import type { BalanceEntidad } from '@/types/balances-empresas'

interface EmpresaPickerProps {
  entidades: readonly BalanceEntidad[]
  value: string | null
  onChange: (cuit: string) => void
  disabled?: boolean
}

/** Searchable company select: by name (accents ignored) or by CUIT. */
export function EmpresaPicker({
  entidades,
  value,
  onChange,
  disabled,
}: EmpresaPickerProps) {
  const selected = entidades.find((e) => e.cuit === value) ?? null

  return (
    <Combobox.Root
      items={entidades}
      value={selected}
      onValueChange={(entidad: BalanceEntidad | null) => {
        if (entidad) onChange(entidad.cuit)
      }}
      itemToStringLabel={(entidad: BalanceEntidad) => entidad.nombre}
      isItemEqualToValue={(a: BalanceEntidad, b: BalanceEntidad) => a.cuit === b.cuit}
      filter={(entidad: BalanceEntidad, query) => coincideEntidad(entidad, query)}
      autoHighlight
      disabled={disabled}
    >
      <Combobox.InputGroup className="border-border bg-background focus-within:border-ring flex h-8 w-full min-w-0 items-center rounded-sm border">
        <Combobox.Input
          aria-label="Buscar y elegir empresa"
          placeholder="Nombre o CUIT"
          onFocus={(event) => event.currentTarget.select()}
          className="text-foreground placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none md:text-xs"
        />
        <Combobox.Trigger
          aria-label="Ver empresas"
          className="text-muted-foreground hover:text-foreground flex h-full shrink-0 items-center px-2"
        >
          <CaretDown className="size-3.5" />
        </Combobox.Trigger>
      </Combobox.InputGroup>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="isolate z-50">
          <Combobox.Popup className="bg-popover text-popover-foreground ring-foreground/10 w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-sm shadow-md ring-1">
            <Combobox.Empty className="text-muted-foreground px-2 py-2 text-xs empty:hidden">
              Sin resultados
            </Combobox.Empty>
            <Combobox.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain empty:hidden">
              {(entidad: BalanceEntidad) => (
                <Combobox.Item
                  key={entidad.cuit}
                  value={entidad}
                  className="data-highlighted:bg-muted flex cursor-default items-baseline justify-between gap-3 px-2 py-1.5 text-xs outline-none data-selected:font-semibold"
                >
                  <span className="min-w-0 truncate">{entidad.nombre}</span>
                  <span className="text-muted-foreground shrink-0 font-mono text-[10px]">
                    {formatCuit(entidad.cuit)}
                  </span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
