import * as THREE from 'three';
import GUI from 'https://cdn.jsdelivr.net/npm/lil-gui@0.19.2/dist/lil-gui.esm.min.js';

const CAMERA_PRESETS = [
  {
    name: '1. Toàn cảnh',
    pos: [10.6, 5.6, 11.8],
    target: [-0.6, 2.0, -1.4]
  },
  {
    name: '2. Quán Ramen',
    pos: [-1.1, 2.35, 3.6],
    target: [-1.35, 1.75, -2.5]
  },
  {
    name: '3. Cây Sakura',
    pos: [-9.2, 3.3, 4.6],
    target: [-4.4, 2.5, -2.2]
  },
  {
    name: '4. Góc phố & Máy bán nước',
    pos: [7.6, 2.4, 3.9],
    target: [3.2, 1.5, -1.6]
  },
  {
    name: '5. Mặt đường ướt',
    pos: [8.5, 1.15, 4.6],
    target: [-1.8, 1.4, -1.0]
  },
  {
    name: '6. Góc cao Diorama',
    pos: [11.8, 12.2, 11.8],
    target: [-0.5, 1.0, -1.0]
  }
];

function applyWireframe(scene, enabled) {
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (m && 'wireframe' in m && !m.isShaderMaterial) {
        m.wireframe = enabled;
      }
    });
  });
}

export function createUiAndCamera(scene, camera, controls, envState, refs = {}) {
  if (envState.sunIntensity === undefined) envState.sunIntensity = 0.0;
  if (envState.autoSunCycle === undefined) envState.autoSunCycle = false;
  if (envState.sunCycleSpeed === undefined) envState.sunCycleSpeed = 0.08;
  if (envState.sunPhaseLabel === undefined) envState.sunPhaseLabel = 'Đêm ánh trăng';
  if (envState.wetness === undefined) envState.wetness = 0.85;
  if (envState.windSpeed === undefined) envState.windSpeed = 0.65;
  if (envState.neonEnabled === undefined) envState.neonEnabled = true;
  if (envState.streetLightEnabled === undefined) envState.streetLightEnabled = true;
  if (envState.bloomStrength === undefined) envState.bloomStrength = 0.55;
  if (envState.wireframe === undefined) envState.wireframe = false;
  if (envState.autoRotate === undefined) envState.autoRotate = false;

  // Mặc định mở trang ở chế độ Pháo hoa ban đêm (không mưa)
  envState.nightEffect = 'fireworks';
  envState.isRaining = false;
  envState.rainStrength = 0.0;
  envState.fireworksEnabled = true;

  function applyNightEffect(mode) {
    const isRain = mode === 'rain';
    envState.nightEffect = isRain ? 'rain' : 'fireworks';
    envState.isRaining = isRain;
    envState.fireworksEnabled = !isRain;
  }

  function jumpToSun(val) {
    envState.autoSunCycle = false;
    envState.sunIntensity = val;
  }

  let isTransitioning = false;
  const targetCamPos = new THREE.Vector3();
  const targetLookAt = new THREE.Vector3();
  let activePresetIdx = 0;

  if (controls) {
    controls.addEventListener('start', () => {
      isTransitioning = false;
    });
  }

  let cameraBar = document.getElementById('camera-bar');
  if (!cameraBar) {
    cameraBar = document.createElement('div');
    cameraBar.id = 'camera-bar';
    Object.assign(cameraBar.style, {
      position: 'fixed',
      bottom: '16px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: '6px',
      flexWrap: 'wrap',
      justifyContent: 'center',
      zIndex: '10',
      padding: '6px',
      borderRadius: '12px',
      background: 'rgba(10, 14, 26, 0.65)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255,255,255,0.12)'
    });
    document.body.appendChild(cameraBar);
  }
  cameraBar.innerHTML = '';

  const buttons = [];

  function goToPreset(index) {
    const preset = CAMERA_PRESETS[index];
    if (!preset) return;
    activePresetIdx = index;
    targetCamPos.set(...preset.pos);
    targetLookAt.set(...preset.target);
    isTransitioning = true;

    buttons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === activePresetIdx);
    });
  }

  CAMERA_PRESETS.forEach((preset, idx) => {
    const btn = document.createElement('button');
    btn.textContent = preset.name;
    if (idx === 0) btn.classList.add('active');
    btn.addEventListener('click', () => goToPreset(idx));
    cameraBar.appendChild(btn);
    buttons.push(btn);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const num = Number(e.key);
    if (num >= 1 && num <= CAMERA_PRESETS.length) {
      goToPreset(num - 1);
    }
  });

  const gui = new GUI({ title: 'Ramen Street — Điều khiển' });
  gui.domElement.style.zIndex = '20';

  const envFolder = gui.addFolder('Ánh sáng Mặt trời & Thời tiết');
  envFolder
    .add(envState, 'sunIntensity', 0.0, 1.0, 0.01)
    .name('Cường độ mặt trời')
    .listen()
    .onChange(() => {
      envState.autoSunCycle = false;
    });
  envFolder.add(envState, 'sunPhaseLabel').name('Giai đoạn').listen().disable();
  envFolder.add(envState, 'autoSunCycle').name('Tự chuyển Đêm ↔ Sáng').listen();
  envFolder.add(envState, 'sunCycleSpeed', 0.02, 0.25, 0.01).name('Tốc độ chuyển nắng');

  const sunPresets = envFolder.addFolder('Mốc ánh sáng nhanh');
  sunPresets.add({ fn: () => jumpToSun(0.0) }, 'fn').name('Đêm ánh trăng (0%)');
  sunPresets.add({ fn: () => jumpToSun(0.32) }, 'fn').name('Rạng đông (32%)');
  sunPresets.add({ fn: () => jumpToSun(0.58) }, 'fn').name('Bình minh (58%)');
  sunPresets.add({ fn: () => jumpToSun(1.0) }, 'fn').name('Ban ngày sáng (100%)');
  sunPresets.close();

  envFolder
    .add(envState, 'nightEffect', {
      'Pháo hoa (Không mưa)': 'fireworks',
      'Mưa đêm (Không pháo hoa)': 'rain'
    })
    .name('Hiệu ứng ban đêm')
    .onChange((mode) => applyNightEffect(mode));

  if (refs.triggerGrandSalvo) {
    envFolder
      .add({ salvo: () => refs.triggerGrandSalvo() }, 'salvo')
      .name('Bắn loạt pháo hoa');
  }

  envFolder.add(envState, 'wetness', 0.0, 1.0, 0.01).name('Độ ướt mặt đường');
  envFolder.add(envState, 'windSpeed', 0.0, 2.0, 0.05).name('Tốc độ gió');

  const lightFolder = gui.addFolder('Ánh sáng & Hậu kỳ');
  lightFolder.add(envState, 'neonEnabled').name('Đèn quán & Neon');
  lightFolder.add(envState, 'streetLightEnabled').name('Đèn đường & Light Shaft');
  lightFolder
    .add(envState, 'bloomStrength', 0.0, 1.5, 0.02)
    .name('Cường độ Bloom')
    .onChange((val) => {
      if (refs.bloomPass) refs.bloomPass.strength = val;
    });

  const viewFolder = gui.addFolder('Camera & Kiểm tra');
  viewFolder.add(envState, 'autoRotate').name('Tự xoay Camera');
  viewFolder
    .add(envState, 'wireframe')
    .name('Lưới Wireframe')
    .onChange((val) => applyWireframe(scene, val));

  const presetActions = {};
  CAMERA_PRESETS.forEach((p, idx) => {
    presetActions[p.name] = () => goToPreset(idx);
    viewFolder.add(presetActions, p.name);
  });

  envFolder.open();
  lightFolder.open();

  function update(time, delta) {
    if (isTransitioning && camera && controls) {
      const alpha = 1.0 - Math.exp(-delta * 4.8);
      camera.position.lerp(targetCamPos, alpha);
      controls.target.lerp(targetLookAt, alpha);

      if (
        camera.position.distanceTo(targetCamPos) < 0.03 &&
        controls.target.distanceTo(targetLookAt) < 0.03
      ) {
        isTransitioning = false;
      }
    }
  }

  return { gui, goToPreset, update };
}