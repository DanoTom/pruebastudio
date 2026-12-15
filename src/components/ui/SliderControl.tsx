import React from 'react'

interface SliderControlProps {
  id: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  defaultValue?: number
  unit?: string
  formatValue?: (val: number) => string
  trackGradient?: string
  onChange: (value: number) => void
}

export const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 0.01,
  defaultValue = 0,
  unit = '',
  formatValue,
  trackGradient,
  onChange,
}) => {
  const span = max - min
  const percent = span > 0 ? ((value - min) / span) * 100 : 0
  const isBipolar = min < 0 && max > 0
  const zeroPercent = isBipolar ? ((0 - min) / span) * 100 : 0

  const displayValue = formatValue
    ? formatValue(value)
    : `${value > 0 && isBipolar ? '+' : ''}${value.toFixed(step >= 1 ? 0 : 2)}${unit}`

  const fillLeft = isBipolar ? Math.min(zeroPercent, percent) : 0
  const fillWidth = isBipolar ? Math.abs(percent - zeroPercent) : percent

  return (
    <div className="group flex flex-col gap-1.5 py-1">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          onDoubleClick={() => onChange(defaultValue)}
          title="Doble clic para restablecer"
          className="text-[12px] font-medium text-[#d4d5db] group-hover:text-[#f5f4f0] transition-colors cursor-pointer select-none"
        >
          {label}
        </label>
        <span className="font-mono-tech text-[11px] text-[#9fa2ac] group-hover:text-[#dfba7a] transition-colors">
          {displayValue}
        </span>
      </div>

      <div className="relative flex items-center h-5">
        {/* Background track */}
        <div
          className="absolute inset-x-0 h-[4px] rounded-full overflow-hidden"
          style={{
            background: trackGradient ?? 'rgba(255, 255, 255, 0.11)',
          }}
        >
          {!trackGradient && (
            <div
              className="absolute top-0 bottom-0 rounded-full bg-[#dfba7a]/85"
              style={{
                left: `${fillLeft}%`,
                width: `${fillWidth}%`,
              }}
            />
          )}
        </div>

        {/* Center zero tick for bipolar anatomical sliders */}
        {isBipolar && (
          <div
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-[1.5px] h-2.5 bg-white/30 rounded-full"
            style={{ left: `${zeroPercent}%` }}
          />
        )}

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onDoubleClick={() => onChange(defaultValue)}
          className="studio-slider relative z-10"
        />
      </div>
    </div>
  )
}
