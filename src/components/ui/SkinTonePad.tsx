import React, { useCallback, useRef } from 'react'
import { computeSkinColors } from '../../utils/colorScience'

interface SkinTonePadProps {
  melanin: number
  hemoglobin: number
  onChange: (melanin: number, hemoglobin: number) => void
}

/**
 * Tactile 2D biophysical Melanin (X) x Hemoglobin (Y) dermal spectrum selector.
 * Mirrors AAA character creator skin reflectance matrices (Fitzpatrick I-VI x vascular warmth).
 */
export const SkinTonePad: React.FC<SkinTonePadProps> = ({
  melanin,
  hemoglobin,
  onChange,
}) => {
  const padRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const nextM = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const nextH = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height))
      onChange(Math.round(nextM * 100) / 100, Math.round(nextH * 100) / 100)
    },
    [onChange],
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromPointer(e.clientX, e.clientY)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromPointer(e.clientX, e.clientY)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const { previewHex } = computeSkinColors(melanin, hemoglobin)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.08em] text-[#9a9da7] font-medium">
          Curva Melanina × Hemoglobina
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className="w-3.5 h-3.5 rounded-full border border-white/25"
            style={{ backgroundColor: previewHex }}
          />
          <span className="font-mono-tech text-[11px] text-[#d4d5db] uppercase">
            {previewHex}
          </span>
        </div>
      </div>

      <div
        ref={padRef}
        id="skin-melanin-hemoglobin-pad"
        role="slider"
        aria-label="Selector de tono de piel por melanina y hemoglobina"
        aria-valuenow={Math.round(melanin * 100)}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative h-24 w-full rounded-lg overflow-hidden cursor-crosshair border border-white/15 select-none touch-none"
        style={{
          background: `
            linear-gradient(180deg, rgba(196, 62, 54, 0.28) 0%, rgba(0, 0, 0, 0) 52%, rgba(90, 118, 86, 0.22) 100%),
            linear-gradient(90deg, #f3d5c3 0%, #e4bc9f 24%, #c99779 48%, #9a684d 70%, #67412f 86%, #3c251c 100%)
          `,
        }}
      >
        {/* Axis hint labels */}
        <span className="pointer-events-none absolute top-1.5 left-2 text-[9px] uppercase tracking-wider text-black/55 font-semibold">
          Rosado
        </span>
        <span className="pointer-events-none absolute bottom-1.5 left-2 text-[9px] uppercase tracking-wider text-black/55 font-semibold">
          Oliva / Neutro
        </span>
        <span className="pointer-events-none absolute bottom-1.5 right-2 text-[9px] uppercase tracking-wider text-white/75 font-semibold">
          Melanina VI
        </span>

        {/* Active reticle */}
        <div
          className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] transition-transform duration-75"
          style={{
            left: `${melanin * 100}%`,
            top: `${(1 - hemoglobin) * 100}%`,
            backgroundColor: previewHex,
          }}
        />
      </div>
    </div>
  )
}
