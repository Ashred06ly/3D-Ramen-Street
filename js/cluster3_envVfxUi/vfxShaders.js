import * as THREE from 'three';

/**
 * [CỤM 3 - NGƯỜI 3] Hệ thống Hiệu ứng Hạt (Particle Physics) & Custom GLSL Shaders.
 *
 * Đầu vào nhận từ main.js:
 *  - steamAnchors: mảng THREE.Vector3 tọa độ từng tô Ramen (do Cụm 1 xuất ra)
 *  - streetLampPos: THREE.Vector3 tọa độ bóng đèn đường (do Cụm 2 xuất ra)
 *
 * TODO nâng cấp dành cho Người 3:
 *  1. Khói bốc lên tại mỗi điểm trong `steamAnchors` bằng Custom GLSL FBM Noise Shader (Billboard).
 *  2. Luồng sáng hình nón dưới cột đèn (`streetLampPos`) bằng Custom GLSL Fresnel Shader (AdditiveBlending).
 *  3. Hệ hạt Mưa rơi (1500-2500 giọt chịu trọng lực & gió) bật theo `envState.rainStrength`.
 *  4. Hệ hạt Cánh hoa anh đào rơi xoắn ốc bằng InstancedMesh (180-250 cánh).
 */
export function createVFX(scene, steamAnchors = [], streetLampPos = null) {
  const group = new THREE.Group();
  group.name = 'Cluster3_VFX';

  // Tham chiếu sẵn để Người 3 sử dụng khi viết Shader khói & nón sáng
  group.userData.steamAnchors = steamAnchors;
  group.userData.streetLampPos = streetLampPos;

  scene.add(group);

  function updateVFX(time, delta, envState) {
    const targetRain = envState.isRaining ? 1.0 : 0.0;
    envState.rainStrength = THREE.MathUtils.lerp(
      envState.rainStrength,
      targetRain,
      Math.min(1, delta * 2.5)
    );

    // TODO (Người 3): Cập nhật uniforms.uTime cho Shader khói & vị trí các hạt mưa / hoa anh đào tại đây
    void time;
  }

  return { group, updateVFX };
}
