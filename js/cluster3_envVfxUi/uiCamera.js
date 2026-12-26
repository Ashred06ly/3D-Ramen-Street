import * as THREE from 'three';
import GUI from 'https://cdn.jsdelivr.net/npm/lil-gui@0.19/+esm';
import { setSceneWireframe } from '../core/utils.js';

/**
 * [CỤM 3 - NGƯỜI 3] Bảng điều khiển lil-gui (giống Dream-island/js/gui.js)
 * + hệ thống chuyển góc máy Camera mượt (Lerp).
 */
export function createUICamera({ scene, camera, controls, bloomPass, envState }) {
  let camTargetPos = null;
  let camLookAt = null;

  function moveCameraTo(px, py, pz, tx, ty, tz) {
    camTargetPos = new THREE.Vector3(px, py, pz);
    camLookAt = new THREE.Vector3(tx, ty, tz);
  }

  // Gắn sự kiện cho các nút Camera Preset trên thanh UI HTML
  document.querySelectorAll('#ui button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [px, py, pz, tx, ty, tz] = btn.dataset.cam.split(',').map(Number);
      moveCameraTo(px, py, pz, tx, ty, tz);
    });
  });

  // Bảng điều khiển lil-gui cho giảng viên tương tác trực tiếp khi chấm bài
  const gui = new GUI({ title: 'Ramen Street — Điều khiển' });

  const envFolder = gui.addFolder('Thời gian & Thời tiết');
  envFolder
    .add(
      {
        toggleTime: () => {
          envState.isNight = !envState.isNight;
        }
      },
      'toggleTime'
    )
    .name('Hoàng hôn / Đêm');
  envFolder.add(envState, 'isRaining').name('Bật / Tắt Mưa');
  envFolder.add(envState, 'wetness', 0, 1, 0.05).name('Độ ướt mặt đường');
  envFolder.add(envState, 'windSpeed', 0, 2, 0.05).name('Tốc độ gió');

  const gfxFolder = gui.addFolder('Ánh sáng & Đồ họa');
  gfxFolder.add(envState, 'neonEnabled').name('Biển hiệu Neon');
  gfxFolder.add(envState, 'streetLightEnabled').name('Đèn đường');
  gfxFolder
    .add(envState, 'bloomStrength', 0, 1.5, 0.05)
    .name('Cường độ Bloom')
    .onChange((val) => {
      if (bloomPass) bloomPass.strength = val;
    });
  gfxFolder
    .add(envState, 'wireframe')
    .name('Chế độ Wireframe')
    .onChange((val) => {
      setSceneWireframe(scene, val);
    });

  const camFolder = gui.addFolder('Camera');
  camFolder
    .add(envState, 'autoRotate')
    .name('Tự động xoay')
    .onChange((val) => {
      controls.autoRotate = val;
      controls.autoRotateSpeed = 0.8;
    });

  function updateCamera() {
    if (camTargetPos && camLookAt) {
      camera.position.lerp(camTargetPos, 0.06);
      controls.target.lerp(camLookAt, 0.06);
      if (camera.position.distanceTo(camTargetPos) < 0.05) {
        camTargetPos = null;
        camLookAt = null;
      }
    }
  }

  return { gui, moveCameraTo, updateCamera };
}
