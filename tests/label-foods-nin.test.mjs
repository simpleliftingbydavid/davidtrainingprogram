// Trang Món theo nhãn: link tra Viện Dinh dưỡng Quốc gia cạnh món học viên gửi (2026-12-08).
//   node tests/label-foods-nin.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { t } from '../i18n.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.message}`); process.exitCode = 1; }
}
const page = readFileSync(new URL('../label-foods.html', import.meta.url), 'utf8');

check('links go to the two official lookup pages, in a new tab', () => {
  assert.match(page, /const NIN_DISH_URL = 'https:\/\/viendinhduong\.vn\/vi\/cong-cu-va-tien-ich\/gia-tri-dinh-duong-mon-an';/);
  assert.match(page, /const NIN_FOOD_URL = 'https:\/\/viendinhduong\.vn\/vi\/cong-cu-va-tien-ich\/gia-tri-dinh-duong-thuc-pham';/);
  assert.match(page, /target="_blank" rel="noopener" data-lf-nin="\$\{value\}"/);
  assert.match(page, /const value = escapeHtml\(name \|\| ''\);/, 'tên món được escape');
});

check('shown on a client food waiting for review and on an open food request only', () => {
  assert.match(page, /\$\{client === 'pending' \? ninLookupMarkup\(food\.name\) : ''\}/);
  assert.match(page, /\$\{open \? ninLookupMarkup\(group\.query\) : ''\}/);
});

check('clicking copies the name; a blocked clipboard still opens the page', () => {
  assert.match(page, /await navigator\.clipboard\.writeText\(link\.dataset\.lfNin\);/);
  assert.doesNotMatch(page.slice(page.indexOf('function ninLookupMarkup')), /event\.preventDefault\(\)[\s\S]{0,40}data-lf-nin/);
});

check('wording in both languages', () => {
  for (const key of ['lfh.nin.label', 'lfh.nin.dish', 'lfh.nin.food']) {
    assert.notEqual(t(key, {}, 'vi'), key);
    assert.notEqual(t(key, {}, 'en'), key);
  }
  assert.equal(t('lfh.nin.copied', { name: 'Cơm tấm' }, 'vi'), 'Đã chép “Cơm tấm”. Dán vào ô Từ khoá trên trang Viện Dinh dưỡng.');
});

console.log(`LABEL_FOODS_NIN_OK ${passed} passed`);
