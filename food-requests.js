// ============================================================
// DAVID COACHING — Món học viên cần thêm (2026-12-02)
// ============================================================
// Thuần: không DOM, không Firebase. Học viên tìm món ở Dinh dưỡng mà app không có thì bấm
// "Báo David thêm món này" (kèm ghi chú ngắn). Yêu cầu lưu ở students/{uid}/foodRequests/{id};
// David xem ở trang Món theo nhãn, bấm "Đã thêm" hoặc "Bỏ qua" (kèm lời trả lời ngắn), học viên
// thấy lại một dòng báo ở trang Dinh dưỡng.
//
// Chặn gửi trùng và giới hạn mỗi ngày làm ở app (rules không đếm được); rules chỉ kiểm tra hình
// dạng dữ liệu.

export const MAX_QUERY = 60;
export const MAX_NOTE = 200;
export const MAX_REPLY = 200;
export const MAX_PER_DAY = 10;
export const DUPLICATE_DAYS = 7;
/** Dòng báo lại cho học viên hiện trong bấy nhiêu ngày sau khi David xử lý. */
export const NOTICE_DAYS = 30;
export const STATUSES = Object.freeze(['open', 'added', 'skipped']);
const DAY_MS = 24 * 3600 * 1000;

const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

/** Chữ học viên gõ, gọn một dòng, cắt độ dài. */
export function cleanFoodQuery(value) {
  return oneLine(value).slice(0, MAX_QUERY);
}

export function cleanFoodNote(value) {
  return oneLine(value).slice(0, MAX_NOTE);
}

/** Khoá so trùng: chữ thường, bỏ dấu câu ở hai đầu. Giữ dấu tiếng Việt ("bún" khác "bùn"). */
export function foodQueryKey(value) {
  return cleanFoodQuery(value).toLocaleLowerCase('vi').replace(/^[\s.,;:!?"'“”‘’()-]+|[\s.,;:!?"'“”‘’()-]+$/g, '');
}

/** Thời điểm (ms) của createdAt / handledAt: Timestamp Firestore, Date, số hoặc chuỗi. */
export function timeMs(value) {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  const ms = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

/** Ngày theo giờ Việt Nam ("2026-12-02"), để đếm lượt trong ngày. */
const vnDay = (ms) => new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);

/**
 * Có gửi được yêu cầu này không. Trả null nếu được, hoặc lý do:
 * 'empty' (chưa gõ gì), 'duplicate' (đã báo cùng món trong 7 ngày, hoặc đang chờ), 'daily' (đủ 10 lần hôm nay).
 * @param {Array} mine  yêu cầu của chính học viên (đọc từ foodRequests)
 */
export function requestBlockReason(mine = [], query, now = Date.now()) {
  const key = foodQueryKey(query);
  if (!key) return 'empty';
  const same = mine.filter((item) => foodQueryKey(item.query) === key);
  if (same.some((item) => item.status === 'open' || now - timeMs(item.createdAt) < DUPLICATE_DAYS * DAY_MS)) return 'duplicate';
  const today = vnDay(now);
  if (mine.filter((item) => vnDay(timeMs(item.createdAt) || now) === today).length >= MAX_PER_DAY) return 'daily';
  return null;
}

/** Dữ liệu ghi Firestore (createdAt do training-data.js thêm bằng serverTimestamp). */
export function newFoodRequest(query, note = '') {
  return { query: cleanFoodQuery(query), note: cleanFoodNote(note), status: 'open', coachReply: '', handledAt: null };
}

/**
 * Gộp yêu cầu của nhiều học viên theo món, cho trang coach. Mỗi nhóm:
 * { key, query, open: [...], handled: [...], students: [tên], latestMs, status }
 * status: 'open' nếu còn yêu cầu chờ; ngược lại trạng thái của lần xử lý gần nhất.
 * Nhóm còn chờ xếp trước, mới nhất trước.
 */
export function groupFoodRequests(requests = []) {
  const groups = new Map();
  for (const item of requests) {
    const key = foodQueryKey(item.query);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { key, query: cleanFoodQuery(item.query), items: [] });
    groups.get(key).items.push(item);
  }
  return [...groups.values()].map((group) => {
    const items = [...group.items].sort((a, b) => timeMs(b.createdAt) - timeMs(a.createdAt));
    const open = items.filter((item) => item.status === 'open');
    const handled = items.filter((item) => item.status !== 'open')
      .sort((a, b) => timeMs(b.handledAt) - timeMs(a.handledAt));
    const students = [...new Set(items.map((item) => item.studentName || '').filter(Boolean))];
    return {
      key: group.key,
      query: cleanFoodQuery((open[0] || items[0]).query) || group.query,
      open, handled, items, students,
      latestMs: timeMs(items[0]?.createdAt),
      status: open.length ? 'open' : (handled[0]?.status || 'open'),
      reply: handled[0]?.coachReply || '',
    };
  }).sort((a, b) => (a.status === 'open') === (b.status === 'open') ? b.latestMs - a.latestMs : a.status === 'open' ? -1 : 1);
}

/** Số món đang chờ David (đếm theo món, không theo số học viên). */
export function openFoodRequestCount(requests = []) {
  return groupFoodRequests(requests).filter((group) => group.status === 'open').length;
}

/**
 * Dòng báo lại cho học viên: yêu cầu David đã xử lý trong NOTICE_DAYS ngày, chưa bị học viên đóng.
 * @param {string[]} seenIds  id các dòng học viên đã đóng (lưu trên máy)
 */
export function replyNotices(mine = [], seenIds = [], now = Date.now()) {
  const seen = new Set(seenIds);
  return mine
    .filter((item) => item.status === 'added' || item.status === 'skipped')
    .filter((item) => !seen.has(item.id))
    .filter((item) => now - timeMs(item.handledAt) < NOTICE_DAYS * DAY_MS)
    .sort((a, b) => timeMs(b.handledAt) - timeMs(a.handledAt));
}
