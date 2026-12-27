import * as THREE from 'three';
import { createCanvasTexture } from '../core/utils.js';

// ============================================================================
// 1. MÁY BÁN NƯỚC TỰ ĐỘNG (JIDOUHANBAIKI) & THÙNG RÁC PHÂN LOẠI
// ============================================================================
function createVendingMachine(x, z) {
  const group = new THREE.Group();
  group.name = 'VendingMachine';

  const bodyMat = new THREE.MeshPhongMaterial({
    color: 0xd9383a,
    specular: 0x888888,
    shininess: 85
  });

  // Vỏ máy chính (ghép tạo hốc trưng bày lõm bên trong)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.45, 0.72), bodyMat);
  backWall.position.set(0, 1.505, -0.14);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Phần dưới (chứa khay lấy nước)
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.02, 0.28), bodyMat);
  lowerBody.position.set(0, 0.79, 0.36);
  lowerBody.castShadow = true;
  group.add(lowerBody);

  // Viền trên & 2 viền bên hốc trưng bày
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.28), bodyMat);
  topFrame.position.set(0, 2.62, 0.36);
  group.add(topFrame);

  [-0.71, 0.71].forEach((sx) => {
    const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.25, 0.28), bodyMat);
    sideFrame.position.set(sx, 1.9, 0.36);
    group.add(sideFrame);
  });

  // Tấm lưng phát sáng bên trong hốc tủ
  const displayMat = new THREE.MeshStandardMaterial({
    color: 0xe6f9ff,
    emissive: new THREE.Color(0x6bd0ff),
    emissiveIntensity: 1.8,
    roughness: 0.3
  });
  const displayBack = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.18), displayMat);
  displayBack.position.set(0, 1.9, 0.23);
  group.add(displayBack);

  // 3 kệ ngang trưng bày
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.3 });
  [1.46, 1.82, 2.18].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.03, 0.22), shelfMat);
    shelf.position.set(0, sy, 0.34);
    group.add(shelf);
  });

  // 30 lon nước & chai PET dùng InstancedMesh (tối ưu còn 2 draw call)
  const palette = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xf15bb5, 0x00bbf9, 0xfee440];
  const itemMat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    specular: 0xffffff,
    shininess: 120
  });

  // Hàng 1 & 2: 18 lon nước (CylinderGeometry)
  const canGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10);
  const canInstanced = new THREE.InstancedMesh(canGeo, itemMat, 18);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let idx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 9; col++) {
      dummy.position.set(-0.52 + col * 0.13, 1.56 + row * 0.36, 0.34);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      canInstanced.setMatrixAt(idx, dummy.matrix);
      color.setHex(palette[(row * 3 + col) % palette.length]);
      canInstanced.setColorAt(idx, color);
      idx++;
    }
  }
  canInstanced.instanceMatrix.needsUpdate = true;
  if (canInstanced.instanceColor) canInstanced.instanceColor.needsUpdate = true;
  group.add(canInstanced);

  // Hàng 3: 12 chai PET (LatheGeometry)
  const bottlePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.042, 0.13),
    new THREE.Vector2(0.018, 0.19),
    new THREE.Vector2(0.018, 0.22),
    new THREE.Vector2(0.0, 0.22)
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePoints, 10);
  const bottleInstanced = new THREE.InstancedMesh(bottleGeo, itemMat, 12);
  for (let col = 0; col < 12; col++) {
    dummy.position.set(-0.55 + col * 0.1, 2.2, 0.34);
    dummy.updateMatrix();
    bottleInstanced.setMatrixAt(col, dummy.matrix);
    color.setHex(palette[(col + 2) % palette.length]);
    bottleInstanced.setColorAt(col, color);
  }
  bottleInstanced.instanceMatrix.needsUpdate = true;
  if (bottleInstanced.instanceColor) bottleInstanced.instanceColor.needsUpdate = true;
  group.add(bottleInstanced);

  // Tấm kính mặt trước PBR Glass Transmission (khúc xạ trong suốt)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.88,
    ior: 1.5,
    roughness: 0.08,
    thickness: 0.05,
    transparent: true
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), glassMat);
  glass.position.set(0, 1.9, 0.49);
  group.add(glass);

  // Khay lấy nước, khe nhét xu & màn hình LED nhấp nháy
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.34, 0.08),
    new THREE.MeshLambertMaterial({ color: 0x11141a })
  );
  slot.position.set(-0.12, 0.72, 0.49);
  group.add(slot);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa });
  const ledScreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.03), ledMat);
  ledScreen.position.set(0.48, 1.12, 0.5);
  group.add(ledScreen);

  // Thùng rác phân loại PET/CAN bên cạnh (nắp vòm + 2 lỗ tròn)
  const binGroup = new THREE.Group();
  const binMat = new THREE.MeshPhongMaterial({ color: 0x3b4859, specular: 0x555555, shininess: 45 });
  const binBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.48), binMat);
  binBody.position.y = 0.66;
  binBody.castShadow = true;
  binBody.receiveShadow = true;
  binGroup.add(binBody);

  const binRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.62, 14, 1, false, 0, Math.PI),
    binMat
  );
  binRoof.rotation.z = Math.PI / 2;
  binRoof.position.y = 1.04;
  binGroup.add(binRoof);

  const holeMat = new THREE.MeshBasicMaterial({ color: 0x090b10 });
  [-0.14, 0.14].forEach((hx) => {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), holeMat);
    hole.position.set(hx, 0.92, 0.245);
    binGroup.add(hole);
  });

  binGroup.position.set(1.18, 0, 0.05);
  group.add(binGroup);

  const vmLight = new THREE.PointLight(0x6bd0ff, 8, 8, 1.7);
  vmLight.position.set(0, 1.9, 1.15);
  group.add(vmLight);

  group.position.set(x, 0, z);
  return { group, vmLight, displayMat, ledMat };
}

// ============================================================================
// 2. CỤC NÓNG ĐIỀU HÒA (2 BỘ) & ỐNG ĐỒNG BẢO ÔN (CatmullRomCurve3)
// ============================================================================
function createACTexture() {
  return createCanvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#bcc2cc';
    ctx.fillRect(0, 0, w, h);
    // Vệt ố thời gian ở cạnh dưới
    const grad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    grad.addColorStop(0, 'rgba(70,65,55,0)');
    grad.addColorStop(1, 'rgba(70,65,55,0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
    // Khe tản nhiệt bên phải
    ctx.fillStyle = '#383e4a';
    for (let y = 26; y < h - 26; y += 12) {
      ctx.fillRect(w * 0.64, y, w * 0.28, 5);
    }
  });
}

function createACUnit(x, y, z, withPipe = false) {
  const group = new THREE.Group();
  group.name = 'ACUnit';

  const bodyGroup = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.66, 0.42),
    new THREE.MeshStandardMaterial({
      map: createACTexture(),
      roughness: 0.65,
      metalness: 0.35
    })
  );
  box.castShadow = true;
  box.receiveShadow = true;
  bodyGroup.add(box);

  // Giá sắt chữ L treo tường
  const bracketMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.7, roughness: 0.5 });
  [-0.32, 0.32].forEach((bx) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.44), bracketMat);
    b1.position.set(bx, -0.35, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.05), bracketMat);
    b2.position.set(bx, -0.5, -0.19);
    bodyGroup.add(b1, b2);
  });

  // Lồng tròn hốc quạt + lưới bảo vệ các vòng đồng tâm TorusGeometry
  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18),
    new THREE.MeshLambertMaterial({ color: 0x161920 })
  );
  hole.rotation.x = Math.PI / 2;
  hole.position.set(-0.14, 0, 0.205);
  bodyGroup.add(hole);

  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.5, roughness: 0.5 });
  [0.23, 0.16, 0.09].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 20), grilleMat);
    ring.position.set(-0.14, 0, 0.245);
    bodyGroup.add(ring);
  });

  // Cánh quạt 3 lá
  const fan = new THREE.Group();
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), bladeMat);
  hub.rotation.x = Math.PI / 2;
  fan.add(hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.38, 0.018), bladeMat);
    blade.rotation.z = (i * Math.PI) / 3;
    fan.add(blade);
  }
  fan.position.set(-0.14, 0, 0.225);
  bodyGroup.add(fan);

  group.add(bodyGroup);

  // Đường ống đồng bảo ôn (TubeGeometry theo CatmullRomCurve3)
  if (withPipe) {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, -0.15, -0.05),
      new THREE.Vector3(0.62, -0.15, -0.12),
      new THREE.Vector3(0.65, 0.75, -0.16),
      new THREE.Vector3(0.45, 1.55, -0.18)
    ]);
    const pipe = new THREE.Mesh(
      new THREE.TubeGeometry(pipeCurve, 24, 0.035, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xd8d3c5, roughness: 0.8, metalness: 0.05 })
    );
    pipe.castShadow = true;
    group.add(pipe);
  }

  group.position.set(x, y, z);
  return { group, bodyGroup, fan, baseY: y };
}

// ============================================================================
// 3. CỘT ĐIỆN NHẬT BẢN, BIẾN ÁP, CỘT ĐÈN TAY CONG & MẠNG DÂY ĐIỆN BEZIER
// ============================================================================
function createUtilityPole(x, z) {
  const group = new THREE.Group();
  group.name = 'UtilityPole';

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x8d939e,
    roughness: 0.9,
    metalness: 0.05
  });

  // Cột bê tông cao 7.5m
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.5, 12), concreteMat);
  pole.position.y = 3.75;
  pole.castShadow = true;
  pole.receiveShadow = true;
  group.add(pole);

  // Biển quảng cáo nhỏ dán quanh cột (đặc trưng phố Nhật)
  const signTex = createCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d9383a';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#1d3557';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('ラーメン', 12, 120);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('営業中', 28, 180);
  });
  const sign = new THREE.Mesh(
    new THREE.CylinderGeometry(0.148, 0.155, 0.85, 12, 1, true, -Math.PI / 3, (Math.PI * 2) / 3),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  sign.position.y = 2.1;
  group.add(sign);

  // 2 xà ngang thép + sứ cách điện (LatheGeometry)
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3a404d, metalness: 0.7, roughness: 0.45 });
  const insulatorPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.025, 0.04),
    new THREE.Vector2(0.045, 0.08),
    new THREE.Vector2(0.02, 0.12),
    new THREE.Vector2(0.0, 0.12)
  ];
  const insulatorGeo = new THREE.LatheGeometry(insulatorPoints, 10);
  const insulatorMat = new THREE.MeshPhongMaterial({ color: 0xeaf2f8, shininess: 110 });

  [6.9, 6.2].forEach((cy) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), steelMat);
    bar.position.y = cy;
    bar.castShadow = true;
    group.add(bar);

    [-0.6, -0.25, 0.25, 0.6].forEach((ix) => {
      const ins = new THREE.Mesh(insulatorGeo, insulatorMat);
      ins.position.set(ix, cy + 0.04, 0);
      group.add(ins);
    });
  });

  // 2 thùng biến áp trụ
  const transMat = new THREE.MeshStandardMaterial({ color: 0x67707e, metalness: 0.4, roughness: 0.6 });
  [-0.36, 0.36].forEach((tx) => {
    const trans = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 14), transMat);
    trans.position.set(tx, 5.45, 0.18);
    trans.castShadow = true;
    group.add(trans);
  });

  // Hộp đồng hồ điện
  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.18), transMat);
  meterBox.position.set(0, 1.55, 0.18);
  group.add(meterBox);

  group.position.set(x, 0.28, z);
  return group;
}

function createStreetLamp(x, z) {
  const group = new THREE.Group();
  group.name = 'StreetLamp';

  const poleMat = new THREE.MeshPhongMaterial({ color: 0x232733, specular: 0x99aacc, shininess: 95 });

  // Trụ đèn
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 5.2, 12), poleMat);
  pole.position.y = 2.6;
  pole.castShadow = true;
  group.add(pole);

  // Tay vươn cong bằng QuadraticBezierCurve3 + TubeGeometry
  const armCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.15, 0),
    new THREE.Vector3(0, 5.75, 0.35),
    new THREE.Vector3(0, 5.55, 1.05)
  );
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.04, 8, false), poleMat);
  arm.castShadow = true;
  group.add(arm);

  // Chao đèn ConeGeometry + bóng SphereGeometry
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 16, 1, true), poleMat);
  shade.position.set(0, 5.48, 1.05);
  group.add(shade);

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), bulbMat);
  bulb.position.set(0, 5.38, 1.05);
  group.add(bulb);

  const spot = new THREE.SpotLight(0xffd27d, 28, 18, Math.PI / 4, 0.6, 1.5);
  spot.position.set(0, 5.35, 1.05);
  spot.target.position.set(0, 0, 1.8);
  spot.castShadow = true;
  spot.shadow.bias = -0.0005;
  group.add(spot, spot.target);

  group.position.set(x, 0, z);
  const bulbWorldPos = new THREE.Vector3(x, 5.35, z + 1.05);

  return { group, spot, bulbMat, bulbWorldPos };
}

function createPowerLines() {
  const group = new THREE.Group();
  group.name = 'PowerLines';

  const wireMat = new THREE.MeshLambertMaterial({ color: 0x10131c });
  const wireMeshes = [];

  // 7 sợi dây điện võng (Catenary) nối giữa cột điện (-6.2, 0.1), mái quán & cột đèn (5.8, 0.2)
  const spans = [
    [new THREE.Vector3(-6.8, 7.15, 0.1), new THREE.Vector3(-0.5, 5.8, -0.8), new THREE.Vector3(5.8, 5.2, 0.2)],
    [new THREE.Vector3(-6.45, 7.15, 0.1), new THREE.Vector3(-1.2, 5.5, -1.6), new THREE.Vector3(1.6, 5.1, -1.8)],
    [new THREE.Vector3(-5.95, 7.15, 0.1), new THREE.Vector3(0.2, 6.1, 0.1), new THREE.Vector3(7.6, 6.8, 0.4)],
    [new THREE.Vector3(-5.6, 6.45, 0.1), new THREE.Vector3(-2.5, 4.9, -1.4), new THREE.Vector3(-1.2, 4.6, -1.9)],
    [new THREE.Vector3(-6.5, 6.45, 0.1), new THREE.Vector3(-4.2, 4.8, -0.8), new THREE.Vector3(-3.8, 4.5, -1.6)],
    [new THREE.Vector3(-6.8, 6.45, 0.1), new THREE.Vector3(-7.4, 5.8, 0.5), new THREE.Vector3(-8.0, 6.2, 1.2)],
    [new THREE.Vector3(1.6, 5.1, -1.8), new THREE.Vector3(3.8, 4.4, -0.7), new THREE.Vector3(5.8, 5.2, 0.2)]
  ];

  spans.forEach(([p0, p1, p2], i) => {
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.015, 6, false), wireMat);
    tube.userData.phase = i * 0.9;
    group.add(tube);
    wireMeshes.push(tube);
  });

  return { group, wireMeshes };
}

// ============================================================================
// 4. ĐỒ VẬT ĐÔ THỊ PHỤ: GƯƠNG CẦU LỒI, HÒM THƯ ĐỎ NHẬT, CỌC TIÊU, TRỤ CHẮN & BIỂN BÁO
// ============================================================================
function createSmallUrbanProps() {
  const group = new THREE.Group();
  group.name = 'SmallUrbanProps';

  // --- A. Gương cầu lồi góc ngã tư ---
  const mirrorGroup = new THREE.Group();
  const stripeTex = createCanvasTexture(64, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#f4c430' : '#1b1e26';
      ctx.fillRect(0, y, w, 32);
    }
  });
  const mPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.05, 2.75, 10),
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 })
  );
  mPole.position.y = 1.375;
  mPole.castShadow = true;
  mirrorGroup.add(mPole);

  const mirrorHead = new THREE.Group();
  mirrorHead.position.set(0, 2.55, 0.08);
  mirrorHead.rotation.set(0.25, -0.5, 0);

  // Chỏm cầu phản xạ gương (metalness: 1.0, roughness: 0.04)
  const mirrorGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.5),
    new THREE.MeshStandardMaterial({ color: 0xeef6ff, metalness: 1.0, roughness: 0.04 })
  );
  mirrorGlass.rotation.x = Math.PI / 2;
  mirrorGlass.position.z = -0.18;
  mirrorHead.add(mirrorGlass);

  // Viền cam TorusGeometry
  const mirrorRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.032, 10, 24),
    new THREE.MeshPhongMaterial({ color: 0xff6b00, shininess: 80 })
  );
  mirrorHead.add(mirrorRim);
  mirrorGroup.add(mirrorHead);
  mirrorGroup.position.set(-4.8, 0.28, 0.35);
  group.add(mirrorGroup);

  // --- B. Hòm thư đỏ Nhật Bản (Postbox) ---
  const postGroup = new THREE.Group();
  const postRed = new THREE.MeshPhongMaterial({ color: 0xc92a2a, specular: 0x666666, shininess: 75 });
  const postLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 12), postRed);
  postLeg.position.y = 0.36;
  postLeg.castShadow = true;
  postGroup.add(postLeg);

  const postSignTex = createCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('〒', w / 2, 86);
  });
  const postBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.38),
    [postRed, postRed, postRed, postRed, new THREE.MeshPhongMaterial({ map: postSignTex, shininess: 70 }), postRed]
  );
  postBox.position.y = 1.02;
  postBox.castShadow = true;
  postGroup.add(postBox);

  const mailSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x111111 })
  );
  mailSlot.position.set(0, 1.18, 0.19);
  postGroup.add(mailSlot);

  postGroup.position.set(6.7, 0.28, -1.6);
  postGroup.rotation.y = -0.35;
  group.add(postGroup);

  // --- C. Cọc tiêu giao thông (Traffic Cones) dùng InstancedMesh ---
  const conePositions = [
    [-5.3, 0.28, 0.45],
    [-4.3, 0.28, 0.45],
    [6.6, 0.28, 0.45]
  ];
  const coneGeo = new THREE.ConeGeometry(0.14, 0.48, 14);
  const coneMat = new THREE.MeshPhongMaterial({
    color: 0xff5a1f,
    emissive: 0x331100,
    shininess: 60
  });
  const coneMesh = new THREE.InstancedMesh(coneGeo, coneMat, conePositions.length);
  const baseGeo = new THREE.BoxGeometry(0.32, 0.04, 0.32);
  const baseMesh = new THREE.InstancedMesh(baseGeo, coneMat, conePositions.length);

  const dummy = new THREE.Object3D();
  conePositions.forEach(([cx, cy, cz], i) => {
    dummy.position.set(cx, cy + 0.26, cz);
    dummy.updateMatrix();
    coneMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, cy + 0.02, cz);
    dummy.updateMatrix();
    baseMesh.setMatrixAt(i, dummy.matrix);
  });
  coneMesh.castShadow = true;
  group.add(coneMesh, baseMesh);

  // --- D. Trụ chắn vỉa hè (Bollards) có dải phản quang dùng InstancedMesh ---
  const bollardXs = [-2.8, -1.4, 0.2, 2.2, 4.2];
  const bollardGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.68, 12);
  const bollardMat = new THREE.MeshPhongMaterial({ color: 0xd0d7e2, specular: 0xffffff, shininess: 95 });
  const bandGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.08, 12);
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: 0xffb703,
    emissiveIntensity: 0.9
  });

  const bollardMesh = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardXs.length);
  const bandMesh = new THREE.InstancedMesh(bandGeo, bandMat, bollardXs.length);
  bollardXs.forEach((bx, i) => {
    dummy.position.set(bx, 0.28 + 0.34, 0.56);
    dummy.updateMatrix();
    bollardMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 0.28 + 0.52, 0.56);
    dummy.updateMatrix();
    bandMesh.setMatrixAt(i, dummy.matrix);
  });
  bollardMesh.castShadow = true;
  group.add(bollardMesh, bandMesh);

  // --- E. Biển báo "止まれ" (STOP) đặc trưng Nhật Bản ở góc vạch sang đường ---
  const stopGroup = new THREE.Group();
  const stopPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.038, 2.35, 10),
    new THREE.MeshStandardMaterial({ color: 0xb0b7c3, metalness: 0.6, roughness: 0.45 })
  );
  stopPole.position.y = 1.175;
  stopPole.castShadow = true;
  stopGroup.add(stopPole);

  const stopTex = createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Tam giác ngược màu đỏ viền trắng chuẩn Nhật
    ctx.beginPath();
    ctx.moveTo(16, 28);
    ctx.lineTo(w - 16, 28);
    ctx.lineTo(w / 2, h - 18);
    ctx.closePath();
    ctx.fillStyle = '#d62828';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Chữ 止まれ & STOP
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('止まれ', w / 2, 105);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('STOP', w / 2, 148);
  });

  const stopBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshStandardMaterial({
      map: stopTex,
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide
    })
  );
  stopBoard.position.set(0, 2.15, 0.045);
  stopGroup.add(stopBoard);

  stopGroup.position.set(-7.1, 0.28, 0.35);
  stopGroup.rotation.y = 0.25;
  group.add(stopGroup);

  return group;
}

// ============================================================================
// HÀM TỔNG HỢP URBAN PROPS
// ============================================================================
export function createUrbanProps() {
  const group = new THREE.Group();
  group.name = 'UrbanProps';

  const vm = createVendingMachine(3.3, -1.8);
  const ac1 = createACUnit(1.72, 1.45, -2.7, true);
  ac1.group.rotation.y = Math.PI / 2;
  const ac2 = createACUnit(1.72, 3.15, -2.7, false);
  ac2.group.rotation.y = Math.PI / 2;
  const utilityPole = createUtilityPole(-6.2, 0.1);
  const lamp = createStreetLamp(5.8, 0.2);
  const wires = createPowerLines();
  const smallProps = createSmallUrbanProps();

  group.add(vm.group, ac1.group, ac2.group, utilityPole, lamp.group, wires.group, smallProps);

  // Hàm update nội bộ cho rung AC, nhấp nháy LED máy bán nước & rung dây điện theo gió
  function update(time, state) {
    // Rung nhẹ thân máy điều hòa
    ac1.bodyGroup.position.y = Math.sin(time * 42.0) * 0.003;
    ac2.bodyGroup.position.y = Math.cos(time * 38.0) * 0.0025;

    // LED máy bán nước nhấp nháy nhẹ
    const blink = Math.sin(time * 4.5) > 0 ? 0x00ffaa : 0x007755;
    vm.ledMat.color.setHex(blink);

    // Dây điện hơi rung nhẹ theo tốc độ gió envState.windSpeed
    const windAmp = 0.006 * (state?.windSpeed ?? 0.6);
    wires.wireMeshes.forEach((w) => {
      w.rotation.z = Math.sin(time * 2.4 + w.userData.phase) * windAmp;
    });
  }

  return {
    group,
    acFans: [ac1.fan, ac2.fan],
    vmLight: vm.vmLight,
    vmDisplayMat: vm.displayMat,
    streetSpotLight: lamp.spot,
    streetBulbMat: lamp.bulbMat,
    streetLampPos: lamp.bulbWorldPos,
    update
  };
}