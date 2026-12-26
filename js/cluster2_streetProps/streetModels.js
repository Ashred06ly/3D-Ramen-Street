import * as THREE from 'three';
import { loadGLBModels } from '../core/utils.js';

/**
 * [CỤM 2 - NGƯỜI 2] Quản lý model .glb đường phố & phương tiện di chuyển.
 *
 * Cách dùng:
 *  1. Tải file .glb vào assets/models/
 *  2. Bật `enabled: true` và chỉnh vị trí/tỷ lệ.
 */
export function loadStreetModels(loader, parentGroup) {
  let movingVehicle = null;
  let strayCat = null;
  let catMixer = null;

  const configs = [
    {
      enabled: false,
      name: 'MovingVehicle',
      path: './assets/models/scooter_or_keitruck.glb',
      pos: [-10, 0.0, 3.6],
      rot: [0, Math.PI / 2, 0],
      scale: [1.0, 1.0, 1.0],
      onLoaded: (model) => {
        movingVehicle = model;
        // TODO (Người 2): Gắn thêm 2 đèn pha SpotLight phía đầu xe rọi sáng mặt đường ướt!
      }
    },
    {
      enabled: false,
      name: 'JapaneseBicycle',
      path: './assets/models/japanese_bicycle.glb',
      pos: [1.85, 0.28, -1.1],
      rot: [0, -0.45, 0.12],
      scale: [0.9, 0.9, 0.9]
    },
    {
      enabled: false,
      name: 'StrayCat',
      path: './assets/models/stray_cat.glb',
      pos: [4.55, 0.28, -1.35],
      rot: [0, -0.6, 0],
      scale: [0.45, 0.45, 0.45],
      onLoaded: (model, gltf) => {
        strayCat = model;
        if (gltf.animations && gltf.animations.length > 0) {
          catMixer = new THREE.AnimationMixer(model);
          catMixer.clipAction(gltf.animations[0]).play();
        }
      }
    },
    {
      enabled: false,
      name: 'BeerCrates',
      path: './assets/models/beer_crates.glb',
      pos: [1.95, 0.28, -3.5],
      rot: [0, 0.15, 0],
      scale: [0.7, 0.7, 0.7]
    }
  ];

  loadGLBModels(loader, parentGroup, configs);

  function updateStreetModels(time, delta) {
    // Xe chạy tuần hoàn dọc trục X trên mặt đường (z = 3.6)
    if (movingVehicle) {
      const speed = 3.2;
      movingVehicle.position.x = ((time * speed + 12) % 24) - 12;
      movingVehicle.position.y = Math.sin(time * 18.0) * 0.008;
    }

    // Mèo hoang chạy animation có sẵn hoặc nhún thở nhẹ
    if (catMixer) {
      catMixer.update(delta);
    } else if (strayCat) {
      strayCat.scale.y = 0.45 * (1.0 + Math.sin(time * 2.5) * 0.025);
    }
  }

  return { updateStreetModels };
}
