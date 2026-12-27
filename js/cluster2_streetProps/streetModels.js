import * as THREE from 'three';
import { loadGLBModels } from '../core/utils.js';

/**
 * Chuẩn hóa kích thước, bật đầy đủ shadow & đưa đáy model chạm đúng y = 0 cục bộ bằng THREE.Box3
 */
function normalizeModelToHeight(model, targetHeight) {
  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.y > 0.0001) {
    const scaleFactor = targetHeight / size.y;
    model.scale.multiplyScalar(scaleFactor);
  }

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaledBox.min.y;
}

/**
 * Gắn đèn xi-nhan nhấp nháy (kèm PointLight hắt xuống mặt đường ướt) + đèn hậu đỏ
 */
function attachMotorbikeBlinkers(container) {
  const blinkerMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });

  // Đèn xi-nhan trước & sau (nhấp nháy)
  const blinkerGeo = new THREE.SphereGeometry(0.045, 10, 10);
  [
    [0.18, 0.78, 0.55],
    [-0.18, 0.78, 0.55],
    [0.16, 0.68, -0.68],
    [-0.16, 0.68, -0.68]
  ].forEach(([x, y, z]) => {
    const bulb = new THREE.Mesh(blinkerGeo, blinkerMat);
    bulb.position.set(x, y, z);
    container.add(bulb);
  });

  // Đèn hậu đỏ phát sáng Bloom
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), tailMat);
  tail.position.set(0, 0.7, -0.72);
  container.add(tail);

  // Nguồn sáng vàng cam nhấp nháy phản chiếu xuống vũng nước
  const blinkerLight = new THREE.PointLight(0xff9900, 0, 5.5, 1.8);
  blinkerLight.position.set(0, 0.75, 0.0);
  container.add(blinkerLight);

  return { blinkerMat, blinkerLight };
}

export function loadStreetModels(loader, parentGroup) {
  const motorbikeContainer = new THREE.Group();
  motorbikeContainer.name = 'ParkedMotorbikeContainer';
  motorbikeContainer.position.set(3.6, 0.0, 1.55);
  motorbikeContainer.rotation.y = -Math.PI / 2 + 0.15;
  parentGroup.add(motorbikeContainer);

  const bikeLights = attachMotorbikeBlinkers(motorbikeContainer);

  let strayCat = null;
  let catBaseScaleY = 1.0;
  let catMixer = null;

  const CAT_STOOL_POS = [0.05, 0.96, -0.15];

  const configs = [
    {
      enabled: true,
      name: 'ParkedMotorbike',
      path: './assets/models/scooter_or_keitruck.glb',
      pos: [0, 0, 0],
      rot: [0, 0, 0],
      scale: [1, 1, 1],
      castShadow: true,
      receiveShadow: true,
      onLoaded: (model) => {
        normalizeModelToHeight(model, 1.15);
        model.rotation.z = 0.07;
        motorbikeContainer.add(model);
      }
    },
    {
      enabled: true,
      name: 'JapaneseBicycle',
      path: './assets/models/japanese_bicycle.glb',
      pos: [1.85, 0.28, -1.1],
      rot: [0, -0.45, 0.12],
      scale: [1, 1, 1],
      castShadow: true,
      receiveShadow: true,
      onLoaded: (model) => {
        normalizeModelToHeight(model, 1.05);
        model.position.set(1.85, 0.28, -1.1);
      }
    },
    {
      enabled: true,
      name: 'StrayCat',
      path: './assets/models/stray_cat.glb',
      pos: CAT_STOOL_POS,
      rot: [0, 0.35, 0],
      scale: [1, 1, 1],
      castShadow: true,
      receiveShadow: true,
      onLoaded: (model, gltf) => {
        normalizeModelToHeight(model, 0.38);
        model.position.set(...CAT_STOOL_POS);
        strayCat = model;
        catBaseScaleY = model.scale.y;
        if (gltf.animations && gltf.animations.length > 0) {
          catMixer = new THREE.AnimationMixer(model);
          catMixer.clipAction(gltf.animations[0]).play();
        }
      }
    },
    {
      enabled: true,
      name: 'BeerCrates',
      path: './assets/models/beer_crates.glb',
      pos: [4.85, 0.28, -0.85],
      rot: [0, -0.2, 0],
      scale: [1, 1, 1],
      castShadow: true,
      receiveShadow: true,
      onLoaded: (model) => {
        normalizeModelToHeight(model, 0.65);
        model.position.set(4.85, 0.28, -0.85);
      }
    }
  ];

  loadGLBModels(loader, parentGroup, configs);

  function updateStreetModels(time, delta) {
    // 1. Đèn xi-nhan xe máy nhấp nháy đều (bật/tắt theo chu kỳ ~1 giây)
    const isBlinkOn = Math.sin(time * 6.5) > 0;
    bikeLights.blinkerMat.color.setHex(isBlinkOn ? 0xffb700 : 0x332000);
    bikeLights.blinkerLight.intensity = isBlinkOn ? 5.5 : 0.0;

    // 2. Mèo ngồi yên trên ghế
    if (catMixer) {
      catMixer.update(delta);
    } else if (strayCat) {
      strayCat.scale.y = catBaseScaleY * (1.0 + Math.sin(time * 2.5) * 0.03);
    }
  }

  return { updateStreetModels };
}