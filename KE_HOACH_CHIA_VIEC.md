# Kế Hoạch Chia Việc 3 Cụm — Đồ Án ĐHMT: Ramen Street Corner (Three.js)

## 1. Cách chạy dự án trên máy cá nhân
Vì dùng ES Modules (`type="module"`) và nạp file `.glb`/texture, **không mở trực tiếp `index.html` bằng `file://`** mà chạy qua Local Server:
- Cách 1 (VS Code): Cài extension **Live Server** → Chuột phải `index.html` → **Open with Live Server**.
- Cách 2 (Terminal): Chạy `npx serve .` hoặc `python -m http.server 8080`, rồi mở `http://localhost:8080`.

## 2. Cấu trúc dự án & Quyền sở hữu thư mục (tránh conflict Git)

| Thành viên | Thư mục làm việc chính | Trách nhiệm chính |
| :--- | :--- | :--- |
| **Người 1 (Cụm 1)** | `js/cluster1_ramenShop/` | Kiến trúc quán Ramen 2 tầng, mái ngói Kawara (`InstancedMesh`), quầy & ghế (`LatheGeometry`), bát Ramen chi tiết (`Lathe` + `MeshPhysicalMaterial` clearcoat), rèm Noren (Vertex Shader bay gió), đèn lồng Chochin (`Lathe` + lắc con lắc), biển Neon nhấp nháy, nạp `.glb` nội thất quán & PBR gỗ/ngói. |
| **Người 2 (Cụm 2)** | `js/cluster2_streetProps/` | Đế Diorama, mặt đường nhựa PBR + Custom GLSL vũng nước phản chiếu & gợn mưa, vỉa hè & nắp cống, máy bán nước kính `MeshPhysicalMaterial` (`transmission`) + lon `InstancedMesh`, cục nóng AC + ống đồng `TubeGeometry`, cột điện/cột đèn & mạng dây điện `Bezier`, đồ phố phụ, nạp `.glb` xe chạy có đèn pha, xe đạp, mèo, két bia. |
| **Người 3 (Cụm 3)** | `js/cluster3_envVfxUi/` | Bầu trời vật lý `Sky.js` chuyển mượt Hoàng hôn ↔ Đêm, mặt trăng & sao nhấp nháy GLSL, ánh sáng tổng & `PCFSoftShadowMap`, cây Sakura (`TubeGeometry` + tán `InstancedMesh`) & dãy nhà nền, VFX (Khói Ramen FBM Shader bám theo `steamAnchors` của Cụm 1, Mưa rơi, Hoa anh đào rơi, Luồng sáng hình nón Fresnel dưới đèn đường), `lil-gui`, 6 Camera Presets & `UnrealBloomPass`. |

## 3. Quy ước hệ tọa độ dùng chung
- **Mặt đường nhựa:** `y = 0.0`, trải từ `z = 0.7` đến `z = 6.5`, `x ∈ [-8, 8]`.
- **Mặt vỉa hè:** `y = 0.28`, trải từ `z = -6.5` đến `z = 0.7`.
- **Cụm 1 (Quán Ramen):** `x ∈ [-4.5, 1.8]`, `z ∈ [-5.8, -0.5]`, đặt trên vỉa hè `y = 0.28`.
- **Cụm 2 (Máy bán nước / AC / Đèn / Xe):**
  - Máy bán nước & thùng rác: quanh `(3.3, 0, -1.8)`.
  - Cục nóng AC: tường hông phải quán quanh `(1.9, 1.65, -2.7)`.
  - Cột đèn / Cột điện: `(5.8, 0, 0.2)` và `(-6.8, 0, 0.2)`.
  - Làn xe chạy: dọc trục `x` từ `-11` đến `+11` tại `z = 3.6`, `y = 0`.
- **Cụm 3 (Cây Sakura / Nhà nền / Bầu trời):**
  - Cây Sakura & bồn cây: `(-5.6, 0, -2.2)`.
  - Dãy nhà nền: `z < -7.5` và `|x| > 9.5`.

## 4. Quy trình làm việc Git khuyến nghị
1. Tạo 3 nhánh riêng từ `main`:
   - `git checkout -b feat/cluster1-ramen-shop` (Người 1)
   - `git checkout -b feat/cluster2-street-props` (Người 2)
   - `git checkout -b feat/cluster3-env-vfx-ui` (Người 3)
2. Mỗi người **chỉ sửa các file trong thư mục cụm của mình** và thêm asset vào `assets/models/` hoặc `assets/textures/`.
3. Hạn chế sửa `main.js` và `js/core/envState.js` khi chưa thống nhất nhóm.
