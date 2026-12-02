// Món học viên cần thêm (2026-12-02): tìm món không ra thì báo David; David đánh dấu đã thêm / bỏ qua.
//   node tests/food-requests.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DUPLICATE_DAYS, MAX_PER_DAY, MAX_QUERY, MAX_NOTE, NOTICE_DAYS,
  cleanFoodQuery, foodQueryKey, groupFoodRequests, newFoodRequest, openFoodRequestCount, replyNotices, requestBlockReason, timeMs,
} from '../food-requests.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.message}`); process.exitCode = 1; }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const DAY = 24 * 3600 * 1000;
const NOW = Date.parse('2026-12-02T05:00:00Z'); // 12:00 giờ Việt Nam
const at = (msAgo) => new Date(NOW - msAgo);

check('the query is one tidy line; the match key ignores case and edge punctuation but keeps Vietnamese accents', () => {
  assert.equal(cleanFoodQuery('  Bún   bò\nHuế  '), 'Bún bò Huế');
  assert.equal(cleanFoodQuery('x'.repeat(100)).length, MAX_QUERY);
  assert.equal(foodQueryKey(' "Bún Bò Huế"! '), 'bún bò huế');
  assert.notEqual(foodQueryKey('bún'), foodQueryKey('bùn'));
  assert.equal(foodQueryKey('   '), '');
  assert.deepEqual(newFoodRequest(' phở  gà ', ` ${'n'.repeat(300)} `), { query: 'phở gà', note: 'n'.repeat(MAX_NOTE), status: 'open', coachReply: '', handledAt: null });
});

check('no duplicate: the same food while it is open or within 7 days; again after that once David has answered', () => {
  const mine = [{ query: 'Bún bò', status: 'open', createdAt: at(10 * DAY) }];
  assert.equal(requestBlockReason(mine, 'bún bò!', NOW), 'duplicate', 'still open, even after 7 days');
  assert.equal(requestBlockReason([{ query: 'bún bò', status: 'added', createdAt: at(2 * DAY) }], 'Bún bò', NOW), 'duplicate');
  assert.equal(requestBlockReason([{ query: 'bún bò', status: 'skipped', createdAt: at((DUPLICATE_DAYS + 1) * DAY) }], 'Bún bò', NOW), null);
  assert.equal(requestBlockReason(mine, 'phở', NOW), null);
  assert.equal(requestBlockReason(mine, '  ', NOW), 'empty');
});

check('at most 10 requests a day, counted by the Vietnam day', () => {
  const today = Array.from({ length: MAX_PER_DAY }, (_, i) => ({ query: `món ${i}`, status: 'open', createdAt: at(i * 60 * 1000) }));
  assert.equal(MAX_PER_DAY, 10);
  assert.equal(requestBlockReason(today, 'món mới', NOW), 'daily');
  assert.equal(requestBlockReason(today.slice(1), 'món mới', NOW), null);
  // 11 giờ trước là 01:00 hôm nay giờ Việt Nam; 13 giờ trước là hôm qua.
  const yesterday = today.map((item) => ({ ...item, createdAt: at(13 * 3600 * 1000) }));
  assert.equal(requestBlockReason(yesterday, 'món mới', NOW), null);
  // A request just sent (createdAt still pending on the server) counts as today.
  assert.equal(requestBlockReason([...today.slice(1), { query: 'x', status: 'open', createdAt: null }], 'món mới', NOW), 'daily');
});

check('the coach sees one line per food: open first, newest first, with every client who asked', () => {
  const requests = [
    { id: 'a', studentName: 'Huy', query: 'Bún bò', note: 'quán đầu hẻm', status: 'open', createdAt: at(3 * DAY) },
    { id: 'b', studentName: 'Lan', query: 'bún bò ', note: '', status: 'open', createdAt: at(1 * DAY) },
    { id: 'c', studentName: 'Huy', query: 'Phở gà', note: '', status: 'added', coachReply: 'Có rồi', createdAt: at(5 * DAY), handledAt: at(4 * DAY) },
    { id: 'd', studentName: 'Minh', query: 'Cơm tấm', note: '', status: 'open', createdAt: at(2 * 3600 * 1000) },
    { id: 'e', studentName: 'Minh', query: '   ', status: 'open', createdAt: at(0) },
  ];
  const groups = groupFoodRequests(requests);
  assert.deepEqual(groups.map((g) => g.key), ['cơm tấm', 'bún bò', 'phở gà']);
  const bun = groups[1];
  assert.equal(bun.status, 'open');
  assert.deepEqual(bun.open.map((item) => item.id), ['b', 'a']);
  assert.deepEqual(bun.students.sort(), ['Huy', 'Lan']);
  assert.equal(groups[2].status, 'added');
  assert.equal(groups[2].reply, 'Có rồi');
  assert.equal(openFoodRequestCount(requests), 2, 'counted by food, not by client');
  // One client still waiting keeps the food open, even if David answered someone else.
  assert.equal(groupFoodRequests([{ ...requests[2] }, { id: 'f', studentName: 'Lan', query: 'phở gà', status: 'open', createdAt: at(DAY) }])[0].status, 'open');
});

check('the client sees what David did for 30 days, until they close it', () => {
  const mine = [
    { id: 'r1', query: 'bún bò', status: 'added', handledAt: at(2 * DAY) },
    { id: 'r2', query: 'phở', status: 'skipped', coachReply: 'Dùng "Phở bò" nhé', handledAt: at(1 * DAY) },
    { id: 'r3', query: 'cơm', status: 'open' },
    { id: 'r4', query: 'xôi', status: 'added', handledAt: at((NOTICE_DAYS + 1) * DAY) },
  ];
  assert.deepEqual(replyNotices(mine, [], NOW).map((item) => item.id), ['r2', 'r1']);
  assert.deepEqual(replyNotices(mine, ['r2'], NOW).map((item) => item.id), ['r1']);
  assert.equal(timeMs({ toMillis: () => 5 }), 5);
  assert.equal(timeMs({ seconds: 2 }), 2000);
  assert.equal(timeMs(null), 0);
});

check('wiring: the client asks only after a search with no match; the coach page, bell and rules are in place', () => {
  const nutrition = read('nutrition.html');
  assert.match(nutrition, /if \(!results\.length\) return `<p class="cu-fl-empty">\$\{t\('nu\.fl\.noResults'\)\}<\/p>\$\{askMarkup\(query\)\}`;/);
  assert.match(nutrition, /function askMarkup\(query\) \{\n  if \(role !== 'student'\) return '';/);
  assert.match(nutrition, /requestBlockReason\(flRequests, ask\.query\)/);
  assert.match(nutrition, /root\.innerHTML = `\$\{requestNoticesMarkup\(\)\}\$\{labelTipMarkup\(\)\}/);
  const labelFoods = read('label-foods.html');
  assert.match(labelFoods, /<section class="lf-clients lf-requests" id="lf-requests" hidden>/);
  assert.match(labelFoods, /setFoodRequestStatus\(request\.studentId, request\.id, status, reply\)/);
  const coach = read('coach.html');
  assert.match(coach, /const unread = unreadNotificationCount\(coachNotifications\) \+ openFoodRequestGroups\.length;/);
  assert.match(coach, /href="label-foods\.html#lf-requests"/);
  const rules = read('firestore.rules');
  const block = rules.slice(rules.indexOf('match /foodRequests/{requestId}'), rules.indexOf('match /notificationDevices/{deviceId}', rules.indexOf('match /foodRequests/{requestId}')));
  assert.match(block, /allow create: if isStudent\(studentId\)/);
  assert.match(block, /allow update: if isAssignedCoach\(studentId\)/);
  assert.match(block, /allow delete: if false;/);
  for (const key of ['nu.fr.ask', 'nu.fr.sent', 'nu.fr.duplicate', 'nu.fr.daily', 'nu.fr.added', 'nu.fr.skipped']) {
    assert.match(read('i18n-vi-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), `vi ${key}`);
    assert.match(read('i18n-en-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), `en ${key}`);
  }
});

console.log(`FOOD_REQUESTS_OK ${passed} passed`);
