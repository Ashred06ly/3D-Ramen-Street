import * as THREE from 'three';
import { loadGLBModels } from '../core/utils.js';

/**
 * Chuẩn hóa 1 model GLB bất kỳ về gốc tọa độ chuẩn bằng THREE.Box3:
 *  - Tâm X, Z nằm đúng tại (0, 0)
 *  - Đáy thấp nhất (min.y) chạm khít y = 0
 *  - Scale đều theo chiều ngang ('x') hoặc chiều cao ('y') mong muốn (đơn vị mét)
 */
function normalizeGLBModel(rawScene, targetSize, axis = 'x') {
  rawScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const refDim = axis === 'y' ? size.y : size.x;
  const scale = refDim > 0 ? targetSize / refDim : 1.0;

  const wrapper = new THREE.Group();
  rawScene.scale.setScalar(scale);
  rawScene.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );

  rawScene.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  wrapper.add(rawScene);
  return wrapper;
}

/**
 * [CỤM 1 - NGƯỜI 1] Quản lý các model .glb tải từ mạng đặt trong/trên quán Ramen.
 *
 * Đã tích hợp sẵn:
 *  - assets/models/ramen.glb (load 1 lần, chuẩn hóa Box3 rồi clone thành 3 khay trên quầy)
 *  - assets/models/lucky_cat_maneki_neko.glb (chuẩn hóa Box3 đặt góc trái quầy + hoạt ảnh vẫy tay!)
 *
 * Các slot mở rộng (chỉ cần tải .glb bỏ vào assets/models/ và bật enabled: true):
 *  - chef.glb, sake_set.glb, bonsai.glb
 */
export function loadShopModels(loader, parentGroup) {
  const animatedEntries = [];
  let wavingArm = null;
  let wavingArmBaseRotX = 0;

  // 1. Nạp 1 lần model khay tô Ramen chi tiết (ramen.glb) rồi clone thành 3 phần trên quầy
  const ramenPlacements = [
    { pos: [-2.55, 1.32, -0.86], rotY: 0.06 },
    { pos: [-1.25, 1.32, -0.84], rotY: -0.05 },
    { pos: [0.08, 1.32, -0.86], rotY: 0.04 }
  ];

  loader.load(
    './assets/models/ramen.glb',
    (gltf) => {
      // Khay gỗ rộng ~0.68m (tô ramen bên trong ~0.28m, chuẩn tỷ lệ mặt quầy sâu 0.82m)
      const baseTray = normalizeGLBModel(gltf.scene, 0.68, 'x');

      ramenPlacements.forEach(({ pos, rotY }, idx) => {
        const tray = idx === 0 ? baseTray : baseTray.clone(true);
        tray.name = `RamenTray_${idx + 1}`;
        tray.position.set(pos[0], pos[1], pos[2]);
        tray.rotation.y = rotY;
        parentGroup.add(tray);
      });
    },
    undefined,
    (error) => {
      console.warn('[Cluster 1] Chưa tải được ./assets/models/ramen.glb:', error?.message || error);
    }
  );

  // 2. Nạp Mèo thần tài Maneki-neko (lucky_cat_maneki_neko.glb) đặt góc trái mặt quầy bar + vẫy tay!
  loader.load(
    './assets/models/lucky_cat_maneki_neko.glb',
    (gltf) => {
      const cat = normalizeGLBModel(gltf.scene, 0.36, 'y');
      cat.name = 'LuckyCat_ManekiNeko';
      cat.position.set(-3.36, 1.32, -0.9);
      cat.rotation.y = 0.28; // Hướng nhẹ về phía khách & camera chính

      // Tìm đúng khớp cánh tay phải đang giơ lên (4-RightArm) để tạo hoạt ảnh vẫy tay gọi khách
      const armNode = gltf.scene.getObjectByName('4-RightArm');
      if (armNode) {
        wavingArm = armNode;
        wavingArmBaseRotX = armNode.rotation.x;
      }

      parentGroup.add(cat);
    },
    undefined,
    (error) => {
      console.warn(
        '[Cluster 1] Chưa tải được ./assets/models/lucky_cat_maneki_neko.glb:',
        error?.message || error
      );
    }
  );

  // 3. Các model .glb bổ sung cho quán (bật enabled: true sau khi tải file vào assets/models/)
  const configs = [
    {
      enabled: false,
      name: 'RamenChef',
      path: './assets/models/chef.glb',
      pos: [-1.1, 0.36, -2.55],
      rot: [0, 0, 0],
      scale: [0.95, 0.95, 0.95],
      onLoaded: (model, gltf) => {
        let mixer = null;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
        }
        animatedEntries.push({ model, mixer, baseY: model.position.y, bob: 0.012 });
      }
    },
    {
      enabled: false,
      name: 'SakeSet',
      path: './assets/models/sake_set.glb',
      pos: [0.72, 1.32, -0.94],
      rot: [0, -0.25, 0],
      scale: [0.28, 0.28, 0.28]
    },
    {
      enabled: false,
      name: 'BalconyBonsai',
      path: './assets/models/bonsai.glb',
      pos: [0.75, 3.65, -1.42],
      rot: [0, -0.4, 0],
      scale: [0.45, 0.45, 0.45]
    }
  ];

  loadGLBModels(loader, parentGroup, configs);

  function updateModels(time, delta) {
    // Mèo thần tài vẫy tay gọi khách nhịp nhàng (nhún tới/lui quanh khớp vai X)
    if (wavingArm) {
      wavingArm.rotation.x = wavingArmBaseRotX + Math.sin(time * 3.8) * 0.26;
    }

    animatedEntries.forEach((entry) => {
      if (entry.mixer) {
        entry.mixer.update(delta);
      } else {
        entry.model.position.y = entry.baseY + Math.sin(time * 2.0) * entry.bob;
      }
    });
  }

  return { updateModels };
}
