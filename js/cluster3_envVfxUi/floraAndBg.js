import * as THREE from 'three';

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function enableShadow(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createBarkTexture() {
  const rng = createRng(77);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b2822';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(92, 66, 56, 0.35)' : 'rgba(24, 14, 11, 0.45)';
    ctx.fillRect(rng() * 128, 0, 1 + rng() * 3.5, 256);
  }
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = 'rgba(130, 98, 86, 0.28)';
    ctx.fillRect(rng() * 110, rng() * 256, 10 + rng() * 22, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createStoneTexture() {
  const rng = createRng(42);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6f737a';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const shade = 80 + Math.floor(rng() * 65);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.35)`;
    ctx.fillRect(rng() * 128, rng() * 128, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Texture chùm hoa anh đào 5 cánh nền trong suốt cho lớp viền tán dày & mềm
function createSakuraClusterTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const rng = createRng(2026);

  function drawBlossom(cx, cy, r, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);

      const g = ctx.createRadialGradient(0, r * 0.2, r * 0.05, 0, r * 0.52, r * 0.74);
      g.addColorStop(0, '#fff9fb');
      g.addColorStop(0.55, '#ffdbe8');
      g.addColorStop(1, '#ffadc9');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.08);
      ctx.bezierCurveTo(-r * 0.52, r * 0.22, -r * 0.48, r * 0.96, -r * 0.1, r * 1.0);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(r * 0.1, r * 1.0);
      ctx.bezierCurveTo(r * 0.48, r * 0.96, r * 0.52, r * 0.22, 0, r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#f5a9bc';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe599';
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Vẽ 21 bông dày đặc hơn trong mỗi chùm
  for (let i = 0; i < 21; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.65) * (size * 0.32);
    drawBlossom(
      size / 2 + Math.cos(angle) * dist,
      size / 2 + Math.sin(angle) * dist,
      20 + rng() * 19,
      rng() * Math.PI * 2
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Ống cành thuôn nhọn theo CatmullRomCurve3, loe gốc & bịt kín đầu cành
function appendTaperedTube(builder, curve, tubularSegments, rStart, rEnd, radialSegments, isTrunk = false) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const baseVertex = builder.positions.length / 3;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);

    let radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    if (isTrunk && t < 0.18) {
      radius *= 1.0 + Math.pow(1.0 - t / 0.18, 2) * 0.42;
    }

    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      n.x = cos * N.x + sin * B.x;
      n.y = cos * N.y + sin * B.y;
      n.z = cos * N.z + sin * B.z;
      n.normalize();

      builder.positions.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
      builder.normals.push(n.x, n.y, n.z);
      builder.uvs.push(j / radialSegments, t * (isTrunk ? 3.5 : 1.5));
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = baseVertex + i * rowStride + j;
      const b = baseVertex + (i + 1) * rowStride + j;
      const c = baseVertex + (i + 1) * rowStride + (j + 1);
      const d = baseVertex + i * rowStride + (j + 1);
      builder.indices.push(a, b, d);
      builder.indices.push(b, c, d);
    }
  }

  const tipPos = curve.getPointAt(1.0);
  const tipTan = curve.getTangentAt(1.0);
  const tipCenterIdx = builder.positions.length / 3;
  builder.positions.push(
    tipPos.x + tipTan.x * rEnd * 0.85,
    tipPos.y + tipTan.y * rEnd * 0.85,
    tipPos.z + tipTan.z * rEnd * 0.85
  );
  builder.normals.push(tipTan.x, tipTan.y, tipTan.z);
  builder.uvs.push(0.5, 1.0);

  const tipRingStart = baseVertex + tubularSegments * rowStride;
  for (let j = 0; j < radialSegments; j++) {
    builder.indices.push(tipRingStart + j + 1, tipRingStart + j, tipCenterIdx);
  }
}

function perpendicularDir(tangent, angleRad) {
  const ref = Math.abs(tangent.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(tangent, ref).normalize();
  const v = new THREE.Vector3().crossVectors(tangent, u).normalize();
  return u.multiplyScalar(Math.cos(angleRad)).addScaledVector(v, Math.sin(angleRad)).normalize();
}

// Đệ quy dựng cây 4 cấp cành nhiều nhánh con để tán hoa xòe rộng & dày
function growBranch(start, dir, length, rStart, depth, rng, builder, anchors, leanBias) {
  const dirNorm = dir.clone().normalize();
  const p0 = start.clone();

  const wobbleA = (rng() - 0.5) * length * 0.24;
  const wobbleB = (rng() - 0.5) * length * 0.24;
  const liftMid = depth === 0 ? 0.08 : 0.14;
  const liftEnd = depth === 0 ? 0.1 : 0.22 + rng() * 0.16;

  const p1 = p0.clone()
    .addScaledVector(dirNorm, length * 0.34)
    .add(new THREE.Vector3(wobbleA * 0.6, length * liftMid * 0.3, wobbleB * 0.6));
  const p2 = p0.clone()
    .addScaledVector(dirNorm, length * 0.68)
    .add(new THREE.Vector3(-wobbleB * 0.45, length * liftMid * 0.65, wobbleA * 0.45));
  const p3 = p0.clone()
    .addScaledVector(dirNorm, length)
    .add(new THREE.Vector3(wobbleA * 0.35, length * liftEnd * 0.55, wobbleB * 0.35));

  if (depth === 0) {
    p1.addScaledVector(leanBias, length * 0.14);
    p2.addScaledVector(leanBias, length * 0.34);
    p3.addScaledVector(leanBias, length * 0.54);
  }

  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
  const tubSegs = depth === 0 ? 10 : depth === 1 ? 7 : depth === 2 ? 5 : 3;
  const radSegs = depth === 0 ? 8 : depth === 1 ? 6 : depth === 2 ? 5 : 4;
  const rEnd =
    depth === 0 ? rStart * 0.56 :
    depth === 1 ? rStart * 0.42 :
    depth === 2 ? rStart * 0.38 :
    Math.max(0.008, rStart * 0.26);

  appendTaperedTube(builder, curve, tubSegs, rStart, rEnd, radSegs, depth === 0);

  if (depth === 0) {
    const sideCount = 3;
    const baseAngle = rng() * Math.PI * 2;
    for (let i = 0; i < sideCount; i++) {
      const t = 0.54 + (i / (sideCount - 1)) * 0.26 + (rng() - 0.5) * 0.04;
      const origin = curve.getPointAt(THREE.MathUtils.clamp(t, 0.5, 0.85));
      const tan = curve.getTangentAt(THREE.MathUtils.clamp(t, 0.5, 0.85));
      const side = perpendicularDir(tan, baseAngle + i * ((Math.PI * 2) / sideCount) + (rng() - 0.5) * 0.4);
      const childDir = tan.clone().multiplyScalar(0.45).addScaledVector(side, 0.85).addScaledVector(leanBias, 0.35).normalize();
      childDir.y = Math.max(0.24, childDir.y);

      growBranch(origin, childDir, length * (0.58 + rng() * 0.14), rStart * (0.48 + rng() * 0.06), 1, rng, builder, anchors, leanBias);
    }

    const crownCount = 3;
    const apex = curve.getPointAt(0.97);
    const apexTan = curve.getTangentAt(0.97);
    for (let i = 0; i < crownCount; i++) {
      const side = perpendicularDir(apexTan, baseAngle + 0.6 + i * ((Math.PI * 2) / crownCount) + (rng() - 0.5) * 0.35);
      const spread = 0.56 + rng() * 0.3;
      const childDir = apexTan.clone().multiplyScalar(1 - spread * 0.5).addScaledVector(side, spread).normalize();
      childDir.y = Math.max(0.32, childDir.y);

      growBranch(apex, childDir, length * (0.52 + rng() * 0.14), rEnd * 0.76, 1, rng, builder, anchors, leanBias);
    }
    return;
  }

  if (depth === 1) {
    const baseAz = rng() * Math.PI * 2;
    for (let i = 0; i < 2; i++) {
      const t = 0.45 + i * 0.28 + (rng() - 0.5) * 0.06;
      const origin = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const side = perpendicularDir(tan, baseAz + i * 2.4 + (rng() - 0.5) * 0.5);
      const childDir = tan.clone().multiplyScalar(0.56).addScaledVector(side, 0.72).normalize();
      childDir.y = Math.max(0.14, childDir.y);

      growBranch(origin, childDir, length * (0.58 + rng() * 0.14), THREE.MathUtils.lerp(rStart, rEnd, t) * 0.72, 2, rng, builder, anchors, leanBias);
    }

    const tip = curve.getPointAt(0.97);
    const tipTan = curve.getTangentAt(0.97);
    for (let i = 0; i < 2; i++) {
      const side = perpendicularDir(tipTan, baseAz + 1.1 + i * Math.PI + (rng() - 0.5) * 0.6);
      const childDir = tipTan.clone().multiplyScalar(0.68).addScaledVector(side, 0.62).normalize();
      childDir.y = Math.max(0.16, childDir.y);

      growBranch(tip, childDir, length * (0.55 + rng() * 0.14), rEnd * 0.78, 2, rng, builder, anchors, leanBias);
    }
    // Thêm điểm neo hoa dọc cành cấp 1 để tán kín từ bên trong
    anchors.push({ pos: curve.getPointAt(0.75), weight: 0.82 });
    return;
  }

  if (depth === 2) {
    const tMid = 0.56 + rng() * 0.14;
    const originMid = curve.getPointAt(tMid);
    const tanMid = curve.getTangentAt(tMid);
    const dirMid = tanMid.clone().multiplyScalar(0.62).addScaledVector(perpendicularDir(tanMid, rng() * Math.PI * 2), 0.68).normalize();
    dirMid.y = Math.max(0.08, dirMid.y);
    growBranch(originMid, dirMid, length * (0.58 + rng() * 0.16), rStart * 0.52, 3, rng, builder, anchors, leanBias);

    const tip = curve.getPointAt(0.96);
    const tipTan = curve.getTangentAt(0.96);
    for (let i = 0; i < 2; i++) {
      const childDir = tipTan.clone().multiplyScalar(0.68).addScaledVector(perpendicularDir(tipTan, i * Math.PI + rng() * 1.3), 0.58).normalize();
      childDir.y = Math.max(0.06, childDir.y);
      growBranch(tip, childDir, length * (0.56 + rng() * 0.14), rEnd * 0.76, 3, rng, builder, anchors, leanBias);
    }
    anchors.push({ pos: curve.getPointAt(0.6), weight: 0.85 });
    anchors.push({ pos: curve.getPointAt(0.9), weight: 0.95 });
    return;
  }

  // Nhánh con cấp 3: gắn 3 điểm neo để mỗi đầu cành bung nhiều cụm hoa
  anchors.push({ pos: curve.getPointAt(0.35), weight: 0.78 });
  anchors.push({ pos: curve.getPointAt(0.7), weight: 0.92 });
  anchors.push({ pos: curve.getPointAt(1.0), weight: 1.05 });
}

function createProceduralToroLantern(stoneMat) {
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 6), stoneMat);
  base.position.y = 0.07;

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.56, 8), stoneMat);
  pillar.position.y = 0.42;

  const midPlatform = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.1, 6), stoneMat);
  midPlatform.position.y = 0.74;

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xffa63b,
    emissiveIntensity: 2.2,
    roughness: 0.4
  });
  const firebox = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 6), glowMat);
  firebox.position.y = 0.9;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), stoneMat);
    post.position.set(Math.cos(a) * 0.15, 0.9, Math.sin(a) * 0.15);
    g.add(post);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 6), stoneMat);
  roof.position.y = 1.1;

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), stoneMat);
  finial.position.y = 1.23;

  g.add(base, pillar, midPlatform, firebox, roof, finial);
  return { group: g, glowMat };
}

export function createFloraAndBg(scene, loader) {
  const root = new THREE.Group();
  root.name = 'Cluster3_FloraAndBg';
  scene.add(root);

  const barkMat = new THREE.MeshStandardMaterial({
    map: createBarkTexture(),
    roughness: 0.9,
    metalness: 0.02
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: createStoneTexture(),
    roughness: 0.88,
    metalness: 0.05
  });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x261c16, roughness: 0.96 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2f5233, roughness: 0.9, flatShading: true });

  // =========================================================================
  // 1. HỆ 7 CÂY SAKURA NHIỀU CÀNH & TÁN DÀY (Né quán Ramen, máy bán nước & đèn)
  // =========================================================================
  const sakuraGroup = new THREE.Group();
  sakuraGroup.name = 'SakuraGrove';
  root.add(sakuraGroup);

  const treeConfigs = [
    // Cây chính đúng quy ước tọa độ (-5.6, 0, -2.2) có bồn đá vuông
    { pos: [-5.6, 0.28, -2.2], trunkLen: 2.85, radius: 0.23, lean: [-0.18, 0, 0.22], planter: 'square', seed: 31 },
    // Cây góc trái sau trên vỉa hè tạo độ sâu
    { pos: [-8.1, 0.28, -4.6], trunkLen: 3.15, radius: 0.24, lean: [0.16, 0, 0.18], planter: 'round', seed: 47 },
    // Cây mép trái trước (né cột điện ở -6.8, 0.2)
    { pos: [-8.5, 0.28, -1.2], trunkLen: 2.75, radius: 0.21, lean: [0.22, 0, 0.24], planter: 'round', seed: 61 },
    // Hai cây cao phía sau quán Ramen (vươn tán hoa vượt qua mái ngói)
    { pos: [-3.1, 0.28, -6.5], trunkLen: 3.9, radius: 0.26, lean: [-0.12, 0, 0.18], planter: 'none', seed: 83 },
    { pos: [2.2, 0.28, -6.45], trunkLen: 3.8, radius: 0.25, lean: [0.14, 0, 0.18], planter: 'none', seed: 97 },
    // Cây bên phải vỉa hè (né máy bán nước 3.3,-1.8 và đèn 5.8,0.2)
    { pos: [7.0, 0.28, -2.7], trunkLen: 2.95, radius: 0.22, lean: [-0.16, 0, 0.22], planter: 'square', seed: 113 },
    // Cây góc sau bên phải tạo vòm hoa cân xứng hai đầu phố
    { pos: [8.0, 0.28, -5.6], trunkLen: 3.3, radius: 0.24, lean: [-0.2, 0, 0.16], planter: 'round', seed: 131 }
  ];

  const branchBuilder = { positions: [], normals: [], uvs: [], indices: [] };
  const puffItems = [];
  const cardItems = [];
  const puffPalette = [0xffedf4, 0xffd1e2, 0xffb8d2, 0xfff5f9, 0xff9ec2, 0xf9a8c9];
  const cardPalette = [0xffffff, 0xfff1f6, 0xffe0ec, 0xffd0e3];

  const planterGroup = new THREE.Group();
  sakuraGroup.add(planterGroup);

  treeConfigs.forEach((cfg) => {
    const rng = createRng(cfg.seed);
    const [tx, ty, tz] = cfg.pos;

    // Bồn cây bám chắc xuống y = 0 (không bị hở chân trên vỉa hè)
    if (cfg.planter === 'square') {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.56, 1.65), stoneMat);
      wall.position.set(tx, 0.28, tz);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), soilMat);
      soil.position.set(tx, 0.54, tz);
      planterGroup.add(wall, soil);

      [[-0.4, 0.36, 0.2], [0.38, -0.32, 0.22], [0.3, 0.4, 0.17]].forEach(([mx, mz, r]) => {
        const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mossMat);
        moss.position.set(tx + mx, 0.6, tz + mz);
        moss.scale.set(1.2, 0.6, 1.1);
        planterGroup.add(moss);
      });
    } else if (cfg.planter === 'round') {
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.46, 12), stoneMat);
      curb.position.set(tx, 0.23, tz);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.48, 12), soilMat);
      soil.position.set(tx, 0.24, tz);
      planterGroup.add(curb, soil);
    }

    const baseY = cfg.planter === 'square' ? 0.5 : cfg.planter === 'round' ? 0.42 : ty - 0.05;
    const base = new THREE.Vector3(tx, baseY, tz);
    const leanVec = new THREE.Vector3(...cfg.lean);
    const anchors = [];

    growBranch(base, new THREE.Vector3(0, 1, 0), cfg.trunkLen, cfg.radius, 0, rng, branchBuilder, anchors, leanVec);

    // Tăng mật độ cụm hoa cho từng nhánh để mỗi cây bung nở xum xuê
    anchors.forEach((anchor) => {
      const puffCount = anchor.weight > 0.9 ? 4 : 3;
      for (let i = 0; i < puffCount; i++) {
        const s = (0.78 + rng() * 0.78) * anchor.weight;
        puffItems.push({
          x: anchor.pos.x + (rng() - 0.5) * 0.62,
          y: anchor.pos.y + (rng() - 0.35) * 0.38,
          z: anchor.pos.z + (rng() - 0.5) * 0.62,
          rx: rng() * Math.PI,
          ry: rng() * Math.PI,
          rz: rng() * Math.PI,
          sx: s * (1.08 + rng() * 0.38),
          sy: s * (0.62 + rng() * 0.28),
          sz: s * (1.08 + rng() * 0.38),
          color: puffPalette[Math.floor(rng() * puffPalette.length)]
        });
      }

      const cardsPerAnchor = anchor.weight > 0.9 ? 4 : 3;
      for (let i = 0; i < cardsPerAnchor; i++) {
        cardItems.push({
          x: anchor.pos.x + (rng() - 0.5) * 0.82,
          y: anchor.pos.y + (rng() - 0.3) * 0.48,
          z: anchor.pos.z + (rng() - 0.5) * 0.82,
          rx: (rng() - 0.5) * Math.PI * 0.85,
          ry: rng() * Math.PI * 2,
          rz: rng() * Math.PI * 2,
          s: (0.78 + rng() * 0.62) * anchor.weight,
          color: cardPalette[Math.floor(rng() * cardPalette.length)]
        });
      }
    });
  });

  enableShadow(planterGroup, true, true);

  // Gộp toàn bộ thân & hệ cành của cả 7 cây vào 1 Mesh (1 draw call)
  const branchGeo = new THREE.BufferGeometry();
  branchGeo.setAttribute('position', new THREE.Float32BufferAttribute(branchBuilder.positions, 3));
  branchGeo.setAttribute('normal', new THREE.Float32BufferAttribute(branchBuilder.normals, 3));
  branchGeo.setAttribute('uv', new THREE.Float32BufferAttribute(branchBuilder.uvs, 2));
  branchGeo.setIndex(branchBuilder.indices);

  const branchMesh = new THREE.Mesh(branchGeo, barkMat);
  branchMesh.castShadow = true;
  branchMesh.receiveShadow = true;
  sakuraGroup.add(branchMesh);

  // Nhóm tán hoa rung rinh nhẹ theo gió mà không làm dịch gốc cây
  const canopyGroup = new THREE.Group();
  sakuraGroup.add(canopyGroup);

  const dummy = new THREE.Object3D();

  // Lớp 1: Cụm hoa 3D mịn (tỏa hồng ấm nhẹ dưới ánh trăng trắng ngà)
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    metalness: 0.0,
    emissive: new THREE.Color(0x471c2e),
    emissiveIntensity: 0.22
  });
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.18, 1), puffMat, puffItems.length);
  puffItems.forEach((it, i) => {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.rx, it.ry, it.rz);
    dummy.scale.set(it.sx, it.sy, it.sz);
    dummy.updateMatrix();
    puffs.setMatrixAt(i, dummy.matrix);
    puffs.setColorAt(i, new THREE.Color(it.color));
  });
  puffs.instanceMatrix.needsUpdate = true;
  if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  puffs.castShadow = true;
  puffs.receiveShadow = true;
  canopyGroup.add(puffs);

  // Lớp 2: Chùm hoa 5 cánh cắt nền trong suốt làm viền tán mềm & tơi
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createSakuraClusterTexture(),
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.85,
    emissive: new THREE.Color(0x441c2c),
    emissiveIntensity: 0.18
  });
  const cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.68, 0.68), cardMat, cardItems.length);
  cardItems.forEach((it, i) => {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.rx, it.ry, it.rz);
    dummy.scale.setScalar(it.s);
    dummy.updateMatrix();
    cards.setMatrixAt(i, dummy.matrix);
    cards.setColorAt(i, new THREE.Color(it.color));
  });
  cards.instanceMatrix.needsUpdate = true;
  if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
  cards.castShadow = false;
  cards.receiveShadow = true;
  canopyGroup.add(cards);

  // Đèn đá Toro đặt cạnh cây chính trên vỉa hè y = 0.28
  const toroHolder = new THREE.Group();
  toroHolder.position.set(-4.88, 0.28, -0.95);
  root.add(toroHolder);

  const fallbackToro = createProceduralToroLantern(stoneMat);
  enableShadow(fallbackToro.group, true, true);
  toroHolder.add(fallbackToro.group);

  const toroLight = new THREE.PointLight(0xffaa44, 1.4, 5.5, 1.8);
  toroLight.position.set(0, 0.92, 0);
  toroHolder.add(toroLight);

  if (loader && typeof loader.load === 'function') {
    loader.load(
      './assets/models/toro_lantern.glb',
      (gltf) => {
        toroHolder.remove(fallbackToro.group);
        const model = gltf.scene;
        model.scale.setScalar(0.55);
        enableShadow(model, true, true);
        toroHolder.add(model);
      },
      undefined,
      () => {}
    );
  }

  // =========================================================================
  // 2. DÃY NHÀ NỀN (z < -7.5 và |x| > 9.5) + CỬA SỔ PHÁT SÁNG InstancedMesh
  // =========================================================================
  const bgGroup = new THREE.Group();
  root.add(bgGroup);

  const buildingMatDark = new THREE.MeshStandardMaterial({ color: 0x151929, roughness: 0.92 });
  const buildingMatMid = new THREE.MeshStandardMaterial({ color: 0x1d2236, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x101422, roughness: 0.85 });

  const buildingSpecs = [
    { x: -13.5, z: -11.5, w: 4.8, h: 9.5, d: 4.2, sloped: false },
    { x: -8.2, z: -10.8, w: 4.6, h: 7.4, d: 4.0, sloped: true },
    { x: -3.2, z: -11.6, w: 5.0, h: 11.2, d: 4.4, sloped: false },
    { x: 2.2, z: -10.6, w: 4.8, h: 8.0, d: 4.0, sloped: true },
    { x: 7.4, z: -11.8, w: 5.2, h: 12.6, d: 4.5, sloped: false },
    { x: 13.0, z: -11.0, w: 5.0, h: 9.0, d: 4.2, sloped: false },
    { x: -10.5, z: -16.8, w: 6.5, h: 15.0, d: 5.0, sloped: false },
    { x: -1.5, z: -17.5, w: 7.0, h: 16.5, d: 5.2, sloped: false },
    { x: 8.5, z: -17.2, w: 6.8, h: 14.5, d: 5.0, sloped: false },
    { x: -12.2, z: -4.8, w: 4.2, h: 7.8, d: 5.6, sloped: true },
    { x: -12.6, z: 1.5, w: 4.4, h: 6.4, d: 4.8, sloped: false },
    { x: 12.2, z: -4.5, w: 4.4, h: 8.6, d: 5.4, sloped: true },
    { x: 12.6, z: 1.8, w: 4.2, h: 6.8, d: 4.6, sloped: false }
  ];

  const winRng = createRng(909);
  const windowPositions = [];

  buildingSpecs.forEach((b, idx) => {
    const mat = idx % 2 === 0 ? buildingMatDark : buildingMatMid;
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
    body.position.set(b.x, b.h / 2 - 0.1, b.z);
    bgGroup.add(body);

    if (b.sloped) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.74, 1.6, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(b.x, b.h + 0.7, b.z);
      bgGroup.add(roof);
    } else {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.25, 0.35, b.d + 0.25), roofMat);
      parapet.position.set(b.x, b.h, b.z);
      bgGroup.add(parapet);
    }

    const floors = Math.floor((b.h - 1.6) / 1.8);
    if (b.z < -8.5) {
      const cols = Math.max(2, Math.floor(b.w / 1.45));
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          if (winRng() < 0.38) continue;
          const wx = b.x - (b.w * 0.34) + (cols > 1 ? (c / (cols - 1)) * (b.w * 0.68) : 0);
          const wy = 2.0 + f * 1.75;
          const wz = b.z + b.d / 2 + 0.03;
          windowPositions.push({ pos: [wx, wy, wz], ry: 0 });
        }
      }
    } else {
      const faceSign = b.x < 0 ? 1 : -1;
      const cols = Math.max(2, Math.floor(b.d / 1.55));
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          if (winRng() < 0.4) continue;
          const wx = b.x + faceSign * (b.w / 2 + 0.03);
          const wy = 2.0 + f * 1.75;
          const wz = b.z - (b.d * 0.32) + (cols > 1 ? (c / (cols - 1)) * (b.d * 0.64) : 0);
          windowPositions.push({ pos: [wx, wy, wz], ry: faceSign * (Math.PI / 2) });
        }
      }
    }
  });

  const winGeo = new THREE.PlaneGeometry(0.68, 0.92);
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffc670,
    emissiveIntensity: 1.5,
    roughness: 0.4
  });
  const windowsInstanced = new THREE.InstancedMesh(winGeo, winMat, windowPositions.length);
  const winColors = [
    new THREE.Color(0xffc978),
    new THREE.Color(0xffe4ad),
    new THREE.Color(0xff9f5a),
    new THREE.Color(0x9ed2ff)
  ];

  windowPositions.forEach((w, i) => {
    dummy.position.set(...w.pos);
    dummy.rotation.set(0, w.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    windowsInstanced.setMatrixAt(i, dummy.matrix);
    windowsInstanced.setColorAt(i, winColors[i % winColors.length]);
  });
  windowsInstanced.instanceMatrix.needsUpdate = true;
  if (windowsInstanced.instanceColor) windowsInstanced.instanceColor.needsUpdate = true;
  bgGroup.add(windowsInstanced);

  function update(time, delta, state) {
    const nf = THREE.MathUtils.clamp(state.nightFactor ?? (state.isNight ? 1 : 0), 0, 1);
    const wind = state.windSpeed ?? 0.65;

    // Tán hoa rung rinh nhẹ theo gió mà gốc cây đứng vững
    canopyGroup.position.x = Math.sin(time * (1.35 + wind * 0.6)) * 0.035 * (0.35 + wind);
    canopyGroup.position.z = Math.cos(time * (1.05 + wind * 0.5)) * 0.025 * (0.35 + wind);

    // Đèn đá Toro
    const candleFlicker = 0.92 + 0.08 * Math.sin(time * 9.5) * Math.cos(time * 4.3);
    const lampScale = 0.25 + 0.95 * nf;
    fallbackToro.glowMat.emissiveIntensity = 2.1 * lampScale * candleFlicker;
    toroLight.intensity = 1.65 * lampScale * candleFlicker;

    // Cửa sổ nhà nền sáng rõ ban đêm
    winMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.65, nf);
  }

  return { sakuraGroup, update };
}