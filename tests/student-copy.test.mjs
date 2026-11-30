// Rà chữ trang học viên theo skill frontend-design (2026-11-26): những chỗ đã sửa không quay lại.
//   node tests/student-copy.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; } catch (error) { console.error(`FAIL ${name}\n  ${error.message}`); process.exitCode = 1; }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { setLang, t } = await import('../i18n.js');

await check('progress page numbers follow the language (77,8 in Vietnamese, 77.8 in English)', async () => {
  assert.doesNotMatch(read('progress-views.js'), /fmtNumber\([^)]*\)[^;]*'en'\)/, 'no number forced to English');
  assert.match(read('progress-photos.html'), /<strong>\$\{kg\(l\.weight\)\} kg<\/strong>/);
  const { strengthMarkup } = await import('../progress-views.js');
  const row = { id: 'bench_press', name: 'BB Bench Press', first: { weight: 60 }, latest: { weight: 87.5 }, best: 87.5, gain: 27.5, sessions: 12, isRecord: true, series: [60, 87.5] };
  setLang('vi'); assert.match(strengthMarkup([row]), /87,5 kg/);
  setLang('en'); assert.match(strengthMarkup([row]), /87\.5 kg/);
  setLang('vi');
});

await check('"last time" hint reads the same with or without a previous set', () => {
  setLang('vi');
  assert.equal(t('workout.prev.none'), 'Buổi trước: chưa có');
  assert.match(t('workout.prev.kg', { kg: 25 }), /^Buổi trước: /);
  setLang('en');
  assert.equal(t('workout.prev.none'), 'Last time: none');
  assert.match(t('workout.prev.kg', { kg: 25 }), /^Last time: /);
  setLang('vi');
});

await check('error messages say what happened and what to do, never just "Lỗi"/"Error"', () => {
  for (const lang of ['vi', 'en']) {
    setLang(lang);
    for (const key of ['progress.saveError', 'progress.deleteError']) {
      const text = t(key, { error: 'x' });
      assert.doesNotMatch(text, /^(Lỗi|Error)/, `${lang} ${key}`);
      assert.match(text, /(thử lại|try again)/, `${lang} ${key}: how to fix`);
    }
    assert.doesNotMatch(t('progress.q.error'), /^(Lỗi|Error)$/);
    assert.equal(t('progress.q.error'), t('progress.uploadFailed'), 'one name for one failure');
  }
  setLang('vi');
});

await check('student Vietnamese uses one accent style (huỷ, tuỳ, xoá, khoẻ)', () => {
  const files = ['i18n-vi.js', 'i18n-vi-home.js', 'i18n-vi-workout.js', 'i18n-vi-program.js', 'i18n-vi-history.js', 'i18n-vi-nutrition.js', 'i18n-vi-habits.js', 'i18n-vi-progress.js', 'i18n-vi-foods.js'];
  for (const file of files) assert.doesNotMatch(read(file), /[Hh]ủy|[Tt]ùy|[Xx]óa|[Kk]hỏe/, file);
  assert.doesNotMatch(read('client.html'), />Hủy buổi tập|Rất khỏe/, 'the page text matches the dictionary');
});

await check('approved B1: no "→" at the end of text links (the from → to arrow in records stays)', () => {
  for (const file of ['i18n-vi-home.js', 'i18n-en-home.js', 'i18n-vi-workout.js', 'i18n-en-workout.js']) {
    assert.doesNotMatch(read(file), /'(home\.(habitsPick|openHabits|openNutrition|openProgress|logWeight)|workout\.xem_lich_su_tap)': '[^']*→'/, file);
  }
  assert.match(read('client.html'), />Xem lịch sử tập<\/a>/);
});

await check('approved C1: a first-time exercise says "Buổi trước: chưa có" once in the list view', () => {
  const html = read('client.html');
  assert.match(html, /const repeatNone = !previousSet && i > 1 && !previousSetForIndex\(currentPreviousPerformance, 1\);/);
  assert.match(html, /class="previous-set-weight\$\{repeatNone \? ' cu-prev-repeat' : ''\}"/);
  assert.match(read('client-workout.css'), /body\.client-ui:not\(\.cu-focus\) \.previous-set-weight\.cu-prev-repeat \{ visibility: hidden; \}/, 'kept in Focus, where one set shows at a time');
});

await check('approved C2: history sessions open with a chevron like the workout cards', () => {
  const css = read('client-history.css');
  assert.match(css, /body\.cu-history \.sess-summary::after \{ content: ''; [^}]*transform: rotate\(45deg\); \}/);
  assert.match(css, /body\.cu-history \.sess-card\[open\] \.sess-summary::after \{ content: ''; [^}]*transform: rotate\(-135deg\); \}/);
});

await check('approved B2: small titles inside white cards are sentence case, bold, navy', () => {
  const css = read('client-ui.css');
  assert.match(css, /body\.client-ui \.cu-card-head h3,[\s\S]*?body\.client-ui\.cu-progress \.compare-panel > strong,[\s\S]*?\{\n  font-family: var\(--font\); font-size: var\(--dc-fs-md\); font-weight: 800; letter-spacing: 0; text-transform: none; color: var\(--cu-navy\);/);
  assert.match(css, /body\.client-ui \.cu-wstats dt,[\s\S]*?\{ letter-spacing: 0; text-transform: none; \}/, 'small stat labels too');
  assert.match(css, /body\.client-ui \.cu-weighin-link b \{[^}]*text-transform: none; \}/, 'the weigh-in link keeps its orange, only the case changes');
});

await check('approved C3: the date field opens only from "Tập cho ngày khác?"; a draft from another day opens it', () => {
  const html = read('client.html');
  assert.match(html, /id="start-routine-btn"[^\n]*\n[^\n]*\n\s*<button type="button" class="cu-date-toggle" id="performed-date-toggle" aria-expanded="false" aria-controls="performed-date-row"/, 'Start stands right under the list, the toggle under it');
  assert.match(html, /<div class="cu-date-row" id="performed-date-row" hidden>/);
  assert.match(html, /showPerformedDateRow\(value !== localDateInputValue\(\)\);/);
  assert.doesNotMatch(html, /\$\('performed-date'\)\.value = (?!value;)/, 'every write goes through setPerformedDate');
  assert.match(read('i18n-vi-workout.js'), /'workout\.tap_ngay_khac': 'Tập cho ngày khác\?'/);
});

await check('second pass: B2 also covers dialogs and the measurement group labels', () => {
  const css = read('client-ui.css');
  assert.match(css, /body\.client-ui \.cancel-session-dialog \.eyebrow,\nbody\.client-ui \.exercise-notes-head \.eyebrow \{\n  font-family: var\(--font\);/);
  assert.match(css, /body\.client-ui \.cancel-session-dialog \.eyebrow::before,\nbody\.client-ui \.exercise-notes-head \.eyebrow::before \{ display: none; \}/);
  assert.match(css, /body\.client-ui\.cu-progress \.measure-input-group h4,\nbody\.client-ui\.cu-progress \.measure-group h4,\nbody\.client-ui\.cu-progress \.guide-angle h4 \{ letter-spacing: 0; text-transform: none; \}/);
  assert.match(read('i18n-vi-workout.js'), /'notes\.eyebrow': 'Nhật ký bài tập'/, 'case comes from CSS, not typed in capitals');
  assert.match(read('i18n-en-workout.js'), /'notes\.eyebrow': 'Exercise log'/);
});

await check('second pass: the coach-only "cancel reply" button stays hidden until the coach replies', () => {
  assert.match(read('style.css'), /\.exercise-notes-actions \.btn\[hidden\] \{ display:none; \}/);
});

await check('second pass: English fits at 360 px and units stay with their numbers', () => {
  assert.match(read('i18n-en-nutrition.js'), /'streak\.title': 'Meal streak: \{days\}'/);
  assert.match(read('i18n-vi-progress.js'), /tốt nhất \{best\}\\u00a0kg\{per\}/);
  assert.match(read('i18n-en-progress.js'), /best \{best\}\\u00a0kg\{per\}', other: '\{n\} sessions · best \{best\}\\u00a0kg\{per\}'/);
});

await check('approved B5: handbook part titles are sentence case, bold, navy', () => {
  assert.match(read('client-habits.css'), /body\.cu-habits \.hb-part h3 \{ font: 800 var\(--dc-fs-lg\)\/1\.25 var\(--font\); letter-spacing: 0; text-transform: none; color: var\(--cu-navy\); \}/);
});

await check('approved C4: every folding card opens with the same chevron as History', () => {
  const css = read('client-ui.css');
  assert.match(css, /body\.client-ui \.hb-section > summary::after,\nbody\.client-ui \.guide > summary::after,\nbody\.client-ui \.cu-fl-vit > summary::after \{ content: ''; [^}]*transform: rotate\(45deg\); \}/);
  assert.match(css, /body\.client-ui \.cu-fl-vit\[open\] > summary::after \{ content: ''; [^}]*transform: rotate\(-135deg\); \}/);
});

await check('approved C5: an empty History says it once and drops search and filters', () => {
  const html = read('history.html');
  assert.match(html, /const noSessionsYet = !allSessions\.length;\n\s+document\.querySelector\('\.history-toolbar'\)\.hidden = noSessionsYet;\n\s+document\.querySelector\('\.history-result-row'\)\.hidden = noSessionsYet;/);
  assert.match(html, /\.history-toolbar\[hidden\], \.history-result-row\[hidden\] \{ display:none; \}/);
  assert.doesNotMatch(html, /<strong>\$\{t\('history\.noSessions'\)\}<\/strong>/);
  assert.doesNotMatch(read('program.html'), /<div class="dc-empty"><strong>\$\{t\('workout\.noProgram'\)\}/);
});

await check('approved C6: the result shows the status as a tag and one explanation per exercise', () => {
  const html = read('client.html');
  assert.match(html, /<span class="outcome-title">\$\{escapeHtml\(name\)\} <span class="outcome-status">\$\{statusLabel\}<\/span><\/span>/);
  assert.match(html, /: bucketLine \|\| OUTCOME_MSG\[outcome\];/, 'the generic line only when there is no specific one');
  assert.doesNotMatch(html, /\$\{escapeHtml\(name\)\} — /);
});

await check('approved C7: English fits at 360 px on the Progress tabs and the Yesterday button', () => {
  assert.match(read('client-progress.css'), /body\.cu-progress \.cu-hero \.progress-tabs \{ grid-template-columns: repeat\(3, minmax\(max-content, 1fr\)\); \}/);
  assert.match(read('habits.html'), /\$\{t\('habits\.yesterday'\)\} · <span class="day-date">/);
  assert.match(read('client-habits.css'), /body\.cu-habits \.day-toggle \.day-date \{ white-space: nowrap; \}/);
});

await check('approved B6: the "Vào tập" buttons have no arrow, like the text links in B1', () => {
  assert.doesNotMatch(read('home.html'), /ARROW|M5 12h14M13 6l6 6-6 6/);
  assert.match(read('program.html'), /<span data-i18n="home\.go">Vào tập<\/span><\/a>/);
});

await check('approved: the Vietnamese handbook writes decimals with a comma', () => {
  const vi = read('habit-handbook.js');
  assert.match(vi, /phép tính là 1,01³⁶⁵ ≈ 37,8 —/);
  assert.doesNotMatch(vi, /\d\.\d+[³⁶⁵]|≈ \d+\.\d/, 'no dot decimals left in the Vietnamese text');
});

await check('round 3: "Buổi trước" shows the weight in the language format, like the rest of the workout screen', () => {
  const html = read('client.html');
  assert.match(html, /t\('workout\.prev\.kgReps', \{ kg: kg\(previousSet\.weight\), n: previousSet\.reps \}\)/);
  assert.match(html, /t\('workout\.prev\.kg', \{ kg: kg\(previousSet\.weight\) \}\)/);
});

await check('round 3 (B2): handbook formula labels are a bold navy title in sentence case for the student', () => {
  assert.match(read('client-habits.css'), /body\.cu-habits \.hb-formula > strong \{[^}]*text-transform: none;[^}]*color: var\(--cu-navy\);/);
});

await check('round 3: the weekly nutrition card has one title, "7 ngày gần nhất", not two', () => {
  const html = read('nutrition.html');
  assert.match(html, /<h2 class="cu-week-headline">\$\{t\('nu\.wk\.last7'\)\}<\/h2>/);
  assert.doesNotMatch(html, /<span class="eyebrow">\$\{t\('nu\.wk\.last7'\)\}<\/span>/);
});

await check('round 3: the RIR column title spans the button column so it wraps at most once at 360 px', () => {
  const html = read('client.html');
  assert.match(html, /<span class="small-note cu-head-rir">\$\{isRirScheme \? t\('workout\.head\.rir'\) : ''\}<\/span>`;/);
  assert.match(html, /\.set-row \.cu-head-rir \{ grid-column: span 2; \}/);
});

await check('approved B7: weight boxes start with the language number format and are read back the same way', () => {
  const html = read('client.html');
  assert.match(html, /value="\$\{escapeHtml\(weightInputText\(saved\?\.weight \?\? \(defaultWeight \|\| ''\)\)\)\}"/);
  assert.match(html, /function weightInputText\(value\) \{[\s\S]*?fmtNumber\(Number\(text\.replace\(',', '\.'\)\), \{ maxFrac: 4 \}\);/);
  assert.match(html, /const actual = Number\(normalizeSetNumber\(row\.querySelector\('\.set-weight'\)\?\.value\)\);/);
  assert.match(html, /weight: normalizeSetNumber\(row\.querySelector\('\.set-weight'\)\.value\),/, 'saving reads "37,5" as 37.5');
});

await check('B7 follow-up: the single-at-8 weight box takes "37,5" and is read as 37.5', async () => {
  const html = read('client.html');
  assert.match(html, /<input type="text" inputmode="decimal" autocomplete="off" data-stage5-single-weight value="\$\{escapeHtml\(weightInputText\(stage5DraftState\.singleAt8\?\.weight \?\? ''\)\)\}"/);
  assert.match(html, /const singleAt8 = \{ \.\.\.values\.singleAt8, weight: normalizeSetNumber\(values\.singleAt8\.weight\), rpe: normalizeSetNumber\(values\.singleAt8\.rpe\) \};/);
  assert.match(html, /<input type="text" inputmode="decimal" autocomplete="off" data-stage5-single-rpe value="\$\{escapeHtml\(weightInputText\(stage5DraftState\.singleAt8\?\.rpe \?\? ''\)\)\}"/);
  assert.match(read('session-entry-utils.js'), /const singleRpeText = normalizeSetNumber\(exercise\.stage5Raw\?\.singleAt8\?\.rpe\);/);
  assert.match(read('session-entry-utils.js'), /const singleWeightText = normalizeSetNumber\(exercise\.stage5Raw\?\.singleAt8\?\.weight\);/);
});

await check('B7 follow-up: a single-at-8 weight typed as "37,5" passes the save check', async () => {
  const { validateSessionExerciseInputs } = await import('../session-entry-utils.js');
  const base = { assignmentId: 'a1', exerciseId: 'e1', exerciseNameSnapshot: { vi: 'Squat' }, sets: [{ weight: '100', reps: '5', rir: '2' }] };
  const issuesFor = (weight) => validateSessionExerciseInputs([{ ...base, stage5Raw: { singleAt8: { weight, rpe: '8' } } }]).filter((x) => /Squat/.test(x) && /single|đơn|8/i.test(x));
  assert.deepEqual(issuesFor('37,5'), issuesFor('37.5'));
  const rpeIssues = (rpe) => validateSessionExerciseInputs([{ ...base, stage5Raw: { singleAt8: { weight: '100', rpe } } }]).filter((x) => /Squat/.test(x));
  assert.deepEqual(rpeIssues('8,5'), rpeIssues('8.5'), 'RPE "8,5" reads as 8.5');
});

await check('round 4: planned load lines and the single-at-8 hint use the language number format', () => {
  const html = read('client.html');
  assert.match(html, /function loadText\(assignment, weight, exercise = null\) \{\n  return [^\n]*`\$\{kg\(weight\)\} kg\$\{/);
  assert.match(html, /t\('workout\.s5\.single', \{ kg: kg\(single\.weight\) \}\)/);
  const history = read('history.html');
  assert.match(history, /import \{ fmtDate, fmtNumber, t \} from '\.\/i18n\.js';/);
  for (const pattern of [/t\('history\.sameLoad', \{ kg: kgNum\(sets\[0\]\.weight\)/, /t\('workout\.next\.pyramidSet', \{ i: i \+ 1, kg: kgNum\(s\.weight\)/, /t\('workout\.extra\.levelKg', \{ kg: kgNum\(log\.planned\.weight\)/]) {
    assert.match(history, pattern);
  }
});

await check('round 4 (C4 follow-up): the two link-style folds on Progress use the chevron, not the browser triangle', () => {
  const css = read('client-ui.css');
  for (const cls of ['weight-more', 'ms-earned']) {
    assert.match(css, new RegExp(`body\\.client-ui \\.${cls} > summary::-webkit-details-marker`), cls);
    assert.match(css, new RegExp(`body\\.client-ui \\.${cls}\\[open\\] > summary::after`), `${cls} open`);
  }
});

await check('round 4 (A): Vietnamese tone marks sit the same way across the student pages ("hoá", "khoẻ", "thoả")', () => {
  const oldStyle = /[ỏóòọõ]a(?![\wàáảãạ])|[ỏóòọõ]e(?!\w)|(?<![qQ])[ủúùụũ]y(?!\w)/;
  for (const file of ['habit-handbook.js', 'exercise-seed-data.js', 'i18n-vi-habits.js', 'i18n-vi-home.js', 'i18n-vi-workout.js', 'i18n-vi-nutrition.js', 'i18n-vi-progress.js', 'i18n-vi-history.js', 'i18n-vi-program.js']) {
    const hit = read(file).match(oldStyle);
    assert.equal(hit, null, `${file}: ${hit?.[0]}`);
  }
});

await check('B8: "+ Thêm món" is sentence case in the body font, like "Món gợi ý" beside it', () => {
  const rule = read('client-nutrition.css').match(/\.cu-fl-add \{[^}]*\}/)[0];
  assert.match(rule, /font: 700 var\(--dc-fs-md\) var\(--font\); letter-spacing: 0; text-transform: none;/);
  assert.doesNotMatch(rule, /uppercase|--font-display/);
});

await check('C8: the Program exercise rows use the thin chevron of C4, not the orange ▾/▴', () => {
  const css = read('client-program.css');
  assert.doesNotMatch(css, /content: "\\00a0[▾▴]"/);
  // The chevron rides on a no-break space so it never drops to a line of its own under a long name.
  assert.match(css, /\.cu-day-lifts > li\.has-how \.name::after \{ content: "\\00a0"; padding-right: 11px; background: url\("data:image\/svg\+xml[^"]*M1\.5 1\.5 6 6l4\.5-4\.5/);
  assert.match(css, /\.cu-day-lifts > li\.has-how > details\[open\] \.name::after \{ background-image: url\("data:image\/svg\+xml[^"]*M1\.5 6\.5 6 2l4\.5 4\.5/);
});

console.log(`STUDENT_COPY_OK ${passed} passed`);
