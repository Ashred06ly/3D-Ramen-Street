import * as THREE from 'three';

function createVendingMachine(x, z) {
  const group = new THREE.Group();
  group.name = 'VendingMachine';

  // TODO (Người 2): Nâng cấp hốc trưng bày có mặt kính MeshPhysicalMaterial (transmission: 0.9, ior: 1.5)
  // và gộp 30+ lon/chai nước bên trong bằng THREE.InstancedMesh (CylinderGeometry + LatheGeometry).
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.4, 1.0),
    new THREE.MeshPhongMaterial({ color: 0xd9383a, specular: 0x666666, shininess: 70 })
  );
  body.position.y = 1.48;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const displayMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x6bd0ff),
    emissiveIntensity: 1.8,
    roughness: 0.3
  });
  const display = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 0.08), displayMat);
  display.position.set(0, 1.92, 0.49);
  group.add(display);

  const canColors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4];
  const canGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.18, 8);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const can = new THREE.Mesh(
        canGeo,
        new THREE.MeshPhongMaterial({
          color: canColors[(row + col) % canColors.length],
          specular: 0xffffff,
          shininess: 100
        })
      );
      can.position.set(-0.42 + col * 0.21, 1.57 + row * 0.34, 0.54);
      group.add(can);
    }
  }

  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.35, 0.08),
    new THREE.MeshLambertMaterial({ color: 0x111111 })
  );
  slot.position.set(0, 0.75, 0.48);
  group.add(slot);

  const bin = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.85, 0.55),
    new THREE.MeshPhongMaterial({ color: 0x3b4859, specular: 0x555555, shininess: 40 })
  );
  bin.position.set(1.15, 0.7, 0.1);
  bin.castShadow = true;
  bin.receiveShadow = true;
  group.add(bin);

  const vmLight = new THREE.PointLight(0x6bd0ff, 8, 8, 1.7);
  vmLight.position.set(0, 1.9, 1.1);
  group.add(vmLight);

  group.position.set(x, 0, z);
  return { group, vmLight, displayMat };
}

function createACUnit(x, y, z) {
  const group = new THREE.Group();
  group.name = 'ACUnit';

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.65, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xb8bec8, roughness: 0.65, metalness: 0.3 })
  );
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16),
    new THREE.MeshLambertMaterial({ color: 0x1c1f24 })
  );
  hole.rotation.x = Math.PI / 2;
  hole.position.set(-0.14, 0, 0.21);
  group.add(hole);

  const fan = new THREE.Group();
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.02), bladeMat);
    blade.rotation.z = (i * Math.PI) / 3;
    fan.add(blade);
  }
  fan.position.set(-0.14, 0, 0.23);
  group.add(fan);

  // TODO (Người 2): Thêm đường ống đồng bảo ôn (TubeGeometry theo CatmullRomCurve3) và lồng lưới TorusGeometry.
  group.position.set(x, y, z);
  return { group, fan };
}

function createStreetLamp(x, z) {
  const group = new THREE.Group();
  group.name = 'StreetLamp';

  const poleMat = new THREE.MeshPhongMaterial({ color: 0x232733, specular: 0x8899bb, shininess: 90 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.4, 10), poleMat);
  pole.position.y = 2.95;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), poleMat);
  arm.position.set(0, 5.55, 0.55);
  group.add(arm);

  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bulbMat);
  bulb.position.set(0, 5.4, 1.05);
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

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x111520 });
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-4.2, 4.4, -1.5),
    new THREE.Vector3(0.8, 3.6, -0.5),
    new THREE.Vector3(5.8, 5.3, 0.2)
  );
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 6, false), wireMat);
  group.add(tube);

  // TODO (Người 2): Thêm cột điện bê tông kiểu Nhật + biến áp + 5–7 sợi dây điện Bezier chằng chịt.
  return group;
}

/**
 * [CỤM 2 - NGƯỜI 2] Tổng hợp toàn bộ vật thể đô thị: máy bán nước, cục nóng AC, đèn đường, dây điện...
 *
 * TODO nâng cấp dành cho Người 2:
 *  - Thêm gương cầu lồi góc đường (metalness: 1.0, roughness: 0.05), hòm thư đỏ Nhật, cọc tiêu & trụ chắn InstancedMesh.
 */
export function createUrbanProps() {
  const group = new THREE.Group();
  group.name = 'UrbanProps';

  const vm = createVendingMachine(3.3, -1.8);
  const ac = createACUnit(1.9, 1.65, -2.7);
  const lamp = createStreetLamp(5.8, 0.2);
  const wires = createPowerLines();

  group.add(vm.group, ac.group, lamp.group, wires);

  return {
    group,
    acFans: [ac.fan],
    vmLight: vm.vmLight,
    vmDisplayMat: vm.displayMat,
    streetSpotLight: lamp.spot,
    streetBulbMat: lamp.bulbMat,
    streetLampPos: lamp.bulbWorldPos
  };
}
