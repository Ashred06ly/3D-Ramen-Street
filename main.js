import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// IMPORT TRẠNG THÁI CHUNG & 3 CỤM CÔNG VIỆC
import { envState } from './js/core/envState.js';
import { createRamenShopCluster } from './js/cluster1_ramenShop/index.js';
import { createStreetCluster } from './js/cluster2_streetProps/index.js';
import { createEnvironmentCluster } from './js/cluster3_envVfxUi/index.js';

// ============================================================================
// 1. KHỞI TẠO HỆ THỐNG GỐC (CORE: Scene, Camera, Renderer, Post-Processing)
// ============================================================================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 800);
camera.position.set(11, 7.5, 13);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  envState.bloomStrength,
  0.6,
  0.75
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 2.2, 0);
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 1.4;
controls.maxDistance = 45;

const gltfLoader = new GLTFLoader();
const clock = new THREE.Clock();

// ============================================================================
// 2. KHỞI TẠO 3 CỤM CÔNG VIỆC (MỖI THÀNH VIÊN PHỤ TRÁCH 1 CỤM)
// ============================================================================
// Cụm 1 (Người 1): Quán Ramen, nội thất quầy, bát ramen, rèm Noren, đèn lồng, Neon
const cluster1 = createRamenShopCluster(scene, gltfLoader, envState);

// Cụm 2 (Người 2): Đường nhựa, vỉa hè, máy bán nước, AC, cột đèn, dây điện, phương tiện
const cluster2 = createStreetCluster(scene, gltfLoader, envState);

// Cụm 3 (Người 3): Bầu trời, ánh sáng, cây anh đào, VFX (nhận điểm neo từ Cụm 1 & 2), GUI
const cluster3 = createEnvironmentCluster({
  scene,
  loader: gltfLoader,
  camera,
  renderer,
  bloomPass,
  controls,
  envState,
  steamAnchors: cluster1.steamAnchors,
  streetLampPos: cluster2.streetLampPos
});

// ============================================================================
// 3. VÒNG LẶP HOẠT HỌA CHÍNH (ANIMATION LOOP)
// ============================================================================
function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;

  cluster3.update(time, delta);
  cluster1.update(time, delta, envState);
  cluster2.update(time, delta, envState);

  controls.update();
  composer.render();
}

animate();

// ============================================================================
// 4. SỰ KIỆN THAY ĐỔI KÍCH THƯỚC CỬA SỔ
// ============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});
