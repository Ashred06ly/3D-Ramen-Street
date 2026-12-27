import { createLightingAndSky } from './lightingSky.js';
import { createFloraAndBg } from './floraAndBg.js';
import { createVfxShaders } from './vfxShaders.js';
import { createUiAndCamera } from './uiCamera.js';

export function createEnvironmentCluster({
  scene,
  loader,
  camera,
  renderer,
  bloomPass,
  controls,
  envState,
  steamAnchors,
  streetLampPos,
  streetLightPos
}) {
  const refs = {
    loader,
    bloomPass,
    steamAnchors,
    // Hỗ trợ cả 2 tên key streetLampPos (từ main.js) và streetLightPos
    streetLightPos: streetLampPos || streetLightPos
  };

  const sky = createLightingAndSky(scene, renderer);
  const flora = createFloraAndBg(scene, loader);
  const vfx = createVfxShaders(scene, refs);
  refs.triggerGrandSalvo = vfx.triggerGrandSalvo;
  const ui = createUiAndCamera(scene, camera, controls, envState, refs);

  // Theo dõi trường hợp main.js chưa tự nội suy nightFactor / rainStrength
  let lastNightFactor = envState.nightFactor;
  let lastRainStrength = envState.rainStrength;

  function update(time, delta, state = envState) {
    const s = state || envState;

    const targetNight = s.isNight ? 1.0 : 0.0;
    if (s.nightFactor === lastNightFactor && Math.abs(s.nightFactor - targetNight) > 0.001) {
      s.nightFactor += (targetNight - s.nightFactor) * Math.min(1, delta * 2.2);
    }
    lastNightFactor = s.nightFactor;

    const targetRain = s.isRaining ? 1.0 : 0.0;
    if (s.rainStrength === lastRainStrength && Math.abs(s.rainStrength - targetRain) > 0.001) {
      s.rainStrength += (targetRain - s.rainStrength) * Math.min(1, delta * 2.5);
    }
    lastRainStrength = s.rainStrength;

    sky.update(time, delta, s);
    flora.update(time, delta, s);
    vfx.update(time, delta, s);
    ui.update(time, delta, s);
  }

  return { update };
}