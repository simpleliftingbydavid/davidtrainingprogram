// Món mới cho chế độ tự ghi món, Mốc B (David, 2026-11-03): USDA, Bảng Úc, Bảng Na Uy.
//   node tests/nutrition-extra-foods.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FOODS, getFood } from '../nutrition-foods.js';
import {
  EXTRA_ENERGY_MISMATCHES, EXTRA_FOODS, EXTRA_NO_SOURCE, EXTRA_TRANSLATION_FIXES, FOOD_DATA_SOURCES, approvedExtraFoods, getExtraFood,
} from '../nutrition-foods-extra.js';
import { NUTRIENT_KEYS, foodNutrients } from '../nutrition-composition.js';
import { normalizeFoodEntry, searchFoods } from '../nutrition-food-log.js';
import { asVi } from './i18n-source.mjs';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}

const selected = JSON.parse(readFileSync(new URL('../scripts/foreign/selected.json', import.meta.url), 'utf8'));
const map = JSON.parse(readFileSync(new URL('../scripts/foreign/extra-map.json', import.meta.url), 'utf8'));

check('a good number of new foods, each with a source and its original id', () => {
  assert.ok(EXTRA_FOODS.length >= 150, `${EXTRA_FOODS.length} foods`);
  EXTRA_FOODS.forEach((food) => {
    assert.ok(['USDA', 'AU', 'NO', 'VN', 'JP'].includes(food.source.db), food.name);
    assert.ok(String(food.source.id).length > 0 && food.source.name, food.name);
    assert.ok(['PROTEIN', 'CARB', 'FAT', 'RAU', 'KHAC'].includes(food.group), food.name);
    assert.deepEqual(Object.keys(food.values).sort(), [...NUTRIENT_KEYS].sort(), food.name);
  });
});

check('no new food takes the name of an existing one; the meal generator\'s table is untouched', () => {
  const old = new Set(FOODS.map((food) => food.name));
  EXTRA_FOODS.forEach((food) => assert.ok(!old.has(food.name), food.name));
  assert.equal(FOODS.length, 73, '72 món cũ + thịt heo xay nạc 96:4 (David, 2026-11-16; bỏ 84:16 cùng ngày)');
  // Thịt heo xay: số đúng theo USDA SR Legacy (không có loại 90:10), chỉ để ghi bữa.
  const minced = Object.fromEntries(FOODS.filter((food) => food.name.startsWith('Thịt heo xay')).map((food) => [food.name, [food.group, food.kcal, food.protein, food.fat, food.carb]]));
  assert.deepEqual(minced, { 'Thịt heo xay nạc (96:4)': ['PROTEIN', 121, 21.1, 4, 0.2] });
  assert.equal(new Set(EXTRA_FOODS.map((food) => food.name)).size, EXTRA_FOODS.length);
});

check('a gap stays null, never zero', () => {
  const goat = getExtraFood('Thịt dê (sống)');
  assert.equal(goat.values.magnesium, null, 'USDA has no magnesium for goat');
  assert.ok(foodNutrients('Thịt dê (sống)', 100).missing.includes('magnesium'));
  EXTRA_FOODS.forEach((food) => Object.values(food.values).forEach((value) => assert.ok(value === null || (Number.isFinite(value) && value >= 0), food.name)));
});

check('Australian and Norwegian carbs are converted to the table\'s kind (with fibre), and said so', () => {
  const rambutan = getExtraFood('Chôm chôm');
  const row = selected.rows[`AU:${rambutan.source.id}`];
  assert.equal(rambutan.source.db, 'AU');
  assert.equal(rambutan.source.carbConverted, true);
  assert.equal(rambutan.values.carb, Math.round((row.values.carb + row.values.fiber) * 10) / 10);
  assert.equal(rambutan.values.kcal, row.values.kcal, 'kcal already converted from kJ by the extraction');
  assert.ok(EXTRA_FOODS.filter((food) => food.source.db === 'USDA').every((food) => !food.source.carbConverted));
});

check('the order of sources is kept: USDA first, the Australian table only where USDA has no fresh match', () => {
  Object.entries(map).filter(([name]) => !name.startsWith('_')).forEach(([name, entry]) => {
    if (entry.source === 'AU') assert.ok(entry.note && /USDA|Bảng Úc|Úc/.test(entry.note) || ['Kem dừa'].includes(name), `${name}: say why not USDA`);
  });
});

check('nothing new reaches the student before David approves it', () => {
  assert.equal(approvedExtraFoods().length, EXTRA_FOODS.filter((food) => food.approved).length);
  EXTRA_FOODS.filter((food) => !food.approved).forEach((food) => {
    assert.ok(!searchFoods(food.name).some((item) => item.name === food.name), `${food.name} must not be offered`);
  });
});

check('an entry already logged with a new food still reads, so a later change of approval loses nothing', () => {
  const entry = normalizeFoodEntry({ id: 'x', meal: 'sang', name: 'Nấm kim châm', grams: 100 });
  assert.ok(entry);
  assert.equal(Math.round(foodNutrients('Nấm kim châm', 100).values.kcal), getExtraFood('Nấm kim châm').values.kcal);
  assert.equal(getFood('Nấm kim châm'), null);
});

check('the review lists energy checks, translation fixes and foods without a source', () => {
  EXTRA_ENERGY_MISMATCHES.forEach((line) => assert.match(line, /kcal, ước theo đa chất \d+ kcal$/));
  assert.ok(EXTRA_TRANSLATION_FIXES.some(([name]) => name === 'Rau ngót'));
  assert.ok(EXTRA_NO_SOURCE.some(([names]) => /Rau ngót/.test(names)));
  const page = asVi(readFileSync(new URL('../nutrition-review.html', import.meta.url), 'utf8'));
  assert.match(page, /<h3>Món mới<\/h3>/);
  assert.match(page, /Bản dịch đã sửa/);
  assert.match(page, /Không có nguồn/);
});

check('the sources are named in the app, on the student page and on the review page', () => {
  assert.equal(FOOD_DATA_SOURCES.length, 6, 'thêm Viện Dinh dưỡng (2026-12-08), FNDDS (2026-12-10)');
  assert.match(FOOD_DATA_SOURCES[1], /Food Standards Australia New Zealand/);
  assert.match(FOOD_DATA_SOURCES[2], /Norwegian Food Composition Table 2022/);
  assert.match(FOOD_DATA_SOURCES[3], /Food Composition in Japan 2020/, 'bảng Nhật: sụn ức gà (2026-11-04)');
  const student = asVi(readFileSync(new URL('../nutrition.html', import.meta.url), 'utf8'));
  assert.match(student, /Nguồn số liệu: \$\{FOOD_DATA_SOURCES\.map\(\(s\) => escapeHtml\(sourceText\(s\)\)\)\.join\(' · '\)\}/);
});

check('the original spreadsheets are not in the repository', () => {
  const ignored = readFileSync(new URL('../scripts/foreign/selected.json', import.meta.url), 'utf8');
  assert.ok(ignored.length < 50000, 'only the selected rows are kept');
});

// Nguyên liệu Claude thêm 2026-11-10 cho công thức món ăn ngoài: David duyệt cùng ngày.
const PROPOSED_2026_11_10 = ['Bột mì đa dụng', 'Gạo trắng (sống)', 'Nước ngọt cola', 'Bia thường', 'Trà đen (pha)', 'Lòng non heo (sống)', 'Bao tử heo (sống)', 'Tim heo (sống)'];
check('David approved every new food (2026-11-03 and the 2026-11-10 ingredients): the student can pick them', () => {
  assert.equal(approvedExtraFoods().length, EXTRA_FOODS.length);
  PROPOSED_2026_11_10.forEach((name) => assert.equal(EXTRA_FOODS.find((food) => food.name === name)?.approved, true, name));
  assert.ok(searchFoods('kim cham').some((item) => item.name === 'Nấm kim châm' && item.source === 'Nguồn: USDA'));
  assert.ok(searchFoods('chom chom').some((item) => item.name === 'Chôm chôm' && item.source === 'Nguồn: Úc'));
});

check('renamed food: the plain minced pork is "Thịt heo xay thường (sống)"; meals logged under the old name still resolve', () => {
  const current = getExtraFood('Thịt heo xay thường (sống)');
  assert.ok(current, 'tên mới có trong bảng');
  assert.equal(getExtraFood('Thịt heo xay (sống)'), current, 'tên cũ trỏ đúng món');
  assert.equal(EXTRA_FOODS.filter((food) => food.name === 'Thịt heo xay (sống)').length, 0, 'không còn dòng mang tên cũ');
  assert.equal(current.source.id, '167902');
  assert.deepEqual([current.values.kcal, current.values.protein, current.values.fat], [263, 16.9, 21.2], 'số liệu không đổi');
});

check('pickled mustard greens (David, 2026-12-08): Vietnamese table, code 4116, per 100 g as eaten, students can find it', () => {
  const food = getExtraFood('Dưa cải chua');
  assert.ok(food, 'có món');
  assert.equal(food.approved, true);
  assert.equal(food.group, 'RAU');
  assert.deepEqual(food.source, { db: 'VN', id: '4116', name: 'Dưa cải bẹ (Mustard green, pickled with salt)', carbConverted: true });
  const { kcal, protein, carb, fat, fiber, sodium } = food.values;
  // Bảng Viện tính carb không gồm chất xơ (4,5 g); app ghi carb gồm chất xơ như USDA: 4,5 + 2,1 (sửa 2026-12-09).
  assert.deepEqual([kcal, protein, carb, fat, fiber], [25, 1.8, 6.6, 0, 2.1]);
  assert.equal(sodium, null, 'bảng không có natri: để trống, không đoán');
  assert.ok(Math.abs(4 * protein + 4 * (carb - fiber) + 9 * fat - kcal) / kcal < 0.15, 'calo khớp đạm, carb, béo');
  assert.ok(searchFoods('cải chua').some((item) => item.name === 'Dưa cải chua'));
  assert.ok(searchFoods('dua cai').some((item) => item.name === 'Dưa cải chua'), 'gõ không dấu');
  assert.match(FOOD_DATA_SOURCES[4], /Viện Dinh dưỡng Quốc gia/);
});

// 106 món từ bảng in trong sách "Chỉ dẫn của cơ bắp" (David, 2026-12-09). Sách chép bảng Viện Dinh dưỡng;
// số liệu lấy từ trang Viện theo mã, món trùng với bảng sẵn có đã bỏ.
const NIN_BOOK_2026_12_09 = {
  'Thịt bò loại I (sống)': ['7003', 118, 21, 0, 3.8],
  'Cá lóc (sống)': ['8022', 97, 18.2, 0, 2.7],
  'Trứng vịt lộn': ['9010', 182, 13.6, 4, 12.4],
  'Bánh bao chay': ['1038', 221, 6.1, 48.5, 0.5],
  'Nem chua': ['7073', 125, 20.7, 3.2, 3.3],
};
check('foods from the Vietnamese table (David, 2026-12-09): official code, per 100 g, carbs include fibre, students can find them', () => {
  const batch = EXTRA_FOODS.filter((food) => food.source.db === 'VN' && food.note.includes('2026-12-09'));
  assert.equal(batch.length, 106);
  batch.forEach((food) => {
    assert.equal(food.approved, true, food.name);
    ['kcal', 'protein', 'carb', 'fat'].forEach((k) => assert.ok(Number.isFinite(food.values[k]), `${food.name} ${k}`));
    if (food.values.fiber > 0) assert.equal(food.source.carbConverted, true, food.name);
  });
  Object.entries(NIN_BOOK_2026_12_09).forEach(([name, [id, kcal, protein, carb, fat]]) => {
    const food = getExtraFood(name);
    assert.equal(food.source.id, id, name);
    assert.deepEqual([food.values.kcal, food.values.protein, food.values.carb, food.values.fat], [kcal, protein, carb, fat], name);
  });
  ['Thịt chó', 'Sữa mẹ', 'Lươn', 'Ba khía', 'Phèo heo'].forEach((word) => assert.ok(!EXTRA_FOODS.some((food) => food.name.startsWith(word)), `${word}: David chose to leave it out`));
  assert.ok(searchFoods('ca loc').some((item) => item.name === 'Cá lóc (sống)'), 'gõ không dấu');
  assert.ok(searchFoods('lạp xưởng').some((item) => item.name === 'Lạp xưởng'));
});

check('pork belly stays on USDA; the leaner Vietnamese cut is its own food (David, 2026-12-10)', () => {
  assert.deepEqual([FOODS.find((food) => food.name === 'Thịt heo ba chỉ').kcal], [518], 'ba chỉ giữ số USDA 167812');
  const half = getExtraFood('Thịt heo nửa nạc nửa mỡ (sống)');
  assert.equal(half.source.db, 'VN');
  assert.equal(half.source.id, '7018');
  assert.deepEqual([half.values.kcal, half.values.protein, half.values.carb, half.values.fat], [260, 16.5, 0, 21.5]);
  assert.ok(searchFoods('nua nac nua mo').some((item) => item.name === half.name), 'gõ không dấu');
});

// 40 món đã nấu / đồ ăn nhanh từ USDA FNDDS 2021–2023 (David duyệt 2026-12-10). Mã là fdcId của FNDDS.
check('cooked dishes and fast food from USDA FNDDS (David, 2026-12-10): fdcId, per 100 g, sample portion in the note', () => {
  const batch = EXTRA_FOODS.filter((food) => food.source.name.startsWith('FNDDS: '));
  assert.equal(batch.length, 40);
  batch.forEach((food) => {
    assert.equal(food.source.db, 'USDA', food.name);
    assert.equal(food.approved, true, food.name);
    assert.ok(!food.source.carbConverted, food.name);
    assert.match(food.note, /FNDDS 2021–2023, mã món \d{8}\. Khẩu phần mẫu USDA: .+ = [\d.]+ g/, food.name);
    ['kcal', 'protein', 'carb', 'fat'].forEach((k) => assert.ok(Number.isFinite(food.values[k]), `${food.name} ${k}`));
  });
  const fries = getExtraFood('Khoai tây chiên que (cửa hàng)');
  assert.deepEqual([fries.values.kcal, fries.values.protein, fries.values.carb, fries.values.fat], [312, 3.4, 41.4, 14.7]);
  const curry = getExtraFood('Cà ri gà (kiểu Ấn - Mỹ)');
  assert.deepEqual([curry.values.kcal, curry.values.protein, curry.values.carb, curry.values.fat], [107, 6.5, 6.5, 6.5]);
  assert.ok(searchFoods('ga ran').some((item) => item.name.startsWith('Gà rán')), 'gõ không dấu');
  assert.ok(searchFoods('pizza').some((item) => item.name === 'Pizza pepperoni (cửa hàng, đế vừa)'));
  assert.match(FOOD_DATA_SOURCES[5], /FNDDS 2021–2023/);
});

console.log(`NUTRITION_EXTRA_FOODS_OK ${passed} passed`);
