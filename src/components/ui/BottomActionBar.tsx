import React, { useState } from 'react'
import {
  Camera,
  Download,
  Grid2x2,
  RotateCcw,
  RotateCw,
  Shuffle,
} from 'lucide-react'
import { useStudioStore } from '../../store/useStudioStore'
import { getStudioActions } from '../../utils/studioActions'

export const BottomActionBar: React.FC = () => {
  const randomizeCharacter = useStudioStore((s) => s.randomizeCharacter)
  const resetCharacter = useStudioStore((s) => s.resetCharacter)
  const turntable = useStudioStore((s) => s.studio.turntable)
  const wireframe = useStudioStore((s) => s.studio.wireframe)
  const setStudioParam = useStudioStore((s) => s.setStudioParam)
  const statusToast = useStudioStore((s) => s.statusToast)

  const [exporting, setExporting] = useState(false)

  const handleExportGlb = async () => {
    const actions = getStudioActions()
    if (!actions || exporting) return
    setExporting(true)
    try {
      await actions.exportGlb()
    } finally {
      setExporting(false)
    }
  }

  const handleCapturePhoto = () => {
    getStudioActions()?.capturePhoto()
  }

  return (
    <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 flex flex-col items-center gap-2.5 px-4">
      {/* Subtle transient studio notification toast */}
      {statusToast && (
        <div
          role="status"
          className="studio-glass-pill px-4 py-1.5 rounded-full text-[11.5px] text-[#f2f1ee] tracking-wide animate-fade-in"
        >
          {statusToast}
        </div>
      )}

      {/* Main Floating Action Dock */}
      <div className="pointer-events-auto studio-glass-pill rounded-2xl p-1.5 flex items-center gap-1 flex-wrap justify-center">
        <button
          id="action-randomize"
          type="button"
          onClick={randomizeCharacter}
          className="px-3.5 py-2 rounded-xl text-[12px] font-medium text-[#f4f3ef] bg-white/[0.08] hover:bg-white/[0.15] flex items-center gap-2 transition-all cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5 text-[#dfba7a]" />
          <span>Aleatorio</span>
        </button>

        <button
          id="action-reset"
          type="button"
          onClick={resetCharacter}
          title="Restablecer valores base"
          className="px-3 py-2 rounded-xl text-[12px] font-medium text-[#b9bcc6] hover:text-white hover:bg-white/[0.08] flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Restablecer</span>
        </button>

        <div className="w-px h-5 bg-white/10 mx-1" />

        <button
          id="action-turntable"
          type="button"
          onClick={() => setStudioParam('turntable', !turntable)}
          className={`px-3 py-2 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            turntable
              ? 'bg-[#dfba7a]/20 text-[#eccd96]'
              : 'text-[#b9bcc6] hover:text-white hover:bg-white/[0.08]'
          }`}
        >
          <RotateCw className={`w-3.5 h-3.5 ${turntable ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
          <span className="hidden md:inline">Girar</span>
        </button>

        <button
          id="action-wireframe"
          type="button"
          onClick={() => setStudioParam('wireframe', !wireframe)}
          className={`px-3 py-2 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            wireframe
              ? 'bg-[#dfba7a]/20 text-[#eccd96]'
              : 'text-[#b9bcc6] hover:text-white hover:bg-white/[0.08]'
          }`}
        >
          <Grid2x2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Malla</span>
        </button>

        <div className="w-px h-5 bg-white/10 mx-1" />

        <button
          id="action-capture-photo"
          type="button"
          onClick={handleCapturePhoto}
          className="px-3.5 py-2 rounded-xl text-[12px] font-medium text-[#e1e2e8] hover:text-white bg-white/[0.05] hover:bg-white/[0.12] flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Foto HD</span>
        </button>

        <button
          id="action-export-glb"
          type="button"
          disabled={exporting}
          onClick={handleExportGlb}
          className="px-4 py-2 rounded-xl text-[12px] font-semibold text-[#111216] bg-[#dfba7a] hover:bg-[#eccd96] disabled:opacity-60 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exporting ? 'Exportando...' : 'Exportar .GLB'}</span>
        </button>
      </div>
    </div>
  )
}
