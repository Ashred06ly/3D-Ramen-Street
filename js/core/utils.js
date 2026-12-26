import * as THREE from 'three';

const sharedTextureLoader = new THREE.TextureLoader();

/**
 * Tải bộ 3 PBR Texture (albedo / normal / roughness) từ thư mục assets/textures/<name>/
 * Dùng khi thành viên đã tải ảnh PBR thật vào thư mục tương ứng.
 */
export function loadPBRTextureSet(folderPath, repeatX = 2, repeatY = 2) {
  const configure = (tex, isColor = false) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  };

  return {
    map: configure(sharedTextureLoader.load(`${folderPath}/albedo.jpg`), true),
    normalMap: configure(sharedTextureLoader.load(`${folderPath}/normal.jpg`), false),
    roughnessMap: configure(sharedTextureLoader.load(`${folderPath}/roughness.jpg`), false)
  };
}

/**
 * Hàm dùng chung để nạp danh sách model .glb theo cấu hình (tương tự boatConfigs trong Dream-island).
 * Chỉ nạp các mục có `enabled: true` để tránh lỗi 404 khi thành viên chưa tải file .glb về máy.
 *
 * @param {GLTFLoader} loader
 * @param {THREE.Object3D} parentGroup
 * @param {Array<Object>} configs
 */
export function loadGLBModels(loader, parentGroup, configs = []) {
  const loadedEntries = [];

  configs.forEach((cfg) => {
    if (!cfg.enabled) return;

    loader.load(
      cfg.path,
      (gltf) => {
        const model = gltf.scene;
        const [px, py, pz] = cfg.pos || [0, 0, 0];
        const [rx, ry, rz] = cfg.rot || [0, 0, 0];
        const [sx, sy, sz] = cfg.scale || [1, 1, 1];

        model.position.set(px, py, pz);
        model.rotation.set(rx, ry, rz);
        model.scale.set(sx, sy, sz);

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = cfg.castShadow !== false;
            child.receiveShadow = cfg.receiveShadow !== false;
          }
        });

        parentGroup.add(model);

        const entry = { model, gltf, config: cfg };
        loadedEntries.push(entry);

        if (typeof cfg.onLoaded === 'function') {
          cfg.onLoaded(model, gltf);
        }
      },
      undefined,
      (error) => {
        console.warn(`[GLB Loader] Chưa thể tải ${cfg.path}:`, error?.message || error);
      }
    );
  });

  return loadedEntries;
}

/**
 * Tiện ích tạo CanvasTexture chuẩn sRGB với tùy chọn lặp (RepeatWrapping).
 */
export function createCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/**
 * Bật / tắt chế độ Wireframe cho toàn bộ Mesh trong scene (hữu ích khi bảo vệ đồ án).
 */
export function setSceneWireframe(root, enabled) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    materials.forEach((mat) => {
      if ('wireframe' in mat) {
        mat.wireframe = enabled;
      }
    });
  });
}
