// Run with:  node tests/measurement-sites.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEASURE_KEYS, MEASURE_SITES, cleanMeasurements, measureGroups } from '../measurement-sites.js';
import {
  measurementGroupSeries, measurementOverview, measurementSummary, measurementTrend, measurementsInRange, waistHipRatio,
} from '../progress-utils.js';
import { measureSectionMarkup, measurementsMarkup } from '../progress-views.js';
import { MEASURE_GUIDE } from '../progress-guides.js';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}

check('the sites cover every place the guide describes, grouped in the guide\'s order', () => {
  assert.deepEqual(measureGroups().map((entry) => entry.group), ['Ngực / Lưng', 'Tay', 'Bụng', 'Hông', 'Chân']);
  assert.deepEqual(measureGroups().find((entry) => entry.group === 'Bụng').sites.map((site) => site.label), ['Trên rốn 5cm', 'Ngang rốn', 'Dưới rốn 5cm']);
  assert.equal(MEASURE_SITES.length, 9);
  assert.equal(new Set(MEASURE_KEYS).size, 9, 'no key twice');
});

check('every group in the guide is a group of sites', () => {
  const headings = [...MEASURE_GUIDE.text.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
  assert.deepEqual(headings, measureGroups().map((entry) => entry.group));
});

check('the old waist number is the navel, so it stays the same field', () => {
  assert.equal(MEASURE_SITES.find((site) => site.key === 'waistCm').label, 'Ngang rốn');
});

check('blank sites are skipped and the typed ones are kept, rounded to a tenth', () => {
  assert.deepEqual(cleanMeasurements({ chestCm: '102,46', armLeftCm: '', armRightCm: null, waistCm: 84 }), { values: { chestCm: 102.5, waistCm: 84 }, error: '' });
});

check('nothing typed, or one number out of range, is refused with a clear message', () => {
  assert.equal(cleanMeasurements({}).error, 'Nhập ít nhất một số đo.');
  assert.equal(cleanMeasurements({ chestCm: '  ' }).error, 'Nhập ít nhất một số đo.');
  assert.equal(cleanMeasurements({ armLeftCm: 400 }).error, 'Nhập tay trái từ 10 đến 100 cm.');
  assert.equal(cleanMeasurements({ waistCm: 'abc' }).error, 'Nhập ngang rốn từ 30 đến 250 cm.');
  assert.deepEqual(cleanMeasurements({ chestCm: 100, hipsCm: 5 }).values, {}, 'one bad number saves nothing');
});

check('a site not in the list is ignored', () => {
  assert.deepEqual(cleanMeasurements({ chestCm: 100, evil: 1 }).values, { chestCm: 100 });
});

check('the limits in firestore.rules are the limits here', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  for (const site of MEASURE_SITES) {
    assert.ok(rules.includes(`validCm(data, '${site.key}', ${site.min}, ${site.max})`), `${site.key} ${site.min}-${site.max}`);
  }
  const listed = rules.match(/data\.keys\(\)\.hasAny\(\[([^\]]+)\]\)/)[1].split(',').map((key) => key.trim().replace(/'/g, ''));
  assert.deepEqual(listed, MEASURE_KEYS);
});

const at = (day) => new Date(`${day}T05:00:00Z`);
const logs = [
  { loggedAt: at('2026-10-05'), waistCm: 84, chestCm: 101 },
  { loggedAt: at('2026-09-20'), waistCm: 86, armLeftCm: 33 },
  { loggedAt: at('2026-09-01'), waistCm: 88 },
];

check('each site has its own trend, built only from the days it was measured', () => {
  assert.equal(measurementTrend(logs, 'waistCm').count, 3);
  assert.equal(measurementTrend(logs, 'waistCm').delta, -4);
  assert.equal(measurementTrend(logs, 'chestCm').count, 1);
  assert.equal(measurementTrend(logs, 'chestCm').delta, null);
  assert.equal(measurementTrend(logs, 'hipsCm').count, 0);
  assert.equal(measurementTrend(logs).latest.value, 84, 'the navel is the default site');
});

check('the overview lists only what has been measured, grouped, in the guide\'s order', () => {
  const overview = measurementOverview(logs);
  assert.deepEqual(overview.map((entry) => entry.group), ['Ngực / Lưng', 'Tay', 'Bụng']);
  assert.deepEqual(overview.find((entry) => entry.group === 'Bụng').rows.map((row) => row.site.key), ['waistCm']);
  assert.deepEqual(measurementOverview([]), []);
});

check('the measurements panel shows each site\'s latest and its change, and escapes what it prints', () => {
  const html = measurementsMarkup(measurementOverview(logs));
  assert.match(html, /<h4>Bụng<\/h4>/);
  assert.match(html, /Ngang rốn/);
  assert.match(html, /<strong>84 cm<\/strong>/);
  assert.match(html, /↓ 4 cm/);
  assert.match(html, /Tay trái/);
  assert.match(measurementsMarkup([]), /Chưa có số đo nào/);
  const hostile = measurementsMarkup([{ group: '<script>x</script>', rows: [{ site: { label: '<b>' }, trend: { count: 1, latest: { value: 1, day: '2026-10-05' }, delta: null, series: [] } }] }]);
  assert.doesNotMatch(hostile, /<script>|<b>/);
});

// Tổng quan số đo (2026-12-14): khoảng 4 tuần / 12 tuần / từ đầu, tính ngày 2026-12-14.
const TODAY = '2026-12-14';
const body = [
  { loggedAt: at('2026-12-12'), waistCm: 82, hipsCm: 98, armLeftCm: 34.5, armRightCm: 35, thighLeftCm: 56 },
  { loggedAt: at('2026-11-30'), waistCm: 83, armLeftCm: 34 },
  { loggedAt: at('2026-11-20'), waistCm: 84.5, hipsCm: 99, armLeftCm: 33.5, armRightCm: 35.5 },
  { loggedAt: at('2026-10-01'), waistCm: 88, hipsCm: 101, chestCm: 100 },
  { loggedAt: at('2026-09-01'), waistCm: 90, chestCm: 101, thighLeftCm: 57 },
];

check('a range keeps the measurements of its last 28 or 84 days, today included; "all" keeps every one', () => {
  assert.equal(measurementsInRange(body, '4w', TODAY).length, 3, '2026-11-17 onwards');
  assert.equal(measurementsInRange(body, '12w', TODAY).length, 4, '2026-09-22 onwards');
  assert.equal(measurementsInRange(body, 'all', TODAY).length, 5);
  assert.equal(measurementsInRange([{ loggedAt: at('2026-11-17') }], '4w', TODAY).length, 1, 'the 28th day back counts');
  assert.equal(measurementsInRange([{ loggedAt: at('2026-11-16') }], '4w', TODAY).length, 0);
});

check('summary: each site against its first measurement in the range; the total adds only sites measured twice', () => {
  const four = measurementSummary(body, '4w', TODAY);
  assert.equal(four.count, 3);
  assert.deepEqual([four.firstDay, four.lastDay], ['2026-11-20', '2026-12-12']);
  // eo −2,5; tay trái +1; tay phải −0,5; hông −1. Đùi trái chỉ 1 lần trong 4 tuần: không tính.
  assert.equal(four.total, -3);
  assert.deepEqual(four.totalSites.map((site) => site.key).sort(), ['armLeftCm', 'armRightCm', 'hipsCm', 'waistCm']);
  assert.deepEqual([four.biggestDrop.site.key, four.biggestDrop.delta], ['waistCm', -2.5]);
  assert.deepEqual([four.biggestGain.site.key, four.biggestGain.delta], ['armLeftCm', 1]);
  const all = measurementSummary(body, 'all', TODAY);
  // Từ đầu: eo 90→82 (−8), hông 101→98 (−3), ngực 101→100 (−1), đùi trái 57→56 (−1), tay trái +1, tay phải −0,5.
  assert.equal(all.total, -12.5);
  assert.equal(all.totalSites.length, 6);
  assert.deepEqual([all.biggestDrop.site.key, all.biggestDrop.delta], ['waistCm', -8]);
});

check('left and right are separate sites; a site never changed gives null, not 0; no data gives nulls', () => {
  const one = measurementSummary([{ loggedAt: at('2026-12-10'), armLeftCm: 34, armRightCm: 35 }], 'all', TODAY);
  assert.equal(one.total, null);
  assert.equal(one.biggestDrop, null);
  assert.equal(one.biggestGain, null);
  assert.equal(one.sites.length, 2, 'arms counted one by one');
  const empty = measurementSummary([], 'all', TODAY);
  assert.deepEqual([empty.count, empty.total, empty.waistHip, empty.firstDay], [0, null, null, null]);
  const flat = measurementSummary([{ loggedAt: at('2026-12-01'), waistCm: 80 }, { loggedAt: at('2026-12-10'), waistCm: 80 }], 'all', TODAY);
  assert.equal(flat.total, 0, 'a real zero stays zero');
  assert.equal(flat.biggestDrop, null);
});

check('waist-to-hip only from records that hold both, so the two are from the same day', () => {
  const wh = waistHipRatio(measurementsInRange(body, '4w', TODAY));
  assert.deepEqual([wh.first.day, wh.first.value, wh.latest.day, wh.latest.value, wh.count], ['2026-11-20', 0.85, '2026-12-12', 0.84, 2]);
  assert.equal(waistHipRatio([{ loggedAt: at('2026-12-01'), waistCm: 80 }, { loggedAt: at('2026-12-02'), hipsCm: 95 }]), null, 'different days: no ratio');
});

check('group series: change in cm since the group\'s first measurement in the range, averaged over the sites measured that day', () => {
  const lines = measurementGroupSeries(body, '4w', TODAY);
  assert.deepEqual(lines.map((line) => line.group), ['Tay', 'Bụng', 'Hông']);
  const arms = lines.find((line) => line.group === 'Tay').points;
  // 20/11: trái 0, phải 0 → 0; 30/11: trái +0,5 → 0,5; 12/12: trái +1, phải −0,5 → 0,25 → 0,3
  assert.deepEqual(arms.map((p) => [p.day, p.value]), [['2026-11-20', 0], ['2026-11-30', 0.5], ['2026-12-12', 0.3]]);
  assert.deepEqual(lines.find((line) => line.group === 'Bụng').points.map((p) => p.value), [0, -1.5, -2.5]);
  assert.ok(!lines.some((line) => line.group === 'Chân'), 'thigh measured once in 4 weeks: no line');
  assert.deepEqual(measurementGroupSeries([], 'all', TODAY), []);
});

check('the section: range buttons, summary, chart only with 2 measuring days, sites follow the range', () => {
  const html = measureSectionMarkup(body, '4w', TODAY);
  assert.match(html, /data-mo-range="4w" aria-pressed="true"/);
  assert.match(html, /data-mo-range="all" aria-pressed="false"/);
  assert.match(html, /Tổng thay đổi/);
  assert.match(html, /−3<small> cm<\/small>/);
  assert.match(html, /0,85 → 0,84/);
  assert.match(html, /<svg class="mo-chart"/);
  assert.doesNotMatch(html, /Ngực \/ Lưng<\/h4>/, 'chest was not measured in the last 4 weeks');
  assert.match(measureSectionMarkup(body, 'all', TODAY), /Ngực \/ Lưng<\/h4>/);
  const single = measureSectionMarkup([{ loggedAt: at('2026-12-10'), waistCm: 80 }], 'all', TODAY);
  assert.doesNotMatch(single, /<svg class="mo-chart"/);
  assert.match(single, /Cần ít nhất 2 ngày đo/);
  assert.match(measureSectionMarkup([{ loggedAt: at('2026-01-10'), waistCm: 80 }], '4w', TODAY), /Chưa có lần đo nào trong khoảng này/);
  assert.match(measureSectionMarkup([], 'all', TODAY), /Chưa có số đo nào/);
  assert.doesNotMatch(html, /color:\s*(green|red)|--dc-danger/, 'no good/bad colouring');
});

check('both pages draw the section from the shared module, read only', () => {
  const progress = readFileSync(new URL('../progress-photos.html', import.meta.url), 'utf8');
  const overview = readFileSync(new URL('../overview.html', import.meta.url), 'utf8');
  [progress, overview].forEach((page) => {
    assert.match(page, /measureSectionMarkup\(/);
    assert.match(page, /href="measurement-overview\.css"/);
  });
  assert.match(overview, /listBodyMeasurements\(student\.id/);
  assert.doesNotMatch(overview, /addBodyMeasurement|updateBodyMeasurement|deleteBodyMeasurement/, 'David only reads');
});

console.log(`measurement-sites: ${passed} passed`);
