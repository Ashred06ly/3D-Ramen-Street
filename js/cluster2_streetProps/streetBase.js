import * as THREE from 'three';
import { createCanvasTexture, loadPBRTextureSet } from '../core/utils.js';

// Bật/tắt ảnh PBR thật trong assets/textures/road/, manhole/ và sidewalk/
const USE_ROAD_PBR = true;
const USE_MANHOLE_PBR = true;
const USE_SIDEWALK_PBR = false;

// 1. Texture gạch vỉa hè (dùng tạm khi chưa có ảnh PBR)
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
    17,
    12
  );
}

// 2. Texture nhựa đường nhiễu hạt (dùng tạm khi chưa có ảnh PBR)
function createRoadTexture() {
  return createCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#181c26';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = 20 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    8,
    7
  );
}

// 3. CanvasTexture hoa văn nắp cống Nhật Bản (dùng làm Bump Map tạo độ nổi 3D)
function createManholeBumpTexture() {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, w, h);

    // Các vòng tròn đồng tâm nổi
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 8;
    [112, 84, 52, 22].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Nan hoa hướng tâm đặc trưng nắp cống Nhật
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 24, cy + Math.sin(angle) * 24);
      ctx.lineTo(cx + Math.cos(angle) * 110, cy + Math.sin(angle) * 110);
      ctx.stroke();
    }
  });
}

// 4. CanvasTexture cho gạch dẫn đường người khiếm thị (Tactile Paving - Nhật Bản)
function createTactileBumpTexture() {
  return createCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    // 4 thanh gờ nổi song song
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(10, 14 + i * 28, w - 20, 12);
    }
  });
}

/**
 * TIÊM CUSTOM GLSL SHADER VÀO MESHSTANDARDMATERIAL (PBR)
 * Kỹ thuật: giữ nguyên toàn bộ hệ thống ánh sáng & bóng đổ PCFSoftShadowMap của Three.js,
 * chỉ can thiệp vào roughness (tạo vũng nước gương) và normal (tạo vòng gợn mưa).
 */
function applyWetRoadShader(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWetness = uniforms.uWetness;
    shader.uniforms.uRainStrength = uniforms.uRainStrength;

    // --- VERTEX SHADER: Truyền tọa độ thế giới (World Position) sang Fragment Shader ---
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    // --- FRAGMENT SHADER: Sinh vũng nước bằng FBM Noise & vòng gợn mưa ---
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform float uWetness;
         uniform float uRainStrength;
         varying vec3 vWorldPos;

         // Hàm băm giả ngẫu nhiên 2D
         float hash21(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }

         // Value Noise 2D mượt
         float valueNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           vec2 u = f * f * (3.0 - 2.0 * f);
           float a = hash21(i);
           float b = hash21(i + vec2(1.0, 0.0));
           float c = hash21(i + vec2(0.0, 1.0));
           float d = hash21(i + vec2(1.0, 1.0));
           return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
         }

         // Fractional Brownian Motion (3 lớp nhiễu) tạo hình dáng vũng nước tự nhiên
         float fbm(vec2 p) {
           float v = 0.0;
           float amp = 0.5;
           for (int i = 0; i < 3; i++) {
             v += amp * valueNoise(p);
             p *= 2.05;
             amp *= 0.5;
           }
           return v;
         }

         // Tính nhiễu loạn pháp tuyến cho vòng gợn mưa lan tỏa (Rain Ripples)
         vec2 computeRainRipples(vec2 uv, float t) {
           vec2 totalOffset = vec2(0.0);
           for (int i = 0; i < 2; i++) {
             float scale = (i == 0) ? 1.8 : 2.7;
             vec2 cellUv = uv * scale;
             vec2 cellId = floor(cellUv);
             vec2 local = fract(cellUv) - 0.5;

             float rnd = hash21(cellId + float(i) * 19.3);
             float phase = fract(t * (0.85 + rnd * 0.4) + rnd);
             float dist = length(local);

             // Sóng tròn lan từ tâm ra ngoài và tắt dần theo thời gian
             float ring = sin((dist - phase * 0.45) * 48.0) * exp(-dist * 7.0) * (1.0 - phase);
             float mask = smoothstep(0.45, 0.05, dist);
             vec2 dir = normalize(local + vec2(0.0001));
             totalOffset += dir * ring * mask;
           }
           return totalOffset;
         }`
      )
      // 1. Làm tối màu nhựa đường ở vùng ướt (hiệu ứng vật lý hấp thụ ánh sáng của nước)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float n = fbm(vWorldPos.xz * 0.42);
         float puddleThreshold = 1.0 - uWetness * 0.85;
         float puddleMask = smoothstep(puddleThreshold - 0.08, puddleThreshold + 0.08, n) * smoothstep(0.05, 0.25, uWetness);
         diffuseColor.rgb *= mix(1.0, 0.52, uWetness * 0.45 + puddleMask * 0.45);`
      )
      // 2. Ép roughness xuống cực thấp (~0.04) tại vũng nước để phản chiếu đèn Neon sắc nét
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float wetRoughness = mix(roughnessFactor, 0.28, uWetness * 0.7);
         roughnessFactor = mix(wetRoughness, 0.04, puddleMask);`
      )
      // 3. Cộng thêm nhiễu loạn pháp tuyến (Normal Perturbation) tạo vòng gợn mưa khi bật Mưa
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         if (uRainStrength > 0.01 && puddleMask > 0.05) {
           vec2 ripple = computeRainRipples(vWorldPos.xz, uTime);
           normal = normalize(normal + vec3(ripple.x, ripple.y, 0.0) * 0.28 * uRainStrength * puddleMask);
         }`
      );
  };
}

export function createStreetBase() {
  const group = new THREE.Group();
  group.name = 'StreetBase';

  // Uniforms dùng chung để file index.js cập nhật mỗi khung hình
  const roadUniforms = {
    uTime: { value: 0 },
    uWetness: { value: 0.5 },
    uRainStrength: { value: 0.0 }
  };

  // 1. Đế cắt mặt đứng Diorama (34 x 28, z ∈ [-21.25, +6.75]) cân xứng hai làn đường
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(34.8, 0.7, 28.8),
    new THREE.MeshLambertMaterial({ color: 0x0d1018 })
  );
  slab.position.set(0, -0.55, -7.25);
  group.add(slab);

  // 2. Nền đỡ dưới vỉa hè (z ∈ [-21.25, +0.85]) + Mặt đường nhựa 2 làn PBR + Custom GLSL Shader (z ∈ [0.85, 6.75])
  const roadEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f29,
    roughness: 0.9,
    metalness: 0.08
  });

  const sidewalkBase = new THREE.Mesh(new THREE.BoxGeometry(34, 0.25, 22.1), roadEdgeMat);
  sidewalkBase.position.set(0, -0.125, -10.2);
  sidewalkBase.receiveShadow = true;
  group.add(sidewalkBase);

  let roadMat;
  if (USE_ROAD_PBR) {
    const roadTextures = loadPBRTextureSet('./assets/textures/road', 1, 5);
    Object.values(roadTextures).forEach((tex) => {
      tex.anisotropy = 8;
    });
    roadMat = new THREE.MeshStandardMaterial({
      ...roadTextures,
      color: 0xd8dce4,
      roughness: 0.92,
      metalness: 0.08,
      normalScale: new THREE.Vector2(1.1, 1.1)
    });
  } else {
    roadMat = new THREE.MeshStandardMaterial({
      map: createRoadTexture(),
      roughness: 0.85,
      metalness: 0.12
    });
  }

  applyWetRoadShader(roadMat, roadUniforms);

  // Xoay 90° quanh trục Y để 2 làn đường + vạch vàng trên texture chạy dọc theo trục X (x ∈ [-17, 17], z ∈ [0.85, 6.75])
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(5.9, 0.25, 34),
    [roadEdgeMat, roadEdgeMat, roadMat, roadEdgeMat, roadEdgeMat, roadEdgeMat]
  );
  road.rotation.y = Math.PI / 2;
  road.position.set(0, -0.125, 3.8);
  road.receiveShadow = true;
  group.add(road);

  // 3. Vỉa hè lát gạch (Mặt trên y = 0.28, kéo sâu ra sau đỡ trọn nhà nền z ∈ [-21.25, +0.7])
  const sidewalkMat = USE_SIDEWALK_PBR
    ? new THREE.MeshStandardMaterial({
        ...loadPBRTextureSet('./assets/textures/sidewalk', 17, 12),
        roughness: 0.85
      })
    : new THREE.MeshStandardMaterial({
        map: createTileTexture(),
        roughness: 0.88,
        metalness: 0.05
      });

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(34, 0.28, 21.95), sidewalkMat);
  sidewalk.position.set(0, 0.14, -10.275);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // 4. Bó vỉa hè chạy suốt mặt tiền phố
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.3, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x5a6070, roughness: 0.8 })
  );
  curb.position.set(0, 0.15, 0.72);
  curb.receiveShadow = true;
  group.add(curb);

  // 5. Gạch dẫn đường màu vàng cho người khiếm thị (Tactile Paving) chạy thông 2 đầu phố
  const tactileCount = 78;
  const tactileGeo = new THREE.BoxGeometry(0.36, 0.014, 0.36);
  const tactileMat = new THREE.MeshStandardMaterial({
    color: 0xe6b800,
    bumpMap: createTactileBumpTexture(),
    bumpScale: 0.015,
    roughness: 0.65
  });
  const tactileMesh = new THREE.InstancedMesh(tactileGeo, tactileMat, tactileCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tactileCount; i++) {
    dummy.position.set(-16.17 + i * 0.42, 0.287, 0.22);
    dummy.updateMatrix();
    tactileMesh.setMatrixAt(i, dummy.matrix);
  }
  tactileMesh.receiveShadow = true;
  group.add(tactileMesh);

  // 6. Vạch kẻ đường: khi chưa dùng texture PBR đường thì tự vẽ vạch đứt quãng giữa đường
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd9dce3, roughness: 0.7 });
  if (!USE_ROAD_PBR) {
    for (let sx = -15.6; sx <= 15.6; sx += 2.4) {
      if (sx > -7.5 && sx < -4.5) continue;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.012, 0.16), stripeMat);
      stripe.position.set(sx, 0.006, 3.8);
      stripe.receiveShadow = true;
      group.add(stripe);
    }
  }

  // 7. Vạch sang đường đi bộ (Zebra Crossing) căn chính giữa lòng đường z ∈ [0.85, 6.75]
  for (let i = 0; i < 6; i++) {
    const zebra = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.012, 0.42), stripeMat);
    zebra.position.set(-6.0, 0.006, 1.65 + i * 0.86);
    zebra.receiveShadow = true;
    group.add(zebra);
  }

  // 8. Nắp cống gang (CylinderGeometry + bộ PBR texture manhole/ hoặc BumpMap dự phòng)
  const manholeRimMat = new THREE.MeshStandardMaterial({
    color: 0x3a3836,
    metalness: 0.6,
    roughness: 0.65
  });
  let manholeTopMat;
  if (USE_MANHOLE_PBR) {
    // Thu nhẹ UV về [0.0675, 0.9325] để cắt bỏ viền nền quanh ảnh chụp nắp cống
    const manholeTextures = loadPBRTextureSet('./assets/textures/manhole', 0.865, 0.865);
    Object.values(manholeTextures).forEach((tex) => {
      tex.center.set(0.5, 0.5);
      tex.anisotropy = 8;
    });
    manholeTopMat = new THREE.MeshStandardMaterial({
      ...manholeTextures,
      color: 0xd4d8de,
      metalness: 0.45,
      roughness: 0.92,
      normalScale: new THREE.Vector2(1.4, 1.4)
    });
  } else {
    manholeTopMat = new THREE.MeshStandardMaterial({
      color: 0x3a3f4a,
      metalness: 0.72,
      roughness: 0.52,
      bumpMap: createManholeBumpTexture(),
      bumpScale: 0.03
    });
  }

  const manhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.025, 36),
    [manholeRimMat, manholeTopMat, manholeRimMat]
  );
  manhole.position.set(2.4, 0.012, 1.65);
  manhole.receiveShadow = true;
  group.add(manhole);

  // 9. Khe rãnh thoát nước ven lề đường (2 cái)
  const grateMat = new THREE.MeshStandardMaterial({
    color: 0x252a34,
    metalness: 0.75,
    roughness: 0.45
  });
  [-2.2, 4.6].forEach((gx) => {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.018, 0.28), grateMat);
    grate.position.set(gx, 0.009, 1.02);
    grate.receiveShadow = true;
    group.add(grate);
  });

  // Hàm cập nhật Shader mỗi khung hình từ envState
  function update(time, state) {
    roadUniforms.uTime.value = time;
    roadUniforms.uWetness.value = state.wetness;
    roadUniforms.uRainStrength.value = state.rainStrength;
  }

  return { group, roadMat, update };
}