import * as THREE from 'three';

export function createVfxShaders(scene, refs = {}) {
  const vfxGroup = new THREE.Group();
  vfxGroup.name = 'Cluster3_VFX';
  scene.add(vfxGroup);

  // =========================================================================
  // 1. KHÓI TÔ RAMEN — CUSTOM GLSL 2D FBM NOISE (Bám theo steamAnchors Cụm 1)
  // =========================================================================
  const defaultSteamAnchors = [
    new THREE.Vector3(-2.6, 1.55, -2.1),
    new THREE.Vector3(-1.4, 1.55, -2.1),
    new THREE.Vector3(-0.2, 1.55, -2.1)
  ];
  const steamAnchors =
    Array.isArray(refs.steamAnchors) && refs.steamAnchors.length > 0
      ? refs.steamAnchors
      : defaultSteamAnchors;

  const steamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.65 },
      uNightFactor: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 1.8 + uv.y * 5.0) * 0.06 * uv.y;
        pos.x += sway + uv.y * uv.y * 0.14 * uWind;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNightFactor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.05;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 q = vec2(vUv.x * 2.4, vUv.y * 2.2 - uTime * 0.52);
        float n = fbm(q + vec2(fbm(q * 1.2 + uTime * 0.15), 0.0));

        float edgeX = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x);
        float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float density = smoothstep(0.32, 0.78, n) * edgeX * edgeY;

        vec3 steamColor = mix(vec3(0.95, 0.92, 0.88), vec3(1.0, 0.94, 0.84), uNightFactor);
        float alpha = density * 0.42;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(steamColor, alpha);
      }
    `
  });

  const steamGeo = new THREE.PlaneGeometry(0.48, 1.15, 6, 12);
  steamGeo.translate(0, 0.575, 0);

  steamAnchors.forEach((anchor) => {
    const holder = new THREE.Group();
    holder.position.copy(anchor);
    const p1 = new THREE.Mesh(steamGeo, steamMat);
    const p2 = new THREE.Mesh(steamGeo, steamMat);
    p2.rotation.y = Math.PI / 2;
    holder.add(p1, p2);
    vfxGroup.add(holder);
  });

  // =========================================================================
  // 2. LUỒNG SÁNG HÌNH NÓN ĐÈN ĐƯỜNG — VOLUMETRIC FRESNEL SHADER
  // =========================================================================
  let lampPositions = [];
  if (Array.isArray(refs.streetLightPos) && refs.streetLightPos.length > 0) {
    lampPositions = refs.streetLightPos;
  } else if (refs.streetLightPos && refs.streetLightPos.isVector3) {
    lampPositions = [refs.streetLightPos];
  } else {
    lampPositions = [new THREE.Vector3(5.8, 4.35, 0.2)];
  }

  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffd28a) },
      uOpacity: { value: 0.24 },
      uTime: { value: 0 },
      uRain: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uRain;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(abs(dot(N, V)), 1.65);
        float verticalFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float mistShimmer = 0.93 + 0.07 * sin(vUv.y * 14.0 - uTime * 2.2) * (0.4 + uRain * 0.6);

        float alpha = fresnel * verticalFade * uOpacity * mistShimmer * (1.0 + uRain * 0.25);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });

  const shaftMeshes = [];
  lampPositions.forEach((pos) => {
    const coneHeight = Math.max(2.6, pos.y);
    const coneGeo = new THREE.ConeGeometry(2.15, coneHeight, 32, 1, true);
    const cone = new THREE.Mesh(coneGeo, shaftMat);
    cone.position.set(pos.x, pos.y - coneHeight / 2, pos.z);
    vfxGroup.add(cone);
    shaftMeshes.push(cone);
  });

  // =========================================================================
  // 3. HOA ANH ĐÀO RƠI (420 cánh hoa rải từ hệ 7 cây Sakura)
  // =========================================================================
  const petalCount = 420;
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.055);
  petalShape.quadraticCurveTo(0.055, 0, 0.025, 0.055);
  petalShape.lineTo(0, 0.032);
  petalShape.lineTo(-0.025, 0.055);
  petalShape.quadraticCurveTo(-0.055, 0, 0, -0.055);

  const petalGeo = new THREE.ShapeGeometry(petalShape);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffc6df,
    emissive: 0x4c1d32,
    emissiveIntensity: 0.28,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalDummy = new THREE.Object3D();

  const treeSpawnZones = [
    [-5.6, 4.3, -2.2],
    [-8.1, 4.8, -4.6],
    [-8.5, 4.1, -1.2],
    [-3.1, 5.8, -6.5],
    [2.2, 5.7, -6.45],
    [7.0, 4.5, -2.7],
    [8.0, 5.0, -5.6]
  ];

  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    const zone = treeSpawnZones[i % treeSpawnZones.length];
    petalData.push({
      zone,
      x: zone[0] + (Math.random() - 0.5) * 6.5,
      y: 0.3 + Math.random() * (zone[1] + 1.4),
      z: zone[2] + (Math.random() - 0.5) * 6.5,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      fallSpeed: 0.32 + Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.65,
      scale: 0.68 + Math.random() * 0.8
    });
  }
  vfxGroup.add(petalsMesh);

  // =========================================================================
  // 4. HIỆU ỨNG ĐÊM #1: MƯA ĐÊM (Chỉ rơi vào ban đêm khi tắt Pháo hoa)
  // =========================================================================
  const rainCount = 1200;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainSpeeds = new Float32Array(rainCount);
  const rainBounds = { x: 14, yMax: 14.0, zMin: -10.5, zMax: 10.5 };

  function resetRainDrop(i, randomY = false) {
    const x = (Math.random() - 0.5) * rainBounds.x * 2;
    const y = randomY ? Math.random() * rainBounds.yMax : rainBounds.yMax + Math.random() * 2.5;
    const z = rainBounds.zMin + Math.random() * (rainBounds.zMax - rainBounds.zMin);
    rainSpeeds[i] = 13.5 + Math.random() * 6.5;

    const idx = i * 6;
    rainPositions[idx] = x;
    rainPositions[idx + 1] = y;
    rainPositions[idx + 2] = z;
    rainPositions[idx + 3] = x;
    rainPositions[idx + 4] = y + 0.5;
    rainPositions[idx + 5] = z;
  }

  for (let i = 0; i < rainCount; i++) resetRainDrop(i, true);

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xd6e2f5,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  vfxGroup.add(rainLines);

  // =========================================================================
  // 5. HIỆU ỨNG ĐÊM #2: PHÁO HOA LỄ HỘI (Chỉ bắn vào ban đêm khi không mưa)
  // =========================================================================
  const MAX_SPARKS = 8000;
  const linePos = new Float32Array(MAX_SPARKS * 6);
  const lineCol = new Float32Array(MAX_SPARKS * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineCol, 3));

  const sparkLines = new THREE.LineSegments(
    lineGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sparkLines.frustumCulled = false;
  vfxGroup.add(sparkLines);

  const MAX_GLIT = 2000;
  const gPos = new Float32Array(MAX_GLIT * 3);
  const gCol = new Float32Array(MAX_GLIT * 3);
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));

  const glitterPts = new THREE.Points(
    gGeo,
    new THREE.PointsMaterial({
      size: 0.25,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glitterPts.frustumCulled = false;
  vfxGroup.add(glitterPts);

  const fwLight = new THREE.PointLight(0xffd782, 0, 56, 1.2);
  fwLight.position.set(0, 15, -16);
  vfxGroup.add(fwLight);

  const sparks = [];
  const glitters = [];
  const rockets = [];

  const burstPalettes = [
    [0xfff7d6, 0xffe082, 0xffc145, 0xf59e2d].map((c) => new THREE.Color(c)),
    [0xfff2f7, 0xffc4db, 0xff8fba, 0xffe19c].map((c) => new THREE.Color(c)),
    [0xfffaf0, 0xf5ecd6, 0xdbe9ff, 0xffe29a].map((c) => new THREE.Color(c)),
    [0xffebcc, 0xffb366, 0xff7b54, 0xffe066].map((c) => new THREE.Color(c))
  ];
  const accPal = [0xfff8e7, 0xffd166, 0xffc2db, 0xb8d8ff].map((c) => new THREE.Color(c));

  let launchTimer = 0.15;
  let flashIntensity = 0;
  let currentNightFactor = 1.0;
  let isCurrentlyRaining = false;

  function spawnBurst(cx, cy, cz, scale = 1.0, paletteIdx = null) {
    const pal = burstPalettes[paletteIdx ?? Math.floor(Math.random() * burstPalettes.length)];
    const innerPal = burstPalettes[Math.floor(Math.random() * burstPalettes.length)];
    const count = Math.floor(135 + Math.random() * 85);
    const isDoubleRing = Math.random() > 0.35;

    flashIntensity = Math.min(flashIntensity + 0.95 * scale, 2.3);
    fwLight.position.set(cx, cy, cz);

    for (let i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const isInner = isDoubleRing && i < count * 0.34;
      const spd = (isInner ? (2.6 + Math.random() * 2.4) : (5.4 + Math.random() * 5.6)) * scale;
      const activePal = isInner ? innerPal : pal;
      const col = activePal[i % activePal.length];

      sparks.push({
        x: cx, y: cy, z: cz,
        vx: Math.sin(ph) * Math.cos(th) * spd,
        vy: Math.cos(ph) * spd + 1.15,
        vz: Math.sin(ph) * Math.sin(th) * spd * 0.58,
        life: 0,
        maxLife: (isInner ? 1.25 : 1.65) + Math.random() * 1.1,
        drag: 0.961 + Math.random() * 0.015,
        gravity: 3.1 + Math.random() * 1.1,
        r: col.r, g: col.g, b: col.b
      });
    }

    for (let i = 0; i < 36 && glitters.length < MAX_GLIT; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI;
      const spd = (1.6 + Math.random() * 4.2) * scale;
      const ac = accPal[i % accPal.length];
      glitters.push({
        x: cx, y: cy, z: cz,
        vx: Math.sin(b) * Math.cos(a) * spd,
        vy: Math.cos(b) * spd,
        vz: Math.sin(b) * Math.sin(a) * spd * 0.5,
        life: 0,
        maxLife: 1.45 + Math.random() * 1.25,
        r: ac.r, g: ac.g, b: ac.b,
        phase: Math.random() * 15
      });
    }
  }

  function triggerGrandSalvo() {
    // Đang mưa hoặc không phải ban đêm thì tuyệt đối không bắn pháo hoa
    if (currentNightFactor < 0.45 || isCurrentlyRaining) return;
    for (let i = 0; i < 10; i++) {
      const x = -14 + i * 3.1 + (Math.random() - 0.5) * 1.4;
      const y = 11.5 + Math.random() * 8.0;
      const z = -17 - Math.random() * 10;
      spawnBurst(x, y, z, 0.9 + Math.random() * 0.5, i % burstPalettes.length);
    }
  }

  // Bắn sẵn 6 cụm khi khởi tạo ở chế độ Pháo hoa ban đêm
  [
    [-11.5, 13.8, -21, 1.05, 0],
    [-6.2, 16.2, -19, 1.2, 1],
    [-0.8, 18.0, -23, 1.3, 0],
    [4.4, 15.0, -19, 1.15, 2],
    [9.8, 16.8, -22, 1.1, 3],
    [13.2, 13.2, -20, 0.95, 1]
  ].forEach(([x, y, z, s, p]) => spawnBurst(x, y, z, s, p));

  function update(time, delta, state) {
    const nf = THREE.MathUtils.clamp(state.nightFactor ?? (state.isNight ? 1 : 0), 0, 1);
    const rainStr = THREE.MathUtils.clamp(state.rainStrength ?? (state.isRaining ? 1 : 0), 0, 1);
    const wind = state.windSpeed ?? 0.65;

    currentNightFactor = nf;
    isCurrentlyRaining = Boolean(state.isRaining);

    const nightVis = THREE.MathUtils.smoothstep(nf, 0.25, 0.85);
    // Mưa chỉ hiện vào ban đêm
    const rainVis = rainStr * nightVis;
    // Pháo hoa chỉ hiện vào ban đêm và tự mờ tắt khi có mưa
    const fwVis = nightVis * (1.0 - THREE.MathUtils.smoothstep(rainStr, 0.05, 0.45));
    const allowFireworks = !isCurrentlyRaining && state.fireworksEnabled !== false && nf > 0.45 && rainStr < 0.2;

    // 1. Khói Ramen
    steamMat.uniforms.uTime.value = time;
    steamMat.uniforms.uWind.value = wind;
    steamMat.uniforms.uNightFactor.value = nf;

    // 2. Luồng sáng đèn đường
    const streetOn = state.streetLightEnabled !== false;
    shaftMat.uniforms.uTime.value = time;
    shaftMat.uniforms.uRain.value = rainVis;
    shaftMat.uniforms.uOpacity.value = streetOn ? THREE.MathUtils.lerp(0.04, 0.24, nf) : 0.0;
    shaftMeshes.forEach((m) => {
      m.visible = streetOn && nf > 0.05;
    });

    // 3. Hoa anh đào rơi (420 cánh)
    for (let i = 0; i < petalCount; i++) {
      const p = petalData[i];
      p.y -= p.fallSpeed * (1.0 + rainVis * 0.45) * delta;
      p.x += (wind * 0.95 + Math.sin(time * 1.4 + p.swayPhase) * p.swayAmp * 0.55) * delta;
      p.z += (Math.cos(time * 1.1 + p.swayPhase) * p.swayAmp * 0.45 + wind * 0.25) * delta;
      p.rx += 1.4 * delta;
      p.ry += 1.9 * delta;
      p.rz += 1.1 * delta;

      if (p.y < 0.04 || p.x > 12.5 || p.z > 8.5) {
        p.x = p.zone[0] + (Math.random() - 0.5) * 4.4;
        p.y = p.zone[1] - 0.8 + Math.random() * 2.2;
        p.z = p.zone[2] + (Math.random() - 0.5) * 4.4;
      }

      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(p.rx, p.ry, p.rz);
      petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix();
      petalsMesh.setMatrixAt(i, petalDummy.matrix);
    }
    petalsMesh.instanceMatrix.needsUpdate = true;

    // 4. Cập nhật Mưa đêm
    rainLines.visible = rainVis > 0.02;
    rainMat.opacity = 0.4 * rainVis;
    if (rainLines.visible) {
      const posAttr = rainGeo.attributes.position;
      const arr = posAttr.array;
      const windX = wind * 2.4;
      const streakLen = 0.48 + rainVis * 0.16;

      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        let x = arr[idx] + windX * delta;
        let y = arr[idx + 1] - rainSpeeds[i] * delta;
        let z = arr[idx + 2];

        if (y < 0.0) {
          resetRainDrop(i, false);
          continue;
        }
        if (x > rainBounds.x) x -= rainBounds.x * 2;
        if (x < -rainBounds.x) x += rainBounds.x * 2;

        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x - windX * 0.03;
        arr[idx + 4] = y + streakLen;
        arr[idx + 5] = z;
      }
      posAttr.needsUpdate = true;
    }

    // 5. Cập nhật Pháo hoa ban đêm (tắt hẳn khi mưa)
    if (allowFireworks) {
      launchTimer -= delta;
      if (launchTimer <= 0) {
        const waveCount = 2 + Math.floor(Math.random() * 3);
        for (let k = 0; k < waveCount; k++) {
          rockets.push({
            x: -15.5 + Math.random() * 31.0,
            y: 4.5,
            z: -16.5 - Math.random() * 12.0,
            vx: (Math.random() - 0.5) * 2.0,
            vy: 13.0 + Math.random() * 5.8,
            targetY: 11.0 + Math.random() * 9.5,
            scale: 0.85 + Math.random() * 0.6
          });
        }
        launchTimer = 0.32 + Math.random() * 0.42;
      }
    } else {
      // Hủy tên lửa đang bay lên nếu chuyển sang mưa/hoàng hôn & sẵn sàng bắn ngay khi chuyển lại
      rockets.length = 0;
      launchTimer = 0.12;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * delta;
      r.y += r.vy * delta;
      r.vy -= 3.4 * delta;
      if (sparks.length < MAX_SPARKS && fwVis > 0.05) {
        sparks.push({
          x: r.x, y: r.y, z: r.z,
          vx: (Math.random() - 0.5) * 0.5, vy: -1.8, vz: (Math.random() - 0.5) * 0.5,
          life: 0, maxLife: 0.32, drag: 0.95, gravity: 2.0, r: 1, g: 0.88, b: 0.52
        });
      }
      if (r.y >= r.targetY || r.vy <= 1.0) {
        if (allowFireworks) {
          spawnBurst(r.x, r.y, r.z, r.scale);
          if (Math.random() < 0.4) {
            spawnBurst(
              r.x + (Math.random() - 0.5) * 4.5,
              r.y + (Math.random() - 0.5) * 2.8,
              r.z - 1.5,
              r.scale * 0.72
            );
          }
        }
        rockets.splice(i, 1);
      }
    }

    let wIdx = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += delta;
      if (s.life >= s.maxLife || fwVis <= 0.005) {
        sparks.splice(i, 1);
        continue;
      }
      const dPow = Math.pow(s.drag, delta * 60);
      s.vx *= dPow;
      s.vy = s.vy * dPow - s.gravity * delta;
      s.vz *= dPow;
      s.x += s.vx * delta;
      s.y += s.vy * delta;
      s.z += s.vz * delta;

      const intensity =
        Math.pow(1.0 - s.life / s.maxLife, 1.35) *
        fwVis *
        (0.78 + 0.22 * Math.sin(time * 28 + i)) *
        1.45;
      const p6 = wIdx * 6;
      linePos[p6] = s.x;
      linePos[p6 + 1] = s.y;
      linePos[p6 + 2] = s.z;
      linePos[p6 + 3] = s.x - s.vx * 0.14;
      linePos[p6 + 4] = s.y - s.vy * 0.14;
      linePos[p6 + 5] = s.z - s.vz * 0.14;
      lineCol[p6] = s.r * intensity;
      lineCol[p6 + 1] = s.g * intensity;
      lineCol[p6 + 2] = s.b * intensity;
      lineCol[p6 + 3] = s.r * intensity * 0.25;
      lineCol[p6 + 4] = s.g * intensity * 0.16;
      lineCol[p6 + 5] = s.b * intensity * 0.05;
      wIdx++;
    }
    lineGeo.setDrawRange(0, wIdx * 2);
    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.color.needsUpdate = true;

    let gIdx = 0;
    for (let i = glitters.length - 1; i >= 0; i--) {
      const g = glitters[i];
      g.life += delta;
      if (g.life >= g.maxLife || fwVis <= 0.005) {
        glitters.splice(i, 1);
        continue;
      }
      g.vx *= 0.97;
      g.vy = g.vy * 0.97 - 1.4 * delta;
      g.vz *= 0.97;
      g.x += g.vx * delta;
      g.y += g.vy * delta;
      g.z += g.vz * delta;

      const f = (1.0 - g.life / g.maxLife) * fwVis * (Math.sin(time * 22 + g.phase) > 0 ? 1.2 : 0.2);
      const k = gIdx * 3;
      gPos[k] = g.x;
      gPos[k + 1] = g.y;
      gPos[k + 2] = g.z;
      gCol[k] = g.r * f;
      gCol[k + 1] = g.g * f;
      gCol[k + 2] = g.b * f;
      gIdx++;
    }
    gGeo.setDrawRange(0, gIdx);
    gGeo.attributes.position.needsUpdate = true;
    gGeo.attributes.color.needsUpdate = true;

    flashIntensity = Math.max(0, flashIntensity - delta * 2.1) * fwVis;
    fwLight.intensity = flashIntensity * 11.0;
    state.fireworkFlash = flashIntensity;
  }

  return { update, triggerGrandSalvo };
}