import * as THREE from 'three';
import { createCanvasTexture, loadPBRTextureSet } from '../core/utils.js';

// ============================================================================
// 1. PROCEDURAL TEXTURES CHO NỘI THẤT QUẦY, TÔ RAMEN, RÈM NOREN & ĐÈN LỒNG
// ============================================================================
function createCounterWoodTexture() {
  return createCanvasTexture(
    512,
    256,
    (ctx) => {
      ctx.fillStyle = '#754726';
      ctx.fillRect(0, 0, 512, 256);
      for (let y = 0; y < 256; y += 6) {
        const wave = Math.sin(y * 0.12) * 14;
        ctx.fillStyle = y % 12 === 0 ? 'rgba(52, 27, 12, 0.32)' : 'rgba(150, 96, 52, 0.18)';
        ctx.fillRect(0, y, 512, 3 + (Math.abs(wave) % 3));
      }
    },
    2,
    1
  );
}

function createNorenPanelTexture(kanjiChar) {
  return createCanvasTexture(256, 256, (ctx) => {
    // Vải chàm đậm (Indigo) có vân dệt nhẹ
    ctx.fillStyle = '#152b4a';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    // Dải viền trắng truyền thống phía đáy rèm
    ctx.fillStyle = '#e8dfc8';
    ctx.fillRect(0, 224, 256, 10);

    // Vòng tròn gia huy (Kamon) & chữ Nhật
    ctx.strokeStyle = '#efe6d0';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 118, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f5eedc';
    ctx.font = 'bold 92px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kanjiChar, 128, 122);
  });
}

function createLanternTexture(text = 'ラーメン') {
  return createCanvasTexture(512, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c82418');
    grad.addColorStop(0.25, '#ff4824');
    grad.addColorStop(0.5, '#ff7b38');
    grad.addColorStop(0.75, '#ff4824');
    grad.addColorStop(1, '#b81d14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Các đường gân nan tre nằm ngang
    ctx.strokeStyle = 'rgba(60, 12, 5, 0.45)';
    ctx.lineWidth = 3;
    for (let y = 20; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Chữ Kanji in đậm ở mặt trước & mặt sau đèn lồng
    ctx.fillStyle = '#140805';
    ctx.font = 'bold 48px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [128, 384].forEach((cx) => {
      const chars = [...text];
      chars.forEach((ch, i) => {
        const y = 52 + i * (152 / Math.max(1, chars.length - 1));
        ctx.fillText(ch, cx, y);
      });
    });
  });
}

// ============================================================================
// 2. NỒI NƯỚC DÙNG INOX TRONG BẾP (LatheGeometry + TorusGeometry + PBR Kim loại)
//    (Lưu ý: 3 tô Ramen chi tiết trên quầy được tải từ assets/models/ramen.glb trong shopModels.js)
// ============================================================================
function createStockpot(x, y, z) {
  const group = new THREE.Group();
  group.name = 'RamenStockpot';

  const potPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.28, 0.44),
    new THREE.Vector2(0.305, 0.46),
    new THREE.Vector2(0.275, 0.465),
    new THREE.Vector2(0.265, 0.44),
    new THREE.Vector2(0.265, 0.05),
    new THREE.Vector2(0.0, 0.04)
  ];
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dfe8,
    metalness: 0.9,
    roughness: 0.22
  });
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPts, 24), steelMat);
  potMesh.castShadow = true;
  group.add(potMesh);

  // 2 quai cầm TorusGeometry
  const handleGeo = new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI);
  [-1, 1].forEach((dir) => {
    const h = new THREE.Mesh(handleGeo, steelMat);
    h.position.set(dir * 0.28, 0.36, 0);
    h.rotation.z = -dir * (Math.PI / 2);
    group.add(h);
  });

  // Nước dùng đang sôi bên trong nồi
  const soup = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xdc9534,
      roughness: 0.15,
      clearcoat: 1.0
    })
  );
  soup.rotation.x = -Math.PI / 2;
  soup.position.y = 0.39;
  group.add(soup);

  // Cán muôi múc nước dùng nhô ra khỏi nồi
  const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.42, 8), steelMat);
  ladle.position.set(0.14, 0.48, 0.05);
  ladle.rotation.z = -0.52;
  group.add(ladle);

  group.position.set(x, y, z);
  return group;
}

// ============================================================================
// 4. BỘ LỌ GIA VỊ & ỐNG ĐŨA TRÊN QUẦY (LatheGeometry + CylinderGeometry)
// ============================================================================
function createCondimentSet(x, y, z) {
  const group = new THREE.Group();

  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.025, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.7 })
  );
  tray.position.y = 0.012;
  group.add(tray);

  // Chai xì dầu & dầu ớt (LatheGeometry)
  const bottlePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.028, 0.065),
    new THREE.Vector2(0.013, 0.105),
    new THREE.Vector2(0.015, 0.128),
    new THREE.Vector2(0.0, 0.128)
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 14);

  const soyBottle = new THREE.Mesh(
    bottleGeo,
    new THREE.MeshPhongMaterial({ color: 0x26120c, specular: 0xdddddd, shininess: 110 })
  );
  soyBottle.position.set(-0.08, 0.025, 0);
  const redCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.024, 10),
    new THREE.MeshLambertMaterial({ color: 0xc92a2a })
  );
  redCap.position.set(-0.08, 0.155, 0);

  const chiliBottle = new THREE.Mesh(
    bottleGeo,
    new THREE.MeshPhongMaterial({ color: 0xb82e12, specular: 0xffbbaa, shininess: 100 })
  );
  chiliBottle.scale.set(0.85, 0.8, 0.85);
  chiliBottle.position.set(-0.01, 0.025, 0.01);

  // Ống cắm đũa gỗ
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.032, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.7 })
  );
  cup.position.set(0.085, 0.08, 0);

  const stickMat = new THREE.MeshLambertMaterial({ color: 0xe3c291 });
  const stickGeo = new THREE.CylinderGeometry(0.004, 0.005, 0.18, 6);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(stickGeo, stickMat);
    const a = (i / 6) * Math.PI * 2;
    s.position.set(0.085 + Math.cos(a) * 0.014, 0.12, Math.sin(a) * 0.014);
    s.rotation.set(Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15);
    group.add(s);
  }

  group.add(soyBottle, redCap, chiliBottle, cup);
  group.position.set(x, y, z);
  return group;
}

// ============================================================================
// 5. GHẾ ĐẨU GỖ QUẦY BAR (Mặt ghế LatheGeometry bo cạnh + Vòng giằng TorusGeometry)
// ============================================================================
let sharedStoolSeatGeo = null;
function getStoolSeatGeometry() {
  if (sharedStoolSeatGeo) return sharedStoolSeatGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.245, 0.018),
    new THREE.Vector2(0.248, 0.056),
    new THREE.Vector2(0.228, 0.078),
    new THREE.Vector2(0.0, 0.082)
  ];
  sharedStoolSeatGeo = new THREE.LatheGeometry(pts, 20);
  sharedStoolSeatGeo.computeVertexNormals();
  return sharedStoolSeatGeo;
}

function createStool(x, z, rotY = 0, woodPBR = null) {
  const group = new THREE.Group();
  const seatMat = woodPBR
    ? new THREE.MeshStandardMaterial({
        ...woodPBR,
        color: new THREE.Color(0xd6a67e),
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.72
      })
    : new THREE.MeshStandardMaterial({ color: 0x87502b, roughness: 0.55 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x5c341b, roughness: 0.78 });

  const seat = new THREE.Mesh(getStoolSeatGeometry(), seatMat);
  seat.position.y = 0.68;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // 4 chân gỗ hơi choãi tự nhiên
  const legGeo = new THREE.CylinderGeometry(0.025, 0.019, 0.72, 8);
  [
    [0.14, 0.14, 0.08, -0.08],
    [-0.14, 0.14, 0.08, 0.08],
    [0.14, -0.14, -0.08, -0.08],
    [-0.14, -0.14, -0.08, 0.08]
  ].forEach(([ox, oz, rx, rz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(ox, 0.35, oz);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Vòng giằng chân TorusGeometry
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.013, 8, 20), legMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.24;
  ring.castShadow = true;
  group.add(ring);

  group.position.set(x, 0.28, z);
  group.rotation.y = rotY;
  return group;
}

// ============================================================================
// 6. RÈM VẢI NOREN (PlaneGeometry 16x16 + CUSTOM GLSL VERTEX SHADER BAY TRONG GIÓ)
// ============================================================================
function createAnimatedNorenCurtains(cx) {
  const group = new THREE.Group();
  group.name = 'AnimatedNoren';

  // Thanh tre treo rèm ngang & 2 giá đỡ
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8d6338, roughness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 4.7, 10), poleMat);
  pole.rotation.z = Math.PI / 2;
  pole.position.set(cx, 2.94, -1.04);
  pole.castShadow = true;
  group.add(pole);

  const norenUniforms = [];
  const chars = ['ら', 'ー', 'め', 'ん', '屋'];
  const panelGeo = new THREE.PlaneGeometry(0.84, 0.68, 16, 16);

  chars.forEach((ch, i) => {
    const tex = createNorenPanelTexture(ch);
    const uniforms = {
      uTime: { value: 0 },
      uWindSpeed: { value: 0.6 },
      uPhase: { value: i * 1.15 }
    };
    norenUniforms.push(uniforms);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      side: THREE.DoubleSide,
      roughness: 0.92,
      metalness: 0.0
    });

    // Tiêm Custom GLSL Vertex Shader mô phỏng vải rèm bay phất phơ theo gió
    mat.customProgramCacheKey = () => 'noren-cloth-wind-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uWindSpeed = uniforms.uWindSpeed;
      shader.uniforms.uPhase = uniforms.uPhase;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindSpeed;
        uniform float uPhase;`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // Mép trên (position.y = +0.34) neo chặt vào thanh tre; mép dưới (-0.34) bay mạnh nhất
        float pin = clamp((0.34 - position.y) / 0.68, 0.0, 1.0);
        float pinWeight = pin * pin;
        float wSpeed = max(0.12, uWindSpeed);
        float wave1 = sin(uTime * 2.6 + position.x * 3.8 + position.y * 4.2 + uPhase);
        float wave2 = cos(uTime * 4.3 - position.x * 5.0 + uPhase * 1.6) * 0.35;
        float gust = 0.05 * wSpeed + (wave1 + wave2) * 0.075 * wSpeed;
        transformed.z += gust * pinWeight;
        transformed.y += abs(gust) * 0.16 * pinWeight;`
      );
    };

    const cloth = new THREE.Mesh(panelGeo, mat);
    cloth.position.set(cx - 1.82 + i * 0.91, 2.6, -1.04);
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    group.add(cloth);
  });

  return { group, norenUniforms };
}

// ============================================================================
// 7. ĐÈN LỒNG GIẤY CHOCHIN (LatheGeometry gợn nan tre + CanvasTexture chữ Nhật)
// ============================================================================
let sharedLanternGeo = null;
function getLanternLatheGeometry() {
  if (sharedLanternGeo) return sharedLanternGeo;
  const pts = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * 0.64;
    // Dáng bầu dục kết hợp gợn sóng sin tạo nan tre nổi thực thụ
    const baseR = Math.sin(t * Math.PI);
    const rib = 1.0 + 0.045 * Math.sin(t * Math.PI * 12.0);
    const r = Math.max(0.095, 0.23 * Math.pow(baseR, 0.62) * rib);
    pts.push(new THREE.Vector2(r, y));
  }
  sharedLanternGeo = new THREE.LatheGeometry(pts, 24);
  sharedLanternGeo.computeVertexNormals();
  return sharedLanternGeo;
}

function createChochinLantern(x, y, z, text = 'ラーメン', scale = 1.0) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y + 0.65 * scale, z);

  const lacquerMat = new THREE.MeshStandardMaterial({
    color: 0x161414,
    roughness: 0.45,
    metalness: 0.2
  });

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), lacquerMat);
  cord.position.y = -0.17;
  pivot.add(cord);

  const tex = createLanternTexture(text);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xff5a22),
    emissiveIntensity: 1.95,
    roughness: 0.68
  });

  const body = new THREE.Mesh(getLanternLatheGeometry(), bodyMat);
  body.position.y = -0.65;
  pivot.add(body);

  // Nắp sơn mài trên/dưới + vòng viền Torus + tua rua đáy
  const capGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16);
  const topCap = new THREE.Mesh(capGeo, lacquerMat);
  topCap.position.y = -0.32;
  const botCap = new THREE.Mesh(capGeo, lacquerMat);
  botCap.position.y = -0.98;

  const tassel = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.14, 8),
    new THREE.MeshLambertMaterial({ color: 0x9e1b1b })
  );
  tassel.position.y = -1.07;

  pivot.add(topCap, botCap, tassel);
  pivot.scale.setScalar(scale);
  pivot.userData.bodyMat = bodyMat;
  return pivot;
}

// ============================================================================
// 8. LẮP RÁP TOÀN BỘ NỘI THẤT QUẦY & CHI TIẾT TRUYỀN THỐNG (CỤM 1 - NGƯỜI 1)
// ============================================================================
export function createInteriorCounter() {
  const group = new THREE.Group();
  group.name = 'RamenInteriorCounter';

  const cx = -1.4;

  // --- 1. Quầy bar gỗ PBR phủ vecni bóng + mép bo tròn + ốp chân quầy + thanh gác chân inox ---
  const counterWoodPBR = loadPBRTextureSet('./assets/textures/wood', 2, 1);
  const counterTopMat = new THREE.MeshStandardMaterial({
    ...counterWoodPBR,
    color: new THREE.Color(0xe0b288),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.55,
    metalness: 0.04
  });
  const counterBodyMat = new THREE.MeshStandardMaterial({
    color: 0x331f13,
    roughness: 0.82
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    metalness: 0.86,
    roughness: 0.24
  });

  const counterSlab = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.12, 0.82), counterTopMat);
  counterSlab.position.set(cx, 1.26, -0.94);
  counterSlab.castShadow = true;
  counterSlab.receiveShadow = true;
  group.add(counterSlab);

  // Bo tròn mép trước mặt quầy
  const counterLip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.85, 12), counterTopMat);
  counterLip.rotation.z = Math.PI / 2;
  counterLip.position.set(cx, 1.26, -0.53);
  group.add(counterLip);

  // Tấm ốp thân quầy bên dưới
  const counterApron = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.94, 0.54), counterBodyMat);
  counterApron.position.set(cx, 0.75, -1.16);
  counterApron.castShadow = true;
  counterApron.receiveShadow = true;
  group.add(counterApron);

  // Thanh gác chân inox chạy dọc chân quầy
  const footRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.5, 10), steelMat);
  footRail.rotation.z = Math.PI / 2;
  footRail.position.set(cx, 0.45, -0.74);
  group.add(footRail);

  // --- 2. Bàn bếp chuẩn bị & Nồi nước dùng inox bên trong hốc bếp ---
  const prepTable = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.9, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x6f7782, metalness: 0.55, roughness: 0.42 })
  );
  prepTable.position.set(cx, 0.77, -3.55);
  prepTable.castShadow = true;
  prepTable.receiveShadow = true;
  group.add(prepTable);

  const stockpotPos = new THREE.Vector3(cx - 0.55, 1.22, -3.45);
  group.add(createStockpot(stockpotPos.x, stockpotPos.y, stockpotPos.z));

  // --- 3. Tọa độ steamAnchors (khớp với 3 tô ramen.glb nạp ở shopModels.js + 1 nồi súp) ---
  const steamAnchors = [
    new THREE.Vector3(-2.55, 1.48, -0.86),
    new THREE.Vector3(-1.25, 1.48, -0.84),
    new THREE.Vector3(0.08, 1.48, -0.86),
    new THREE.Vector3(stockpotPos.x, stockpotPos.y + 0.46, stockpotPos.z)
  ];

  // Đặt 2 bộ lọ gia vị & ống đũa xen giữa 3 khay Ramen
  group.add(createCondimentSet(-1.9, 1.32, -1.06));
  group.add(createCondimentSet(-0.58, 1.32, -1.06));

  // --- 4. Rèm Noren 5 tấm có Vertex Shader bay gió ---
  const noren = createAnimatedNorenCurtains(cx);
  group.add(noren.group);

  // --- 5. 4 Đèn lồng giấy Chochin (2 đèn lớn hai bên + 2 đèn vừa dưới mái hiên) ---
  const lanterns = [
    createChochinLantern(-3.95, 2.55, -0.05, 'ラーメン', 1.1),
    createChochinLantern(1.15, 2.55, -0.05, '営業中', 1.1),
    createChochinLantern(-2.6, 2.74, -0.1, 'とんこつ', 0.78),
    createChochinLantern(-0.2, 2.74, -0.1, '餃子酒', 0.78)
  ];
  lanterns.forEach((l) => group.add(l));

  // --- 6. 4 Ghế đẩu gỗ LatheGeometry áp PBR gỗ, xoay lệch góc tự nhiên ---
  [
    [-2.75, -0.14, 0.18],
    [-1.75, -0.12, -0.25],
    [-0.78, -0.16, 0.4],
    [0.22, -0.12, -0.15]
  ].forEach(([sx, sz, rotY]) => group.add(createStool(sx, sz, rotY, counterWoodPBR)));

  return {
    group,
    steamAnchors,
    lanterns,
    norenUniforms: noren.norenUniforms
  };
}
