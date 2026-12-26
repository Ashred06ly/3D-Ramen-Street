# 🍜 Ramen Street Corner — 3D Computer Graphics Project (Three.js)

Đồ án môn **Đồ Họa Máy Tính** xây dựng khung cảnh **Góc phố quán Ramen đêm Nhật Bản** bằng **Three.js (WebGL / ES Modules)**, kết hợp dựng hình thủ công (Primitives, `LatheGeometry`, `ExtrudeGeometry`, `TubeGeometry`), tối ưu `InstancedMesh`, vật liệu PBR / Blinn-Phong / `MeshPhysicalMaterial`, **Custom GLSL Shaders**, hệ thống hạt (Particle VFX), mô hình `.glb` (`GLTFLoader`), Post-processing (`UnrealBloomPass`) và bảng điều khiển thời gian thực (`lil-gui`).

---

## ✨ Điểm nổi bật về kỹ thuật Đồ họa Máy tính

- **Kiến trúc Modular 3 cụm độc lập:** Tách biệt sạch sẽ 3 mảng công việc cho 3 thành viên (`cluster1_ramenShop`, `cluster2_streetProps`, `cluster3_envVfxUi`) giao tiếp qua trạng thái dùng chung `envState`.
- **Đa dạng mô hình tô bóng (Shading & Materials):**
  - *Flat Shading* (`flatShading: true`) cho tán cây low-poly.
  - *Lambertian Diffuse* (`MeshLambertMaterial`) cho vật liệu nhám mờ & nền xa.
  - *Blinn-Phong Shading* (`MeshPhongMaterial`) cho mái ngói tráng men Kawara (tăng độ bóng khi trời mưa), vỏ lon nhôm, cột đèn.
  - *PBR Metallic-Roughness* (`MeshStandardMaterial` với bộ Albedo / Normal / Roughness / Bump Map) cho tường gỗ, vỉa hè, nhựa đường, nồi inox.
  - *PBR nâng cao* (`MeshPhysicalMaterial`) cho lớp váng dầu nước súp (`clearcoat`) & kính máy bán nước (`transmission`).
- **Tối ưu GPU:** `THREE.InstancedMesh` & `BufferGeometryUtils.mergeGeometries` cho hàng chục viên ngói mái Kawara, rui mè, lan can gỗ, lon nước, tán hoa & cửa sổ nhà nền.
- **Custom GLSL Shaders & VFX:** Rèm vải Noren bay theo gió (Vertex Shader `onBeforeCompile`), mặt đường ướt phản chiếu & gợn mưa, khói bốc lên từ tô Ramen (FBM Noise), luồng sáng hình nón dưới cột đèn (Fresnel), hệ hạt mưa rơi & hoa anh đào rơi.
- **Tương tác trực tiếp (`lil-gui`) & Camera Presets:** Chuyển cảnh Hoàng hôn ↔ Đêm, Bật/Tắt mưa, Độ ướt mặt đường, Tốc độ gió, Cường độ Bloom, Chế độ Wireframe kiểm tra lưới đa giác, và 5+ góc camera nội suy mượt (`lerp`).

---

## 🚀 Cách chạy dự án trên máy cá nhân

> **Lưu ý:** Dự án sử dụng ES Modules (`<script type="module">`) và tải tài nguyên `.glb`/texture nên cần chạy qua **Local HTTP Server** (không mở trực tiếp bằng `file://`).

### Cách 1: VS Code Live Server *(khuyên dùng)*
1. Mở thư mục dự án trong VS Code.
2. Cài extension **Live Server** (Ritwick Dey).
3. Chuột phải vào `index.html` → chọn **Open with Live Server**.

### Cách 2: Chạy bằng Python hoặc Node.js
```bash
# Dùng Python 3
python -m http.server 8080

# Hoặc dùng Node.js
npx serve .
```
Sau đó mở trình duyệt truy cập: `http://localhost:8080`

---

## 📁 Cấu trúc thư mục & Phân chia 3 cụm công việc

```text
Ramen-Street-Corner-3D/
├── index.html                        # Trang chính, importmap Three.js r160 & nút Camera Presets
├── main.js                           # File điều phối lõi: Scene, Camera, Renderer, Bloom & Loop
├── KE_HOACH_CHIA_VIEC.md             # Quy ước tọa độ & kế hoạch chi tiết cho 3 thành viên
├── assets/
│   ├── models/                       # Các file model 3D (.glb) tải từ Sketchfab / Poly Pizza
│   │   └── ramen.glb                 # [Cụm 1] Khay tô Ramen chi tiết (clone thành 3 phần trên quầy)
│   └── textures/                     # Bộ PBR Textures 1K (albedo.jpg, normal.jpg, roughness.jpg)
└── js/
    ├── core/
    │   ├── envState.js               # Trạng thái môi trường dùng chung giữa 3 cụm
    │   └── utils.js                  # Hàm dùng chung: loadPBRTextureSet, loadGLBModels, Wireframe...
    ├── cluster1_ramenShop/           # 👤 NGƯỜI 1: Quán Ramen 2 tầng & Nội thất Quầy
    │   ├── index.js
    │   ├── ramenBuilding.js          # Nhà 2 tầng Machiya, hốc bếp, mái ngói InstancedMesh, Neon 3D
    │   ├── interiorCounter.js        # Quầy bar, ghế & nồi LatheGeometry, rèm Noren GLSL, đèn lồng
    │   └── shopModels.js             # Nạp ramen.glb (chuẩn hóa Box3) & model nội thất quán
    ├── cluster2_streetProps/         # 👤 NGƯỜI 2: Đường phố, Đồ đô thị & Phương tiện
    │   ├── index.js
    │   ├── streetBase.js             # Đường nhựa ướt + Shader gợn mưa, vỉa hè, bó vỉa, nắp cống
    │   ├── urbanProps.js             # Máy bán nước kính Physical + lon Instanced, AC, đèn đường, dây điện
    │   └── streetModels.js           # Nạp .glb xe chạy có đèn pha, xe đạp, mèo hoang, két bia
    └── cluster3_envVfxUi/            # 👤 NGƯỜI 3: Môi trường, Thiên nhiên, VFX & Giao diện
        ├── index.js
        ├── lightingSky.js            # Bầu trời Sky.js, chuyển Hoàng hôn <-> Đêm, Shadow Map
        ├── floraAndBg.js             # Cây hoa anh đào, đèn đá Toro, dãy nhà nền, sao nhấp nháy
        ├── vfxShaders.js             # Khói Ramen FBM, Light Shaft Fresnel, Mưa & Hoa anh đào rơi
        └── uiCamera.js               # Bảng điều khiển lil-gui & nội suy Camera Presets
```

---

## 👥 Quy trình làm việc nhóm trên GitHub

1. **Kéo dự án về máy:**
   ```bash
   git clone https://github.com/Ashred06ly/Ramen-Street-Corner-3D.git
   cd Ramen-Street-Corner-3D
   ```
2. **Tạo nhánh riêng đúng cụm của mình** (mỗi thành viên chỉ chỉnh sửa trong thư mục cụm của mình để tránh xung đột code):
   - Người 1: `git checkout -b feat/cluster1-ramen-shop` → sửa `js/cluster1_ramenShop/`
   - Người 2: `git checkout -b feat/cluster2-street-props` → sửa `js/cluster2_streetProps/`
   - Người 3: `git checkout -b feat/cluster3-env-vfx-ui` → sửa `js/cluster3_envVfxUi/`
3. **Đẩy code lên nhánh của mình & tạo Pull Request gộp vào `main`:**
   ```bash
   git add .
   git commit -m "Update cluster ..."
   git push -u origin <ten-nhanh>
   ```

Chi tiết quy ước hệ tọa độ dùng chung xem thêm tại [KE_HOACH_CHIA_VIEC.md](./KE_HOACH_CHIA_VIEC.md).
