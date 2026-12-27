import * as THREE from 'three';
import { createStreetBase } from './streetBase.js';
import { createUrbanProps } from './urbanProps.js';
import { loadStreetModels } from './streetModels.js';

/**
 * Entry point của CỤM 2 (Người 2): Hạ tầng Đường phố, Đồ vật Đô thị & Phương tiện.
 */
export function createStreetCluster(scene, loader, envState) {
  const group = new THREE.Group();
  group.name = 'Cluster2_StreetProps';

  const base = createStreetBase();
  const props = createUrbanProps();

  group.add(base.group);
  group.add(props.group);

  const { updateStreetModels } = loadStreetModels(loader, group);

  scene.add(group);

  function update(time, delta, state = envState) {
    // 1. Quạt cục nóng điều hòa quay liên tục & rung AC / LED / dây điện
    props.update(time, state);
    props.acFans.forEach((fan, idx) => {
      fan.rotation.z -= (0.06 + idx * 0.015) * (delta * 60);
    });

    // 2. Đèn đường & đèn máy bán nước phản ứng theo Hoàng hôn <-> Đêm và công tắc GUI
    const nightBoost = 0.25 + 0.75 * state.nightFactor;
    const streetFactor = state.streetLightEnabled ? nightBoost : 0.0;
    props.streetSpotLight.intensity = 28.0 * streetFactor;
    props.streetBulbMat.color.setHex(state.streetLightEnabled ? 0xfff0cc : 0x333844);

    props.vmLight.intensity = 8.0 * nightBoost;
    props.vmDisplayMat.emissiveIntensity = 1.8 * nightBoost;

    // 3. Cập nhật Custom GLSL Shader mặt đường ướt & vòng gợn mưa
    base.update(time, state);

    // 4. Cập nhật phương tiện & mèo .glb
    updateStreetModels(time, delta);
  }

  return {
    group,
    streetLampPos: props.streetLampPos,
    streetSpotLight: props.streetSpotLight,
    update
  };
}
