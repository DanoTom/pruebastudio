import React, { Component } from 'react'
import { StudioCanvas } from './components/scene/StudioCanvas'
import { TopHeader } from './components/ui/TopHeader'
import { LeftNavDock } from './components/ui/LeftNavDock'
import { InspectorPanel } from './components/ui/InspectorPanel'
import { BottomActionBar } from './components/ui/BottomActionBar'

interface AppErrorBoundaryState {
  error: Error | null
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('[AURA Studio] Uncaught UI error:', error)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="w-screen h-screen bg-[#121418] text-[#f2f1ee] flex items-center justify-center p-6">
          <div className="max-w-md studio-glass rounded-2xl p-6 space-y-3">
            <h1 className="font-display text-base font-semibold text-[#dfba7a]">
              Error inesperado en AURA Studio
            </h1>
            <p className="text-xs text-[#b7bac4] leading-relaxed font-mono-tech">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#dfba7a] text-[#111216] text-xs font-semibold cursor-pointer"
            >
              Recargar estudio
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export function App() {
  return (
    <AppErrorBoundary>
      <main className="relative w-screen h-screen overflow-hidden">
        {/* Persistent full-bleed WebGL studio stage */}
        <StudioCanvas />

        {/* Minimalist translucent HUD docked cleanly at the edges */}
        <TopHeader />
        <LeftNavDock />
        <InspectorPanel />
        <BottomActionBar />
      </main>
    </AppErrorBoundary>
  )
}

export default App
