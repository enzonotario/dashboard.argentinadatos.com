import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { MapSelect } from '@/components/map-explorer'
import {
  filterStationOptions,
  type ClimaStationOption,
} from '@/features/territorio/lib/clima'

interface ClimaStationSelectProps {
  value: string
  options: readonly ClimaStationOption[]
  onChange: (slug: string) => void
  disabled?: boolean
}

export function ClimaStationSelect({
  value,
  options,
  onChange,
  disabled,
}: ClimaStationSelectProps) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => filterStationOptions(options, query), [options, query])
  const selected = options.find((option) => option.slug === value)
  const visible =
    selected && !filtered.some((option) => option.slug === selected.slug)
      ? [selected, ...filtered]
      : filtered

  return (
    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-end">
      <label className="text-muted-foreground flex min-w-0 flex-1 flex-col gap-1 font-mono text-[10px] uppercase">
        Buscar estación
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre o provincia"
          aria-label="Buscar estación"
          className="h-7 rounded-sm font-mono text-[11px]"
          disabled={disabled}
        />
      </label>
      <label className="text-muted-foreground flex min-w-0 flex-1 flex-col gap-1 font-mono text-[10px] uppercase">
        Estación
        <MapSelect
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label="Estación del pronóstico"
          className="max-w-full"
          disabled={disabled || visible.length === 0}
        >
          {visible.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.provincia ? `${option.label} · ${option.provincia}` : option.label}
            </option>
          ))}
        </MapSelect>
      </label>
    </div>
  )
}
