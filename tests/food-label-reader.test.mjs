// Đọc ảnh nhãn dinh dưỡng (2026-11-17): chuẩn hoá kết quả Claude, kiểm tra ảnh, giới hạn lượt/ngày,
// lời gọi API (qua SDK với fetch giả), không lưu ảnh, và phần web (thu nhỏ ảnh, báo lỗi, tóm tắt).
//   node tests/food-label-reader.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../functions/package.json', import.meta.url));
const reader = require('./food-label-reader.js');
const Anthropic = require('@anthropic-ai/sdk');
const { scaledSize, readErrorText, readingSummary, MAX_EDGE } = await import('../label-photo-reader.js');
const { normalizeLabelFood } = await import('../nutrition-label-foods.js');

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const amount = (value, unit) => ({ amount: value, unit });
const emptyValues = () => Object.fromEntries([...reader.LABEL_KEYS, 'salt'].map((key) => [key, null]));

// 2026-12-04: Claude API từ chối khuôn có hơn 16 trường null/anyOf ("too many parameters with union types").
await check('the label schema stays within the API limit of 16 union-typed fields', () => {
  let unions = 0;
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node.anyOf) || Array.isArray(node.type)) unions++;
    Object.values(node).forEach(walk);
  };
  walk(reader.LABEL_SCHEMA);
  assert.ok(unions <= 16, `${unions} union-typed fields`);
});

await check('nutrients come back as a list; missing ones are left out, the first entry wins', () => {
  const out = reader.normalizeLabelReading({
    unit: 'ml', basis: 'per100',
    values: [{ nutrient: 'kcal', amount: 63, unit: 'kcal' }, { nutrient: 'calcium', amount: 0.12, unit: 'g' }, { nutrient: 'kcal', amount: 999, unit: 'kcal' }, { nutrient: 'salt', amount: 0.1, unit: 'g' }],
  });
  assert.equal(out.values.kcal, 63);
  assert.equal(out.values.calcium, 120);
  assert.equal(out.values.sodium, 40, 'salt 0.1 g → sodium 40 mg');
  assert.equal(out.values.fiber, null);
});

await check('a per-100 ml milk label comes back as form values in the app units', () => {
  const out = reader.normalizeLabelReading({
    nutritionTableFound: true, productNameFound: true, name: '  Sữa tươi   không đường ', brand: 'Vinamilk', unit: 'ml', basis: 'per100',
    servingLabel: '1 hộp 180 ml', servingAmount: 180,
    values: { ...emptyValues(), kcal: amount(63, 'kcal'), protein: amount(3.2, 'g'), carb: amount(4.8, 'g'), fat: amount(3.4, 'g'),
      sodium: amount(45, 'mg'), calcium: amount(0.12, 'g') },
  });
  assert.deepEqual(out.fields, { name: 'Sữa tươi không đường', brand: 'Vinamilk', unit: 'ml', basis: 'per100', servingLabel: '1 hộp 180 ml', servingAmount: 180 });
  assert.equal(out.values.kcal, 63);
  assert.equal(out.values.calcium, 120, 'g → mg');
  assert.equal(out.values.fiber, null, 'not on the label: left empty, not 0');
  assert.deepEqual(out.converted, [{ key: 'calcium', from: 'g', to: 'mg' }]);
  // The form check the save uses accepts what was read.
  const result = normalizeLabelFood({ ...out.fields, values: out.values });
  assert.equal(result.ok, true, JSON.stringify(result.errors));
});

await check('kJ becomes kcal, salt becomes sodium, mg of fiber becomes g', () => {
  const out = reader.normalizeLabelReading({
    nutritionTableFound: true, productNameFound: false, name: null, brand: null, unit: 'g', basis: 'per100', servingLabel: null, servingAmount: null,
    values: { ...emptyValues(), kcal: amount(1674, 'kJ'), protein: amount(20, 'g'), carb: amount(50, 'g'), fat: amount(10, 'g'), fiber: amount(3000, 'mg'), salt: amount(1.25, 'g') },
  });
  assert.equal(out.values.kcal, 400.1);
  assert.equal(out.values.sodium, 500);
  assert.equal(out.values.fiber, 3);
  assert.deepEqual(out.converted.map((item) => item.from).sort(), ['kJ', 'mg', 'salt']);
  assert.equal(out.found.name, false);
});

await check('a per-serving number that is too high per 100 g is dropped for the user to type', () => {
  const out = reader.normalizeLabelReading({
    nutritionTableFound: true, productNameFound: true, name: 'Whey', brand: 'X', unit: 'g', basis: 'perServing', servingLabel: '1 muỗng 30 g', servingAmount: 30,
    values: { ...emptyValues(), kcal: amount(120, 'kcal'), protein: amount(24, 'g'), carb: amount(3, 'g'), fat: amount(1.5, 'g'), sodium: amount(13000, 'mg') },
  });
  assert.equal(out.values.protein, 24, 'kept as printed for the form; the form scales per serving');
  assert.equal(out.values.sodium, null);
  assert.deepEqual(out.dropped, ['sodium']);
});

await check('bad readings never become numbers', () => {
  const out = reader.normalizeLabelReading({ values: { ...emptyValues(), kcal: amount(-5, 'kcal'), protein: amount(Number.NaN, 'g'), carb: { amount: 5, unit: 'oz' } } });
  assert.equal(out.values.kcal, null);
  assert.equal(out.values.protein, null);
  assert.equal(out.values.carb, null);
  assert.deepEqual(out.found, { table: false, name: false });
});

await check('only 1 or 2 small JPEG/PNG/WebP images are accepted', () => {
  const ok = { mediaType: 'image/jpeg', data: 'QUJD' };
  assert.equal(reader.validateImages([ok]).length, 1);
  assert.equal(reader.validateImages([ok, ok]).length, 2);
  for (const bad of [[], [ok, ok, ok], [{ mediaType: 'image/gif', data: 'QUJD' }], [{ mediaType: 'image/jpeg', data: 'not base64!' }],
    [{ mediaType: 'image/jpeg', data: 'A'.repeat(7 * 1024 * 1024 + 1) }], 'x']) {
    assert.throws(() => reader.validateImages(bad), (error) => error.code === 'invalid-argument');
  }
});

await check('10 reads a day per person, counted in Vietnam time', async () => {
  const store = new Map();
  const db = {
    collection: (name) => ({ doc: (id) => ({ path: `${name}/${id}` }) }),
    runTransaction: async (fn) => fn({
      get: async (ref) => ({ exists: store.has(ref.path), data: () => store.get(ref.path) }),
      set: (ref, value) => store.set(ref.path, { ...(store.get(ref.path) || {}), ...value }),
    }),
  };
  const morning = new Date('2026-11-17T01:00:00Z');
  for (let i = 1; i <= 10; i++) assert.equal((await reader.reserveRead(db, 'u1', morning)).used, i);
  await assert.rejects(reader.reserveRead(db, 'u1', morning), (error) => error.code === 'resource-exhausted');
  assert.equal((await reader.reserveRead(db, 'u2', morning)).used, 1, 'per person');
  assert.equal((await reader.reserveRead(db, 'u1', new Date('2026-11-17T17:30:00Z'))).used, 1, 'a new Vietnam day (00:30 on the 18th)');
  assert.equal(reader.MAX_READS_PER_DAY, 10);
  assert.ok([...store.keys()].every((key) => key.startsWith('labelReadUsage/')));
});

await check('the request to Claude: Opus 5.5, images then instructions, a fixed JSON schema', async () => {
  const request = reader.buildRequest([{ mediaType: 'image/jpeg', data: 'QUJD' }]);
  assert.equal(request.model, 'claude-opus-5-5');
  assert.equal(request.output_config.format.type, 'json_schema');
  assert.equal(request.messages[0].content[0].type, 'image');
  assert.equal(request.messages[0].content.at(-1).type, 'text');
  assert.ok(!('thinking' in request) && !('temperature' in request) && !('tool_choice' in request));
  // Through the real SDK with a fake network: the body sent is what we built.
  let sent = null;
  const fakeFetch = async (url, init) => {
    sent = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({
      id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', stop_sequence: null,
      usage: { input_tokens: 2500, output_tokens: 200 },
      content: [{ type: 'text', text: JSON.stringify({ nutritionTableFound: true, productNameFound: false, name: null, brand: null, unit: 'g', basis: 'per100', servingLabel: null, servingAmount: null, values: { ...emptyValues(), kcal: amount(100, 'kcal') } }) }],
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const client = new Anthropic({ apiKey: 'test-key', fetch: fakeFetch, maxRetries: 0 });
  const response = await client.beta.messages.create(request);
  assert.ok(sent.url.endsWith('/v1/messages?beta=true') || sent.url.includes('/v1/messages'));
  assert.equal(sent.body.model, 'claude-opus-5-5');
  assert.equal(sent.body.messages[0].content[0].source.media_type, 'image/jpeg');
  assert.deepEqual(sent.body.output_config.format, request.output_config.format);
  const parsed = reader.parseResponse(response);
  assert.equal(reader.normalizeLabelReading(parsed).values.kcal, 100);
  assert.throws(() => reader.parseResponse({ stop_reason: 'refusal', content: [] }), (error) => error.code === 'failed-precondition');
});

await check('photos are never stored or logged by the Cloud Function', () => {
  const source = read('functions/index.js');
  const block = source.slice(source.indexOf('exports.readFoodLabel'));
  assert.ok(block.length > 100);
  assert.ok(!/images[^;]*\.(set|add|update|create)\(|storage|bucket|getStorage\(\)\./i.test(block), 'no write of images');
  for (const log of block.match(/console\.(log|error)\([^;]*\);/g) || []) assert.ok(!/images\b(?!\.length|:)|\.data\b|\braw\b|\bparsed\b/.test(log.replace('images: images.length', '')), log);
  assert.match(block, /secrets: \[ANTHROPIC_API_KEY\]/);
  assert.ok(!/sk-ant-/.test(source), 'no key in the code');
});

await check('web: photos shrink to a 1568 px long edge, errors read plainly, the summary counts the fields', () => {
  assert.equal(MAX_EDGE, 1568);
  assert.deepEqual(scaledSize(4032, 3024), { width: 1568, height: 1176 });
  assert.deepEqual(scaledSize(800, 600), { width: 800, height: 600 });
  assert.match(readErrorText({ code: 'functions/resource-exhausted', details: { limit: 10 } }), /10/);
  for (const code of ['invalid-argument', 'failed-precondition', 'unavailable', 'not-found', 'unauthenticated', 'weird']) {
    assert.ok(readErrorText({ code: `functions/${code}` }).length > 10, code);
  }
  assert.match(readingSummary({ found: { table: true, name: true }, converted: [{ key: 'kcal', from: 'kJ' }], dropped: [] }, 7), /7.*kJ/s);
  assert.ok(readingSummary({ found: { table: false, name: false } }, 0).length > 10);
});

await check('Claude replies that give no numbers are told apart, with a short reason the server can log', () => {
  const reasonOf = (response) => { try { reader.parseResponse(response); return null; } catch (error) { return [error.code, error.reason]; } };
  const good = JSON.stringify({ nutritionTableFound: false, productNameFound: false, name: null, brand: null, unit: null, basis: null, servingLabel: null, servingAmount: null, values: emptyValues() });
  assert.deepEqual(reasonOf({ stop_reason: 'refusal', content: [] }), ['failed-precondition', 'refused']);
  assert.deepEqual(reasonOf({ stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"nutritionTableFound": tr' }] }), ['internal', 'truncated']);
  assert.deepEqual(reasonOf({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }] }), ['internal', 'empty']);
  assert.deepEqual(reasonOf({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] }), ['internal', 'badJson']);
  // A thinking block before the text (Opus 5.5 always thinks) is fine.
  assert.equal(reasonOf({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: good }] }), null);
  // Room for the thinking that Opus 5.5 always does before the JSON.
  assert.ok(reader.buildRequest([{ mediaType: 'image/jpeg', data: 'QUJD' }]).max_tokens >= 16000);
});

await check('the Cloud Function sends the reason along and turns unexpected errors into "server", never into "unreadable"', () => {
  const source = read('functions/index.js');
  assert.match(source, /throw new HttpsError\(error\.code === 'failed-precondition' \? 'failed-precondition' : 'internal', 'unreadable', \{ reason \}\);/);
  assert.match(source, /if \(error instanceof HttpsError\) throw error;/);
  assert.match(source, /throw new HttpsError\('internal', 'server', \{ reason: 'server' \}\);/);
  assert.match(source, /console\.error\('readFoodLabel: unreadable', \{ uid, reason, stopReason:/);
});

await check('web: "internal" is split into unreadable / server error / cannot reach the reader', () => {
  const unreadable = readErrorText({ code: 'functions/failed-precondition' });
  // The function answered: it read the photo but found no numbers (new server with a reason, and the server deployed today).
  for (const reason of ['refused', 'truncated', 'empty', 'badJson']) assert.equal(readErrorText({ code: 'functions/internal', message: 'unreadable', details: { reason } }), unreadable, reason);
  assert.equal(readErrorText({ code: 'functions/internal', message: 'unreadable' }), unreadable);
  // Unexpected server error.
  const server = readErrorText({ code: 'functions/internal', message: 'server', details: { reason: 'server' } });
  assert.notEqual(server, unreadable);
  assert.equal(readErrorText({ code: 'functions/internal', message: 'INTERNAL' }), server);
  // What the Firebase SDK gives when the browser cannot reach the function at all (not deployed, CORS, offline).
  const offline = readErrorText({ code: 'functions/internal', message: 'internal' });
  assert.notEqual(offline, unreadable);
  assert.notEqual(offline, server);
  for (const key of ['lp.err.server', 'lp.err.offline']) {
    assert.match(read('i18n-vi-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), key);
    assert.match(read('i18n-en-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), key);
  }
});

// 2026-12-03: mọi lỗi Claude API từng hiện "đang bận". Giờ tách key/cài đặt, hết tiền, bận thật; lượt được trả lại.
const apiError = async (status, body, headers = {}) => {
  const client = new Anthropic({
    apiKey: 'test-key', maxRetries: 0,
    fetch: async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } }),
  });
  try { await client.beta.messages.create(reader.buildRequest([{ mediaType: 'image/jpeg', data: 'QUJD' }])); } catch (error) { return error; }
  throw new Error('no error thrown');
};
const errBody = (type, message) => ({ type: 'error', error: { type, message } });

await check('Claude API errors (real SDK errors from a fake network) are told apart: setup, billing, busy', async () => {
  const cases = [
    [401, errBody('authentication_error', 'invalid x-api-key'), 'failed-precondition', 'config'],
    [403, errBody('permission_error', 'Your API key does not have permission to use the specified resource.'), 'failed-precondition', 'config'],
    [400, errBody('invalid_request_error', 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'), 'failed-precondition', 'billing'],
    [400, errBody('invalid_request_error', 'output_config: Extra inputs are not permitted'), 'failed-precondition', 'config'],
    [404, errBody('not_found_error', 'model: claude-opus-5-5'), 'failed-precondition', 'config'],
    [429, errBody('rate_limit_error', 'Number of request tokens has exceeded your per-minute rate limit'), 'unavailable', 'busy'],
    [529, errBody('overloaded_error', 'Overloaded'), 'unavailable', 'busy'],
    [500, errBody('api_error', 'Internal server error'), 'unavailable', 'busy'],
  ];
  for (const [status, body, code, reason] of cases) {
    const failure = reader.classifyApiError(await apiError(status, body));
    assert.deepEqual([failure.code, failure.reason], [code, reason], `${status} ${body.error.message}`);
    assert.equal(failure.log.status, status);
    assert.equal(failure.log.type, body.error.type, 'the API error type is logged (not the generic "error")');
    assert.equal(failure.log.message, body.error.message);
  }
  // No answer at all (network down, timeout): busy.
  const offline = new Anthropic({ apiKey: 'test-key', maxRetries: 0, fetch: async () => { throw new TypeError('fetch failed'); } });
  const connection = await offline.beta.messages.create(reader.buildRequest([{ mediaType: 'image/jpeg', data: 'QUJD' }])).catch((error) => error);
  assert.deepEqual([reader.classifyApiError(connection).code, reader.classifyApiError(connection).reason], ['unavailable', 'busy']);
  // The log never holds the key.
  assert.ok(!JSON.stringify(reader.classifyApiError(await apiError(401, errBody('authentication_error', 'invalid x-api-key')))).includes('test-key'));
});

await check('a failed Claude call gives the read back; a reply from Claude (even unreadable) keeps it used', async () => {
  const store = new Map();
  const db = {
    collection: (name) => ({ doc: (id) => ({ path: `${name}/${id}` }) }),
    runTransaction: async (fn) => fn({
      get: async (ref) => ({ exists: store.has(ref.path), data: () => store.get(ref.path) }),
      set: (ref, value) => store.set(ref.path, { ...(store.get(ref.path) || {}), ...value }),
    }),
  };
  const now = new Date('2026-12-03T03:00:00Z');
  for (let i = 0; i < 10; i++) { await reader.reserveRead(db, 'u1', now); await reader.releaseRead(db, 'u1', now); }
  assert.equal((await reader.reserveRead(db, 'u1', now)).used, 1, '10 failed calls did not use up the day');
  assert.equal((await reader.releaseRead(db, 'u1', now)).used, 0);
  assert.equal((await reader.releaseRead(db, 'u1', now)).used, 0, 'never below zero');
  assert.equal((await reader.releaseRead(db, 'nobody', now)).used, 0, 'nothing to give back');
  const source = read('functions/index.js');
  const block = source.slice(source.indexOf('async function readFoodLabelFor'));
  assert.match(block, /const now = new Date\(\);\n  try \{ quota = await foodLabel\.reserveRead\(db, uid, now, limit\); \}/);
  assert.match(block, /const failure = foodLabel\.classifyApiError\(error\);[\s\S]*?await foodLabel\.releaseRead\(db, uid, now\);[\s\S]*?throw new HttpsError\(failure\.code, 'api', \{ reason: failure\.reason \}\);/);
  // releaseRead only in the Claude-call catch: an unreadable reply was a real (paid) read.
  assert.equal(block.split('releaseRead').length - 1, 1);
});

await check('the photo limit per client: David\'s setting, read on the server; basic and 0 turn photos off', async () => {
  assert.equal(reader.photoLimitFor(null), 10, 'no setting: the old 10 a day');
  assert.equal(reader.photoLimitFor({ level: 'standard', photoLimit: 20 }), 20);
  assert.equal(reader.photoLimitFor({ level: 'expanded', photoLimit: 0 }), 0);
  assert.equal(reader.photoLimitFor({ level: 'basic', photoLimit: 20 }), 0, 'basic never reads labels');
  assert.equal(reader.photoLimitFor({ level: 'standard', photoLimit: 999 }), 10, 'odd values fall back to 10');
  assert.equal(reader.photoLimitFor({ level: 'standard', photoLimit: null }), 10);
  // Same rule as the web (food-access.js), so the button and the server agree.
  const { foodAccessRights } = await import('../food-access.js');
  for (const access of [null, { level: 'standard', photoLimit: 20 }, { level: 'expanded', photoLimit: 0 }, { level: 'basic', photoLimit: 20 }, { level: 'standard', photoLimit: 999 }, { level: 'nonsense', photoLimit: 10 }]) {
    assert.equal(foodAccessRights(access).photoLimit, reader.photoLimitFor(access?.level === 'nonsense' ? { ...access, level: 'standard' } : access), JSON.stringify(access));
  }
  const block = read('functions/index.js').slice(read('functions/index.js').indexOf('async function readFoodLabelFor'));
  assert.match(block, /db\.doc\(`students\/\$\{uid\}\/foodAccess\/main`\)\.get\(\)/, 'the server reads the setting itself');
  assert.match(block, /const limit = coach\.exists \? foodLabel\.MAX_READS_PER_DAY : foodLabel\.photoLimitFor\(access\.exists \? access\.data\(\) : null\);/);
  assert.ok(block.indexOf("throw new HttpsError('permission-denied', 'photoOff'") < block.indexOf('reserveRead'), 'turned off: refused before any read is counted');
  assert.match(block, /throw new HttpsError\('resource-exhausted', 'quota', \{ limit \}\)/, 'the message names this client\'s own limit');
  assert.ok(!/request\.data\?\.limit|request\.data\.limit/.test(block), 'never trusts a limit sent by the app');
  const off = readErrorText({ code: 'functions/permission-denied', message: 'photoOff', details: { reason: 'photoOff' } });
  assert.notEqual(off, readErrorText({ code: 'functions/permission-denied' }));
  assert.match(readErrorText({ code: 'functions/resource-exhausted', details: { limit: 20 } }), /20/);
});

await check('web: setup and billing problems say so, instead of "busy"', () => {
  const config = readErrorText({ code: 'functions/failed-precondition', message: 'api', details: { reason: 'config' } });
  const billing = readErrorText({ code: 'functions/failed-precondition', message: 'api', details: { reason: 'billing' } });
  const busy = readErrorText({ code: 'functions/unavailable', message: 'api', details: { reason: 'busy' } });
  const unreadable = readErrorText({ code: 'functions/failed-precondition' });
  assert.equal(new Set([config, billing, busy, unreadable]).size, 4);
  assert.ok(!/tiền|money|credit/i.test(billing), 'clients do not see a money message');
  for (const key of ['lp.err.config', 'lp.err.billing']) {
    assert.match(read('i18n-vi-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), key);
    assert.match(read('i18n-en-nutrition.js'), new RegExp(`'${key.replace(/\./g, '\\.')}': '`), key);
  }
});

console.log(`FOOD_LABEL_READER_OK ${passed} passed`);
