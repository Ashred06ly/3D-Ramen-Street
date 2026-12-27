import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { createCanvasTexture, loadPBRTextureSet } from '../core/utils.js';

// ============================================================================
// CỜ BẬT TEXTURE PBR THẬT (sau khi tải ảnh từ Poly Haven / ambientCG vào assets/textures/)
// ============================================================================
const USE_WOOD_PBR_TEXTURE = true;
const USE_ROOF_PBR_TEXTURE = false;

// ============================================================================
// 1. PROCEDURAL TEXTURES (CanvasTexture + BumpMap tạo nổi khối ngay cả khi chưa tải ảnh)
// ============================================================================
function createWoodSlatTexture() {
  return createCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#362317';
      ctx.fillRect(0, 0, 512, 512);
      const slatW = 32;
      for (let x = 0; x < 512; x += slatW) {
        const shade = (x / slatW) % 3;
        ctx.fillStyle = shade === 0 ? '#472f20' : shade === 1 ? '#3b2619' : '#311f14';
        ctx.fillRect(x, 0, slatW - 4, 512);

        // Vẽ vân thớ gỗ tinh tế dọc từng thanh nan
        ctx.fillStyle = 'rgba(20, 11, 6, 0.25)';
        for (let g = 0; g < 10; g++) {
          const gx = x + 2 + ((g * 7 + x) % (slatW - 8));
          ctx.fillRect(gx, 0, 1.5, 512);
        }

        // Rãnh khe tối giữa các nan gỗ
        ctx.fillStyle = '#140c07';
        ctx.fillRect(x + slatW - 4, 0, 4, 512);
      }
      // Điểm nhẹ vệt ẩm chân tường
      const grime = ctx.createLinearGradient(0, 360, 0, 512);
      grime.addColorStop(0, 'rgba(10, 8, 6, 0)');
      grime.addColorStop(1, 'rgba(10, 8, 6, 0.45)');
      ctx.fillStyle = grime;
      ctx.fillRect(0, 360, 512, 152);
    },
    3,
    2
  );
}

function createWoodBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 512, 512);
  const slatW = 32;
  for (let x = 0; x < 512; x += slatW) {
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(x + 2, 0, slatW - 8, 512);
    ctx.fillStyle = '#181818';
    ctx.fillRect(x + slatW - 4, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createPlasterTexture() {
  return createCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#73685c';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const delta = Math.floor((Math.random() - 0.5) * 26);
        ctx.fillStyle = `rgb(${115 + delta}, ${104 + delta}, ${92 + delta})`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    2,
    2
  );
}

function createShojiTexture(warmBright = true) {
  return createCanvasTexture(512, 512, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (warmBright) {
      grad.addColorStop(0, '#ffd88a');
      grad.addColorStop(0.55, '#ffb14a');
      grad.addColorStop(1, '#e87e28');
    } else {
      grad.addColorStop(0, '#c89652');
      grad.addColorStop(1, '#7a4f26');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Bóng mờ đèn trần bên trong giấy Shoji tạo chiều sâu
    const glow = ctx.createRadialGradient(256, 165, 10, 256, 165, 190);
    glow.addColorStop(0, 'rgba(255, 248, 210, 0.55)');
    glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    // Phần ốp gỗ đặc phía chân cửa Shoji (Koshita)
    ctx.fillStyle = '#2c190e';
    ctx.fillRect(0, 410, 512, 102);

    // Lưới nan gỗ Kumiko
    ctx.strokeStyle = '#241309';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 498);

    ctx.lineWidth = 7;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 410);
      ctx.stroke();
    }
    for (let y = 68; y < 410; y += 68) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  });
}

function createMainSignTexture() {
  return createCanvasTexture(1024, 340, (ctx) => {
    // Nền hộp đèn đêm đậm sắc
    const bg = ctx.createLinearGradient(0, 0, 0, 340);
    bg.addColorStop(0, '#1a0a16');
    bg.addColorStop(1, '#0d060e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 340);

    // Khung viền trong
    ctx.strokeStyle = '#ff3b6b';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, 988, 304);

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 952, 268);

    // Biểu tượng bát mì bên trái
    ctx.strokeStyle = '#ff3b6b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(145, 182, 56, 0, Math.PI, false);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ff3b6b';
    ctx.fillRect(112, 238, 66, 12);
    // 3 đường khói uốn lượn
    ctx.strokeStyle = '#ffe082';
    ctx.lineWidth = 6;
    [-22, 0, 22].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(145 + ox, 158);
      ctx.quadraticCurveTo(135 + ox, 130, 152 + ox, 102);
      ctx.stroke();
    });

    // Chữ Nhật + Tiếng Anh rõ nét
    ctx.fillStyle = '#ffe8a3';
    ctx.font = 'bold 104px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('一蘭風 ラーメン', 575, 134);

    ctx.fillStyle = '#ff5c8a';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('MIDNIGHT RAMEN  ·  OPEN 24H', 575, 244);
  });
}

function createKanbanVerticalTexture() {
  return createCanvasTexture(256, 640, (ctx) => {
    ctx.fillStyle = '#120b1e';
    ctx.fillRect(0, 0, 256, 640);
    ctx.strokeStyle = '#38d9ff';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 232, 616);

    ctx.fillStyle = '#ffdf7e';
    ctx.font = 'bold 84px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = ['ら', 'ー', 'め', 'ん', '屋'];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 128, 92 + idx * 106);
    });

    ctx.fillStyle = '#38d9ff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('GYOZA · SAKE', 128, 594);
  });
}

function createMenuBoardTexture() {
  return createCanvasTexture(512, 640, (ctx) => {
    // Bảng đen khung gỗ
    ctx.fillStyle = '#1b1d21';
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, 484, 612);

    ctx.strokeStyle = '#e8c27a';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, 428, 556);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MENU · 本日', 256, 112);

    ctx.strokeStyle = '#ff5c8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(85, 140);
    ctx.lineTo(427, 140);
    ctx.stroke();

    const items = [
      ['TONKOTSU RAMEN', '¥850'],
      ['SHOYU CHASHU', '¥820'],
      ['SPICY MISO', '¥880'],
      ['YAKI GYOZA (6p)', '¥420'],
      ['DRAFT BEER', '¥500']
    ];
    ctx.font = 'bold 30px sans-serif';
    items.forEach(([name, price], i) => {
      const y = 215 + i * 70;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f5efe6';
      ctx.fillText(name, 68, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffb74d';
      ctx.fillText(price, 444, y);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#88d4ab';
    ctx.font = 'italic 26px sans-serif';
    ctx.fillText('いらっしゃいませ · Welcome!', 256, 565);
  });
}

function createInteriorTileTexture() {
  return createCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#4f463e';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#2d2621';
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
    3,
    2
  );
}

// ============================================================================
// 2. HÀM TẠO MÁI NGÓI KAWARA BẰNG InstancedMesh + mergeGeometries (1 DRAW CALL)
// ============================================================================
function createKawaraRoofTileGeometry(length) {
  // 1. Thân viên ngói trụ dài
  const barrel = new THREE.CylinderGeometry(0.088, 0.088, length, 10, 1, false);
  barrel.rotateX(Math.PI / 2);

  // 2. Đầu ngói tròn trang trí (Nokimarugawara) đóng nắp mặt trước
  const cap = new THREE.CylinderGeometry(0.105, 0.105, 0.055, 10);
  cap.rotateX(Math.PI / 2);
  cap.translate(0, 0, length / 2 + 0.01);

  return BufferGeometryUtils.mergeGeometries([barrel, cap], false);
}

function addTiledRoof({ group, centerX, y, z, width, depth, tiltX, rotY = 0, addRidge = true, tileMat, woodMat }) {
  const roofGroup = new THREE.Group();
  roofGroup.position.set(centerX, y, z);
  roofGroup.rotation.y = rotY;

  // Tấm nền gỗ dưới mái
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, depth), woodMat);
  deck.rotation.x = tiltX;
  deck.castShadow = true;
  deck.receiveShadow = true;
  roofGroup.add(deck);

  // Thanh xà ngang đỡ đầu mái (Fascia) ở mép thấp phía trước (+Z cục bộ)
  const frontZ = (depth / 2) * Math.cos(tiltX);
  const frontY = -(depth / 2) * Math.sin(tiltX) - 0.06;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.12, 0.12), woodMat);
  fascia.position.set(0, frontY, frontZ);
  fascia.castShadow = true;
  roofGroup.add(fascia);

  // Gờ nóc mái (Mune) chạy dọc đỉnh mái (-Z cục bộ)
  if (addRidge) {
    const backZ = -(depth / 2) * Math.cos(tiltX) + 0.04;
    const backY = (depth / 2) * Math.sin(tiltX) + 0.14;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.22, 0.24), tileMat);
    ridge.position.set(0, backY, backZ);
    ridge.castShadow = true;
    roofGroup.add(ridge);
  }

  // Nhân bản toàn bộ hàng ngói Kawara bằng GPU Instancing (InstancedMesh)
  const spacing = 0.29;
  const count = Math.floor((width - 0.24) / spacing) + 1;
  const startX = -((count - 1) * spacing) / 2;

  const tileGeo = createKawaraRoofTileGeometry(depth + 0.06);
  const instTiles = new THREE.InstancedMesh(tileGeo, tileMat, count);
  instTiles.castShadow = true;
  instTiles.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    dummy.position.set(startX + i * spacing, 0.11, 0);
    dummy.rotation.set(tiltX, 0, 0);
    dummy.updateMatrix();
    instTiles.setMatrixAt(i, dummy.matrix);
  }
  instTiles.instanceMatrix.needsUpdate = true;
  roofGroup.add(instTiles);

  // Hàng rui mè gỗ (Taruki) đỡ dưới mái hiên (merge thành 1 mesh duy nhất)
  const rafterGeos = [];
  const rafterCount = Math.floor(width / 0.55);
  const rStart = -((rafterCount - 1) * 0.55) / 2;
  for (let i = 0; i < rafterCount; i++) {
    const r = new THREE.BoxGeometry(0.06, 0.08, depth + 0.04);
    r.rotateX(tiltX);
    r.translate(rStart + i * 0.55, -0.1, 0);
    rafterGeos.push(r);
  }
  const mergedRafters = BufferGeometryUtils.mergeGeometries(rafterGeos, false);
  const raftersMesh = new THREE.Mesh(mergedRafters, woodMat);
  raftersMesh.castShadow = true;
  roofGroup.add(raftersMesh);

  group.add(roofGroup);
}

// ============================================================================
// 3. VIỀN ỐNG NEON 3D UỐN CONG BẰNG TubeGeometry + CurvePath
// ============================================================================
function createNeonBorderTube(width, height, radius, colorHex) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.4, hh * 0.4);

  const pts = [
    new THREE.Vector3(-hw + r, -hh, 0),
    new THREE.Vector3(hw - r, -hh, 0),
    new THREE.Vector3(hw, -hh + r, 0),
    new THREE.Vector3(hw, hh - r, 0),
    new THREE.Vector3(hw - r, hh, 0),
    new THREE.Vector3(-hw + r, hh, 0),
    new THREE.Vector3(-hw, hh - r, 0),
    new THREE.Vector3(-hw, -hh + r, 0)
  ];
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2);
  const geo = new THREE.TubeGeometry(curve, 64, 0.028, 8, true);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 2.6,
    roughness: 0.2
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

// ============================================================================
// 4. BẢNG MENU CHỮ A (A-FRAME STAND) TRÊN VỈA HÈ
// ============================================================================
function createMenuAFrame(x, y, z) {
  const group = new THREE.Group();
  group.name = 'MenuAFrame';

  const frameWood = new THREE.MeshStandardMaterial({ color: 0x5c381f, roughness: 0.78 });
  const menuTex = createMenuBoardTexture();
  const faceMat = new THREE.MeshLambertMaterial({ map: menuTex });

  // Hai mặt bảng nghiêng chụm đỉnh chữ A
  const boardGeo = new THREE.BoxGeometry(0.68, 0.92, 0.035);
  const matsFront = [frameWood, frameWood, frameWood, frameWood, faceMat, frameWood];
  const matsBack = [frameWood, frameWood, frameWood, frameWood, frameWood, faceMat];

  const frontBoard = new THREE.Mesh(boardGeo, matsFront);
  frontBoard.position.set(0, 0.46, 0.14);
  frontBoard.rotation.x = -0.22;
  frontBoard.castShadow = true;
  frontBoard.receiveShadow = true;

  const backBoard = new THREE.Mesh(boardGeo, matsBack);
  backBoard.position.set(0, 0.46, -0.14);
  backBoard.rotation.x = 0.22;
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;

  // Thanh giằng ngang giữa hai chân
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.34), frameWood);
  brace.position.set(0, 0.26, 0);

  group.add(frontBoard, backBoard, brace);
  group.position.set(x, y, z);
  group.rotation.y = 0.38;
  return group;
}

// ============================================================================
// 5. LẮP RÁP TOÀN BỘ KIẾN TRÚC QUÁN RAMEN 2 TẦNG (CỤM 1 - NGƯỜI 1)
// ============================================================================
export function createRamenBuilding() {
  const group = new THREE.Group();
  group.name = 'RamenBuilding';

  // --- Vật liệu dùng chung ---
  const wallMat = USE_WOOD_PBR_TEXTURE
    ? new THREE.MeshStandardMaterial({
        ...loadPBRTextureSet('./assets/textures/wood', 3, 2),
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughness: 1.0,
        metalness: 0.04
      })
    : new THREE.MeshStandardMaterial({
        map: createWoodSlatTexture(),
        bumpMap: createWoodBumpTexture(),
        bumpScale: 0.04,
        roughness: 0.84,
        metalness: 0.05
      });

  const plasterMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    roughness: 0.92,
    metalness: 0.02
  });

  const darkWood = new THREE.MeshStandardMaterial({
    color: 0x24160e,
    roughness: 0.78,
    metalness: 0.06
  });

  const trimWood = new THREE.MeshStandardMaterial({
    color: 0x422818,
    roughness: 0.72,
    metalness: 0.04
  });

  const roofPBR = USE_ROOF_PBR_TEXTURE
    ? loadPBRTextureSet('./assets/textures/roof_tile', 2, 2)
    : null;
  const tileMat = new THREE.MeshPhongMaterial({
    color: 0x202736,
    map: roofPBR ? roofPBR.map : null,
    normalMap: roofPBR ? roofPBR.normalMap : null,
    specular: new THREE.Color(0x88a4cc),
    shininess: 68
  });

  const cx = -1.4; // Tâm trục X của quán (vùng x ∈ [-4.3, +1.5])

  // --------------------------------------------------------------------------
  // A. TẦNG 1: KHỐI NHÀ CÓ HỐC BẾP MỞ SÂU VÀO BÊN TRONG (y: 0.28 -> 3.45)
  // --------------------------------------------------------------------------
  // Tường hậu (z = -5.4)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 0.22), wallMat);
  backWall.position.set(cx, 1.88, -5.39);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Tường hông trái (x = -4.2) & Tường hông phải (x = +1.4, nơi Cụm 2 gắn cục nóng AC!)
  const sideWallGeo = new THREE.BoxGeometry(0.22, 3.2, 4.2);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(cx - 2.79, 1.88, -3.4);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(cx + 2.79, 1.88, -3.4);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  // Sàn gạch bếp & Trần tầng 1
  const kitchenFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.08, 4.0),
    new THREE.MeshStandardMaterial({ map: createInteriorTileTexture(), roughness: 0.7 })
  );
  kitchenFloor.position.set(cx, 0.32, -3.4);
  kitchenFloor.receiveShadow = true;
  group.add(kitchenFloor);

  const firstFloorCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 4.2), darkWood);
  firstFloorCeiling.position.set(cx, 3.45, -3.4);
  firstFloorCeiling.castShadow = true;
  firstFloorCeiling.receiveShadow = true;
  group.add(firstFloorCeiling);

  // Tường mặt tiền tầng 1: 2 trụ biên + dầm ngang phía trên cửa mở (chừa khoang giữa hở nhìn vào bếp)
  const frontLeftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.15, 0.22), wallMat);
  frontLeftPanel.position.set(cx - 2.52, 1.86, -1.38);
  frontLeftPanel.castShadow = true;
  frontLeftPanel.receiveShadow = true;

  const frontRightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.15, 0.22), wallMat);
  frontRightPanel.position.set(cx + 2.52, 1.86, -1.38);
  frontRightPanel.castShadow = true;
  frontRightPanel.receiveShadow = true;

  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.72, 0.24), wallMat);
  frontHeader.position.set(cx, 3.08, -1.38);
  frontHeader.castShadow = true;
  group.add(frontLeftPanel, frontRightPanel, frontHeader);

  // Kệ gỗ treo tường trong hốc bếp (tạo chiều sâu thị giác khi nhìn qua khe cửa)
  const kitchenShelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.42), trimWood);
  kitchenShelf.position.set(cx, 2.25, -5.05);
  group.add(kitchenShelf);

  // Vài hũ gia vị & chồng bát trưng bày trên kệ hậu
  const jarMat = new THREE.MeshPhongMaterial({ color: 0xd9c7a7, specular: 0x888888, shininess: 60 });
  const jarGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.22, 10);
  for (let i = 0; i < 6; i++) {
    const jar = new THREE.Mesh(jarGeo, jarMat);
    jar.position.set(cx - 1.4 + i * 0.55, 2.4, -5.02);
    group.add(jar);
  }

  // Hai cánh cửa trượt giấy Shoji mở hé hai bên mặt tiền tầng 1
  const shojiTexFloor1 = createShojiTexture(true);
  const shojiMat = new THREE.MeshStandardMaterial({
    map: shojiTexFloor1,
    emissiveMap: shojiTexFloor1,
    emissive: new THREE.Color(0xffb24c),
    emissiveIntensity: 1.45,
    roughness: 0.88
  });
  const slidingDoorGeo = new THREE.BoxGeometry(1.18, 2.25, 0.08);
  const leftShoji = new THREE.Mesh(slidingDoorGeo, shojiMat);
  leftShoji.position.set(cx - 1.62, 1.62, -1.42);
  const rightShoji = new THREE.Mesh(slidingDoorGeo, shojiMat);
  rightShoji.position.set(cx + 1.62, 1.62, -1.42);
  group.add(leftShoji, rightShoji);

  // Thanh ray trượt cửa Shoji trên/dưới
  const track = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.16), darkWood);
  track.position.set(cx, 2.74, -1.42);
  group.add(track);

  // Hệ cột trụ khung gỗ mặt tiền (Hashira) ghép bằng mergeGeometries
  const beamGeos = [];
  [-2.85, -2.18, 2.18, 2.85].forEach((ox) => {
    const p = new THREE.BoxGeometry(0.16, 3.25, 0.18);
    p.translate(cx + ox, 1.9, -1.28);
    beamGeos.push(p);
  });
  const topBeam = new THREE.BoxGeometry(5.9, 0.16, 0.22);
  topBeam.translate(cx, 3.45, -1.28);
  beamGeos.push(topBeam);
  const timberFrame = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(beamGeos, false), darkWood);
  timberFrame.castShadow = true;
  group.add(timberFrame);

  // --------------------------------------------------------------------------
  // B. TẦNG 2 KIẾN TRÚC MACHIYA + BAN CÔNG NAN GỖ + CỬA SHOJI TẦNG TRÊN
  // --------------------------------------------------------------------------
  const floor2Body = new THREE.Mesh(new THREE.BoxGeometry(5.55, 2.45, 3.7), plasterMat);
  floor2Body.position.set(cx, 4.72, -3.55);
  floor2Body.castShadow = true;
  floor2Body.receiveShadow = true;
  group.add(floor2Body);

  // Khung gỗ ốp góc & dầm ngang tầng 2
  const f2Beams = [];
  [-2.74, -0.95, 0.95, 2.74].forEach((ox) => {
    const col = new THREE.BoxGeometry(0.14, 2.48, 0.14);
    col.translate(cx + ox, 4.72, -1.7);
    f2Beams.push(col);
  });
  const f2Lint = new THREE.BoxGeometry(5.65, 0.14, 0.16);
  f2Lint.translate(cx, 5.88, -1.7);
  f2Beams.push(f2Lint);
  const f2Timber = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(f2Beams, false), darkWood);
  f2Timber.castShadow = true;
  group.add(f2Timber);

  // 2 cửa sổ Shoji ấm dịu trên tầng 2 (nằm thoáng phía trên biển Neon chính)
  const shojiTexFloor2 = createShojiTexture(false);
  const shojiFloor2Mat = new THREE.MeshStandardMaterial({
    map: shojiTexFloor2,
    emissiveMap: shojiTexFloor2,
    emissive: new THREE.Color(0xff9a3c),
    emissiveIntensity: 0.78,
    roughness: 0.9
  });
  const f2WinGeo = new THREE.BoxGeometry(1.52, 1.08, 0.08);
  const f2WinL = new THREE.Mesh(f2WinGeo, shojiFloor2Mat);
  f2WinL.position.set(cx - 1.82, 5.2, -1.68);
  const f2WinR = new THREE.Mesh(f2WinGeo, shojiFloor2Mat);
  f2WinR.position.set(cx + 1.82, 5.2, -1.68);
  group.add(f2WinL, f2WinR);

  // 2 mảng tam giác đầu hồi (ExtrudeGeometry) đóng kín 2 bên dưới mái dốc tầng 2
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.85, 0);
  gableShape.lineTo(1.85, 0);
  gableShape.lineTo(0, 0.92);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 5.5, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeo, plasterMat);
  gableMesh.position.set(cx - 2.75, 5.93, -3.55);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  group.add(gableMesh);

  // Ban công gỗ & hàng lan can Koushi tầng 2 (mergeGeometries)
  const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.14, 0.72), darkWood);
  balconyDeck.position.set(cx, 3.58, -1.42);
  balconyDeck.castShadow = true;
  group.add(balconyDeck);

  const railGeos = [];
  const topRail = new THREE.BoxGeometry(5.7, 0.08, 0.09);
  topRail.translate(cx, 4.38, -1.12);
  railGeos.push(topRail);
  const botRail = new THREE.BoxGeometry(5.7, 0.07, 0.08);
  botRail.translate(cx, 3.68, -1.12);
  railGeos.push(botRail);
  for (let x = -2.75; x <= 2.75; x += 0.22) {
    const slat = new THREE.BoxGeometry(0.05, 0.68, 0.04);
    slat.translate(cx + x, 4.03, -1.12);
    railGeos.push(slat);
  }
  const balconyRail = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(railGeos, false), trimWood);
  balconyRail.castShadow = true;
  group.add(balconyRail);

  // --------------------------------------------------------------------------
  // C. HỆ MÁI NGÓI KAWARA 2 TẦNG (InstancedMesh + Blinn-Phong Specular)
  // --------------------------------------------------------------------------
  // Mái hiên tầng 1 (nhô ra che quầy & ghế đẩu)
  addTiledRoof({
    group,
    centerX: cx,
    y: 3.32,
    z: -0.78,
    width: 6.5,
    depth: 1.95,
    tiltX: 0.28,
    tileMat,
    woodMat: darkWood
  });

  // Mái chính tầng 2 (dốc 2 chiều đối xứng gặp nhau khít tại đỉnh z = -3.55)
  addTiledRoof({
    group,
    centerX: cx,
    y: 6.45,
    z: -2.35,
    width: 6.55,
    depth: 2.55,
    tiltX: 0.34,
    rotY: 0,
    addRidge: true,
    tileMat,
    woodMat: darkWood
  });
  addTiledRoof({
    group,
    centerX: cx,
    y: 6.45,
    z: -4.75,
    width: 6.55,
    depth: 2.55,
    tiltX: 0.34,
    rotY: Math.PI,
    addRidge: false,
    tileMat,
    woodMat: darkWood
  });

  // --------------------------------------------------------------------------
  // D. BIỂN HIỆU NEON CHÍNH + VIỀN ỐNG NEON 3D + BIỂN DỌC KANBAN + MENU A-FRAME
  // --------------------------------------------------------------------------
  const signTex = createMainSignTexture();
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.35,
    roughness: 0.35
  });
  const signGroup = new THREE.Group();
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.98, 0.2), signMat);
  signBox.castShadow = true;
  signGroup.add(signBox);

  // Khung viền kim loại + Ống Neon 3D TubeGeometry bao quanh biển hiệu
  const neonBorder = createNeonBorderTube(3.52, 1.05, 0.14, 0xff2a6d);
  neonBorder.mesh.position.z = 0.11;
  signGroup.add(neonBorder.mesh);

  signGroup.position.set(cx, 4.08, -0.96);
  group.add(signGroup);

  // Biển hộp dọc (Kanban) treo bên hông trái tầng 2
  const kanbanTex = createKanbanVerticalTexture();
  const kanbanMat = new THREE.MeshStandardMaterial({
    map: kanbanTex,
    emissiveMap: kanbanTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.5,
    roughness: 0.3
  });
  const kanbanGroup = new THREE.Group();
  const kanbanBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 0.65), kanbanMat);
  kanbanBox.castShadow = true;
  kanbanGroup.add(kanbanBox);

  // 2 giá sắt đỡ biển dọc gắn vào tường trái
  const bracketGeo = new THREE.BoxGeometry(0.38, 0.06, 0.06);
  const brTop = new THREE.Mesh(bracketGeo, darkWood);
  brTop.position.set(0.24, 0.58, 0);
  const brBot = new THREE.Mesh(bracketGeo, darkWood);
  brBot.position.set(0.24, -0.58, 0);
  kanbanGroup.add(brTop, brBot);

  kanbanGroup.position.set(cx - 3.22, 4.55, -1.55);
  group.add(kanbanGroup);

  // Bảng Menu chữ A đặt trên vỉa hè phía trước góc trái quán
  group.add(createMenuAFrame(-3.95, 0.28, 0.08));

  // --------------------------------------------------------------------------
  // E. HỆ THỐNG ĐÈN QUÁN (Đèn ấm quầy ngoài + Đèn bếp trong tạo chiều sâu)
  // --------------------------------------------------------------------------
  const warmLight = new THREE.PointLight(0xff9436, 14, 11, 1.6);
  warmLight.position.set(cx, 2.45, 0.15);
  warmLight.castShadow = true;
  warmLight.shadow.bias = -0.001;
  group.add(warmLight);

  const kitchenLight = new THREE.PointLight(0xffb454, 10, 7.5, 1.8);
  kitchenLight.position.set(cx, 2.65, -3.1);
  group.add(kitchenLight);

  return {
    group,
    signMat,
    neonTubeMat: neonBorder.mat,
    kanbanMat,
    shojiMat,
    shojiFloor2Mat,
    tileMat,
    warmLight,
    kitchenLight
  };
}
