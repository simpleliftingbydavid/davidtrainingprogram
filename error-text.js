// ============================================================
// DAVID COACHING — Câu báo lỗi dễ hiểu (2026-12-03)
// ============================================================
// Lỗi của Firebase mang chữ tiếng Anh kỹ thuật ("Missing or insufficient permissions.").
// Hàm này đổi lỗi đó thành câu ngắn theo ngôn ngữ đang chọn. Lỗi do chính app ném ra (đã có
// câu tiếng Việt/Anh, ví dụ "Thiếu tên món") thì giữ nguyên câu của nó.
import { t } from './i18n.js';

const PERMISSION = new Set(['permission-denied', 'unauthenticated', 'unauthorized', 'unauthorized-app']);
const OFFLINE = new Set(['unavailable', 'deadline-exceeded', 'network-request-failed', 'retry-limit-exceeded', 'cancelled', 'canceled']);
const NOT_FOUND = new Set(['not-found', 'object-not-found']);
const FIREBASE_PREFIX = /^(firestore|storage|functions|auth)\//;
const FIREBASE_TEXT = /firebase|insufficient permissions|missing or insufficient|permission[- ]denied|client is offline|failed to get document|quota|deadline|unavailable/i;
const NETWORK_TEXT = /offline|network|failed to fetch|fetch failed|load failed|timed? ?out|connection/i;

/** Câu báo lỗi để hiện cho người dùng. */
export function errorText(error) {
  const rawCode = String(error?.code || '');
  const code = rawCode.replace(FIREBASE_PREFIX, '').toLowerCase();
  const message = String(error?.message || '').trim();
  if (PERMISSION.has(code)) return t('err.permission');
  if (OFFLINE.has(code)) return t('err.offline');
  if (NOT_FOUND.has(code)) return t('err.notFound');
  const fromFirebase = error?.name === 'FirebaseError' || FIREBASE_PREFIX.test(rawCode) || FIREBASE_TEXT.test(message);
  if (/insufficient permissions|permission[- ]denied/i.test(message)) return t('err.permission');
  if (NETWORK_TEXT.test(message) && (fromFirebase || error?.name === 'TypeError')) return t('err.offline');
  if (fromFirebase || error?.name === 'TypeError' || !message) return t('err.generic');
  return message;
}
