// Trang dinh dưỡng cũ mở bằng dấu trang hoặc thông báo cũ, khi tính năng tạm ngưng (2026-12-23).
// Chỉ báo và đưa về trang chính theo vai trò; không đọc hay ghi dữ liệu dinh dưỡng.
import { mountAppShell } from './app-shell.js';
import { t } from './i18n.js';

/** Trang chính của từng vai trò. */
export const pausedHome = (role) => (role === 'coach' ? 'coach.html' : 'home.html');

export function pausedMarkup(role) {
  const key = role === 'coach' ? 'shell.paused.backCoach' : 'shell.paused.backHome';
  return `<div class="dc-empty"><strong data-i18n="shell.paused.title">${t('shell.paused.title')}</strong><span data-i18n="shell.paused.copy">${t('shell.paused.copy')}</span>
    <div class="dc-empty-actions"><a class="dc-btn dc-btn-primary" href="${pausedHome(role)}" data-i18n="${key}">${t(key)}</a></div></div>`;
}

/** Thay nội dung trang bằng thông báo. Gọi sau khi đã biết vai trò, trước mọi lần đọc dữ liệu. */
export function showNutritionPaused(role) {
  // Các nút ở đầu trang dẫn tới công cụ dinh dưỡng khác: bỏ, chỉ giữ Đăng xuất.
  document.querySelectorAll('.app-header a').forEach((link) => link.remove());
  if (role === 'student') document.body.classList.add('client-ui');
  mountAppShell({ role, active: '' });
  const box = document.getElementById('boot-status');
  box.classList.remove('dc-skeleton');
  box.classList.add('dc-paused');
  box.removeAttribute('aria-label');
  delete box.dataset.i18nAriaLabel;
  box.innerHTML = pausedMarkup(role);
}
