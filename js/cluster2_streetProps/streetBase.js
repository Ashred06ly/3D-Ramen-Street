import * as THREE from 'three';
import { createCanvasTexture, loadPBRTextureSet } from '../core/utils.js';

// Đổi thành true sau khi Người 2 tải bộ ảnh PBR vào assets/textures/asphalt/ và sidewalk/
const USE_ASPHALT_PBR = false;
const USE_SIDEWALK_PBR = false;

function createTileTexture() {
  return createCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#3a3f4d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#262a35';
      ctx.lineWidth = 4;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
    },
    8,
    4
  );
}

function createRoadTexture() {
  return createCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#151822';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = 18 + Math.floor(Math.random() * 22);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    4,
    3
  );
}

/**
 * [CỤM 2 - NGƯỜI 2] Đế Diorama, Mặt đường nhựa ướt, Vỉa hè, Bó vỉa, Vạch kẻ đường & Nắp cống.
 *
 * TODO nâng cấp dành cho Người 2:
 *  1. Bật USE_ASPHALT_PBR & USE_SIDEWALK_PBR khi đã tải ảnh PBR vào assets/textures/.
 *  2. Tiêm Custom GLSL Shader (onBeforeCompile) lên roadMat để sinh vũng nước mưa (puddleMask)
 *     phản chiếu đèn Neon và vòng sóng gợn mưa (rain ripples) khi envState.rainStrength > 0.
 *  3. Thêm nắp cống gang (CylinderGeometry + bumpMap), vạch đi bộ zebra và gạch dẫn đường vàng Nhật.
 */
export function createStreetBase() {
  const group = new THREE.Group();
  group.name = 'StreetBase';

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 0.6, 13.6),
    new THREE.MeshLambertMaterial({ color: 0x0d1018 })
  );
  slab.position.y = -0.5;
  group.add(slab);

  const roadMat = USE_ASPHALT_PBR
    ? new THREE.MeshStandardMaterial({
        ...loadPBRTextureSet('./assets/textures/asphalt', 4, 3),
        roughness: 0.55,
        metalness: 0.1
      })
    : new THREE.MeshPhongMaterial({
        map: createRoadTexture(),
        specular: new THREE.Color(0x5d7299),
        shininess: 85
      });

  const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 13), roadMat);
  road.position.y = -0.125;
  road.receiveShadow = true;
  group.add(road);

  const sidewalkMat = USE_SIDEWALK_PBR
    ? new THREE.MeshStandardMaterial({
        ...loadPBRTextureSet('./assets/textures/sidewalk', 8, 4),
        roughness: 0.85
      })
    : new THREE.MeshLambertMaterial({ map: createTileTexture() });

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 7.2), sidewalkMat);
  sidewalk.position.set(0, 0.14, -2.9);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.3, 0.25),
    new THREE.MeshLambertMaterial({ color: 0x5a6070 })
  );
  curb.position.set(0, 0.15, 0.72);
  curb.receiveShadow = true;
  group.add(curb);

  const stripeMat = new THREE.MeshLambertMaterial({ color: 0xd9dce3 });
  for (let i = -6; i <= 6; i += 2.4) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.16), stripeMat);
    stripe.position.set(i, 0.01, 3.8);
    group.add(stripe);
  }

  return { group, roadMat };
}
