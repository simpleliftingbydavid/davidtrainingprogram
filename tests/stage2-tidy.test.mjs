// Giai đoạn 2 "Tinh gọn" của audit UX/UI 2026-11-13 (David chốt 1a, 2a, 3a).
//   node tests/stage2-tidy.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { prescriptionVi, programSubtitleVi, programTitleVi, slotLabelVi } from '../template-labels-vi.js';
import { asVi } from './i18n-source.mjs';

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}
const read = (file) => asVi(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r/g, ''));

check('the sidebar carries no release label or English subtitle; only the coach sees the version', () => {
  const shell = read('app-shell.js');
  assert.doesNotMatch(shell, /app-shell-release|APP_RELEASE_LABEL|Training companion|Coach workspace/);
  assert.match(shell, /\$\{role === 'coach' \? `<div class="app-shell-version"><span>Phiên bản<\/span><b>\$\{appVersionLabel\(\)\}<\/b><\/div>` : ''\}/);
});

check("Home: David's note is the first card under the header, and is not drawn when empty", () => {
  const home = read('home.html');
  assert.match(home, /<div id="home-identity"><\/div>\n\s+<div id="card-note-host"><\/div>\n\n\s+<h2 class="cu-section"(?: data-i18n="[\w.]+")?>Việc hôm nay<\/h2>/);
  assert.equal(home.split('id="card-note-host"').length - 1, 1);
  assert.match(home, /\$\('card-note-host'\)\.innerHTML = notes\n\s+\? `<section class="cu-card cu-note"[\s\S]*?: '';/);
  assert.match(read('client-ui.css'), /#card-note-host:empty \{ display: none; \}/);
});

check('coach student page: three actions outside, the rest under "Thêm", delete last and apart', () => {
  const coach = read('coach.html');
  const start = coach.indexOf('<div class="student-actions">');
  const actions = coach.slice(start, coach.indexOf('<div class="detail-tabs"', start));
  const menuAt = actions.indexOf('<details class="student-more" id="student-more">');
  const outside = actions.slice(0, menuAt);
  const menu = actions.slice(menuAt);
  ['id="student-overview-link"', 'id="view-progress-photos-link"', 'id="nutrition-plan-link" href="#" class="btn btn-primary btn-compact"'].forEach((part) => assert.ok(outside.includes(part), part));
  assert.equal((outside.match(/btn-primary/g) || []).length, 1, 'một nút chính');
  ['id="detail-nickname-btn"', 'id="detail-category"', 'id="save-detail-category-btn"', 'href="nutrition-update.html"', 'id="delete-student-btn"']
    .forEach((part) => { assert.ok(menu.includes(part), part); assert.ok(!outside.includes(part), `${part} không nằm ngoài`); });
  assert.ok(menu.indexOf('class="student-more-danger"') > menu.indexOf('href="nutrition-update.html"'), 'nút xoá ở cuối');
  assert.match(menu, /<div class="student-more-danger">\n\s+<button id="delete-student-btn"/);
  assert.match(coach, /\.student-more-danger \{ width:100%; padding-top:12px; border-top:1px solid var\(--dc-border\); \}/);
  assert.match(coach, /<h2 style="font-size:var\(--dc-fs-xl\)">Xoá dữ liệu học viên\?<\/h2>/, 'bước xác nhận vẫn còn');
});

check('templates page: Vietnamese labels, numbers untouched, unknown text passes through', () => {
  assert.equal(slotLabelVi('Choose Squat Variant'), 'Chọn một biến thể squat');
  assert.equal(slotLabelVi('Choose Triceps Isolation 2'), 'Chọn một bài cô lập tay sau (2)');
  assert.equal(slotLabelVi('Choose Shrug Variation*'), 'Chọn một biến thể shrug*');
  assert.equal(slotLabelVi('Abs of Choice'), 'Bài bụng tự chọn');
  ['Leg Extension', 'Dips', 'Wrist Curls*', 'Choose Something New'].forEach((name) => assert.equal(slotLabelVi(name), name));
  assert.equal(prescriptionVi('3x10–20 @1> failure'), '3x10–20 @1>thất bại');
  assert.equal(prescriptionVi('3x4–8 @3–1'), '3x4–8 @3–1');
  assert.equal(programTitleVi('The MSP3 Bodybuilding 5-Day Program'), 'Chương trình tăng cơ MSP3 · 5 buổi');
  assert.equal(programSubtitleVi('Used during periods of minimal time.'), 'Dùng cho giai đoạn có rất ít thời gian tập.');
  const page = read('templates.html');
  const names = [...new Set([...page.matchAll(/^\s*\[\d+, '([^']*)'/gm)].map((m) => m[1]))];
  names.filter((name) => name.startsWith('Choose ')).forEach((name) => assert.notEqual(slotLabelVi(name), name, `${name} chưa có bản tiếng Việt`));
  assert.match(page, /escapeHtml\(slotLabelVi\(exercise\)\)\}<\/td><td>\$\{escapeHtml\(prescriptionVi\(rx\)\)\}/);
  assert.match(page, /source\.textContent = `Tên gốc: \$\{program\.title\}`;/);
  assert.match(page, /'Choose Squat Variant', '3x4–8 @3–1'/, 'dữ liệu gốc giữ nguyên văn');
});

check('wording: the retired words are gone from what people read (code comments aside)', () => {
  const root = new URL('..', import.meta.url);
  const files = readdirSync(root).filter((file) => (file.endsWith('.html') || file.endsWith('.js')) && file !== 'engine-test-harness.html')
    .concat(['functions/index.js', 'functions/review-alert-builder.js']);
  const shown = (text) => text.split('\n').filter((line) => !/^\s*(\/\/|\*|\/\*|<!--)/.test(line))
    .map((line) => { const [code, tail] = line.split(/ \/\/ (?=[^'"`]*$)/); return tail === undefined ? line : code; }).join('\n');
  files.forEach((file) => {
    const text = shown(read(file));
    assert.doesNotMatch(text, /[Kk]hách|KHÁCH/, `${file}: "khách"`);
    assert.doesNotMatch(text, /HLV/, `${file}: "HLV"`);
    assert.doesNotMatch(text, /Training companion|Coach workspace/, file);
  });
  assert.doesNotMatch(read('client.html'), /Ghi chú & feedback/);
  assert.match(read('client.html'), /Ghi chú & phản hồi/);
  assert.match(read('coach.html'), /<strong>Phản hồi mới<\/strong>/);
  assert.match(read('review-dashboard-utils.js'), /'exercise-feedback': 'Phản hồi'/, 'mã loại giữ nguyên, chỉ đổi nhãn');
  assert.match(read('history.html'), /<option value="feedback">Có phản hồi<\/option>/);
});

check('empty states say what is missing and offer the next step (stage 4)', () => {
  const components = read('components.css');
  assert.match(components, /\.dc-empty \{ padding:/);
  assert.match(components, /\.dc-empty-actions \{ display: flex;/);
  // Nút Dinh dưỡng và câu có "bữa ăn" chỉ hiện khi tính năng bật (tạm ngưng từ 2026-12-23).
  const next = /href="habits\.html">Mở thói quen<\/a>\$\{NUTRITION_ENABLED \? `<a class="dc-btn dc-btn-secondary" href="nutrition\.html">Mở dinh dưỡng<\/a>` : ''\}<\/div>/;
  const copy = /t\(NUTRITION_ENABLED \? 'workout\.noProgramCopy' : 'workout\.noProgramCopyPaused'\)/;
  for (const file of ['client.html', 'program.html']) {
    assert.match(read(file), next, file);
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), copy, file);
  }
  assert.match(read('client.html'), /<div class="dc-empty"><strong>Chưa có giáo án<\/strong>/, 'Tập luyện');
  const history = read('history.html');
  // C5: Lịch sử trống chỉ còn nút; dải navy đã nói "Chưa có buổi nào".
  assert.match(history, /<div class="dc-empty-actions history-start"><a class="dc-btn dc-btn-primary" href="client\.html">Vào Buổi tập<\/a><\/div>/);
  assert.match(history, /<strong>Không có buổi nào khớp<\/strong>[^']*id="history-clear-filters">Xoá tìm kiếm và bộ lọc<\/button>/);
  assert.match(history, /\$\('history-search'\)\.value = '';\n\s+\$\('history-filter'\)\.value = \$\('history-filter'\)\.options\[0\]\.value;/);
  const progress = read('progress-photos.html');
  assert.match(progress, /id="weight-empty-note"><strong>Chưa có số cân nào<\/strong>(?:<span[^>]*>)?[^<]*(?:<\/span>)?<div class="dc-empty-actions"><a class="dc-btn dc-btn-primary" href="nutrition\.html"[^>]*data-paused-href="home\.html">Ghi cân ở Dinh dưỡng<\/a>/);
  assert.match(progress, /body:not\(\.cu-progress\) \.dc-empty-actions \{ display:none; \}/, 'coach chỉ xem: không có nút của học viên');
  assert.doesNotMatch(progress, /Cân nặng &amp; số đo/, 'không nhắc tới tab đã bỏ');
  assert.match(read('progress-views.js'), /<strong>Chưa đủ dữ liệu sức mạnh<\/strong>Cần ít nhất 2 buổi tập có tạ/);
  assert.match(read('coach.html'), /Chưa có học viên trong nhóm này\. Thêm ở mục “\+ Thêm học viên” phía trên/);
  assert.match(read('program-library.html'), /Chưa có giáo án mẫu nào\. Bấm “\+ Lưu buổi từ học viên” ở trên/);
});

console.log(`STAGE2_TIDY_OK ${passed} passed`);
