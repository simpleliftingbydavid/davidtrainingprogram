// Câu báo lỗi dễ hiểu (2026-12-03): lỗi Firebase tiếng Anh thô không hiện ra cho người dùng.
//   node tests/error-text.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { errorText } from '../error-text.js';
import { t } from '../i18n.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.message}`); process.exitCode = 1; }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const firebaseError = (code, message) => Object.assign(new Error(message), { name: 'FirebaseError', code });

check('Firebase errors become a plain sentence, never the raw English text', () => {
  assert.equal(errorText(firebaseError('permission-denied', 'Missing or insufficient permissions.')), t('err.permission'));
  assert.equal(errorText(firebaseError('storage/unauthorized', 'Firebase Storage: User does not have permission')), t('err.permission'));
  assert.equal(errorText(firebaseError('unavailable', 'Failed to get document because the client is offline.')), t('err.offline'));
  assert.equal(errorText(firebaseError('storage/object-not-found', 'Firebase Storage: Object does not exist')), t('err.notFound'));
  assert.equal(errorText(firebaseError('not-found', 'No document to update')), t('err.notFound'));
  assert.equal(errorText(firebaseError('internal', 'INTERNAL ASSERTION FAILED')), t('err.generic'));
  assert.equal(errorText(firebaseError('storage/unknown', 'An unknown error occurred')), t('err.generic'));
  assert.equal(errorText(new TypeError('Failed to fetch')), t('err.offline'));
  assert.equal(errorText(new TypeError('x is undefined')), t('err.generic'));
  assert.equal(errorText(new Error('Missing or insufficient permissions.')), t('err.permission'));
  assert.equal(errorText(null), t('err.generic'));
  assert.equal(errorText(new Error('')), t('err.generic'));
});

check('the app\'s own messages, already in the user\'s language, are kept', () => {
  assert.equal(errorText(new Error('Thiếu tên món.')), 'Thiếu tên món.');
  assert.equal(errorText(Object.assign(new Error('Buổi này đã có tên đó.'), { code: 'day-rename-conflict' })), 'Buổi này đã có tên đó.');
  assert.equal(errorText(Object.assign(new Error('Giai đoạn bị trùng.'), { code: 'phase-conflict' })), 'Giai đoạn bị trùng.');
});

check('both languages have the four sentences', () => {
  for (const key of ['err.permission', 'err.offline', 'err.notFound', 'err.generic']) {
    assert.notEqual(t(key, {}, 'vi'), key);
    assert.notEqual(t(key, {}, 'en'), key);
    assert.notEqual(t(key, {}, 'vi'), t(key, {}, 'en'));
  }
});

check('no page shows a raw error.message in a toast or error box any more', () => {
  const files = ['client.html', 'coach.html', 'coach-dishes.html', 'dose-planner.html', 'label-foods.html', 'nutrition-update.html',
    'nutrition.html', 'program-library.html', 'progress-photos.html', 'exercise-notes-ui.js', 'label-food-form.js'];
  for (const file of files) {
    const source = read(file);
    assert.match(source, /import \{ errorText \} from '\.\/error-text\.js';/, `${file} imports errorText`);
    const raw = source.split('\n').filter((line) => /(showToast|toast|textContent|\bt\()[^\n]*\b(error|err)\??\.message\b/.test(line)
      && !/\b(error|err)\??\.message \?/.test(line) && !/day-rename-conflict/.test(line));
    assert.deepEqual(raw, [], `${file} still shows raw text`);
  }
});

console.log(`error-text: ${passed} passed`);
