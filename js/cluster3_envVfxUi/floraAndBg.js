import * as THREE from 'three';
import { loadGLBModels } from '../core/utils.js';

function createStars() {
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 1] = 8 + Math.random() * 25;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xcce0ff,
    size: 0.14,
    transparent: true,
    opacity: 0.9
  });
  return new THREE.Points(geo, mat);
}

function createSakuraTree(x, z) {
  const group = new THREE.Group();
  group.name = 'SakuraTree';

  // TODO (Người 3): Nâng cấp thân & cành phân nhánh bằng TubeGeometry + CatmullRomCurve3 (áp PBR bark/)
  // và tán hoa bằng THREE.InstancedMesh (150-250 cụm IcosahedronGeometry đa sắc hồng-trắng, flatShading: true).
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x422a1e, roughness: 0.9 })
  );
  trunk.position.y = 1.35;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xd97b93,
    roughness: 0.78,
    flatShading: true
  });
  const puffs = [
    [0, 2.8, 0, 1.05],
    [-0.7, 2.5, 0.3, 0.75],
    [0.65, 2.6, -0.2, 0.8],
    [0.1, 3.3, 0.2, 0.7]
  ];
  puffs.forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);
  });

  group.position.set(x, 0, z);
  return group;
}

/**
 * [CỤM 3 - NGƯỜI 3] Bầu trời sao, Cây hoa anh đào, Dãy nhà nền & Model tiểu cảnh .glb.
 *
 * TODO nâng cấp dành cho Người 3:
 *  1. Nâng cấp bầu trời sao sang Custom GLSL ShaderMaterial có hiệu ứng nhấp nháy (twinkle).
 *  2. Thêm dãy nhà nền silhouette phía sau (z < -7.5) với cửa sổ InstancedMesh phát sáng ban đêm.
 *  3. Bật model đèn đá Toro (stone_lantern.glb) sau khi tải vào assets/models/.
 */
export function createFloraAndBg(scene, loader) {
  const group = new THREE.Group();
  group.name = 'FloraAndBackground';

  const stars = createStars();
  const sakuraTree = createSakuraTree(-5.6, -2.2);

  group.add(stars, sakuraTree);

  loadGLBModels(loader, group, [
    {
      enabled: false,
      name: 'StoneLanternToro',
      path: './assets/models/stone_lantern.glb',
      pos: [-6.6, 0.28, -1.4],
      rot: [0, 0.5, 0],
      scale: [0.6, 0.6, 0.6]
    }
  ]);

  scene.add(group);

  function updateFlora(time, envState) {
    stars.material.opacity = Math.max(0.05, envState.nightFactor * 0.95);
    stars.rotation.y = time * 0.008;

    // Tán cây anh đào lay nhẹ theo gió
    sakuraTree.rotation.z = Math.sin(time * 1.4) * 0.015 * envState.windSpeed;
  }

  return { group, stars, sakuraTree, updateFlora };
}
