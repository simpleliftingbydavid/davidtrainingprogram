// Quyền thêm món theo từng học viên và Món tự ước tính (2026-12-04).
//   node tests/food-access.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_FOOD_ACCESS, FOOD_LEVELS, PHOTO_LIMITS, foodAccessRights, isDefaultFoodAccess, normalizeFoodAccess } from '../food-access.js';
import {
  clientLabelFoodRef, clientLabelFoodsForReview, estimatedFoodRaw, kcalMismatch, labelFoodRaw, macroKcal, normalizeEstimatedFood, normalizeLabelFood,
} from '../nutrition-label-foods.js';
import { dayTotals, entryAmountLabel, labelSearchItems, normalizeFoodEntry } from '../nutrition-food-log.js';
import { t } from '../i18n.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.message}`); process.exitCode = 1; }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

check('three levels and three photo limits; no setting means Standard with 10 photos, as before', () => {
  assert.deepEqual(FOOD_LEVELS, ['basic', 'standard', 'expanded']);
  assert.deepEqual(PHOTO_LIMITS, [0, 10, 20]);
  assert.deepEqual(normalizeFoodAccess(null), DEFAULT_FOOD_ACCESS);
  assert.deepEqual(normalizeFoodAccess({ level: 'admin', photoLimit: 999 }), DEFAULT_FOOD_ACCESS, 'odd values fall back');
  assert.deepEqual(normalizeFoodAccess({ level: 'expanded', photoLimit: 0 }), { level: 'expanded', photoLimit: 0 });
  assert.deepEqual(normalizeFoodAccess({ level: 'basic', photoLimit: null }), { level: 'basic', photoLimit: 10 });
  assert.equal(isDefaultFoodAccess(null), true);
  assert.equal(isDefaultFoodAccess({ level: 'standard', photoLimit: 20 }), false);
});

check('what each level allows', () => {
  assert.deepEqual(foodAccessRights({ level: 'basic', photoLimit: 20 }), { level: 'basic', myDishes: false, products: false, estimate: false, photoLimit: 0 });
  assert.deepEqual(foodAccessRights(null), { level: 'standard', myDishes: true, products: true, estimate: false, photoLimit: 10 });
  assert.deepEqual(foodAccessRights({ level: 'expanded', photoLimit: 20 }), { level: 'expanded', myDishes: true, products: true, estimate: true, photoLimit: 20 });
  assert.equal(foodAccessRights({ level: 'expanded', photoLimit: 0 }).photoLimit, 0, 'photos off, estimates still on');
});

check('an estimate: numbers for one serving, stored per 100 g/ml and marked as an estimate', () => {
  const result = normalizeEstimatedFood({ name: ' Cơm tấm sườn ', unit: 'g', servingLabel: '1 dĩa', servingAmount: '400', values: { kcal: '600', protein: '30', carb: '80', fat: '18' } });
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  assert.deepEqual(result.food, {
    name: 'Cơm tấm sườn', brand: '', unit: 'g', servingLabel: '1 dĩa', servingAmount: 400, estimated: true,
    per100: { kcal: 150, protein: 7.5, carb: 20, fat: 4.5, fiber: null, potassium: null, sodium: null, calcium: null, magnesium: null, iron: null, zinc: null },
  });
  assert.deepEqual(estimatedFoodRaw(result.food), { name: 'Cơm tấm sườn', unit: 'g', servingLabel: '1 dĩa', servingAmount: 400, values: { kcal: 600, protein: 30, carb: 80, fat: 18 } }, 'edit shows the serving numbers again');
  const comma = normalizeEstimatedFood({ name: 'Sinh tố bơ', unit: 'ml', servingAmount: '350,5', values: { kcal: '320', protein: '4,5', carb: '40', fat: '15' } });
  assert.equal(comma.ok, true, 'decimal comma');
});

check('an estimate needs a name, the serving amount and the four numbers', () => {
  const empty = normalizeEstimatedFood({ unit: 'g', values: {} });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.includes(t('lp.est.needAmount')));
  assert.ok(empty.errors.includes(t('lf.nhap_ten_san_pham')));
  assert.ok(!empty.errors.includes(t('lf.so_tren_nhan_tinh_theo_khau')), 'no label wording on an estimate');
  const negative = normalizeEstimatedFood({ name: 'x', unit: 'g', servingAmount: '100', values: { kcal: '100', protein: '-1', carb: '10', fat: '5' } });
  assert.equal(negative.ok, false);
  const tooMuch = normalizeEstimatedFood({ name: 'x', unit: 'g', servingAmount: '10', values: { kcal: '500', protein: '10', carb: '80', fat: '20' } });
  assert.equal(tooMuch.ok, false, 'the per-100 g limits still catch a typo');
});

check('calories far from protein, carbs and fat are blocked; small gaps and drinks with alcohol pass', () => {
  assert.equal(macroKcal({ protein: 30, carb: 80, fat: 18 }), 602);
  assert.equal(kcalMismatch({ kcal: 600, protein: 30, carb: 80, fat: 18 }), null);
  assert.equal(kcalMismatch({ kcal: 60, protein: 30, carb: 80, fat: 18 }), 'low', 'a missing zero');
  assert.equal(kcalMismatch({ kcal: 6000, protein: 30, carb: 80, fat: 18 }), 'high', 'an extra zero');
  assert.equal(kcalMismatch({ kcal: 142, protein: 1.6, carb: 11.9, fat: 0 }), null, 'a can of beer (alcohol has calories of its own)');
  assert.equal(kcalMismatch({ kcal: 5, protein: 0, carb: 0, fat: 0 }), null, 'black coffee');
  const low = normalizeEstimatedFood({ name: 'x', unit: 'g', servingAmount: '400', values: { kcal: '60', protein: '30', carb: '80', fat: '18' } });
  assert.equal(low.ok, false);
  assert.match(low.errors[0], /602/, 'says what the macros add up to');
});

check('the estimate mark and the source travel with the food, and only when set', () => {
  const plain = normalizeLabelFood({ name: 'Sữa', unit: 'ml', basis: 'per100', values: { kcal: 60, protein: 3, carb: 5, fat: 3 } });
  assert.ok(!('estimated' in plain.food) && !('sourceRef' in plain.food));
  const shared = normalizeLabelFood({ ...labelFoodRaw({ name: 'Cơm tấm', unit: 'g', per100: { kcal: 150, protein: 7.5, carb: 20, fat: 4.5 }, estimated: true }), sourceRef: 'stu1/food9' });
  assert.equal(shared.food.estimated, true);
  assert.equal(shared.food.sourceRef, 'stu1/food9');
  assert.equal(normalizeLabelFood({ ...labelFoodRaw({ name: 'a', unit: 'g', per100: { kcal: 1, protein: 0, carb: 0, fat: 0 } }), sourceRef: 'x'.repeat(500) }).food.sourceRef.length, 120);
});

check('search, the logged food and the day total show it is an estimate', () => {
  const [item] = labelSearchItems([{ id: 'f1', mine: true, estimated: true, name: 'Cơm tấm', unit: 'g', per100: { kcal: 150, protein: 7.5, carb: 20, fat: 4.5 }, servingAmount: 400, servingLabel: '1 dĩa' }]);
  assert.equal(item.source, t('lp.est.source'));
  assert.equal(item.estimated, true);
  const entry = normalizeFoodEntry({ ...item, id: 'e1', meal: 'trua', amount: 400 });
  assert.equal(entry.estimated, true);
  assert.equal(dayTotals([entry]).estimated, true);
  assert.equal(entryAmountLabel(entry), '400 g · tự ước tính', 'not "from label": there is no label');
  const [product] = labelSearchItems([{ id: 'p1', mine: true, name: 'Sữa', unit: 'ml', per100: { kcal: 60, protein: 3, carb: 5, fat: 3 } }]);
  assert.ok(!('estimated' in product));
  const productEntry = normalizeFoodEntry({ ...product, id: 'e2', meal: 'sang', amount: 200 });
  assert.ok(!('estimated' in productEntry));
  assert.equal(dayTotals([productEntry]).estimated, false);
  assert.equal(entryAmountLabel(productEntry), '200 ml · theo nhãn');
});

check('David sees client estimates in the review list; one already shared is not offered again', () => {
  const mine = { id: 'f1', studentId: 's1', name: 'Cơm tấm', brand: '', unit: 'g', estimated: true, per100: {} };
  assert.equal(clientLabelFoodsForReview([mine], [], []).pending.length, 1);
  assert.equal(clientLabelFoodsForReview([mine], [{ name: 'cơm tấm', brand: '', unit: 'g' }], []).shared.length, 1);
  const page = read('label-foods.html');
  assert.match(page, /saveLabelFood\(coachUid, \{ \.\.\.labelFoodRaw\(food\), sourceRef: clientLabelFoodRef\(food\) \}\)/);
  assert.equal(clientLabelFoodRef(mine), 's1/f1');
  assert.match(page, /food\.estimated \? `<p><small class="lf-est-tag">\$\{t\('lp\.est\.source'\)\}<\/small><\/p>`/);
  assert.match(read('training-data.js'), /if \(!result\.food\.estimated\) data\.estimated = deleteField\(\);/, 'once David edits the numbers, the mark goes');
});

check('the client page follows the level: no save buttons on Basic, estimates only on Extended', () => {
  const page = read('nutrition.html');
  assert.match(page, /getStudentFoodAccess\(studentUid\)/);
  assert.match(page, /items\.length && flRights\.myDishes \?/);
  assert.match(page, /\$\{flRights\.products \? `<button type="button" class="cu-fl-btn" data-fl-myproduct>/);
  assert.match(page, /const estimate = flRights\.estimate \?/);
  assert.match(page, /function openMyProducts\(options = \{\}\) \{\n {2}if \(!flRights\.products\) return;/);
  const form = read('label-food-form.js');
  assert.match(form, /labelFoodFormMarkup\(\{ photo: rights\(\)\.photoLimit > 0 \}\)/, 'no photo box when photos are off');
  assert.match(form, /mode = options\.mode === 'estimate' && rights\(\)\.estimate \? 'estimate' : 'product';/);
  assert.match(read('training-data.js'), /raw\?\.estimated === true \? normalizeEstimatedFood\(raw\) : normalizeLabelFood\(raw\)/);
});

check('David sets it per client on the overview page, saved apart from the nutrition settings', () => {
  const page = read('overview.html');
  assert.match(page, /setStudentFoodAccess\(row\.student\.id, \{ level: form\.level\.value, photoLimit: Number\(form\.photoLimit\.value\) \}\)/);
  const data = read('training-data.js');
  assert.match(data, /setDoc\(doc\(db, 'students', studentUid, 'foodAccess', 'main'\), \{ \.\.\.clean, updatedAt: serverTimestamp\(\) \}\)/);
  for (const key of ['ov.fa.title', 'ov.fa.level.basic', 'ov.fa.level.standard', 'ov.fa.level.expanded', 'lp.est.intro', 'lp.err.photoOff']) {
    assert.notEqual(t(key, {}, 'vi'), key, key);
    assert.notEqual(t(key, {}, 'en'), key, key);
  }
});

console.log(`food-access: ${passed} passed`);
