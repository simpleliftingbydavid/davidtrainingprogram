// ============================================================
// DAVID COACHING — Công tắc tính năng
// ============================================================
// David chốt 2026-12-23: app tập trung vào giáo án, cân nặng và ảnh before - after, nên phần dinh
// dưỡng TẠM NGƯNG với cả học viên và David. Chỉ ẩn: dữ liệu, code và test dinh dưỡng giữ nguyên.
//
// Bật lại: đổi thành true ở đây VÀ trong functions/features.js (rồi deploy 3 function ghi ở đó).
export const NUTRITION_ENABLED = false;

/** Khi dinh dưỡng tạm ngưng: bỏ khỏi trang mọi phần tử đánh dấu data-feature="nutrition", và đổi
 *  các câu nhắc tới dinh dưỡng sang câu ghi ở data-paused-key (đường dẫn: data-paused-href). */
export function applyPausedParts(root, t, enabled = NUTRITION_ENABLED) {
  if (enabled) return;
  root.querySelectorAll('[data-feature="nutrition"]').forEach((element) => element.remove());
  root.querySelectorAll('[data-paused-key]').forEach((element) => {
    element.dataset.i18n = element.dataset.pausedKey;
    element.textContent = t(element.dataset.pausedKey);
    if (element.dataset.pausedHref) element.setAttribute('href', element.dataset.pausedHref);
  });
}
