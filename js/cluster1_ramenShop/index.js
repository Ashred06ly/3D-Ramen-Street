import * as THREE from 'three';
import { createRamenBuilding } from './ramenBuilding.js';
import { createInteriorCounter } from './interiorCounter.js';
import { loadShopModels } from './shopModels.js';

/**
 * Entry point của CỤM 1 (Người 1): Quán Ramen 2 tầng & Nội thất Quầy.
 * Export giao diện chuẩn cho main.js:
 *  - group: THREE.Group chứa toàn bộ Cụm 1
 *  - steamAnchors: mảng 4 THREE.Vector3 (3 tô ramen + 1 nồi nước dùng) để Cụm 3 gắn khói
 *  - update(time, delta, envState): cập nhật shader gió rèm, nhấp nháy Neon, đèn lồng, mái ướt
 */
export function createRamenShopCluster(scene, loader, envState) {
  const group = new THREE.Group();
  group.name = 'Cluster1_RamenShop';

  const building = createRamenBuilding();
  const interior = createInteriorCounter();

  group.add(building.group);
  group.add(interior.group);

  const { updateModels } = loadShopModels(loader, group);

  scene.add(group);

  function update(time, delta, state = envState) {
    const nightBoost = 0.35 + 0.65 * state.nightFactor;

    // 1. Bật/tắt & hiệu ứng chập điện nhẹ ở Biển hiệu Neon chính + Ống Neon 3D + Biển dọc Kanban
    if (state.neonEnabled) {
      const mainFlicker = Math.sin(time * 29.0) * Math.sin(time * 6.7) > 0.95 ? 0.62 : 1.0;
      const kanbanFlicker = Math.sin(time * 19.0 + 1.2) * Math.sin(time * 11.3) > 0.9 ? 0.35 : 1.0;

      building.signMat.emissiveIntensity = 1.35 * nightBoost * mainFlicker;
      building.neonTubeMat.emissiveIntensity = 2.6 * nightBoost * mainFlicker;
      building.kanbanMat.emissiveIntensity = 1.55 * nightBoost * kanbanFlicker;
    } else {
      building.signMat.emissiveIntensity = 0.0;
      building.neonTubeMat.emissiveIntensity = 0.0;
      building.kanbanMat.emissiveIntensity = 0.0;
    }

    // 2. Cửa trượt Shoji tầng 1 & tầng 2 + hệ đèn ấm quầy/bếp theo Hoàng hôn <-> Đêm
    building.shojiMat.emissiveIntensity = 1.45 * nightBoost;
    building.shojiFloor2Mat.emissiveIntensity = 0.78 * nightBoost;
    building.warmLight.intensity = 14.0 * nightBoost;
    building.kitchenLight.intensity = 10.5 * nightBoost;

    // 3. Mái ngói Kawara (Blinn-Phong) tăng độ bóng phản xạ khi mặt đường ướt / trời mưa
    building.tileMat.shininess = 50 + state.wetness * 110;

    // 4. Cập nhật Uniform cho Custom GLSL Vertex Shader của 5 tấm rèm Noren bay trong gió
    interior.norenUniforms.forEach((u) => {
      u.uTime.value = time;
      u.uWindSpeed.value = state.windSpeed;
    });

    // 5. Đèn lồng giấy Chochin đung đưa theo con lắc chịu tác động từ tốc độ gió
    interior.lanterns.forEach((lantern, idx) => {
      const phase = idx * 1.45;
      const swayAmp = 0.055 * (0.3 + state.windSpeed);
      lantern.rotation.z = Math.sin(time * 2.0 + phase) * swayAmp;
      lantern.rotation.x = Math.cos(time * 1.5 + phase) * swayAmp * 0.55;
      if (lantern.userData.bodyMat) {
        lantern.userData.bodyMat.emissiveIntensity = 1.95 * nightBoost;
      }
    });

    // 6. Cập nhật hoạt ảnh model .glb (nếu đã bật)
    updateModels(time, delta);
  }

  return {
    group,
    steamAnchors: interior.steamAnchors,
    update
  };
}
