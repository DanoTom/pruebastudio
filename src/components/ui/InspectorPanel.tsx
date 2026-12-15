import React, { useRef } from 'react'
import {
  Box,
  Cpu,
  Shirt,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import {
  HAIR_CATALOG,
  HAIR_COLOR_PRESETS,
  IRIS_PRESETS,
  LIGHTING_PRESETS,
  type LightingPresetId,
  OUTFIT_COLOR_PRESETS,
} from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'
import { heightSliderToCm, kelvinToCssHex } from '../../utils/colorScience'
import { SliderControl } from './SliderControl'
import { SkinTonePad } from './SkinTonePad'

const TAB_TITLES = {
  body: { title: 'Cuerpo y Estructura', subtitle: 'Proporciones esqueléticas y masa corporal' },
  face: { title: 'Escultura Facial', subtitle: 'Morph targets craneales y simetría orbital' },
  skin: { title: 'Piel y Micro-Detalle', subtitle: 'Shader PBR · Subsurface Scattering · Normales' },
  hair: { title: 'Ojos, Cabello y Vestuario', subtitle: 'Pigmentos ópticos y cards con transparencia alfa' },
  studio: { title: 'Estudio e Iluminación', subtitle: 'Ciclorama, luz principal Kelvin y carga GLB' },
} as const

export const InspectorPanel: React.FC = () => {
  const activeTab = useStudioStore((s) => s.activeTab)
  const body = useStudioStore((s) => s.body)
  const face = useStudioStore((s) => s.face)
  const skin = useStudioStore((s) => s.skin)
  const eyesHair = useStudioStore((s) => s.eyesHair)
  const studio = useStudioStore((s) => s.studio)

  const modelMode = useStudioStore((s) => s.modelMode)
  const cc0Available = useStudioStore((s) => s.cc0Available)
  const customGlbName = useStudioStore((s) => s.customGlbName)
  const customMorphNames = useStudioStore((s) => s.customMorphNames)
  const customMorphValues = useStudioStore((s) => s.customMorphValues)

  const setBodyParam = useStudioStore((s) => s.setBodyParam)
  const setFaceParam = useStudioStore((s) => s.setFaceParam)
  const setSkinParam = useStudioStore((s) => s.setSkinParam)
  const setEyesHairParam = useStudioStore((s) => s.setEyesHairParam)
  const setStudioParam = useStudioStore((s) => s.setStudioParam)
  const applyLightingPreset = useStudioStore((s) => s.applyLightingPreset)
  const setModelMode = useStudioStore((s) => s.setModelMode)
  const loadCustomGlb = useStudioStore((s) => s.loadCustomGlb)
  const setCustomMorphValue = useStudioStore((s) => s.setCustomMorphValue)
  const clearCustomGlb = useStudioStore((s) => s.clearCustomGlb)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    loadCustomGlb(url, file.name)
    e.target.value = ''
  }

  const header = TAB_TITLES[activeTab]

  return (
    <aside
      aria-label="Inspector de parámetros"
      className="pointer-events-auto fixed right-3 xl:right-5 top-[66px] bottom-[76px] z-20 w-[272px] xl:w-[304px] studio-glass rounded-2xl flex flex-col overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex-shrink-0">
        <h2 className="font-display text-[14px] font-semibold tracking-tight text-[#f5f4f0]">
          {header.title}
        </h2>
        <p className="text-[11px] text-[#8d919d] mt-0.5">{header.subtitle}</p>
      </div>

      {/* Scrollable Controls Body */}
      <div className="studio-scroll flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* ======================== BODY TAB ======================== */}
        {activeTab === 'body' && (
          <>
            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Biometría Principal
              </div>
              <SliderControl
                id="body-height"
                label="Altura General"
                value={body.height}
                min={-1}
                max={1}
                defaultValue={0.1}
                formatValue={(v) => `${heightSliderToCm(v, body.build)} cm`}
                onChange={(v) => setBodyParam('height', v)}
              />
              <SliderControl
                id="body-muscle"
                label="Masa Muscular"
                value={body.muscle}
                min={-1}
                max={1}
                defaultValue={0.18}
                onChange={(v) => setBodyParam('muscle', v)}
              />
              <SliderControl
                id="body-fat"
                label="Grasa Corporal"
                value={body.bodyFat}
                min={-1}
                max={1}
                defaultValue={-0.1}
                onChange={(v) => setBodyParam('bodyFat', v)}
              />
              <SliderControl
                id="body-shoulders"
                label="Ancho de Hombros"
                value={body.shoulderWidth}
                min={-1}
                max={1}
                defaultValue={0.08}
                onChange={(v) => setBodyParam('shoulderWidth', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Fisonomía y Madurez
              </div>
              <SliderControl
                id="body-build"
                label="Complexión (Fem ↔ Masc)"
                value={body.build}
                min={-1}
                max={1}
                defaultValue={0.15}
                onChange={(v) => setBodyParam('build', v)}
              />
              <SliderControl
                id="body-age"
                label="Edad / Madurez Ósea"
                value={body.age}
                min={0}
                max={1}
                defaultValue={0.12}
                formatValue={(v) => `${Math.round(22 + v * 46)} años`}
                onChange={(v) => setBodyParam('age', v)}
              />
            </section>
          </>
        )}

        {/* ======================== FACE TAB ======================== */}
        {activeTab === 'face' && (
          <>
            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Mandíbula y Pómulos
              </div>
              <SliderControl
                id="face-jaw-width"
                label="Estructura Mandibular"
                value={face.jawWidth}
                min={-1}
                max={1}
                defaultValue={0.08}
                onChange={(v) => setFaceParam('jawWidth', v)}
              />
              <SliderControl
                id="face-chin-size"
                label="Proyección de Mentón"
                value={face.chinSize}
                min={-1}
                max={1}
                defaultValue={0.05}
                onChange={(v) => setFaceParam('chinSize', v)}
              />
              <SliderControl
                id="face-cheekbones"
                label="Pómulos"
                value={face.cheekbones}
                min={-1}
                max={1}
                defaultValue={0.22}
                onChange={(v) => setFaceParam('cheekbones', v)}
              />
              <SliderControl
                id="face-forehead"
                label="Altura de Frente"
                value={face.foreheadHeight}
                min={-1}
                max={1}
                defaultValue={0}
                onChange={(v) => setFaceParam('foreheadHeight', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Nariz
              </div>
              <SliderControl
                id="face-nose-width"
                label="Ancho de Nariz"
                value={face.noseWidth}
                min={-1}
                max={1}
                defaultValue={-0.05}
                onChange={(v) => setFaceParam('noseWidth', v)}
              />
              <SliderControl
                id="face-nose-length"
                label="Largo de Nariz"
                value={face.noseLength}
                min={-1}
                max={1}
                defaultValue={0.04}
                onChange={(v) => setFaceParam('noseLength', v)}
              />
              <SliderControl
                id="face-nose-height"
                label="Forma / Proyección Nasal"
                value={face.noseHeight}
                min={-1}
                max={1}
                defaultValue={0.08}
                onChange={(v) => setFaceParam('noseHeight', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Ojos y Boca
              </div>
              <SliderControl
                id="face-eye-size"
                label="Tamaño de Ojos"
                value={face.eyeSize}
                min={-1}
                max={1}
                defaultValue={0.06}
                onChange={(v) => setFaceParam('eyeSize', v)}
              />
              <SliderControl
                id="face-eye-spacing"
                label="Separación de Ojos"
                value={face.eyeSpacing}
                min={-1}
                max={1}
                defaultValue={0}
                onChange={(v) => setFaceParam('eyeSpacing', v)}
              />
              <SliderControl
                id="face-eye-tilt"
                label="Inclinación Ocular"
                value={face.eyeTilt}
                min={-1}
                max={1}
                defaultValue={0.05}
                onChange={(v) => setFaceParam('eyeTilt', v)}
              />
              <SliderControl
                id="face-lips"
                label="Volumen de Labios"
                value={face.lipsFullness}
                min={-1}
                max={1}
                defaultValue={0.08}
                onChange={(v) => setFaceParam('lipsFullness', v)}
              />
              <SliderControl
                id="face-mouth-width"
                label="Ancho de Boca"
                value={face.mouthWidth}
                min={-1}
                max={1}
                defaultValue={0}
                onChange={(v) => setFaceParam('mouthWidth', v)}
              />
            </section>
          </>
        )}

        {/* ======================== SKIN TAB ======================== */}
        {activeTab === 'skin' && (
          <>
            <SkinTonePad
              melanin={skin.melanin}
              hemoglobin={skin.hemoglobin}
              onChange={(m, h) => {
                setSkinParam('melanin', m)
                setSkinParam('hemoglobin', h)
              }}
            />

            <section className="space-y-2">
              <SliderControl
                id="skin-melanin"
                label="Melanina (Fototipo I–VI)"
                value={skin.melanin}
                min={0}
                max={1}
                defaultValue={0.34}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('melanin', v)}
              />
              <SliderControl
                id="skin-hemoglobin"
                label="Hemoglobina / Calidez Dérmica"
                value={skin.hemoglobin}
                min={0}
                max={1}
                defaultValue={0.54}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('hemoglobin', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Respuesta Óptica PBR y SSS
              </div>
              <SliderControl
                id="skin-subsurface"
                label="Subsurface Scattering (SSS)"
                value={skin.subsurface}
                min={0}
                max={1}
                defaultValue={0.58}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('subsurface', v)}
              />
              <SliderControl
                id="skin-roughness"
                label="Rugosidad Base (Roughness)"
                value={skin.roughness}
                min={0.22}
                max={0.85}
                defaultValue={0.46}
                onChange={(v) => setSkinParam('roughness', v)}
              />
              <SliderControl
                id="skin-porosity"
                label="Porosidad / Relieve Normal"
                value={skin.porosity}
                min={0}
                max={1}
                defaultValue={0.42}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('porosity', v)}
              />
              <SliderControl
                id="skin-gloss"
                label="Brillo / Clearcoat (Sudor)"
                value={skin.skinGloss}
                min={0}
                max={1}
                defaultValue={0.28}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('skinGloss', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Detalles Superficiales
              </div>
              <SliderControl
                id="skin-freckles"
                label="Pecas (Máscara Melanina)"
                value={skin.freckles}
                min={0}
                max={1}
                defaultValue={0.16}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('freckles', v)}
              />
              <SliderControl
                id="skin-wrinkles"
                label="Arrugas / Pliegues Normales"
                value={skin.wrinkles}
                min={0}
                max={1}
                defaultValue={0.14}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setSkinParam('wrinkles', v)}
              />
            </section>
          </>
        )}

        {/* ======================== HAIR & EYES TAB ======================== */}
        {activeTab === 'hair' && (
          <>
            <section className="space-y-2.5">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Estilo de Cabello (Tarjetas Alfa)
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {HAIR_CATALOG.map((entry) => {
                  const selected = eyesHair.hairStyle === entry.id
                  return (
                    <button
                      key={entry.id}
                      id={`hair-style-${entry.id}`}
                      type="button"
                      onClick={() => setEyesHairParam('hairStyle', entry.id)}
                      className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#dfba7a]/15 border-[#dfba7a]/55 text-[#f7f5f0]'
                          : 'bg-white/[0.035] border-white/[0.07] text-[#c5c7cf] hover:bg-white/[0.07]'
                      }`}
                    >
                      <div>
                        <div className="text-[12px] font-medium">{entry.label}</div>
                        <div className="text-[10px] text-[#848894]">{entry.subtitle}</div>
                      </div>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          selected ? 'bg-[#dfba7a]' : 'bg-white/15'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                  Pigmento de Cabello y Cejas
                </span>
                <input
                  id="hair-color-picker"
                  type="color"
                  value={eyesHair.hairColor}
                  onChange={(e) => setEyesHairParam('hairColor', e.target.value)}
                  className="w-6 h-5 rounded bg-transparent border border-white/20 cursor-pointer"
                  title="Color personalizado de cabello"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLOR_PRESETS.map((preset) => {
                  const active = eyesHair.hairColor.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.name}
                      onClick={() => setEyesHairParam('hairColor', preset.hex)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        active ? 'border-[#dfba7a] scale-110' : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  )
                })}
              </div>
              <SliderControl
                id="hair-roughness"
                label="Sedosidad / Brillo Capilar"
                value={eyesHair.hairRoughness}
                min={0.25}
                max={0.85}
                defaultValue={0.46}
                onChange={(v) => setEyesHairParam('hairRoughness', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                  Color de Iris y Córnea
                </span>
                <input
                  id="iris-color-picker"
                  type="color"
                  value={eyesHair.irisColor}
                  onChange={(e) => setEyesHairParam('irisColor', e.target.value)}
                  className="w-6 h-5 rounded bg-transparent border border-white/20 cursor-pointer"
                  title="Color personalizado de iris"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {IRIS_PRESETS.map((preset) => {
                  const active = eyesHair.irisColor.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.name}
                      onClick={() => setEyesHairParam('irisColor', preset.hex)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        active ? 'border-[#dfba7a] scale-110' : 'border-white/20 hover:scale-105'
                      }`}
                      style={{
                        background: `radial-gradient(circle, #0c0c0e 24%, ${preset.hex} 54%, #111317 95%)`,
                      }}
                    />
                  )
                })}
              </div>
              <SliderControl
                id="iris-depth"
                label="Profundidad de Iris y Brillo Corneal"
                value={eyesHair.irisDepth}
                min={0}
                max={1}
                defaultValue={0.65}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => setEyesHairParam('irisDepth', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium flex items-center gap-1.5">
                  <Shirt className="w-3.5 h-3.5" />
                  Vestuario de Estudio
                </span>
                <button
                  id="toggle-outfit"
                  type="button"
                  onClick={() => setEyesHairParam('showOutfit', !eyesHair.showOutfit)}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-medium border transition-colors cursor-pointer ${
                    eyesHair.showOutfit
                      ? 'bg-[#dfba7a]/15 border-[#dfba7a]/45 text-[#eccd96]'
                      : 'bg-white/[0.04] border-white/10 text-[#9c9fa9]'
                  }`}
                >
                  {eyesHair.showOutfit ? 'Visible' : 'Oculto'}
                </button>
              </div>
              {eyesHair.showOutfit && (
                <div className="flex items-center gap-2">
                  {OUTFIT_COLOR_PRESETS.map((preset) => {
                    const active =
                      eyesHair.outfitColor.toLowerCase() === preset.hex.toLowerCase()
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.name}
                        onClick={() => setEyesHairParam('outfitColor', preset.hex)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          active ? 'border-[#dfba7a] scale-110' : 'border-white/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* ======================== STUDIO & LIGHTING TAB ======================== */}
        {activeTab === 'studio' && (
          <>
            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Presets de Iluminación
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((presetId) => {
                  const cfg = LIGHTING_PRESETS[presetId]
                  const active = studio.lightingPreset === presetId
                  return (
                    <button
                      key={presetId}
                      id={`lighting-preset-${presetId}`}
                      type="button"
                      onClick={() => applyLightingPreset(presetId)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#dfba7a]/15 border-[#dfba7a]/55 text-[#f7f5f0]'
                          : 'bg-white/[0.035] border-white/[0.07] text-[#c3c5cd] hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="text-[11.5px] font-medium leading-tight">{cfg.label}</div>
                    </button>
                  )
                })}
              </div>
              <p className="text-[10.5px] leading-relaxed text-[#8b8f9b]">
                {LIGHTING_PRESETS[studio.lightingPreset].description}
              </p>
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Control Manual — Luz Principal (Key)
              </div>
              <SliderControl
                id="light-azimuth"
                label="Ángulo Horizontal (Azimut)"
                value={studio.keyAzimuth}
                min={-180}
                max={180}
                step={1}
                defaultValue={38}
                formatValue={(v) => `${Math.round(v)}°`}
                onChange={(v) => setStudioParam('keyAzimuth', v)}
              />
              <SliderControl
                id="light-elevation"
                label="Ángulo Vertical (Elevación)"
                value={studio.keyElevation}
                min={8}
                max={82}
                step={1}
                defaultValue={36}
                formatValue={(v) => `${Math.round(v)}°`}
                onChange={(v) => setStudioParam('keyElevation', v)}
              />
              <SliderControl
                id="light-intensity"
                label="Intensidad Key"
                value={studio.keyIntensity}
                min={0.2}
                max={6.0}
                step={0.05}
                defaultValue={2.55}
                onChange={(v) => setStudioParam('keyIntensity', v)}
              />
              <SliderControl
                id="light-kelvin"
                label="Temperatura de Color"
                value={studio.keyKelvin}
                min={2400}
                max={9000}
                step={50}
                defaultValue={5600}
                formatValue={(v) => `${Math.round(v)} K`}
                trackGradient={`linear-gradient(90deg, ${kelvinToCssHex(2400)} 0%, ${kelvinToCssHex(4200)} 32%, ${kelvinToCssHex(5600)} 55%, ${kelvinToCssHex(9000)} 100%)`}
                onChange={(v) => setStudioParam('keyKelvin', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            <section className="space-y-2">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Post-Procesado e IBL
              </div>
              <SliderControl
                id="studio-env"
                label="Intensidad HDRI / Softboxes"
                value={studio.envIntensity}
                min={0.1}
                max={2.2}
                step={0.02}
                defaultValue={0.88}
                onChange={(v) => setStudioParam('envIntensity', v)}
              />
              <SliderControl
                id="studio-bloom"
                label="Bloom Cinematográfico"
                value={studio.bloomIntensity}
                min={0}
                max={0.7}
                step={0.01}
                defaultValue={0.22}
                onChange={(v) => setStudioParam('bloomIntensity', v)}
              />
              <SliderControl
                id="studio-exposure"
                label="Exposición ACES Filmic"
                value={studio.exposure}
                min={0.7}
                max={1.45}
                step={0.01}
                defaultValue={1.04}
                onChange={(v) => setStudioParam('exposure', v)}
              />
            </section>

            <div className="h-px bg-white/[0.07]" />

            {/* Model Source Switcher & Custom GLB Importer */}
            <section className="space-y-2.5">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#7e828d] font-medium">
                Fuente de Malla 3D
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id="mode-cc0-makehuman"
                  type="button"
                  disabled={!cc0Available}
                  onClick={() => setModelMode('cc0_makehuman')}
                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    modelMode === 'cc0_makehuman'
                      ? 'bg-[#dfba7a]/15 border-[#dfba7a]/55 text-[#f7f5f0]'
                      : 'bg-white/[0.035] border-white/[0.07] text-[#c3c5cd] hover:bg-white/[0.07]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  MakeHuman CC0
                </button>
                <button
                  id="mode-procedural"
                  type="button"
                  onClick={() => setModelMode('procedural')}
                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    modelMode === 'procedural'
                      ? 'bg-[#dfba7a]/15 border-[#dfba7a]/55 text-[#f7f5f0]'
                      : 'bg-white/[0.035] border-white/[0.07] text-[#c3c5cd] hover:bg-white/[0.07]'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  Procedural
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                onChange={handleGlbUpload}
                className="hidden"
              />
              <button
                id="upload-custom-glb"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-2.5 rounded-xl border border-dashed border-white/20 hover:border-[#dfba7a]/60 bg-white/[0.03] hover:bg-white/[0.06] text-[11.5px] font-medium text-[#d8d9df] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#dfba7a]" />
                Cargar archivo .GLB / .GLTF propio
              </button>

              {modelMode === 'custom_glb' && customGlbName && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Box className="w-3.5 h-3.5 text-[#dfba7a] flex-shrink-0" />
                      <span className="text-[11px] font-medium truncate text-[#f2f1ee]">
                        {customGlbName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={clearCustomGlb}
                      className="text-[#8e929d] hover:text-white cursor-pointer"
                      title="Quitar modelo externo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {customMorphNames.length > 0 ? (
                    <div className="space-y-1.5 pt-1 border-t border-white/[0.08]">
                      <div className="text-[10px] uppercase tracking-wider text-[#9094a0]">
                        Morph Targets detectados ({customMorphNames.length})
                      </div>
                      {customMorphNames.slice(0, 24).map((mName) => (
                        <SliderControl
                          key={mName}
                          id={`custom-morph-${mName}`}
                          label={mName}
                          value={customMorphValues[mName] ?? 0}
                          min={0}
                          max={1}
                          defaultValue={0}
                          onChange={(val) => setCustomMorphValue(mName, val)}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10.5px] text-[#8d919d]">
                      Malla cargada sin blendshapes embebidos (puedes inspeccionarla con las luces de estudio).
                    </p>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  )
}
