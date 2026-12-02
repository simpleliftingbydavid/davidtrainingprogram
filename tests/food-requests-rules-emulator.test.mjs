// Run with the Firestore Emulator up (see tests/run-all.mjs). Món học viên cần thêm (2026-12-02):
// the student reports a food the app does not have; their coach reads it and marks it added or skipped.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const projectId = 'demo-david-food-requests';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({ projectId, firestore: { rules } });

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}

const request = (overrides = {}) => ({
  query: 'bún bò', note: 'quán đầu hẻm, 1 tô', status: 'open', coachReply: '', handledAt: null, createdAt: serverTimestamp(), ...overrides,
});

try {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'coaches', 'coach-1'), { displayName: 'David' });
    await setDoc(doc(db, 'coaches', 'coach-2'), { displayName: 'Other' });
    await setDoc(doc(db, 'students', 'student-1'), { coachUid: 'coach-1' });
    await setDoc(doc(db, 'students', 'student-2'), { coachUid: 'coach-1' });
  });
  const own = env.authenticatedContext('student-1').firestore();
  const peer = env.authenticatedContext('student-2').firestore();
  const coach = env.authenticatedContext('coach-1').firestore();
  const otherCoach = env.authenticatedContext('coach-2').firestore();
  const ref = (db, id = 'r1') => doc(db, 'students', 'student-1', 'foodRequests', id);

  await check('the student sends and reads their own request, but cannot change or delete it', async () => {
    await assertSucceeds(setDoc(ref(own), request()));
    await assertSucceeds(getDoc(ref(own)));
    await assertSucceeds(getDocs(collection(own, 'students', 'student-1', 'foodRequests')));
    await assertFails(updateDoc(ref(own), { note: 'đổi' }));
    await assertFails(updateDoc(ref(own), { status: 'added', handledAt: serverTimestamp() }));
    await assertFails(deleteDoc(ref(own)));
  });
  await check('a bad request is refused', async () => {
    for (const bad of [{ query: '' }, { query: 'x'.repeat(61) }, { note: 'x'.repeat(201) }, { status: 'added' },
      { coachReply: 'ok' }, { handledAt: serverTimestamp() }, { createdAt: new Date('2026-01-01') }, { studentName: 'Huy' }]) {
      await assertFails(setDoc(ref(own, 'bad'), request(bad)));
    }
  });
  await check('nobody else can send or read it', async () => {
    await assertFails(getDoc(ref(peer)));
    await assertFails(getDoc(ref(otherCoach)));
    await assertFails(setDoc(ref(peer, 'r2'), request()));
    await assertFails(setDoc(ref(coach, 'r3'), request()));
  });
  await check('the coach reads, marks added or skipped with a short reply, and can reopen', async () => {
    await assertSucceeds(getDocs(collection(coach, 'students', 'student-1', 'foodRequests')));
    await assertSucceeds(updateDoc(ref(coach), { status: 'added', coachReply: 'Đã thêm vào Món gợi ý.', handledAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref(coach), { status: 'open', coachReply: '', handledAt: null }));
    await assertSucceeds(updateDoc(ref(coach), { status: 'skipped', coachReply: '', handledAt: serverTimestamp() }));
  });
  await check('the coach cannot touch the student text, use other states, write long replies or delete', async () => {
    await assertFails(updateDoc(ref(coach), { query: 'phở' }));
    await assertFails(updateDoc(ref(coach), { note: '' }));
    await assertFails(updateDoc(ref(coach), { status: 'done', handledAt: serverTimestamp() }));
    await assertFails(updateDoc(ref(coach), { status: 'added', coachReply: 'x'.repeat(201), handledAt: serverTimestamp() }));
    await assertFails(updateDoc(ref(coach), { status: 'added', handledAt: null }));
    await assertFails(deleteDoc(ref(coach)));
    await assertFails(updateDoc(ref(otherCoach), { status: 'added', coachReply: '', handledAt: serverTimestamp() }));
  });
} finally {
  await env.cleanup();
}
console.log(`FOOD_REQUESTS_RULES_EMULATOR_OK ${passed} passed`);
