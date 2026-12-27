import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

function sampleNumberStops(stops, t) {
  const x = THREE.MathUtils.clamp(t, stops[0].t, stops[stops.length - 1].t);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (x >= a.t && x <= b.t) {
      const k = (x - a.t) / Math.max(0.0001, b.t - a.t);
      return THREE.MathUtils.lerp(a.v, b.v, k * k * (3 - 2 * k));
    }
  }
  return stops[stops.length - 1].v;
}

function sampleColorStops(stops, t, out) {
  const x = THREE.MathUtils.clamp(t, stops[0].t, stops[stops.length - 1].t);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (x >= a.t && x <= b.t) {
      const k = (x - a.t) / Math.max(0.0001, b.t - a.t);
      return out.copy(a.c).lerp(b.c, k * k * (3 - 2 * k));
    }
  }
  return out.copy(stops[stops.length - 1].c);
}

export function getSunPhaseLabel(sunIntensity) {
  if (sunIntensity < 0.2) return 'Đêm ánh trăng';
  if (sunIntensity < 0.45) return 'Rạng đông';
  if (sunIntensity < 0.72) return 'Bình minh vàng cam';
  return 'Ban ngày sáng';
}

export function createLightingAndSky(scene, renderer) {
  const envGroup = new THREE.Group();
  envGroup.name = 'Cluster3_LightingSky';
  scene.add(envGroup);

  // 1. Bầu trời vật lý Sky.js (tán xạ Rayleigh / Mie)
  const sky = new Sky();
  sky.scale.setScalar(450);
  envGroup.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 2.0;
  skyUniforms['rayleigh'].value = 0.25;
  skyUniforms['mieCoefficient'].value = 0.002;
  skyUniforms['mieDirectionalG'].value = 0.84;
  const sunVec = new THREE.Vector3();

  // 2. Mặt trăng + quầng sáng trắng ngà ban đêm
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-40, 34, -92);

  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xfdf7e7,
    transparent: true,
    opacity: 1.0,
    fog: false
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 24), moonMat);
  moonGroup.add(moonMesh);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d');
  const grad = hCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 249, 232, 0.85)');
  grad.addColorStop(0.35, 'rgba(244, 234, 206, 0.34)');
  grad.addColorStop(0.7, 'rgba(232, 222, 198, 0.10)');
  grad.addColorStop(1, 'rgba(225, 215, 195, 0.0)');
  hCtx.fillStyle = grad;
  hCtx.fillRect(0, 0, 128, 128);

  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    opacity: 0.92
  });
  const moonHalo = new THREE.Sprite(haloMat);
  moonHalo.scale.set(19, 19, 1);
  moonGroup.add(moonHalo);
  envGroup.add(moonGroup);

  // 3. Hệ sao 450 điểm nhấp nháy bằng Custom GLSL
  const starCount = 450;
  const starPos = new Float32Array(starCount * 3);
  const starScale = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 155 + Math.random() * 50;

    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    starScale[i] = 1.6 + Math.random() * 2.8;
    starPhase[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aScale', new THREE.BufferAttribute(starScale, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uNightFactor: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      attribute float aScale;
      attribute float aPhase;
      uniform float uTime;
      varying float vTwinkle;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + aScale * 0.4) + aPhase);
        vTwinkle = twinkle;
        gl_PointSize = aScale * (180.0 / max(-mvPosition.z, 1.0)) * (0.8 + 0.35 * twinkle);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNightFactor;
      varying float vTwinkle;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        vec3 col = mix(vec3(0.92, 0.90, 0.86), vec3(1.0, 0.97, 0.88), vTwinkle);
        float alpha = core * vTwinkle * uNightFactor;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const stars = new THREE.Points(starGeo, starMat);
  envGroup.add(stars);

  // 4. Hệ thống ánh sáng tổng & Đổ bóng mềm
  const hemiLight = new THREE.HemisphereLight(0x8c877c, 0x1b1920, 0.52);
  envGroup.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xf6efe0, 0.95);
  keyLight.position.set(-11, 15, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 55;
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 15;
  keyLight.shadow.camera.bottom = -15;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.025;
  envGroup.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xefe6d1, 0.38);
  rimLight.position.set(12, 9, -12);
  envGroup.add(rimLight);

  // 5. Bảng mốc chuyển màu & thông số theo sunIntensity (0 = Đêm, 0.3 = Rạng đông, 0.58 = Bình minh, 1.0 = Sáng)
  const stopsElevation = [
    { t: 0.0, v: -7.0 },
    { t: 0.3, v: -1.2 },
    { t: 0.58, v: 6.0 },
    { t: 1.0, v: 18.0 }
  ];
  const stopsAzimuth = [
    { t: 0.0, v: -162 },
    { t: 0.3, v: -148 },
    { t: 0.58, v: -134 },
    { t: 1.0, v: -116 }
  ];
  const stopsTurbidity = [
    { t: 0.0, v: 2.0 },
    { t: 0.3, v: 6.2 },
    { t: 0.58, v: 10.0 },
    { t: 1.0, v: 4.2 }
  ];
  const stopsRayleigh = [
    { t: 0.0, v: 0.25 },
    { t: 0.3, v: 1.9 },
    { t: 0.58, v: 3.2 },
    { t: 1.0, v: 1.55 }
  ];
  const stopsMie = [
    { t: 0.0, v: 0.002 },
    { t: 0.3, v: 0.006 },
    { t: 0.58, v: 0.011 },
    { t: 1.0, v: 0.003 }
  ];
  const stopsExposure = [
    { t: 0.0, v: 1.18 },
    { t: 0.3, v: 1.10 },
    { t: 0.58, v: 0.96 },
    { t: 1.0, v: 0.78 }
  ];
  const stopsFogDensity = [
    { t: 0.0, v: 0.019 },
    { t: 0.3, v: 0.017 },
    { t: 0.58, v: 0.013 },
    { t: 1.0, v: 0.009 }
  ];

  const stopsBg = [
    { t: 0.0, c: new THREE.Color(0x0b0e1c) },
    { t: 0.3, c: new THREE.Color(0x33203d) },
    { t: 0.58, c: new THREE.Color(0xd47d5a) },
    { t: 1.0, c: new THREE.Color(0xa8cbe8) }
  ];
  const stopsFogColor = [
    { t: 0.0, c: new THREE.Color(0x111422) },
    { t: 0.3, c: new THREE.Color(0x3e2642) },
    { t: 0.58, c: new THREE.Color(0xbf7456) },
    { t: 1.0, c: new THREE.Color(0xc2dcf0) }
  ];
  const stopsKeyColor = [
    { t: 0.0, c: new THREE.Color(0xf6efe0) }, // Trắng ngà ánh trăng
    { t: 0.3, c: new THREE.Color(0xcf8ca8) }, // Tím hồng rạng đông
    { t: 0.58, c: new THREE.Color(0xff9e52) }, // Vàng cam bình minh
    { t: 1.0, c: new THREE.Color(0xfff4dc) }  // Nắng sáng tự nhiên
  ];
  const stopsKeyIntensity = [
    { t: 0.0, v: 0.95 },
    { t: 0.3, v: 0.80 },
    { t: 0.58, v: 2.05 },
    { t: 1.0, v: 2.45 }
  ];
  const stopsHemiSky = [
    { t: 0.0, c: new THREE.Color(0x8c877c) },
    { t: 0.3, c: new THREE.Color(0x8a6494) },
    { t: 0.58, c: new THREE.Color(0xffc187) },
    { t: 1.0, c: new THREE.Color(0xb8dcff) }
  ];
  const stopsHemiGround = [
    { t: 0.0, c: new THREE.Color(0x1b1920) },
    { t: 0.3, c: new THREE.Color(0x2e1f2c) },
    { t: 0.58, c: new THREE.Color(0x52352c) },
    { t: 1.0, c: new THREE.Color(0x6e6058) }
  ];
  const stopsHemiIntensity = [
    { t: 0.0, v: 0.52 },
    { t: 0.3, v: 0.62 },
    { t: 0.58, v: 0.95 },
    { t: 1.0, v: 1.2 }
  ];
  const stopsRimColor = [
    { t: 0.0, c: new THREE.Color(0xefe6d1) },
    { t: 0.3, c: new THREE.Color(0xd98ea8) },
    { t: 0.58, c: new THREE.Color(0xff9e59) },
    { t: 1.0, c: new THREE.Color(0xe6f2ff) }
  ];
  const stopsRimIntensity = [
    { t: 0.0, v: 0.38 },
    { t: 0.3, v: 0.48 },
    { t: 0.58, v: 0.78 },
    { t: 1.0, v: 0.55 }
  ];

  const moonLightPos = new THREE.Vector3(-11, 15, 10);
  const sunLightPos = new THREE.Vector3();

  if (!scene.fog) {
    scene.fog = new THREE.FogExp2(0x111422, 0.019);
  }

  function update(time, delta, state) {
    const s = THREE.MathUtils.clamp(
      state.sunIntensity ?? (1.0 - (state.nightFactor ?? (state.isNight ? 1 : 0))),
      0,
      1
    );

    // Góc mặt trời & thông số tán xạ Sky.js
    const elevation = sampleNumberStops(stopsElevation, s);
    const azimuth = sampleNumberStops(stopsAzimuth, s);
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sunVec.setFromSphericalCoords(1, phi, theta);

    skyUniforms['sunPosition'].value.copy(sunVec);
    skyUniforms['turbidity'].value = sampleNumberStops(stopsTurbidity, s);
    skyUniforms['rayleigh'].value = sampleNumberStops(stopsRayleigh, s);
    skyUniforms['mieCoefficient'].value = sampleNumberStops(stopsMie, s);
    skyUniforms['mieDirectionalG'].value = THREE.MathUtils.lerp(0.84, 0.78, s);

    // Màu nền & sương mù
    if (scene.background && scene.background.isColor) {
      sampleColorStops(stopsBg, s, scene.background);
    }
    if (scene.fog) {
      sampleColorStops(stopsFogColor, s, scene.fog.color);
      scene.fog.density = sampleNumberStops(stopsFogDensity, s);
    }

    // Mặt trăng & sao mờ dần từ rạng đông -> bình minh
    const moonAlpha = 1.0 - THREE.MathUtils.smoothstep(s, 0.12, 0.5);
    moonGroup.visible = moonAlpha > 0.01;
    moonMat.opacity = moonAlpha;
    haloMat.opacity = moonAlpha * 0.92;

    const starVis = 1.0 - THREE.MathUtils.smoothstep(s, 0.08, 0.42);
    starMat.uniforms.uTime.value = time;
    starMat.uniforms.uNightFactor.value = starVis;

    // Ánh sáng chính (trăng trắng ngà -> rạng đông -> nắng bình minh -> nắng sáng)
    sampleColorStops(stopsKeyColor, s, keyLight.color);
    keyLight.intensity = sampleNumberStops(stopsKeyIntensity, s);

    // Dịch chuyển vị trí đổ bóng mượt từ vị trí trăng sang hướng mặt trời
    sunLightPos.copy(sunVec).multiplyScalar(22);
    sunLightPos.y = Math.max(5.5, sunLightPos.y);
    const lightBlend = THREE.MathUtils.smoothstep(s, 0.18, 0.65);
    keyLight.position.copy(moonLightPos).lerp(sunLightPos, lightBlend);

    // Ánh sáng môi trường & đèn viền
    sampleColorStops(stopsHemiSky, s, hemiLight.color);
    sampleColorStops(stopsHemiGround, s, hemiLight.groundColor);
    hemiLight.intensity = sampleNumberStops(stopsHemiIntensity, s);

    sampleColorStops(stopsRimColor, s, rimLight.color);
    rimLight.intensity = sampleNumberStops(stopsRimIntensity, s);

    if (renderer) {
      renderer.toneMappingExposure = sampleNumberStops(stopsExposure, s);
    }
  }

  return { keyLight, hemiLight, update };
}