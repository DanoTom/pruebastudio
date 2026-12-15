import React from 'react'
import {
  Camera,
  Eye,
  PersonStanding,
  UserRound,
  UserRoundCheck,
} from 'lucide-react'
import { CAMERA_PRESETS, type CameraPresetId } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'
import { heightSliderToCm } from '../../utils/colorScience'

const CAMERA_ICONS: Record<CameraPresetId, React.ReactNode> = {
  full: <PersonStanding className="w-3.5 h-3.5" />,
  portrait: <UserRound className="w-3.5 h-3.5" />,
  profile: <UserRoundCheck className="w-3.5 h-3.5" />,
  eyes: <Eye className="w-3.5 h-3.5" />,
}

const CAMERA_SHORT_LABELS: Record<CameraPresetId, string> = {
  full: 'Cuerpo Completo',
  portrait: 'Rostro',
  profile: 'Perfil',
  eyes: 'Ojos',
}

export const TopHeader: React.FC = () => {
  const cameraPreset = useStudioStore((s) => s.cameraPreset)
  const setCameraPreset = useStudioStore((s) => s.setCameraPreset)
  const modelMode = useStudioStore((s) => s.modelMode)
  const customGlbName = useStudioStore((s) => s.customGlbName)
  const heightSlider = useStudioStore((s) => s.body.height)
  const buildSlider = useStudioStore((s) => s.body.build)
  const keyKelvin = useStudioStore((s) => s.studio.keyKelvin)

  const heightCm = heightSliderToCm(heightSlider, buildSlider)
  const activeModeLabel =
    modelMode === 'cc0_makehuman'
      ? 'MakeHuman CC0 · 55 Morphs'
      : modelMode === 'procedural'
        ? 'Malla Procedural SSS'
        : customGlbName ?? 'GLB Externo'

  return (
    <header className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-center justify-between px-3 xl:px-5 pt-3.5 gap-3">
      {/* Studio Brand Identity */}
      <div className="pointer-events-auto studio-glass-pill rounded-xl px-3.5 py-2 flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-[#dfba7a]/15 border border-[#dfba7a]/35 flex items-center justify-center">
          <span className="font-display font-bold text-[13px] tracking-tight text-[#eccd96]">
            A
          </span>
        </div>
        <div className="leading-tight">
          <h1 className="font-display text-[13px] font-semibold tracking-[0.06em] uppercase text-[#f5f4f0]">
            AURA Studio
          </h1>
          <p className="text-[10px] tracking-wide text-[#9a9da7]">
            {activeModeLabel}
          </p>
        </div>
      </div>

      {/* Center Photographic Camera Presets */}
      <nav
        aria-label="Presets de cámara de estudio"
        className="pointer-events-auto studio-glass-pill rounded-full p-1 flex items-center gap-1"
      >
        <span className="pl-2.5 pr-1.5 text-[#878b96] hidden md:flex items-center gap-1 text-[10px] uppercase tracking-wider">
          <Camera className="w-3 h-3" />
          Cámara
        </span>
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetId) => {
          const active = cameraPreset === presetId
          return (
            <button
              key={presetId}
              id={`camera-preset-${presetId}`}
              type="button"
              onClick={() => setCameraPreset(presetId)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-[#f2f1ee] text-[#111216] shadow-sm'
                  : 'text-[#c3c5cd] hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              {CAMERA_ICONS[presetId]}
              <span>{CAMERA_SHORT_LABELS[presetId]}</span>
            </button>
          )
        })}
      </nav>

      {/* Live Biometric & Lighting Telemetry */}
      <div className="pointer-events-auto hidden lg:flex studio-glass-pill rounded-xl px-3.5 py-2 items-center gap-4 text-[11px]">
        <div className="flex flex-col leading-tight">
          <span className="text-[9px] uppercase tracking-wider text-[#7f838e]">
            Estatura
          </span>
          <span className="font-mono-tech text-[#f2f1ee]">{heightCm} cm</span>
        </div>
        <div className="w-px h-5 bg-white/10" />
        <div className="flex flex-col leading-tight">
          <span className="text-[9px] uppercase tracking-wider text-[#7f838e]">
            Luz Key
          </span>
          <span className="font-mono-tech text-[#dfba7a]">{Math.round(keyKelvin)} K</span>
        </div>
      </div>
    </header>
  )
}
