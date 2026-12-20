import {
  useEffect,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const mapSelectClassName =
  'border-border bg-background text-foreground h-7 w-full max-w-full min-w-0 rounded-sm border px-1.5 font-mono text-[11px]'

export function MapControls({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 flex-col gap-3 md:flex-row md:flex-wrap md:items-end lg:flex-col lg:items-stretch',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function MapControlField({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 max-w-full flex-col gap-1 md:min-w-[9.5rem] md:flex-1 lg:w-full lg:min-w-0 lg:flex-none',
        className,
      )}
    >
      <label className="text-muted-foreground flex min-w-0 max-w-full flex-col gap-1 font-mono text-[10px] uppercase">
        {label}
        {children}
      </label>
      {hint ? (
        <div className="text-muted-foreground font-mono text-[10px] normal-case">
          {hint}
        </div>
      ) : null}
    </div>
  )
}

export function MapSelect({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(mapSelectClassName, className)} {...props} />
}

const WHEEL_STEP_THRESHOLD = 40
const WHEEL_STEP_COOLDOWN_MS = 120

/**
 * Range input that also steps with the mouse wheel / trackpad while hovered,
 * instead of letting the page scroll. Scrolling up moves forward (right).
 */
export function MapRangeInput({
  value,
  min,
  max,
  step = 1,
  disabled,
  onValueChange,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  value: number
  min: number
  max: number
  step?: number
  onValueChange: (value: number) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  const latest = useRef({ value, min, max, step, disabled, onValueChange })
  useEffect(() => {
    latest.current = { value, min, max, step, disabled, onValueChange }
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let accumulated = 0
    let lastStepAt = 0
    const onWheel = (event: WheelEvent) => {
      const current = latest.current
      if (current.disabled || current.max <= current.min) return
      event.preventDefault()
      // Wheel up / swipe right moves forward; wheel down / swipe left moves back.
      accumulated += Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? -event.deltaY : event.deltaX
      const now = performance.now()
      if (Math.abs(accumulated) < WHEEL_STEP_THRESHOLD || now - lastStepAt < WHEEL_STEP_COOLDOWN_MS) {
        return
      }
      const direction = accumulated > 0 ? 1 : -1
      accumulated = 0
      lastStepAt = now
      const next = Math.min(current.max, Math.max(current.min, current.value + direction * current.step))
      if (next !== current.value) current.onValueChange(next)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  return (
    <input
      ref={ref}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(Number(event.target.value))}
      className={cn('accent-foreground h-7 min-w-0 max-w-full', className)}
      {...props}
    />
  )
}

export function MapYearSlider({
  label = 'Año',
  value,
  min,
  max,
  disabled,
  onChange,
  hint,
}: {
  label?: string
  value: number | null
  min: number
  max: number
  disabled?: boolean
  onChange: (year: number) => void
  hint?: ReactNode
}) {
  return (
    <MapControlField label={`${label} ${value ?? '—'}`} hint={hint}>
      <MapRangeInput
        min={min}
        max={max}
        value={value ?? max}
        disabled={disabled}
        onValueChange={onChange}
        className="w-full min-w-0 max-w-full"
      />
    </MapControlField>
  )
}

export function MapSegmentedToggle<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label?: ReactNode
  value: T
  options: { id: T; label: string; disabled?: boolean }[]
  onChange: (id: T) => void
  className?: string
}) {
  return (
    <MapControlField label={label ?? '\u00a0'} className={className}>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <Button
            key={option.id}
            type="button"
            size="xs"
            variant={value === option.id ? 'default' : 'outline'}
            disabled={option.disabled}
            className="font-mono text-[10px] uppercase"
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </MapControlField>
  )
}
