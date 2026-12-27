import { NumberField } from '@fairgarden/design/forms/number-field'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/**
 * A length, for within a field, that goes by `step` with its buttons. What is
 * typed counts as it is: with steps for that too, a browser refuses all that is
 * between two of them, in its own words.
 */
export function Measured({ value, onChange, step, unit, min, max }: { value: number | null; onChange: (value: number | null) => void; step: number; unit: 'mm' | 'in'; min: number; max?: number }) {
  return (
    <NumberField
      value={value}
      onValueChange={(next, { direction }) => onChange(direction && value !== null ? Math.min(max ?? Infinity, Math.max(min, Math.round((value + direction * step) * 10_000) / 10_000)) : next)}
      min={min}
      max={max}
      step="any"
      format={{ maximumFractionDigits: 4 }}
      suffix={unit}
      decrementLabel={<LocaleTray.Less />}
      incrementLabel={<LocaleTray.More />}
    />
  )
}
