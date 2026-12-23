// Dinh dưỡng tạm ngưng (David chốt 2026-12-23): công tắc, trang cũ, trang đang dùng, 3 function.
//   node tests/nutrition-paused.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { NUTRITION_ENABLED, applyPausedParts } from '../features.js';
import { pausedHome, pausedMarkup } from '../nutrition-paused.js';
import { filterReviewAlerts } from '../review-dashboard-utils.js';
import { attentionReasons } from '../overview-utils.js';

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.stack}`); process.exitCode = 1; }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const require = createRequire(import.meta.url);
const PAUSED_PAGES = ['nutrition.html', 'nutrition-builder.html', 'nutrition-update.html', 'nutrition-review.html', 'coach-dishes.html', 'label-foods.html', 'meal-plan-intake.html'];

await check('the two switches agree', () => {
  assert.equal(require('../functions/features.js').NUTRITION_ENABLED, NUTRITION_ENABLED);
});

await check('off: marked parts leave the page and their copy changes; on: nothing is touched', () => {
  const make = () => {
    const log = [];
    const part = { remove: () => log.push('removed') };
    const link = { dataset: { pausedKey: 'x.paused', pausedHref: 'home.html', i18n: 'x.old' }, textContent: 'old', setAttribute: (k, v) => log.push(`${k}=${v}`) };
    return { log, link, root: { querySelectorAll: (selector) => (selector.includes('data-feature') ? [part] : [link]) } };
  };
  const off = make();
  applyPausedParts(off.root, (key) => `t:${key}`, false);
  assert.deepEqual(off.log, ['removed', 'href=home.html']);
  assert.deepEqual([off.link.dataset.i18n, off.link.textContent], ['x.paused', 't:x.paused']);
  const on = make();
  applyPausedParts(on.root, (key) => key, true);
  assert.deepEqual([on.log, on.link.textContent], [[], 'old']);
});

await check('old pages stop at the notice, before any data is read', () => {
  for (const file of PAUSED_PAGES) {
    const page = read(file);
    const boot = page.slice(page.indexOf('onAuthStateChanged(auth, async'));
    const stop = boot.indexOf('if (!NUTRITION_ENABLED) { showNutritionPaused(role); return; }');
    assert.ok(stop > 0, file);
    // Trước đó chỉ đọc vai trò.
    assert.deepEqual([...boot.slice(0, stop).matchAll(/await (\w+)/g)].map((m) => m[1]), ['getMyRole'], file);
  }
  assert.equal(pausedHome('student'), 'home.html');
  assert.equal(pausedHome('coach'), 'coach.html');
  assert.match(pausedMarkup('student'), /Tính năng dinh dưỡng đang tạm ngưng\.[\s\S]*Dữ liệu cũ vẫn được giữ\.[\s\S]*href="home\.html"/);
  assert.doesNotMatch(read('nutrition-paused.js'), /training-data|firestore/);
});

await check('the nutrition-gap alert is hidden, not deleted; no nutrition means no nutrition reason', () => {
  const items = [{ id: 'a', type: 'nutrition-gap', status: 'open' }, { id: 'b', type: 'training-gap', status: 'open' }];
  assert.deepEqual(filterReviewAlerts(items, {}, { nutrition: false }).map((item) => item.id), ['b']);
  assert.equal(filterReviewAlerts(items, {}, { nutrition: true }).length, 2);
  assert.equal(items.length, 2);
  assert.deepEqual(attentionReasons({ nutrition: null, weight: { gapDays: 0 }, photos: { sinceDays: 1 } }), []);
});

// Chạy đúng code trong functions/index.js với SDK giả: mọi lần chạm dữ liệu đều được ghi lại.
function loadFunctions(enabled) {
  const Module = require('node:module');
  const touched = [];
  const trap = (name) => new Proxy(function () {}, {
    get: (_, key) => (key === 'then' ? undefined : trap(`${name}.${String(key)}`)),
    apply: () => { touched.push(name); throw new Error(`touched ${name}`); },
    construct: () => { touched.push(`new ${name}`); throw new Error(`touched new ${name}`); },
  });
  class HttpsError extends Error { constructor(code, message, details) { super(message); Object.assign(this, { code, details }); } }
  const handler = (options, fn) => fn;
  const fakes = {
    'firebase-functions/v2/firestore': { onDocumentCreated: handler, onDocumentDeleted: handler, onDocumentWritten: handler },
    'firebase-functions/v2/scheduler': { onSchedule: handler },
    'firebase-functions/v2/https': { onCall: handler, HttpsError },
    'firebase-functions/params': { defineSecret: () => trap('secret') },
    '@anthropic-ai/sdk': trap('Anthropic'),
    'firebase-admin/app': { initializeApp: () => {} },
    'firebase-admin/firestore': { getFirestore: () => trap('db'), FieldPath: {}, FieldValue: {}, Timestamp: {} },
    'firebase-admin/auth': { getAuth: () => trap('auth') },
    'firebase-admin/storage': { getStorage: () => trap('storage') },
    'firebase-admin/messaging': { getMessaging: () => trap('messaging') },
    './features': { NUTRITION_ENABLED: enabled },
  };
  const original = Module._load;
  Module._load = function (request, ...rest) { return Object.hasOwn(fakes, request) ? fakes[request] : original.call(this, request, ...rest); };
  try {
    for (const key of Object.keys(require.cache)) if (key.includes('/functions/')) delete require.cache[key];
    return { fns: require('../functions/index.js'), touched };
  } finally { Module._load = original; }
}
const label = { auth: { uid: 'u1' }, data: { images: [] } };

await check('functions, off: both schedules return at once and the label reader refuses, nothing touched', async () => {
  const { fns, touched } = loadFunctions(false);
  assert.equal(await fns.remindNutritionLogging(), undefined);
  assert.equal(await fns.refreshNutritionGapAlerts(), undefined);
  await assert.rejects(() => fns.readFoodLabel(label), (error) => error.code === 'failed-precondition' && error.details.reason === 'paused');
  assert.deepEqual(touched, [], 'không đọc dữ liệu, không gửi thông báo, không gọi Claude API');
});

await check('functions, on: the three run as before', async () => {
  const { fns, touched } = loadFunctions(true);
  const quiet = console.error; console.error = () => {};
  try {
    await assert.rejects(() => fns.remindNutritionLogging(), /touched db/);
    await assert.rejects(() => fns.refreshNutritionGapAlerts(), /touched db/);
    await assert.rejects(() => fns.readFoodLabel(label), (error) => error.code === 'internal');
  } finally { console.error = quiet; }
  assert.equal(touched.length, 3);
});

console.log(`NUTRITION_PAUSED_OK ${passed} passed`);
