# Licencias y Procedencia de Assets 3D (CC0 1.0 Universal)

Todos los archivos `.glb` y `.joints.json` incluidos en `public/assets/models/` están publicados bajo licencia **CC0 1.0 Universal (Dominio Público)**, sin restricciones de uso comercial ni atribución obligatoria.

## 1. Malla Humana Base, Rig y Morph Targets
- **Archivos:** `base_body.glb`, `base_body.joints.json`
- **Origen técnico:** Malla base MakeHuman, 92 morph targets anatómicos/faciales/correctivos, esqueleto `game_engine` (53 huesos), ojos multicapa (esclerótica, iris, córnea), cejas, pestañas y mapas base.
- **Fuente upstream:**
  - MakeHuman Community & MPFB2: https://github.com/makehumancommunity/mpfb2
  - MakeHuman System Assets (CC0): https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
  - Pipeline de horneado GLB CC0 (`output/*.glb`, dedicados a CC0-1.0 en `LICENSE-NOTES.md`): https://github.com/kblood/CharacterCreator
- **Licencia:** CC0 1.0 Universal

## 2. Estilos de Cabello (Hair Cards con Alfa)
- **Archivos:** `hair_short02.glb`, `hair_bob02.glb`, `hair_long01.glb`, `hair_afro01.glb`
- **Origen:** MakeHuman System Assets (`hair/short02`, `hair/bob02`, `hair/long01`, `hair/afro01`) horneados con los 92 morph targets y pesos del esqueleto base.
- **Licencia:** CC0 1.0 Universal

## 3. Indumentaria Neutra de Estudio
- **Archivos:** `clothing_tshirt.glb`, `clothing_shorts.glb`
- **Origen:** MakeHuman System Assets horneados al mismo esqueleto y morph targets.
- **Licencia:** CC0 1.0 Universal

## 4. Texturas PBR Adicionales Recomendadas (Opcionales)
Puedes colocar texturas PBR externas (Albedo, Normal, Roughness, AO) o HDRIs en:
- `public/assets/textures/` — Fuentes CC0 verificadas:
  - Poly Haven Textiles & Surfaces: https://polyhaven.com/textures
  - ambientCG PBR Library: https://ambientcg.com/
- `public/assets/hdri/` — HDRIs de estudio CC0 verificados:
  - Studio Small 08 (Poly Haven): https://polyhaven.com/a/studio_small_08
  - Studio Small 09 (Poly Haven): https://polyhaven.com/a/studio_small_09
  - Blue Photo Studio (Poly Haven): https://polyhaven.com/a/blue_photo_studio
  - Brown Photostudio 02 (Poly Haven): https://polyhaven.com/a/brown_photostudio_02
