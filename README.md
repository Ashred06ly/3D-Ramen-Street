# Ramen Street Corner

A real-time 3D scene of a Japanese ramen shop at night, built with Three.js (r160) using ES modules.

## Technical Features

- **Procedural & Composite Geometry:** Two-story timber shop structure with recessed kitchen interior, extruded gable walls, `LatheGeometry` assets (stockpot, stools, Chochin lanterns, condiment bottles), and `TubeGeometry` neon tubing and overhead power lines.
- **Instanced Rendering & Geometry Merging:** `THREE.InstancedMesh` and `BufferGeometryUtils.mergeGeometries` are used to batch repeated geometry such as Kawara roof tiles, rafters, balcony lattice rails, and scene props.
- **Materials & Shading Models:**
  - `MeshStandardMaterial` with PBR texture sets (`albedo`, `normal`, `roughness`) for wood surfaces and street materials.
  - `MeshPhongMaterial` with wetness-driven specular shininess for glazed roof tiles and metallic/ceramic props.
  - `MeshPhysicalMaterial` for clearcoat soup surfaces and refractive glass.
  - `MeshLambertMaterial` and flat-shaded geometry for matte props and background elements.
- **Custom Shaders & Post-Processing:** Vertex displacement injected via `onBeforeCompile` for wind-animated Noren curtains, `PCFSoftShadowMap` shadows, `ACESFilmicToneMapping`, and `UnrealBloomPass` via `EffectComposer`.
- **External 3D Assets:** glTF/GLB models loaded via `GLTFLoader` with automatic `THREE.Box3` bounding-box normalization and skeletal/node animation support.
- **Interactive Controls:** Real-time `lil-gui` panel for dusk/night transitions, rain, road wetness, wind speed, lighting toggles, bloom strength, wireframe inspection, and interpolated camera presets.

## Project Structure

```text
Ramen-Street-Corner-3D/
├── index.html                        # Entry HTML, import map (Three.js r160), camera preset UI
├── main.js                           # Scene, camera, renderer, EffectComposer, and render loop
├── assets/
│   ├── models/                       # External .glb models (ramen trays, Maneki-neko, etc.)
│   └── textures/                     # 1K PBR texture maps (albedo.jpg, normal.jpg, roughness.jpg)
└── js/
    ├── core/
    │   ├── envState.js               # Shared runtime environment state across modules
    │   └── utils.js                  # Texture loaders, GLB loader helpers, canvas & wireframe utils
    ├── cluster1_ramenShop/
    │   ├── index.js                  # Shop module entry point and per-frame updates
    │   ├── ramenBuilding.js          # Two-story building, Shoji doors, Kawara roof, neon signage
    │   ├── interiorCounter.js        # Counter, stools, stockpot, wind-animated Noren, lanterns
    │   └── shopModels.js             # GLB model loading and Box3 normalization for shop props
    ├── cluster2_streetProps/
    │   ├── index.js                  # Street module entry point and per-frame updates
    │   ├── streetBase.js             # Diorama base, asphalt road, sidewalk, curb, road markings
    │   ├── urbanProps.js             # Vending machine, AC unit, street lamp, power lines
    │   └── streetModels.js           # GLB models for street vehicles and props
    └── cluster3_envVfxUi/
        ├── index.js                  # Environment module entry point
        ├── lightingSky.js            # Sky, fog, directional/ambient lighting, dusk-night lerp
        ├── floraAndBg.js             # Starfield, sakura tree, background silhouettes
        ├── vfxShaders.js             # Particle systems and atmospheric shader effects
        └── uiCamera.js               # lil-gui controls and smooth camera preset transitions
```

## Running Locally

Because the project uses native ES modules and loads local `.glb` and texture files, it must be served over HTTP rather than opened via `file://`.

Using Python:

```bash
python -m http.server 8080
```

Using Node.js:

```bash
npx serve .
```

Or open the repository in VS Code and launch `index.html` with the **Live Server** extension. Then navigate to `http://localhost:8080`.

## Dependencies

Loaded directly via CDN import maps (no build step required):

- `three` v0.160.0 (`OrbitControls`, `GLTFLoader`, `BufferGeometryUtils`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`)
- `lil-gui` v0.19
