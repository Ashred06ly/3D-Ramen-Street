import { createLightingSky } from './lightingSky.js';
import { createFloraAndBg } from './floraAndBg.js';
import { createVFX } from './vfxShaders.js';
import { createUICamera } from './uiCamera.js';

/**
 * Entry point của CỤM 3 (Người 3): Môi trường, Bầu trời, Thiên nhiên, VFX & Giao diện GUI.
 */
export function createEnvironmentCluster({
  scene,
  loader,
  camera,
  bloomPass,
  controls,
  envState,
  steamAnchors,
  streetLampPos
}) {
  const lighting = createLightingSky(scene);
  const flora = createFloraAndBg(scene, loader);
  const vfx = createVFX(scene, steamAnchors, streetLampPos);
  const ui = createUICamera({ scene, camera, controls, bloomPass, envState });

  function update(time, delta) {
    lighting.updateLighting(delta, envState);
    flora.updateFlora(time, envState);
    vfx.updateVFX(time, delta, envState);
    ui.updateCamera();
  }

  return { lighting, flora, vfx, ui, update };
}
