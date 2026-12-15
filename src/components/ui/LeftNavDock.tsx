import React from 'react'
import {
  Droplets,
  PersonStanding,
  Scissors,
  Smile,
  Sun,
} from 'lucide-react'
import type { EditorTab } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'

interface TabItem {
  id: EditorTab
  label: string
  shortHint: string
  icon: React.ReactNode
}

const TABS: TabItem[] = [
  {
    id: 'body',
    label: 'Cuerpo',
    shortHint: 'Estructura y talla',
    icon: <PersonStanding className="w-4 h-4" />,
  },
  {
    id: 'face',
    label: 'Rostro',
    shortHint: 'Rasgos craneales',
    icon: <Smile className="w-4 h-4" />,
  },
  {
    id: 'skin',
    label: 'Piel y Detalles',
    shortHint: 'PBR · SSS · Poros',
    icon: <Droplets className="w-4 h-4" />,
  },
  {
    id: 'hair',
    label: 'Cabello',
    shortHint: 'Pelo, iris y ropa',
    icon: <Scissors className="w-4 h-4" />,
  },
  {
    id: 'studio',
    label: 'Estudio e Iluminación',
    shortHint: 'Luces, HDRI y GLB',
    icon: <Sun className="w-4 h-4" />,
  },
]

const ARCHETYPES: Array<{
  id: 'editorial' | 'athletic' | 'classic' | 'sculpt'
  label: string
}> = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'athletic', label: 'Atlético' },
  { id: 'classic', label: 'Natural' },
  { id: 'sculpt', label: 'Esculpido' },
]

export const LeftNavDock: React.FC = () => {
  const activeTab = useStudioStore((s) => s.activeTab)
  const setActiveTab = useStudioStore((s) => s.setActiveTab)
  const setCameraPreset = useStudioStore((s) => s.setCameraPreset)
  const applyArchetype = useStudioStore((s) => s.applyArchetype)

  const handleSelectTab = (tab: EditorTab) => {
    setActiveTab(tab)
    // Context-aware studio camera framing when switching to facial or full-body tabs
    if (tab === 'face') {
      setCameraPreset('portrait')
    } else if (tab === 'body') {
      setCameraPreset('full')
    }
  }

  return (
    <aside
      aria-label="Categorías del creador de personaje"
      className="pointer-events-none fixed left-3 xl:left-5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5 w-[186px] xl:w-[208px]"
    >
      <nav className="pointer-events-auto studio-glass rounded-2xl p-2 flex flex-col gap-1">
        <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#7e828d]">
          Parámetros
        </div>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`group relative w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition-all cursor-pointer ${
                isActive
                  ? 'bg-white/[0.11] text-[#f6f5f1]'
                  : 'text-[#a8abb5] hover:text-[#f2f1ee] hover:bg-white/[0.05]'
              }`}
            >
              {/* Subtle warm tungsten active indicator bar */}
              <span
                className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full transition-all ${
                  isActive ? 'h-6 bg-[#dfba7a]' : 'h-0 bg-transparent'
                }`}
              />
              <span
                className={`flex-shrink-0 transition-colors ${
                  isActive ? 'text-[#dfba7a]' : 'text-[#898d98] group-hover:text-[#d6d7dc]'
                }`}
              >
                {tab.icon}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[12.5px] font-medium truncate">{tab.label}</div>
                <div className="text-[10px] text-[#7c808b] truncate mt-0.5">
                  {tab.shortHint}
                </div>
              </div>
            </button>
          )
        })}
      </nav>

      {/* Quick Base Archetypes */}
      <div className="pointer-events-auto studio-glass rounded-2xl p-2.5 hidden sm:block">
        <div className="px-1 pb-2 text-[10px] font-medium uppercase tracking-[0.12em] text-[#7e828d]">
          Arquetipos Base
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ARCHETYPES.map((arch) => (
            <button
              key={arch.id}
              id={`archetype-${arch.id}`}
              type="button"
              onClick={() => applyArchetype(arch.id)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#cfd1d8] bg-white/[0.04] hover:bg-white/[0.1] hover:text-white border border-white/[0.06] transition-all cursor-pointer"
            >
              {arch.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
