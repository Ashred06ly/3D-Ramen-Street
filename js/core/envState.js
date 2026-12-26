// ============================================================================
// TRẠNG THÁI MÔI TRƯỜNG DÙNG CHUNG GIỮA 3 CỤM
// - Cụm 3 (uiCamera.js & lightingSky.js) điều khiển giá trị qua lil-gui
// - Cụm 1 & Cụm 2 đọc envState trong hàm update(time, delta, envState) để phản ứng đồng bộ
// ============================================================================
export const envState = {
  // Thời gian: true = Đêm Neon, false = Chiều Hoàng hôn
  isNight: true,
  nightFactor: 1.0, // Tự động nội suy mượt 0.0 (Hoàng hôn) -> 1.0 (Đêm)

  // Thời tiết & mặt đường
  isRaining: false,
  rainStrength: 0.0, // Tự động nội suy mượt 0.0 -> 1.0
  wetness: 0.5,      // Độ ướt mặt đường (0.0 -> 1.0)
  windSpeed: 0.6,    // Tốc độ gió (0.0 -> 2.0) ảnh hưởng Rèm Noren, Đèn lồng, Mưa, Hoa rơi

  // Đèn & Hậu kỳ
  neonEnabled: true,
  streetLightEnabled: true,
  bloomStrength: 0.55,

  // Chế độ hỗ trợ demo / kiểm tra lưới khi bảo vệ
  wireframe: false,
  autoRotate: false
};
