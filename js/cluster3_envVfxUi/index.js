import * as THREE from 'three';
import { createLightingAndSky, getSunPhaseLabel } from './lightingSky.js';
import { createFloraAndBg } from './floraAndBg.js';
import { createVfxShaders } from './vfxShaders.js';
import { createUiAndCamera } from './uiCamera.js';

function sunToNightFactor(sunIntensity) {
  return THREE.MathUtils.clamp(
    1.0 - THREE.MathUtils.smoothstep(sunIntensity, 0.06, 0.68),
    0.0,
    1.0
  );
}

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
  // Khởi tạo giá trị mặc định cho cường độ mặt trời (0 = Đêm ánh trăng, 1 = Sáng)
  if (envState.sunIntensity === undefined) {
    envState.sunIntensity = envState.isNight === false ? 0.58 : 0.0;
  }
  if (envState.autoSunCycle === undefined) envState.autoSunCycle = false;
  if (envState.sunCycleSpeed === undefined) envState.sunCycleSpeed = 0.08;
  envState.sunPhaseLabel = getSunPhaseLabel(envState.sunIntensity);

  // Chặn vòng lerp 2 trạng thái cứng từ main.js để nightFactor luôn mượt cho cả Cụm 1 & Cụm 2
  let sunDrivenNightFactor = sunToNightFactor(envState.sunIntensity);
  const nightDesc = Object.getOwnPropertyDescriptor(envState, 'nightFactor');
  if (!nightDesc || nightDesc.configurable) {
    Object.defineProperty(envState, 'nightFactor', {
      enumerable: true,
      configurable: true,
      get() {
        return sunDrivenNightFactor;
      },
      set() {}
    });
  }

  const refs = {
    loader,
    bloomPass,
    steamAnchors,
    streetLightPos: streetLampPos || streetLightPos
  };

  const sky = createLightingAndSky(scene, renderer);
  const flora = createFloraAndBg(scene, loader);
  const vfx = createVfxShaders(scene, refs);
  refs.triggerGrandSalvo = vfx.triggerGrandSalvo;
  const ui = createUiAndCamera(scene, camera, controls, envState, refs);

  let sunCycleDir = 1;
  let lastRainStrength = envState.rainStrength ?? 0;

  function update(time, delta, state = envState) {
    const s = state || envState;

    // Tự động chuyển qua lại Đêm <-> Bình minh <-> Sáng nếu bật chế độ auto
    if (s.autoSunCycle) {
      s.sunIntensity += sunCycleDir * (s.sunCycleSpeed ?? 0.08) * delta;
      if (s.sunIntensity >= 1.0) {
        s.sunIntensity = 1.0;
        sunCycleDir = -1;
      } else if (s.sunIntensity <= 0.0) {
        s.sunIntensity = 0.0;
        sunCycleDir = 1;
      }
    }

    s.sunIntensity = THREE.MathUtils.clamp(s.sunIntensity, 0, 1);
    sunDrivenNightFactor = sunToNightFactor(s.sunIntensity);
    s.isNight = s.sunIntensity < 0.45;
    s.sunPhaseLabel = getSunPhaseLabel(s.sunIntensity);

    // Đảm bảo chuyển mưa mượt kể cả khi main.js không tự lerp rainStrength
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