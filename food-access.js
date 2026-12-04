// ============================================================
// DAVID COACHING — Quyền thêm món của từng học viên (2026-12-04)
// ============================================================
// Thuần: không DOM, không Firebase. David đặt cho mỗi học viên một mức:
// - basic (Cơ bản): chỉ chọn món có sẵn và báo David món còn thiếu. Không lưu Món của tôi mới,
//   không thêm sản phẩm đóng gói, không chụp nhãn. Món đã lưu trước đó vẫn tìm và ghi được.
// - standard (Tiêu chuẩn, mặc định, giống trước đây): Món của tôi + Sản phẩm đóng gói + chụp nhãn.
// - expanded (Mở rộng): như Tiêu chuẩn, thêm Món tự ước tính (học viên tự nhập số cho 1 khẩu phần).
// Kèm số lần chụp nhãn mỗi ngày: 0, 10 hoặc 20.
//
// Lưu ở students/{id}/foodAccess/main, chỉ coach của học viên ghi được. Chưa có doc thì là mặc định.
// firestore.rules chặn ghi theo đúng mức này; Cloud Function readFoodLabel đọc số lần chụp ở máy chủ
// (functions/food-label-reader.js, photoLimitFor: phải cùng quy tắc với foodAccessRights bên dưới).

export const FOOD_LEVELS = Object.freeze(['basic', 'standard', 'expanded']);
export const PHOTO_LIMITS = Object.freeze([0, 10, 20]);
export const DEFAULT_FOOD_ACCESS = Object.freeze({ level: 'standard', photoLimit: 10 });

/** Cài đặt đã lưu (hoặc null), làm sạch: giá trị lạ thì về mặc định. */
export function normalizeFoodAccess(raw) {
  const level = FOOD_LEVELS.includes(raw?.level) ? raw.level : DEFAULT_FOOD_ACCESS.level;
  const photoLimit = PHOTO_LIMITS.includes(Number(raw?.photoLimit)) && raw?.photoLimit !== null && raw?.photoLimit !== ''
    ? Number(raw.photoLimit) : DEFAULT_FOOD_ACCESS.photoLimit;
  return { level, photoLimit };
}

/** Học viên được làm gì. Mức Cơ bản không chụp nhãn, dù số lần chụp đặt bao nhiêu. */
export function foodAccessRights(raw) {
  const { level, photoLimit } = normalizeFoodAccess(raw);
  const adds = level !== 'basic';
  return {
    level,
    myDishes: adds,
    products: adds,
    estimate: level === 'expanded',
    photoLimit: adds ? photoLimit : 0,
  };
}

/** Có khác mặc định không (để trang coach ghi rõ "đã chỉnh riêng"). */
export const isDefaultFoodAccess = (raw) => {
  const access = normalizeFoodAccess(raw);
  return access.level === DEFAULT_FOOD_ACCESS.level && access.photoLimit === DEFAULT_FOOD_ACCESS.photoLimit;
};
