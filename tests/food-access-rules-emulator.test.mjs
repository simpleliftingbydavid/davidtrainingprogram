// Run with the Firestore Emulator up (see tests/run-all.mjs). Quyền thêm món (2026-12-04):
// David sets each client's level in students/{id}/foodAccess/main; the rules hold the client to it.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const projectId = 'demo-david-food-access';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({ projectId, firestore: { rules } });

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}

const per100 = { kcal: 150, protein: 7.5, carb: 20, fat: 4.5, fiber: null, potassium: null, sodium: null, calcium: null, magnesium: null, iron: null, zinc: null };
const product = (overrides = {}) => ({
  name: 'Sữa chua', brand: 'Vinamilk', unit: 'g', servingLabel: '1 hũ', servingAmount: 100,
  per100, archived: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...overrides,
});
const estimate = (overrides = {}) => product({ name: 'Cơm tấm sườn', brand: '', servingLabel: '1 dĩa', servingAmount: 400, estimated: true, ...overrides });
const dish = () => ({ name: 'Bữa sáng quen', items: [{ kind: 'food', name: 'Trứng gà', grams: 100 }], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
const access = (level, photoLimit = 10) => ({ level, photoLimit, updatedAt: serverTimestamp() });

try {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'coaches', 'coach-1'), { displayName: 'David' });
    await setDoc(doc(db, 'coaches', 'coach-2'), { displayName: 'Other' });
    await setDoc(doc(db, 'students', 'student-1'), { coachUid: 'coach-1' });
    await setDoc(doc(db, 'students', 'student-2'), { coachUid: 'coach-1' });
  });
  const student = env.authenticatedContext('student-1').firestore();
  const peer = env.authenticatedContext('student-2').firestore();
  const coach = env.authenticatedContext('coach-1').firestore();
  const otherCoach = env.authenticatedContext('coach-2').firestore();
  const accessRef = (db, id = 'main') => doc(db, 'students', 'student-1', 'foodAccess', id);
  const food = (db, id) => doc(db, 'students', 'student-1', 'myLabelFoods', id);
  const myDish = (db, id) => doc(db, 'students', 'student-1', 'myDishes', id);
  const setLevel = (level, photoLimit = 10) => env.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'students', 'student-1', 'foodAccess', 'main'), { level, photoLimit, updatedAt: new Date() }));

  await check('no setting yet: Standard, as before (products and My dishes yes, estimates no)', async () => {
    await assertSucceeds(setDoc(food(student, 'p0'), product()));
    await assertSucceeds(setDoc(myDish(student, 'd0'), dish()));
    await assertFails(setDoc(food(student, 'e0'), estimate()));
  });

  await check('only the client\'s own coach sets the level, with valid values; nobody deletes it', async () => {
    await assertSucceeds(setDoc(accessRef(coach), access('expanded', 20)));
    await assertSucceeds(updateDoc(accessRef(coach), { level: 'basic', photoLimit: 0, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(accessRef(student), access('expanded', 20)), 'the client cannot raise their own level');
    await assertFails(updateDoc(accessRef(student), { level: 'expanded', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(accessRef(otherCoach), access('expanded')));
    await assertFails(setDoc(accessRef(coach, 'other'), access('standard')));
    for (const bad of [access('admin'), access('standard', 15), access('standard', '10'), { ...access('standard'), extra: true }, { level: 'standard', photoLimit: 10 }]) {
      await assertFails(setDoc(accessRef(coach), bad));
    }
    await assertFails(deleteDoc(accessRef(coach)));
  });

  await check('the client and their coach read it; another client or coach cannot', async () => {
    await assertSucceeds(getDoc(accessRef(student)));
    await assertSucceeds(getDoc(accessRef(coach)));
    await assertFails(getDoc(accessRef(peer)));
    await assertFails(getDoc(accessRef(otherCoach)));
  });

  await check('Basic: no new product, estimate or My dish, and no edits; deleting old ones still works', async () => {
    await setLevel('basic', 0);
    await assertFails(setDoc(food(student, 'p1'), product()));
    await assertFails(setDoc(food(student, 'e1'), estimate()));
    await assertFails(setDoc(myDish(student, 'd1'), dish()));
    const { createdAt, ...rest } = product();
    await assertFails(updateDoc(food(student, 'p0'), { ...rest, name: 'Sữa chua ít đường', updatedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(food(student, 'p0')), 'old foods still readable');
    await assertSucceeds(deleteDoc(myDish(student, 'd0')));
  });

  await check('Standard: products and My dishes, but no estimates', async () => {
    await setLevel('standard');
    await assertSucceeds(setDoc(food(student, 'p2'), product()));
    await assertSucceeds(setDoc(myDish(student, 'd2'), dish()));
    await assertFails(setDoc(food(student, 'e2'), estimate()));
    const { createdAt, ...rest } = product();
    await assertFails(updateDoc(food(student, 'p2'), { ...rest, estimated: true, updatedAt: serverTimestamp() }), 'cannot turn a product into an estimate');
  });

  await check('Extended: estimates too; the mark must be true, and a client cannot claim a source', async () => {
    await setLevel('expanded', 20);
    await assertSucceeds(setDoc(food(student, 'e3'), estimate()));
    await assertSucceeds(setDoc(food(student, 'p3'), product()));
    const { createdAt, ...rest } = estimate();
    await assertSucceeds(updateDoc(food(student, 'e3'), { ...rest, name: 'Cơm tấm sườn bì', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(food(student, 'e4'), estimate({ estimated: false })));
    await assertFails(setDoc(food(student, 'e5'), estimate({ estimated: 'yes' })));
    await assertFails(setDoc(food(student, 'e6'), estimate({ sourceRef: 'student-2/x' })));
  });

  await check('back to Standard: the old estimate stays readable and deletable, but cannot be edited', async () => {
    await setLevel('standard');
    await assertSucceeds(getDoc(food(student, 'e3')));
    const { createdAt, ...rest } = estimate();
    await assertFails(updateDoc(food(student, 'e3'), { ...rest, name: 'Khác', updatedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(food(student, 'e3')));
  });

  await check('David shares a client food into the common list with its source and estimate mark', async () => {
    const { createdAt, ...shared } = estimate();
    await assertSucceeds(setDoc(doc(coach, 'coaches', 'coach-1', 'labelFoods', 'from-client'), { ...shared, sourceRef: 'student-1/e3', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(coach, 'coaches', 'coach-1', 'labelFoods', 'bad-ref'), { ...shared, sourceRef: '', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(coach, 'coaches', 'coach-1', 'labelFoods', 'long-ref'), { ...shared, sourceRef: 'x'.repeat(121), createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(otherCoach, 'coaches', 'coach-1', 'labelFoods', 'theft'), { ...shared, createdAt: serverTimestamp() }));
  });
} finally {
  await env.cleanup();
}
console.log(`FOOD_ACCESS_RULES_EMULATOR_OK ${passed} passed`);
