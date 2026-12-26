import * as THREE from 'three';

/**
 * [CỤM 3 - NGƯỜI 3] Ánh sáng tổng thể, Sương mù & Chuyển cảnh mượt Hoàng hôn <-> Đêm.
 *
 * TODO nâng cấp dành cho Người 3:
 *  1. Tích hợp Sky addon (three/addons/objects/Sky.js) mô phỏng tán xạ Rayleigh/Mie như Dream-island/js/lighting.js.
 *  2. Thêm Mặt trăng (SphereGeometry + quầng sáng AdditiveBlending).
 */
export function createLightingSky(scene) {
  const nightBg = new THREE.Color(0x05070f);
  const duskBg = new THREE.Color(0x2d1b36);

  const nightAmbient = new THREE.Color(0x1b2644);
  const duskAmbient = new THREE.Color(0xff9b71);

  const nightDirColor = new THREE.Color(0x6e92ff);
  const duskDirColor = new THREE.Color(0xff8c42);

  scene.background = nightBg.clone();
  scene.fog = new THREE.FogExp2(0x05070f, 0.028);

  const ambientLight = new THREE.AmbientLight(0x1b2644, 0.55);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight(0x6e92ff, 0.85);
  moonLight.position.set(-10, 15, 9);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -12;
  moonLight.shadow.camera.right = 12;
  moonLight.shadow.camera.top = 12;
  moonLight.shadow.camera.bottom = -12;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  function updateLighting(delta, envState) {
    const targetNight = envState.isNight ? 1.0 : 0.0;
    envState.nightFactor = THREE.MathUtils.lerp(
      envState.nightFactor,
      targetNight,
      Math.min(1, delta * 2.2)
    );
    const f = envState.nightFactor; // 0 = Hoàng hôn, 1 = Đêm Neon

    scene.background.lerpColors(duskBg, nightBg, f);
    scene.fog.color.lerpColors(duskBg, nightBg, f);
    scene.fog.density = 0.022 + envState.rainStrength * 0.012;

    ambientLight.color.lerpColors(duskAmbient, nightAmbient, f);
    ambientLight.intensity = THREE.MathUtils.lerp(0.95, 0.55, f);

    moonLight.color.lerpColors(duskDirColor, nightDirColor, f);
    moonLight.intensity = THREE.MathUtils.lerp(1.45, 0.85, f);
    moonLight.position.set(
      THREE.MathUtils.lerp(-14, -10, f),
      THREE.MathUtils.lerp(8, 15, f),
      THREE.MathUtils.lerp(6, 9, f)
    );
  }

  return { ambientLight, moonLight, updateLighting };
}
