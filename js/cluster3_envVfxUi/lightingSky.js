import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

export function createLightingAndSky(scene, renderer) {
  const envGroup = new THREE.Group();
  envGroup.name = 'Cluster3_LightingSky';
  scene.add(envGroup);

  // 1. Bầu trời vật lý Sky.js (Rayleigh / Mie)
  const sky = new Sky();
  sky.scale.setScalar(450);
  envGroup.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 6.0;
  skyUniforms['rayleigh'].value = 2.0;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.82;
  const sunVec = new THREE.Vector3();

  // 2. Mặt trăng + quầng sáng màu trắng ngà vào ban đêm
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-40, 34, -92);

  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xfdf7e7, // Trắng ngà ấm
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
        float alpha = core * vTwinkle * smoothstep(0.35, 0.95, uNightFactor);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const stars = new THREE.Points(starGeo, starMat);
  envGroup.add(stars);

  // 4. Hệ thống ánh sáng tổng & Đổ bóng mềm (Ánh trăng trắng ngà ban đêm)
  const hemiLight = new THREE.HemisphereLight(0x787670, 0x1d1a22, 0.52);
  envGroup.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xf5eedc, 1.0);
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

  // Ánh sáng viền trắng ngà nhẹ giúp tán Sakura và mái ngói nổi khối ban đêm
  const rimLight = new THREE.DirectionalLight(0xf2e8d2, 0.38);
  rimLight.position.set(12, 9, -12);
  envGroup.add(rimLight);

  // Màu nội suy cho Hoàng hôn (nf = 0) <-> Đêm ánh trăng trắng ngà (nf = 1)
  const sunsetBg = new THREE.Color(0x2a1d32);
  const nightBg = new THREE.Color(0x0b0e1c);
  const sunsetFog = new THREE.Color(0x3b2436);
  const nightFog = new THREE.Color(0x111422);

  const sunsetKeyColor = new THREE.Color(0xff9b54);
  const nightKeyColor = new THREE.Color(0xf6efe0); // Ánh trăng trắng ngà
  const sunsetHemiSky = new THREE.Color(0xffb57a);
  const nightHemiSky = new THREE.Color(0x8c877c); // Bầu trời hắt sáng ngà dịu
  const sunsetHemiGround = new THREE.Color(0x3b2630);
  const nightHemiGround = new THREE.Color(0x1b1920);
  const sunsetRimColor = new THREE.Color(0xff8e53);
  const nightRimColor = new THREE.Color(0xefe6d1);

  if (!scene.fog) {
    scene.fog = new THREE.FogExp2(nightFog.getHex(), 0.019);
  }

  function update(time, delta, state) {
    const nf = THREE.MathUtils.clamp(state.nightFactor ?? (state.isNight ? 1 : 0), 0, 1);

    const elevation = THREE.MathUtils.lerp(3.8, -5.5, nf);
    const azimuth = THREE.MathUtils.lerp(-148, -162, nf);
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sunVec.setFromSphericalCoords(1, phi, theta);

    skyUniforms['sunPosition'].value.copy(sunVec);
    skyUniforms['turbidity'].value = THREE.MathUtils.lerp(9.5, 2.2, nf);
    skyUniforms['rayleigh'].value = THREE.MathUtils.lerp(3.2, 0.32, nf);
    skyUniforms['mieCoefficient'].value = THREE.MathUtils.lerp(0.01, 0.002, nf);

    if (scene.background && scene.background.isColor) {
      scene.background.copy(sunsetBg).lerp(nightBg, nf);
    }
    if (scene.fog) {
      scene.fog.color.copy(sunsetFog).lerp(nightFog, nf);
      scene.fog.density = THREE.MathUtils.lerp(0.015, 0.019, nf);
    }

    // Mặt trăng & sao rõ dần khi trời tối
    const moonAlpha = THREE.MathUtils.smoothstep(nf, 0.3, 0.9);
    moonGroup.visible = moonAlpha > 0.01;
    moonMat.opacity = moonAlpha;
    haloMat.opacity = moonAlpha * 0.92;

    starMat.uniforms.uTime.value = time;
    starMat.uniforms.uNightFactor.value = nf;

    // Ánh sáng chính màu trắng ngà vào ban đêm
    keyLight.color.copy(sunsetKeyColor).lerp(nightKeyColor, nf);
    keyLight.intensity = THREE.MathUtils.lerp(2.2, 1.02, nf);
    keyLight.position.set(
      THREE.MathUtils.lerp(-15, -11, nf),
      THREE.MathUtils.lerp(9, 15, nf),
      THREE.MathUtils.lerp(-10, 10, nf)
    );

    hemiLight.color.copy(sunsetHemiSky).lerp(nightHemiSky, nf);
    hemiLight.groundColor.copy(sunsetHemiGround).lerp(nightHemiGround, nf);
    hemiLight.intensity = THREE.MathUtils.lerp(0.85, 0.54, nf);

    rimLight.color.copy(sunsetRimColor).lerp(nightRimColor, nf);
    rimLight.intensity = THREE.MathUtils.lerp(0.72, 0.4, nf);

    if (renderer) {
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.18, nf);
    }
  }

  return { keyLight, hemiLight, update };
}