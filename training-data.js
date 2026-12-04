// ============================================================
// DAVID TRAINING PROGRAM — Firestore access layer
// ============================================================
// The only module that talks to Firestore directly. coach.html /
// client.html / login.html call these functions and never touch
// Firestore APIs themselves. Progression math lives in
// progression-engine.js (pure, no Firebase) and is only ever called
// from inside logSessionAndAdvance() below.

import {
  doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  collection, query, where, orderBy, limit, getDocs, onSnapshot,
  runTransaction, serverTimestamp, writeBatch, startAfter, getCountFromServer, deleteField,
} from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js';
import { db } from './firebase-init.js';
import { t } from './i18n.js';
import { SCHEME, getInitialPrescription } from './progression-engine.js';
import { getExerciseById } from './exercise-seed-data.js';
import { advanceSessionExercise, createInitialExtraState, extraExerciseStateFields } from './workout-session-utils.js';
import { seedSubstituteLoad, substituteProgression } from './exercise-swap-utils.js';
import { assignmentsForCurrentPeriod, nextPhaseOrder, resolvePeriodization } from './periodization-utils.js';
import { normalizeHiddenDays } from './training-day-visibility.js';
import { buildPhaseActivationPlan } from './phase-draft-utils.js';
import {
  addDays, habitToday, isLoggableDay, logsByDate, nextHabitId, normalizeHabitPlan, validateHabitPlan,
} from './habit-utils.js';
import { templateExerciseList, unconfiguredTemplateAssignment, assignmentSetupIssues } from './template-import-utils.js';
import { cleanMeasurements } from './measurement-sites.js';
import { cleanDayLabel, recordRename, renameInList, renameKey } from './day-rename-utils.js';
import { defaultVolumeCredits, inheritedDayFrequencies, normalizeVolumeCredits } from './volume-engine.js';
import { normalizeNutritionSettings, normalizeSimpleDay, settingsErrors } from './nutrition-simple.js';
import { normalizeFoodEntries } from './nutrition-food-log.js';
import { validateNutritionPlanForPublish } from './nutrition-engine.js';
import { normalizePhaseGoal } from './cycle-goal-guide.js';
import { normalizeEstimatedFood, normalizeLabelFood } from './nutrition-label-foods.js';
import { normalizeFoodAccess } from './food-access.js';
import { orderInDayUpdates } from './exercise-order.js';
import { normalizeLoadJump, normalizeLoadJumpSettings } from './load-jump.js';
import { buildSkippedSessionLog, outcomesFromStoredSession, sessionExerciseEntryKey } from './session-entry-utils.js';
import {
  PROGRAM_CHANGE, programChangeAddAssignmentId, programChangeAssignmentIds, programChangeExerciseIds,
} from './workout-program-change-utils.js';
import { matchesWorkoutDraftSession, workoutDraftWriteDisposition } from './workout-draft-utils.js';
import { BUCKET_REASON_SUFFIX, BUCKET_SAFETY_HOLD } from './result-bucket-text.js';
import {
  COMPLETION_REASON, auditChangesForState, completionReasonLabel, createsPainAlert,
  normalizeCompletionReason, progressionChangeDiff, safeAuditReason, shouldHoldProgressionForReason,
} from './coaching-decision-utils.js';
import {
  NOTE_VISIBILITY, normalizeExerciseNoteText, normalizeExerciseNoteVisibility,
  sortExerciseNotes,
} from './exercise-feedback-utils.js';

// ------------------------------------------------------------
// Role resolution
// ------------------------------------------------------------

/** Returns 'coach' | 'student' | null for the given Auth UID. */
// Mở trang nhanh hơn (2026-11-25): trước đây đọc coaches rồi mới đọc students, rồi trang lại
// đọc students lần nữa: ba lượt chờ nối nhau trước khi trang có gì để hiện. Giờ đọc hai tài
// liệu cùng lúc, và giữ hồ sơ học viên vừa đọc cho đúng một lần getStudent(uid) ngay sau đó
// (trong vài giây), nên không có dữ liệu cũ.
const ROLE_STUDENT_REUSE_MS = 10000;
let roleStudentDoc = null;

export async function getMyRole(uid) {
  // students/{uid} của một HLV không có và rules có thể từ chối đọc: khi đó coi như không có.
  const [coachSnap, studentSnap] = await Promise.all([
    getDoc(doc(db, 'coaches', uid)),
    getDoc(doc(db, 'students', uid)).catch(() => null),
  ]);
  if (coachSnap.exists()) return 'coach';
  if (studentSnap?.exists()) {
    roleStudentDoc = { uid, at: Date.now(), data: { id: studentSnap.id, ...studentSnap.data() } };
    return 'student';
  }
  return null;
}

// ------------------------------------------------------------
// Coach-facing reads/writes
// ------------------------------------------------------------

export const CLIENT_CATEGORIES = Object.freeze({
  gym: t('coach.phong_tap'),
  freelance: 'Freelance',
  online: 'Online',
});

export function normalizeClientCategory(value) {
  return Object.prototype.hasOwnProperty.call(CLIENT_CATEGORIES, value) ? value : '';
}

export async function listMyStudents(coachUid) {
  const q = query(collection(db, 'students'), where('coachUid', '==', coachUid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Whether the student agreed to their progress photos being used in David's portfolio. Only
 *  the coach sets it, after asking the student; the coach may already update any field of an
 *  assigned student, so no rule change is needed. */
export async function setStudentPhotoConsent(studentUid, granted) {
  const photoConsent = { granted: granted === true, at: serverTimestamp() };
  await updateDoc(doc(db, 'students', studentUid), { photoConsent, updatedAt: serverTimestamp() });
  return photoConsent;
}

/** The student's nutrition mode and simple-mode targets (nutrition-simple.js). Only the coach
 *  sets them; the coach may already update any field of an assigned student, so no rule change. */
export async function setStudentNutritionSettings(studentUid, settings) {
  const errors = settingsErrors(settings);
  if (errors.length) throw new Error(errors.join(' '));
  const nutritionSettings = normalizeNutritionSettings(settings);
  await updateDoc(doc(db, 'students', studentUid), { nutritionSettings, updatedAt: serverTimestamp() });
  return nutritionSettings;
}

/** A short label only the coach reads, to tell apart students with alike names. The
 *  coach may already update any field of an assigned student, so no rule change is needed. */
export async function setStudentNickname(studentUid, nickname) {
  const clean = String(nickname ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
  await updateDoc(doc(db, 'students', studentUid), { nickname: clean, updatedAt: serverTimestamp() });
  return clean;
}

export async function getStudent(studentUid) {
  const reuse = roleStudentDoc;
  roleStudentDoc = null;
  if (reuse && reuse.uid === studentUid && Date.now() - reuse.at < ROLE_STUDENT_REUSE_MS) return reuse.data;
  const snap = await getDoc(doc(db, 'students', studentUid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/**
 * Create the Firestore-side student profile doc AFTER the coach has
 * already created the Auth account (Console, Phase 1) with the given
 * uid. Phase 1 does not create Auth accounts from the app itself.
 */
export async function createStudentProfile(studentUid, { displayName, email, notes = '', clientCategory }, coachUid) {
  const normalizedCategory = normalizeClientCategory(clientCategory);
  if (!normalizedCategory) throw new Error(t('coach.hay_chon_nhom_hoc_vien'));
  await setDoc(doc(db, 'students', studentUid), {
    displayName, email, coachUid, notes, clientCategory: normalizedCategory,
    role: 'student',
    unitPref: 'kg',
    localePref: 'vi',
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Ngưỡng tạ lệch lớn của một học viên (coach lưu, học viên đọc khi tập). load-jump.js. */
export async function saveLoadJumpSettings(studentUid, settings) {
  await updateDoc(doc(db, 'students', studentUid), { loadJumpSettings: normalizeLoadJumpSettings(settings), updatedAt: serverTimestamp() });
}

export async function updateStudentCategory(studentUid, clientCategory) {
  const normalizedCategory = normalizeClientCategory(clientCategory);
  if (!normalizedCategory) throw new Error(t('td.nhom_hoc_vien_khong_hop_le'));
  await updateDoc(doc(db, 'students', studentUid), {
    clientCategory: normalizedCategory,
    updatedAt: serverTimestamp(),
  });
}

// ------------------------------------------------------------
// Assignments (the coach-authored program)
// ------------------------------------------------------------

export async function getStudentAssignments(studentUid, { activeOnly = true } = {}) {
  // Sorted client-side (not via Firestore orderBy) so this never needs a
  // composite index — dayLabel+orderInDay together would require one.
  const col = collection(db, 'students', studentUid, 'assignments');
  const snap = await getDocs(col);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => {
    if (a.dayLabel !== b.dayLabel) return String(a.dayLabel).localeCompare(String(b.dayLabel));
    return (a.orderInDay || 0) - (b.orderInDay || 0);
  });
  return activeOnly ? rows.filter((r) => r.active !== false) : rows;
}

/**
 * Coach creates a new assignment for a student. `scheme` is 1 through 8
 * (see progression-engine.js), `schemeParams` is the scheme-shaped
 * config (see exercise-seed-data.js for the shape), and `initialState`
 * seeds the starting Training Max / working weight / sets / reps —
 * this is the one place a coach's manual judgement (start conservative!
 * per the Little Black Book) enters the system.
 */
export async function createAssignment(studentUid, { exerciseId, exerciseNameSnapshot, dayLabel, orderInDay, scheme, schemeParams, initialState, phaseId = null, note = '', active = true, volumeConfig = null }) {
  const state = {
    consecutiveMisses: 0,
    lastSessionId: null,
    ...(Number(scheme) === SCHEME.SET_THEN_REP_INCREASE ? { progressionStep: 1, progressionCycle: 0 } : {}),
    ...initialState,
    lastUpdatedAt: serverTimestamp(),
  };
  // Sanity-check that the engine can actually produce a first
  // prescription from this state before persisting it.
  getInitialPrescription({ scheme, schemeParams, state });

  return addDoc(collection(db, 'students', studentUid, 'assignments'), {
    exerciseId, exerciseNameSnapshot, dayLabel, orderInDay: orderInDay ?? 0,
    scheme, schemeParams, state, phaseId, note,
    ...(volumeConfig ? { volumeConfig } : {}),
    active: active !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Coach edits scheme/schemeParams/day placement — never touches `state`. */
export async function updateAssignmentConfig(studentUid, assignmentId, patch, auditMeta = {}) {
  const assignmentRef = doc(db, 'students', studentUid, 'assignments', assignmentId);
  const auditRef = doc(collection(db, 'students', studentUid, 'progressionAudits'));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(assignmentRef);
    if (!snap.exists()) throw new Error(t('td.bai_tap_khong_con_ton_tai'));
    const before = snap.data();
    const after = {
      ...before,
      ...Object.fromEntries(Object.entries(patch).filter(([key]) => !key.includes('.'))),
      state: { ...before.state },
      schemeParams: patch.schemeParams ? { ...patch.schemeParams } : { ...before.schemeParams },
    };
    Object.entries(patch).forEach(([key, value]) => {
      if (key.startsWith('state.')) after.state[key.slice(6)] = value;
    });
    const changes = progressionChangeDiff(before, after);
    if (before.setupRequired) {
      const issues = assignmentSetupIssues({ ...after, setupRequired: false });
      if (issues.length) throw new Error(issues.join(' '));
      const phaseSnap = before.phaseId ? await tx.get(doc(db, 'students', studentUid, 'phases', before.phaseId)) : null;
      patch = { ...patch, setupRequired: false, active: !before.phaseId || phaseSnap?.data()?.status === 'active' };
    }
    const reason = safeAuditReason(auditMeta.reason);
    if (changes.length && !reason) throw new Error(t('td.hay_nhap_ly_do_dieu_chinh'));
    tx.update(assignmentRef, { ...patch, updatedAt: serverTimestamp() });
    if (changes.length) {
      tx.set(auditRef, {
        studentUid,
        assignmentId,
        exerciseId: before.exerciseId,
        changes,
        source: 'coach-manual',
        reason,
        sessionId: null,
        actorUid: String(auditMeta.actorUid || ''),
        actorRole: 'coach',
        reviewDate: auditMeta.reviewDate || null,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Coach reassigns an assignment to a different exercise or progression scheme. Bigger than
 * updateAssignmentConfig: since the exercise/scheme changed, the old
 * tracked state (Training Max, working weight, sets/reps position)
 * doesn't apply to the new exercise, so it's fully reset to a fresh
 * starting point — same semantics as creating a new assignment.
 */
export async function updateAssignmentExercise(studentUid, assignmentId, { exerciseId, exerciseNameSnapshot, scheme, schemeParams, dayLabel, orderInDay, initialState, note = '', volumeConfig = null }, auditMeta = {}) {
  const state = {
    consecutiveMisses: 0,
    lastSessionId: null,
    lastOutcome: null,
    ...(Number(scheme) === SCHEME.SET_THEN_REP_INCREASE ? { progressionStep: 1, progressionCycle: 0 } : {}),
    ...initialState,
    lastUpdatedAt: serverTimestamp(),
  };
  getInitialPrescription({ scheme, schemeParams, state }); // sanity-check before persisting
  const assignmentRef = doc(db, 'students', studentUid, 'assignments', assignmentId);
  const auditRef = doc(collection(db, 'students', studentUid, 'progressionAudits'));
  const reason = safeAuditReason(auditMeta.reason);
  if (!reason) throw new Error(t('td.hay_nhap_ly_do_khi_doi'));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(assignmentRef);
    if (!snap.exists()) throw new Error(t('td.bai_tap_khong_con_ton_tai'));
    const before = snap.data();
    const phaseSnap = before.phaseId ? await tx.get(doc(db, 'students', studentUid, 'phases', before.phaseId)) : null;
    const setupIssues = assignmentSetupIssues({ exerciseId, exerciseNameSnapshot, scheme, schemeParams, state });
    if (before.setupRequired && setupIssues.length) throw new Error(setupIssues.join(' '));
    tx.update(assignmentRef, {
      exerciseId, exerciseNameSnapshot, scheme, schemeParams, dayLabel, orderInDay, note,
      ...(volumeConfig ? { volumeConfig } : {}),
      state,
      ...(before.setupRequired ? { setupRequired: false, active: !before.phaseId || phaseSnap?.data()?.status === 'active' } : {}),
      updatedAt: serverTimestamp(),
    });
    tx.set(auditRef, {
      studentUid,
      assignmentId,
      exerciseId,
      changes: [
        ...(before.exerciseId !== exerciseId ? [{ field: 'exercise', before: before.exerciseId, after: exerciseId }] : []),
        ...progressionChangeDiff(before, { scheme, schemeParams, state }),
      ],
      source: 'coach-manual',
      reason,
      sessionId: null,
      actorUid: String(auditMeta.actorUid || ''),
      actorRole: 'coach',
      reviewDate: auditMeta.reviewDate || null,
      createdAt: serverTimestamp(),
    });
  });
}

export async function setAssignmentActive(studentUid, assignmentId, active) {
  await updateDoc(doc(db, 'students', studentUid, 'assignments', assignmentId), {
    active, updatedAt: serverTimestamp(),
  });
}

/** Permanently removes one exercise assignment from a student's program. */
export async function deleteAssignment(studentUid, assignmentId) {
  await deleteDoc(doc(db, 'students', studentUid, 'assignments', assignmentId));
}

/**
 * Put back an exercise the student dropped from their own programme.
 *
 * Dropping one takes a single tap during a session; until now there was no way
 * back. Re-adding it through "+ Thêm bài tập" creates a fresh assignment, which
 * resets the Training Max and the whole progression history built up on it — so
 * the exercise returns, but everything known about how the student performs it
 * does not. Flipping `active` on the original record keeps that history intact.
 *
 * `orderInDay` is supplied by the caller rather than reused: the slot the
 * exercise used to occupy has usually been taken by the exercises that shifted
 * up after it left, and a duplicate order breaks the contiguity rule that
 * reorderStudentAssignments() enforces. It goes back at the end of its day, and
 * David can drag it wherever he wants.
 *
 * `studentEditedAt` is cleared: the record is no longer an unreviewed student
 * edit once the coach has acted on it.
 */
export async function reactivateAssignment(studentUid, assignmentId, { orderInDay, actorUid } = {}) {
  const assignmentRef = doc(db, 'students', studentUid, 'assignments', assignmentId);
  const auditRef = doc(collection(db, 'students', studentUid, 'progressionAudits'));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(assignmentRef);
    if (!snap.exists()) throw new Error(t('td.bai_tap_khong_con_ton_tai'));
    const before = snap.data();
    if (before.active !== false) throw new Error(t('td.bai_tap_nay_dang_co_trong'));
    const nextOrder = Number.isFinite(Number(orderInDay)) && Number(orderInDay) > 0
      ? Math.trunc(Number(orderInDay))
      : Math.max(1, Math.trunc(Number(before.orderInDay) || 1));
    tx.update(assignmentRef, {
      active: true,
      orderInDay: nextOrder,
      studentEditedAt: null,
      updatedAt: serverTimestamp(),
    });
    // Field set is dictated by the security rule on progressionAudits: a coach
    // write needs studentUid, actorUid, actorRole 'coach', an allowed source and
    // a non-empty reason, or it is rejected.
    tx.set(auditRef, {
      studentUid,
      assignmentId,
      exerciseId: before.exerciseId,
      changes: [{ field: 'active', before: false, after: true }],
      source: 'coach-manual',
      reason: 'Khôi phục bài học viên đã bỏ khỏi giáo án.', // i18n-data: lý do lưu trong nhật ký
      sessionId: null,
      actorUid: String(actorUid || ''),
      actorRole: 'coach',
      reviewDate: null,
      createdAt: serverTimestamp(),
    });
  });
}

/**
 * Atomically reorders every assignment in the affected source/target labels.
 * The phase/student revision prevents a stale Coach tab from silently overwriting
 * a reorder already saved by another Coach tab.
 */
export async function reorderStudentAssignments(studentUid, {
  phaseId = null, expectedRevision = 0, expectedPlacements = [], updates = [],
} = {}) {
  if (!studentUid) throw new Error(t('td.chua_chon_hoc_vien'));
  if (!Array.isArray(expectedPlacements) || !Array.isArray(updates) || !updates.length) {
    throw new Error(t('td.thu_tu_bai_tap_khong_hop'));
  }
  if (updates.length > 450) throw new Error(t('td.buoi_tap_co_qua_nhieu_bai'));
  const expectedById = new Map(expectedPlacements.map((placement) => [placement.id, placement]));
  const updateIds = updates.map((update) => update.id);
  if (new Set(updateIds).size !== updateIds.length
    || updateIds.some((id) => !expectedById.has(id))
    || expectedById.size !== updateIds.length) {
    throw new Error(t('td.danh_sach_bai_tap_sap_xep'));
  }
  const normalizedPhaseId = phaseId == null || phaseId === '' ? null : String(phaseId);
  const groups = new Map();
  updates.forEach((update) => {
    const updatePhaseId = update.phaseId == null || update.phaseId === '' ? null : String(update.phaseId);
    if (updatePhaseId !== normalizedPhaseId) throw new Error(t('td.khong_the_chuyen_bai_sang_chu'));
    const dayLabel = String(update.dayLabel || '').trim();
    const orderInDay = Number(update.orderInDay);
    if (!dayLabel || !Number.isInteger(orderInDay) || orderInDay < 1) throw new Error(t('td.vi_tri_bai_tap_khong_hop'));
    if (!groups.has(dayLabel)) groups.set(dayLabel, []);
    groups.get(dayLabel).push(orderInDay);
  });
  groups.forEach((orders) => {
    orders.sort((a, b) => a - b);
    if (orders.some((order, index) => order !== index + 1)) throw new Error(t('td.thu_tu_trong_buoi_tap_phai'));
  });

  const assignmentRefs = updateIds.map((assignmentId) => doc(db, 'students', studentUid, 'assignments', assignmentId));
  const revisionRef = normalizedPhaseId
    ? doc(db, 'students', studentUid, 'phases', normalizedPhaseId)
    : doc(db, 'students', studentUid);
  return runTransaction(db, async (tx) => {
    const [revisionSnap, ...assignmentSnaps] = await Promise.all([
      tx.get(revisionRef),
      ...assignmentRefs.map((assignmentRef) => tx.get(assignmentRef)),
    ]);
    if (!revisionSnap.exists()) throw new Error(t('td.khong_tim_thay_chu_ky_dang'));
    const liveRevision = Number(revisionSnap.data().assignmentOrderRevision) || 0;
    if (liveRevision !== (Number(expectedRevision) || 0)) {
      const error = new Error(t('td.giao_an_vua_duoc_sap_xep'));
      error.code = 'assignment-reorder-conflict';
      throw error;
    }
    assignmentSnaps.forEach((snap, index) => {
      const expected = expectedById.get(updateIds[index]);
      if (!snap.exists()) {
        const error = new Error(t('td.mot_bai_tap_vua_bi_thay'));
        error.code = 'assignment-reorder-conflict';
        throw error;
      }
      const live = snap.data();
      const livePhaseId = live.phaseId == null || live.phaseId === '' ? null : String(live.phaseId);
      const liveDayLabel = String(live.dayLabel || '').trim() || 'Không nhãn'; // i18n-data
      const expectedPhaseId = expected.phaseId == null || expected.phaseId === '' ? null : String(expected.phaseId);
      if (livePhaseId !== expectedPhaseId
        || liveDayLabel !== expected.dayLabel
        || (Number(live.orderInDay) || 0) !== (Number(expected.orderInDay) || 0)) {
        const error = new Error(t('td.vi_tri_bai_tap_da_thay'));
        error.code = 'assignment-reorder-conflict';
        throw error;
      }
    });
    updates.forEach((update, index) => {
      tx.update(assignmentRefs[index], {
        dayLabel: update.dayLabel,
        orderInDay: update.orderInDay,
        updatedAt: serverTimestamp(),
      });
    });
    const nextRevision = liveRevision + 1;
    tx.update(revisionRef, {
      assignmentOrderRevision: nextRevision,
      assignmentOrderUpdatedAt: serverTimestamp(),
    });
    return { revision: nextRevision };
  });
}

/**
 * Renames one training day of one student: every assignment in the day (the ids the coach
 * is looking at, live and dropped ones alike), the pause on that day, its planned frequency
 * in the cycle, and a note of old → new so "which day is next" still follows the rotation.
 * Sessions already logged keep the name they were logged under. All of it is one transaction.
 * `updatePausedDays` is false for a draft cycle, whose days are not the ones paused today.
 */
export async function renameAssignmentDay(studentUid, {
  phaseId = null, fromLabel, toLabel, assignmentIds = [], updatePausedDays = true,
} = {}) {
  if (!studentUid) throw new Error(t('td.chua_chon_hoc_vien'));
  const from = cleanDayLabel(fromLabel);
  const to = cleanDayLabel(toLabel);
  if (!from || !to || from === to) throw new Error(t('td.ten_buoi_khong_hop_le'));
  const ids = [...new Set(assignmentIds)];
  if (!ids.length) throw new Error(t('td.buoi_nay_chua_co_bai_tap'));
  if (ids.length > 450) throw new Error(t('td.buoi_tap_co_qua_nhieu_bai_2'));
  const scope = phaseId == null || phaseId === '' ? null : String(phaseId);
  const inScope = (data) => (data.phaseId == null || data.phaseId === '' ? null : String(data.phaseId)) === scope;
  const conflict = (message) => Object.assign(new Error(message), { code: 'day-rename-conflict' });

  // A day of the same name in the same cycle would silently merge two days.
  const taken = await getDocs(query(collection(db, 'students', studentUid, 'assignments'), where('dayLabel', '==', to)));
  if (taken.docs.some((item) => inScope(item.data()))) throw conflict(t('td.da_co_mot_buoi_mang_ten'));

  const studentRef = doc(db, 'students', studentUid);
  const phaseRef = scope ? doc(db, 'students', studentUid, 'phases', scope) : null;
  const refs = ids.map((assignmentId) => doc(db, 'students', studentUid, 'assignments', assignmentId));
  return runTransaction(db, async (tx) => {
    const [studentSnap, phaseSnap, ...snaps] = await Promise.all([
      tx.get(studentRef), phaseRef ? tx.get(phaseRef) : Promise.resolve(null), ...refs.map((ref) => tx.get(ref)),
    ]);
    if (!studentSnap.exists()) throw new Error(t('td.khong_tim_thay_hoc_vien'));
    if (phaseRef && !phaseSnap.exists()) throw new Error(t('td.khong_tim_thay_chu_ky_dang'));
    snaps.forEach((snap) => {
      if (!snap.exists() || cleanDayLabel(snap.data().dayLabel) !== from || !inScope(snap.data())) {
        throw conflict(t('td.buoi_nay_vua_duoc_thay_doi'));
      }
    });
    refs.forEach((ref) => tx.update(ref, { dayLabel: to, updatedAt: serverTimestamp() }));

    const student = studentSnap.data();
    const studentPatch = { dayRenames: recordRename(student.dayRenames, from, to) };
    if (updatePausedDays && Array.isArray(student.hiddenDays) && student.hiddenDays.includes(from)) {
      studentPatch.hiddenDays = normalizeHiddenDays(renameInList(student.hiddenDays, from, to));
    }
    // Bumping the revision makes a drag-and-drop reorder that was started before the rename
    // fail cleanly instead of putting the old name back.
    const revisionOwner = phaseRef ? phaseSnap.data() : student;
    const revision = (Number(revisionOwner.assignmentOrderRevision) || 0) + 1;
    const revisionPatch = { assignmentOrderRevision: revision, assignmentOrderUpdatedAt: serverTimestamp() };
    if (phaseRef) {
      const frequencies = phaseSnap.data()?.volumePlan?.dayFrequencies;
      tx.update(phaseRef, {
        ...revisionPatch,
        ...(frequencies && from in frequencies ? { 'volumePlan.dayFrequencies': renameKey(frequencies, from, to) } : {}),
      });
      tx.update(studentRef, studentPatch);
    } else {
      tx.update(studentRef, { ...studentPatch, ...revisionPatch });
    }
    return { revision, renamed: refs.length };
  });
}

// ------------------------------------------------------------
// Phases (periodization) — students who never adopt this feature keep
// working exactly as before: assignments with no `phaseId` are treated
// as always-visible, and getActivePhaseAssignments() falls back to
// getStudentAssignments() when a student has no phases at all.
// ------------------------------------------------------------

export async function listPhases(studentUid) {
  const col = collection(db, 'students', studentUid, 'phases');
  const snap = await getDocs(col);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (a.order || 0) - (b.order || 0));
  return rows;
}

export async function getActivePhase(studentUid) {
  const phases = await listPhases(studentUid);
  return resolvePeriodization(phases).activePhase;
}

export async function setPhaseVolumePlan(studentUid, phaseId, dayFrequencies) {
  const safe = Object.fromEntries(Object.entries(dayFrequencies || {}).map(([label, value]) => [
    String(label).trim(), Math.max(0, Number(value) || 0),
  ]).filter(([label]) => label));
  await updateDoc(doc(db, 'students', studentUid, 'phases', phaseId), {
    'volumePlan.dayFrequencies': safe,
    'volumePlan.updatedAt': serverTimestamp(),
  });
}

/**
 * Pause or resume training days for a student.
 *
 * Stored on the student document, not on the phase. The first version put it on
 * the phase next to volumePlan, and that quietly made the whole feature
 * unavailable to every student who has not adopted training cycles — their
 * button simply sat disabled, with only a tooltip to say why. It also had to be
 * copied forward by hand on every new cycle. One field on the student fixes
 * both at once: it works whether or not the student has phases, and it survives
 * a cycle change because nothing about it is tied to a cycle.
 *
 * Read back straight off the student record both screens already load, so
 * pausing costs no extra Firestore read anywhere.
 */
export async function setStudentHiddenDays(studentUid, hiddenDays) {
  await updateDoc(doc(db, 'students', studentUid), {
    hiddenDays: normalizeHiddenDays(hiddenDays),
    updatedAt: serverTimestamp(),
  });
}

/** Assignments to actually show the student — active phase's if the student has adopted phases, else everything (legacy). */
export async function getActivePhaseAssignments(studentUid) {
  const assignments = await getStudentAssignments(studentUid, { activeOnly: false });
  let phases = [];
  try {
    phases = await listPhases(studentUid);
  } catch (err) {
    // Phases subcollection may not exist / rules not published yet for this
    // student — fall back to showing everything, same as before phases existed.
    console.error('getActivePhase failed, showing all active assignments:', err);
    return assignments.filter((assignment) => assignment.active !== false);
  }
  return assignmentsForCurrentPeriod(assignments, phases);
}

/**
 * First-time adoption: wraps every existing assignment into a new
 * "Phase 1", without touching any assignment content — purely a
 * grouping/labeling operation.
 */
export async function createFirstPhase(studentUid, { name, notes = '', plannedStartDate = '', plannedEndDate = '' }) {
  const existingPhases = await listPhases(studentUid);
  if (existingPhases.length) throw new Error(t('td.hoc_vien_da_co_chu_ky'));
  const phaseRef = doc(collection(db, 'students', studentUid, 'phases'));
  const assignments = await getStudentAssignments(studentUid, { activeOnly: false });

  const batch = writeBatch(db);
  batch.set(phaseRef, {
    name, notes, plannedStartDate, plannedEndDate, status: 'active', order: 1, activationRevision: 1,
    createdAt: serverTimestamp(), activatedAt: serverTimestamp(), completedAt: null,
  });
  assignments.forEach((a) => {
    batch.update(doc(db, 'students', studentUid, 'assignments', a.id), { phaseId: phaseRef.id });
  });
  await batch.commit();
  return phaseRef.id;
}

/**
 * Coach-triggered transition: copies the current active phase's
 * assignments (same exercises/schemeParams/state, i.e. picking up right
 * where the student left off) into fresh assignment docs under a new
 * phase, retires the old phase + its assignments (kept, not deleted, so
 * history stays intact), and activates the new phase. The coach edits
 * the copied assignments afterward for whatever the new phase changes.
 */
export async function createNextPhase(studentUid, { name, notes = '', plannedStartDate = '', plannedEndDate = '' }) {
  const phases = await listPhases(studentUid);
  const { activePhase } = resolvePeriodization(phases);
  if (!activePhase) throw new Error(t('td.hoc_vien_chua_co_phase_nao'));
  const allAssignments = await getStudentAssignments(studentUid, { activeOnly: false });
  const activeAssignments = allAssignments.filter((a) => a.phaseId === activePhase.id && a.active !== false);
  const phaseId = await createPhaseDraft(studentUid, {
    name, notes, plannedStartDate, plannedEndDate,
    assignments: activeAssignments.map((assignment) => ({
      exerciseId: assignment.exerciseId,
      exerciseNameSnapshot: assignment.exerciseNameSnapshot,
      dayLabel: assignment.dayLabel,
      orderInDay: assignment.orderInDay,
      scheme: assignment.scheme,
      schemeParams: assignment.schemeParams,
      initialState: { ...(assignment.state || {}) },
      note: assignment.note || '',
      source: { type: 'phase-copy', phaseId: activePhase.id, assignmentId: assignment.id },
      setupRequired: assignment.setupRequired === true,
      volumeConfig: assignment.volumeConfig,
    })),
  });
  await activatePhaseDraft(studentUid, phaseId);
  return phaseId;
}

export async function createPhaseDraft(studentUid, { name, notes = '', plannedStartDate = '', plannedEndDate = '', assignments = [], goal = '' }) {
  const safeName = String(name || '').trim();
  if (!safeName) throw new Error(t('td.hay_dat_ten_cho_chu_ky'));
  if (plannedStartDate && plannedEndDate && plannedEndDate < plannedStartDate) {
    throw new Error(t('td.ngay_ket_thuc_phai_bang_hoac'));
  }
  if (!Array.isArray(assignments) || assignments.length === 0) throw new Error(t('td.hay_chon_it_nhat_mot_buoi'));
  if (assignments.length > 450) throw new Error(t('td.ban_nhap_co_qua_nhieu_bai'));
  const phases = await listPhases(studentUid);
  resolvePeriodization(phases);
  if (phases.some((phase) => phase.status === 'draft')) throw new Error(t('td.hoc_vien_da_co_mot_chu'));

  assignments.forEach((assignment) => {
    getInitialPrescription({ scheme: assignment.scheme, schemeParams: assignment.schemeParams, state: assignment.initialState });
  });

  // Carried from the cycles before this one. `phases` is already in hand from
  // the draft check above, so inheriting costs no extra read. Written only when
  // there is something to carry, so a student's first cycle is stored exactly as
  // it was before this existed.
  const dayFrequencies = inheritedDayFrequencies(phases, assignments.map((item) => item.dayLabel));

  const phaseRef = doc(collection(db, 'students', studentUid, 'phases'));
  const batch = writeBatch(db);
  batch.set(phaseRef, {
    name: safeName,
    notes: String(notes || '').trim(),
    plannedStartDate,
    plannedEndDate,
    status: 'draft',
    activationRevision: 0,
    order: nextPhaseOrder(phases),
    createdAt: serverTimestamp(), activatedAt: null, completedAt: null,
    // The cycle's goal (cycle-goal-guide.js), written only when one was chosen.
    ...(normalizePhaseGoal(goal) ? { goal: normalizePhaseGoal(goal) } : {}),
    ...(Object.keys(dayFrequencies).length
      ? { volumePlan: { dayFrequencies, updatedAt: serverTimestamp() } }
      : {}),
  });
  assignments.forEach((assignment) => {
    const assignmentRef = doc(collection(db, 'students', studentUid, 'assignments'));
    batch.set(assignmentRef, {
      exerciseId: assignment.exerciseId,
      exerciseNameSnapshot: assignment.exerciseNameSnapshot,
      dayLabel: assignment.dayLabel,
      orderInDay: assignment.orderInDay ?? 0,
      scheme: assignment.scheme,
      schemeParams: assignment.schemeParams,
      state: {
        consecutiveMisses: 0,
        lastSessionId: null,
        ...assignment.initialState,
        lastUpdatedAt: serverTimestamp(),
      },
      phaseId: phaseRef.id,
      note: assignment.note || '',
      source: assignment.source || null,
      setupRequired: assignment.setupRequired === true,
      ...(assignment.volumeConfig ? { volumeConfig: assignment.volumeConfig } : {}),
      active: false,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return phaseRef.id;
}

export async function appendPhaseDraftAssignments(studentUid, phaseId, assignments = []) {
  if (!Array.isArray(assignments) || assignments.length === 0) throw new Error(t('td.hay_chon_it_nhat_mot_buoi_2'));
  const [phases, currentAssignments] = await Promise.all([
    listPhases(studentUid),
    getStudentAssignments(studentUid, { activeOnly: false }),
  ]);
  const target = phases.find((phase) => phase.id === phaseId);
  if (!target || target.status !== 'draft') throw new Error(t('td.chi_co_the_them_buoi_vao'));
  const currentDraftCount = currentAssignments.filter((assignment) => assignment.phaseId === phaseId).length;
  if (currentDraftCount + assignments.length > 450) throw new Error(t('td.ban_nhap_co_qua_nhieu_bai'));
  assignments.forEach((assignment) => {
    getInitialPrescription({ scheme: assignment.scheme, schemeParams: assignment.schemeParams, state: assignment.initialState });
  });

  const batch = writeBatch(db);
  assignments.forEach((assignment) => {
    const assignmentRef = doc(collection(db, 'students', studentUid, 'assignments'));
    batch.set(assignmentRef, {
      exerciseId: assignment.exerciseId,
      exerciseNameSnapshot: assignment.exerciseNameSnapshot,
      dayLabel: assignment.dayLabel,
      orderInDay: assignment.orderInDay ?? 0,
      scheme: assignment.scheme,
      schemeParams: assignment.schemeParams,
      state: {
        consecutiveMisses: 0,
        lastSessionId: null,
        ...assignment.initialState,
        lastUpdatedAt: serverTimestamp(),
      },
      phaseId,
      note: assignment.note || '',
      source: assignment.source || null,
      setupRequired: assignment.setupRequired === true,
      ...(assignment.volumeConfig ? { volumeConfig: assignment.volumeConfig } : {}),
      active: false,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function activatePhaseDraft(studentUid, phaseId) {
  const [phases, assignments] = await Promise.all([
    listPhases(studentUid),
    getStudentAssignments(studentUid, { activeOnly: false }),
  ]);
  const preflightActive = resolvePeriodization(phases).activePhase;
  const safetyAlerts = preflightActive ? await listCoachingAlerts(studentUid) : [];
  const blockingSafetyAlerts = safetyAlerts.filter((item) => item.status !== 'resolved'
    && (item.type === 'exercise-pain' || (item.type === 'general-joint-pain' && Number(item.latestJointPain) >= 3)));
  const phaseRefs = phases.map((phase) => doc(db, 'students', studentUid, 'phases', phase.id));
  const assignmentRefs = assignments.map((assignment) => doc(db, 'students', studentUid, 'assignments', assignment.id));
  const reviewRef = preflightActive
    ? doc(db, 'students', studentUid, 'phaseReviews', phaseReviewDocumentId(preflightActive.id, preflightActive.activationRevision))
    : null;
  const safetyRefs = blockingSafetyAlerts.map((item) => doc(db, 'students', studentUid, 'coachingAlerts', item.id));

  await runTransaction(db, async (tx) => {
    const phaseSnaps = await Promise.all(phaseRefs.map((ref) => tx.get(ref)));
    const assignmentSnaps = await Promise.all(assignmentRefs.map((ref) => tx.get(ref)));
    const draftSnap = await tx.get(activeWorkoutDraftRef(studentUid));
    const phaseReviewSnap = reviewRef ? await tx.get(reviewRef) : null;
    const safetySnaps = await Promise.all(safetyRefs.map((ref) => tx.get(ref)));
    const pendingDraft = draftSnap.exists() ? draftSnap.data() : null;
    const recordedSnap = pendingDraft?.sessionId && !pendingDraft.sessionId.includes('/')
      ? await tx.get(doc(db, 'students', studentUid, 'sessions', pendingDraft.sessionId)) : null;
    const livePhases = phaseSnaps.filter((snap) => snap.exists()).map((snap) => ({ id: snap.id, ...snap.data() }));
    const liveAssignments = assignmentSnaps.filter((snap) => snap.exists()).map((snap) => ({ id: snap.id, ...snap.data() }));
    const liveActive = resolvePeriodization(livePhases).activePhase;
    if ((liveActive?.id || null) !== (preflightActive?.id || null)) {
      throw new Error(t('td.chu_ky_vua_thay_doi_o'));
    }
    const liveSafetyAlerts = safetySnaps.filter((snap) => snap.exists()).map((snap) => ({ id: snap.id, ...snap.data() }));
    const plan = buildPhaseActivationPlan(
      livePhases, liveAssignments, phaseId, pendingDraft, recordedSnap?.exists() === true,
      { phaseReview: phaseReviewSnap?.exists() ? phaseReviewSnap.data() : null, openSafetyAlerts: liveSafetyAlerts },
    );
    const target = livePhases.find((phase) => phase.id === phaseId);
    if (plan.previousActivePhaseId) {
      tx.update(doc(db, 'students', studentUid, 'phases', plan.previousActivePhaseId), {
        status: 'completed', completedAt: serverTimestamp(),
      });
    }
    tx.update(doc(db, 'students', studentUid, 'phases', phaseId), {
      status: 'active', activatedAt: target.activatedAt || serverTimestamp(), lastActivatedAt: serverTimestamp(), completedAt: null,
      activationRevision: Math.max(0, Number(target.activationRevision) || 0) + 1,
      // A running cycle is never hidden from the list.
      ...(target.deletedAt ? { deletedAt: null } : {}),
    });
    liveAssignments.forEach((assignment) => {
      const shouldBeActive = plan.activateAssignmentIds.includes(assignment.id);
      const leavingPhase = assignment.phaseId === plan.previousActivePhaseId && assignment.phaseId !== phaseId;
      if ((assignment.active !== false) !== shouldBeActive || leavingPhase) {
        tx.update(doc(db, 'students', studentUid, 'assignments', assignment.id), {
          active: shouldBeActive, updatedAt: serverTimestamp(),
          ...(leavingPhase ? { phaseEnabled: assignment.active !== false || assignment.setupRequired === true } : {}),
        });
      }
    });
  });
}

export async function deletePhaseDraft(studentUid, phaseId) {
  const [phases, assignments] = await Promise.all([
    listPhases(studentUid),
    getStudentAssignments(studentUid, { activeOnly: false }),
  ]);
  const target = phases.find((phase) => phase.id === phaseId);
  if (!target || target.status !== 'draft') throw new Error(t('td.chi_co_the_huy_chu_ky'));
  const batch = writeBatch(db);
  assignments.filter((assignment) => assignment.phaseId === phaseId).forEach((assignment) => {
    batch.delete(doc(db, 'students', studentUid, 'assignments', assignment.id));
  });
  batch.delete(doc(db, 'students', studentUid, 'phases', phaseId));
  await batch.commit();
}

/**
 * Removes archived cycles from the coach's list (deleted = true) or brings them back.
 * Nothing is erased: the cycle, its exercises, its sessions and its locked review all stay,
 * so a cycle removed by mistake comes back exactly as it was.
 */
export async function setPhasesDeleted(studentUid, phaseIds = [], deleted = true) {
  const ids = [...new Set(phaseIds.map((id) => String(id || '').trim()).filter(Boolean))];
  if (!ids.length) return 0;
  const phases = await listPhases(studentUid);
  const targets = ids.map((id) => phases.find((phase) => phase.id === id));
  if (targets.some((phase) => !phase)) throw new Error(t('td.co_chu_ky_khong_con_ton'));
  if (deleted && targets.some((phase) => phase.status !== 'completed')) {
    throw new Error(t('td.chi_xoa_duoc_chu_ky_da'));
  }
  const batch = writeBatch(db);
  targets.forEach((phase) => {
    batch.update(doc(db, 'students', studentUid, 'phases', phase.id), { deletedAt: deleted ? serverTimestamp() : null });
  });
  await batch.commit();
  return targets.length;
}

// ------------------------------------------------------------
// Sessions (workout logs) + the autoregulation transaction
// ------------------------------------------------------------

/**
 * Học viên chọn "Lưu cho các lần sau" khi đổi thứ tự bài (2026-11-18). Ghi một lần, sau khi buổi
 * đã được ghi nhận: chỉ orderInDay (cùng sourceSessionId, studentEditedAt, updatedAt để coach được
 * báo "Đổi thứ tự"). Bài đã bị bỏ khỏi giáo án hoặc không thuộc buổi này thì bỏ qua.
 * @param {string[]} orderedAssignmentIds  bài giáo án của buổi theo thứ tự mới
 * @returns {Promise<number>} số bài đã đổi số thứ tự
 */
export async function saveStudentExerciseOrder(studentUid, { dayLabel, sessionId, orderedAssignmentIds = [] }) {
  const safeSessionId = String(sessionId || '').trim().replaceAll('/', '_');
  const ids = [...new Set(orderedAssignmentIds.map(String).filter(Boolean))];
  if (!safeSessionId || !dayLabel || ids.length < 2) return 0;
  return runTransaction(db, async (tx) => {
    const refs = ids.map((id) => doc(db, 'students', studentUid, 'assignments', id));
    const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));
    const current = snaps
      .map((snap, index) => (snap.exists() ? { id: ids[index], ref: refs[index], ...snap.data() } : null))
      .filter((item) => item && item.active !== false && item.dayLabel === dayLabel);
    const updates = orderInDayUpdates(current);
    updates.forEach(({ id, orderInDay }) => {
      tx.update(current.find((item) => item.id === id).ref, {
        orderInDay,
        sourceSessionId: safeSessionId,
        studentEditedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    return updates.length;
  });
}

/**
 * Applies only the exercise-structure changes a student explicitly chose to keep
 * after a completed session. Set count and rest-time adjustments are deliberately
 * excluded: those remain session-only autoregulation choices.
 */
export async function saveStudentProgramChanges(studentUid, {
  dayLabel, phaseId = null, sessionId, changes = [], firstAddedOrder = 0,
}) {
  const safeSessionId = String(sessionId || '').trim();
  const safeDayLabel = String(dayLabel || '').trim();
  if (!safeSessionId || !safeDayLabel || !Array.isArray(changes) || !changes.length) return [];

  const assignmentIds = programChangeAssignmentIds(changes);
  const exerciseIds = programChangeExerciseIds(changes);
  const assignmentRefs = assignmentIds.map((id) => doc(db, 'students', studentUid, 'assignments', id));
  const stateRefs = exerciseIds.map((id) => doc(db, 'students', studentUid, 'extraExerciseStates', id));
  const addChanges = changes.filter((change) => change.type === PROGRAM_CHANGE.ADD);
  const addRefs = addChanges.map((change, index) => {
    const safeAddId = programChangeAddAssignmentId(safeSessionId, change.exerciseId, index);
    return doc(db, 'students', studentUid, 'assignments', safeAddId);
  });
  const phaseRef = phaseId ? doc(db, 'students', studentUid, 'phases', phaseId) : null;
  // A kept swap carries on from where today's session with the new exercise left it, and
  // that is in the session's log.
  const sessionDocId = safeSessionId.replaceAll('/', '_');
  const sessionRef = changes.some((change) => change.type === PROGRAM_CHANGE.REPLACE)
    ? doc(db, 'students', studentUid, 'sessions', sessionDocId)
    : null;

  return runTransaction(db, async (tx) => {
    const refsToRead = [...assignmentRefs, ...stateRefs, ...addRefs, ...(phaseRef ? [phaseRef] : []), ...(sessionRef ? [sessionRef] : [])];
    const snaps = await Promise.all(refsToRead.map((ref) => tx.get(ref)));
    const assignmentSnaps = new Map(assignmentIds.map((id, index) => [id, snaps[index]]));
    const stateOffset = assignmentRefs.length;
    const stateSnaps = new Map(exerciseIds.map((id, index) => [id, snaps[stateOffset + index]]));
    const addOffset = stateOffset + stateRefs.length;
    const addSnaps = addRefs.map((ref, index) => snaps[addOffset + index]);
    const phaseSnap = phaseRef ? snaps[addOffset + addRefs.length] : null;
    const sessionSnap = sessionRef ? snaps[snaps.length - 1] : null;
    const sessionLogs = sessionSnap?.exists() && Array.isArray(sessionSnap.data().exerciseLogs)
      ? sessionSnap.data().exerciseLogs
      : [];
    if (phaseRef && (!phaseSnap.exists() || phaseSnap.data().status !== 'active')) {
      throw new Error(t('td.chu_ky_hien_tai_da_thay'));
    }

    function validateAssignment(change) {
      const snap = assignmentSnaps.get(change.assignmentId);
      if (!snap?.exists()) throw new Error(t('td.mot_bai_trong_giao_an_khong'));
      const data = snap.data();
      if (data.active === false || data.dayLabel !== safeDayLabel || (data.phaseId || null) !== (phaseId || null)) {
        throw new Error(t('td.giao_an_da_thay_doi_tren'));
      }
      return { ref: snap.ref, data };
    }

    function contextForExercise(exerciseId) {
      const exercise = getExerciseById(exerciseId);
      if (!exercise) throw new Error(`${t('td.bai_tap_khong_con_trong_thu', { p0: exerciseId })}`);
      const storedSnap = stateSnaps.get(exerciseId);
      const stored = storedSnap?.exists() ? storedSnap.data() : null;
      const scheme = stored?.scheme || exercise.defaultScheme;
      const schemeParams = stored?.schemeParams || exercise.defaultParams;
      const state = stored?.state || createInitialExtraState(exercise);
      getInitialPrescription({ scheme, schemeParams, state });
      return {
        exercise,
        scheme,
        schemeParams,
        state: { ...state, lastUpdatedAt: serverTimestamp() },
        volumeConfig: { credits: defaultVolumeCredits(exercise), techniqueReady: false },
      };
    }

    // The client asked for a swap to keep the old exercise's mechanism and level: only the
    // load is new, and it comes from the weights chosen in today's session.
    function carriedContextForReplace(change, assignmentData) {
      const exercise = getExerciseById(change.replacementExerciseId);
      const carried = exercise ? substituteProgression(assignmentData, exercise) : null;
      if (!carried) return null;
      const log = sessionLogs.find((item) => item?.assignmentId === change.assignmentId
        && item?.substitutedExerciseId === change.replacementExerciseId);
      const fromSession = log?.carriedProgression === true && log.carriedState && Number(log.scheme) === carried.scheme
        ? log.carriedState
        : null;
      const state = fromSession || seedSubstituteLoad(carried, log?.actualSets);
      getInitialPrescription({ scheme: carried.scheme, schemeParams: carried.schemeParams, state });
      const best = bestSetOf(log?.actualSets);
      return {
        exercise,
        scheme: carried.scheme,
        schemeParams: carried.schemeParams,
        state: {
          ...state,
          lastOutcome: log?.progressionOutcome || 'hold',
          lastSessionId: sessionDocId,
          lastUpdatedAt: serverTimestamp(),
          prWeight: best.weight,
          prReps: best.reps,
        },
        volumeConfig: { credits: defaultVolumeCredits(exercise), techniqueReady: false },
      };
    }

    let addIndex = 0;
    changes.forEach((change) => {
      const audit = {
        studentEditedAt: serverTimestamp(), sourceSessionId: safeSessionId, updatedAt: serverTimestamp(),
      };
      if (change.type === PROGRAM_CHANGE.REMOVE) {
        const existing = assignmentSnaps.get(change.assignmentId)?.data();
        if (existing?.sourceSessionId === safeSessionId && existing.active === false) return;
        const { ref } = validateAssignment(change);
        tx.update(ref, { active: false, ...audit });
        return;
      }
      if (change.type === PROGRAM_CHANGE.REPLACE) {
        const existing = assignmentSnaps.get(change.assignmentId)?.data();
        if (existing?.sourceSessionId === safeSessionId && existing.exerciseId === change.replacementExerciseId) return;
        const { ref, data } = validateAssignment(change);
        const context = carriedContextForReplace(change, data) || contextForExercise(change.replacementExerciseId);
        tx.update(ref, {
          exerciseId: context.exercise.exerciseId,
          exerciseNameSnapshot: { vi: context.exercise.nameVi },
          scheme: context.scheme,
          schemeParams: context.schemeParams,
          state: context.state,
          volumeConfig: context.volumeConfig,
          ...audit,
        });
        return;
      }
      if (change.type === PROGRAM_CHANGE.ADD) {
        const existingAdd = addSnaps[addIndex];
        if (existingAdd?.exists()) {
          if (existingAdd.data().sourceSessionId !== safeSessionId) throw new Error(t('td.ma_thay_doi_giao_an_da'));
          addIndex += 1;
          return;
        }
        const context = contextForExercise(change.exerciseId);
        tx.set(addRefs[addIndex], {
          exerciseId: context.exercise.exerciseId,
          exerciseNameSnapshot: { vi: context.exercise.nameVi },
          dayLabel: safeDayLabel,
          orderInDay: Number(firstAddedOrder) + addIndex,
          scheme: context.scheme,
          schemeParams: context.schemeParams,
          state: context.state,
          phaseId: phaseId || null,
          note: '',
          volumeConfig: context.volumeConfig,
          active: true,
          studentCreated: true,
          sourceSessionId: safeSessionId,
          studentEditedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        addIndex += 1;
      }
    });
    return changes;
  });
}

/**
 * The core write path. `exerciseEntries` is an array of
 * { assignmentId, actualSets: [{setIndex, weight, reps, rir?}] } —
 * one entry per exercise the client logged this session. For each
 * entry, reads the assignment's current scheme/state inside a single
 * transaction, runs the pure progression engine, and writes both the
 * new session doc and the updated assignment.state atomically.
 *
 * Returns the array of { assignmentId, resultBucket, delta,
 * nextPrescription } so the UI can immediately show "next time: ...".
 */
/** A progression state as a plain value that can sit inside a session's list of logs:
 *  Firestore takes neither undefined nor server timestamps in a list. */
function plainState(state) {
  return JSON.parse(JSON.stringify(state || {}));
}

/** The single best set from a list of actual sets — heaviest weight, reps as tiebreaker
 * at the same weight. For bodyweight exercises (weight always 0) this naturally reduces
 * to a rep PR, since every set ties on weight and reps decides it. */
function bestSetOf(actualSets) {
  let best = { weight: 0, reps: 0 };
  (actualSets || []).forEach((s) => {
    if (s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps)) {
      best = { weight: s.weight, reps: s.reps };
    }
  });
  return best;
}

export async function logSessionAndAdvance(studentUid, {
  dayLabel, performedAt, clientNote = '', durationSeconds = null,
  exerciseEntries = [], skippedExercises = [], completionContext = {}, sessionId = null,
}) {
  if (!Array.isArray(exerciseEntries) || !Array.isArray(skippedExercises)) {
    throw new Error(t('td.du_lieu_buoi_tap_khong_hop'));
  }
  if ((!Array.isArray(exerciseEntries) || exerciseEntries.length === 0)
      && (!Array.isArray(skippedExercises) || skippedExercises.length === 0)) {
    throw new Error(t('td.buoi_tap_can_co_it_nhat'));
  }
  if (exerciseEntries.some((entry) => !Array.isArray(entry.actualSets) || entry.actualSets.length === 0)) {
    throw new Error(t('td.khong_the_ghi_nhan_bai_tap'));
  }
  if (exerciseEntries.some((entry) => entry.source === 'extra' ? !entry.exerciseId : !entry.assignmentId)) {
    throw new Error(t('td.du_lieu_bai_tap_trong_buoi'));
  }
  const entryKeys = exerciseEntries.map(sessionExerciseEntryKey);
  if (new Set(entryKeys).size !== entryKeys.length) {
    throw new Error(t('td.mot_bai_tap_dang_bi_them'));
  }
  const performedExerciseIds = new Map();
  exerciseEntries.forEach((entry) => {
    const performedId = String(entry.substitutedExerciseId || entry.exerciseId || '').trim();
    const changesExerciseIdentity = entry.source === 'extra' || Boolean(entry.substitutedExerciseId);
    if (performedId && performedExerciseIds.has(performedId)
        && (changesExerciseIdentity || performedExerciseIds.get(performedId))) {
      throw new Error(t('td.mot_bai_tap_dang_bi_them'));
    }
    if (performedId) performedExerciseIds.set(
      performedId,
      changesExerciseIdentity || performedExerciseIds.get(performedId) === true,
    );
  });
  const skippedIds = skippedExercises.map((entry) => String(entry.assignmentId || '').trim());
  if (skippedIds.some((id) => !id) || new Set(skippedIds).size !== skippedIds.length) {
    throw new Error(t('td.du_lieu_bai_duoc_bo_qua'));
  }
  const completedAssignmentIds = new Set(exerciseEntries.filter((entry) => entry.source !== 'extra').map((entry) => entry.assignmentId));
  if (skippedIds.some((id) => completedAssignmentIds.has(id))) {
    throw new Error(t('td.mot_bai_khong_the_vua_hoan'));
  }
  skippedExercises.forEach((entry) => {
      const normalized = normalizeCompletionReason(entry.completionReason || entry.skipReason, entry.completionReasonNote || entry.skipReasonNote);
      if (!normalized.valid) throw new Error(t('td.hay_chon_ly_do_phu_hop'));
    });
  const normalizedEarlyEnd = normalizeCompletionReason(completionContext?.earlyEndReason, completionContext?.earlyEndReasonNote);
  if (completionContext?.endedEarly === true && !normalizedEarlyEnd.valid) {
    throw new Error(t('td.hay_chon_ly_do_ket_thuc'));
  }

  const safeSessionId = String(sessionId || '').trim().replaceAll('/', '_');
  const sessionRef = safeSessionId
    ? doc(db, 'students', studentUid, 'sessions', safeSessionId)
    : doc(collection(db, 'students', studentUid, 'sessions'));
  const activeDraftRef = activeWorkoutDraftRef(studentUid);

  const results = await runTransaction(db, async (tx) => {
    const entryRefs = exerciseEntries.map((entry) => entry.source === 'extra'
      ? doc(db, 'students', studentUid, 'extraExerciseStates', entry.exerciseId)
      : doc(db, 'students', studentUid, 'assignments', entry.assignmentId)
    );
    const substituteRefsByIndex = exerciseEntries.map((entry) => entry.source !== 'extra' && entry.substitutedExerciseId
      ? doc(db, 'students', studentUid, 'extraExerciseStates', entry.substitutedExerciseId)
      : null
    );
    // All reads must happen before any writes in a Firestore transaction.
    const [sessionSnap, activeDraftSnap] = await Promise.all([
      tx.get(sessionRef),
      tx.get(activeDraftRef),
    ]);
    const substituteRefs = substituteRefsByIndex.filter(Boolean);
    const painEntries = [
      ...exerciseEntries.filter((entry) => createsPainAlert(entry.completionReason) && entry.assignmentId),
      ...skippedExercises.filter((entry) => createsPainAlert(entry.skipReason) && entry.assignmentId),
    ];
    const alertAssignmentIds = [...new Set([
      ...exerciseEntries.map((entry) => entry.assignmentId),
      ...skippedExercises.map((entry) => entry.assignmentId),
    ].filter(Boolean))];
    const alertRefs = alertAssignmentIds.map((assignmentId) => doc(db, 'students', studentUid, 'coachingAlerts', `exercise_${assignmentId}`));
    const generalPainAlertRef = normalizedEarlyEnd.reason === COMPLETION_REASON.PAIN
      ? doc(db, 'students', studentUid, 'coachingAlerts', 'general_joint_pain')
      : null;
    const allSnaps = await Promise.all([...entryRefs, ...substituteRefs, ...alertRefs, ...(generalPainAlertRef ? [generalPainAlertRef] : [])].map((ref) => tx.get(ref)));
    const entrySnaps = allSnaps.slice(0, entryRefs.length);
    let substituteSnapOffset = entryRefs.length;
    const substituteSnapsByIndex = substituteRefsByIndex.map((ref) => ref ? allSnaps[substituteSnapOffset++] : null);
    const alertSnapOffset = entryRefs.length + substituteRefs.length;
    const alertSnapsByAssignmentId = new Map(
      allSnaps.slice(alertSnapOffset, alertSnapOffset + alertAssignmentIds.length)
        .map((snap, index) => [alertAssignmentIds[index], snap]),
    );
    const generalPainAlertSnap = generalPainAlertRef ? allSnaps[allSnaps.length - 1] : null;
    if (sessionSnap.exists()) {
      if (activeDraftSnap.exists() && matchesWorkoutDraftSession(activeDraftSnap.data(), safeSessionId)) {
        tx.delete(activeDraftRef);
      }
      return outcomesFromStoredSession(sessionSnap.data());
    }

    exerciseEntries.forEach((entry, index) => {
      if (Number(entry.adjustedSetCount) >= Number(entry.plannedSetCount)) return;
      const assignment = entry.source !== 'extra' && !entry.substitutedExerciseId && entrySnaps[index]?.exists()
        ? entrySnaps[index].data()
        : null;
      if (Number(assignment?.scheme) === SCHEME.ORIGINAL_PROGRESSION) return;
      const normalized = normalizeCompletionReason(entry.completionReason, entry.completionReasonNote);
      if (!normalized.valid) throw new Error(t('td.hay_chon_ly_do_phu_hop'));
    });

    const exerciseLogs = [];
    const outcomes = [];

    function activeSafetyAlert(assignmentId) {
      const snap = alertSnapsByAssignmentId.get(assignmentId);
      return snap?.exists() && snap.data().status !== 'resolved';
    }

    function writeProgressionAudit({ key, assignmentId = null, exerciseId, beforeState, afterState, source, reason, extraChanges = [] }) {
      const changes = [...auditChangesForState(beforeState, afterState), ...extraChanges];
      if (!changes.length) return;
      const auditId = `${safeSessionId}_${String(key || assignmentId || exerciseId).replaceAll('/', '_')}`;
      tx.set(doc(db, 'students', studentUid, 'progressionAudits', auditId), {
        studentUid,
        assignmentId,
        exerciseId,
        changes,
        source,
        reason: safeAuditReason(reason, 'Cập nhật sau buổi tập'), // i18n-data
        sessionId: safeSessionId,
        actorUid: studentUid,
        actorRole: 'engine',
        reviewDate: null,
        createdAt: serverTimestamp(),
      });
    }

    exerciseEntries.forEach((entry, i) => {
      const snap = entrySnaps[i];

      if (entry.source === 'extra') {
        const exercise = getExerciseById(entry.exerciseId);
        if (!exercise) throw new Error(`${t('td.bai_tap_them_khong_con_trong', { p0: entry.exerciseId })}`);

        const stored = snap.exists() ? snap.data() : null;
        const scheme = stored?.scheme || exercise.defaultScheme;
        const baseSchemeParams = stored?.schemeParams || exercise.defaultParams;
        const schemeParams = {
          ...baseSchemeParams,
          restSeconds: entry.restSeconds > 0 ? entry.restSeconds : (baseSchemeParams.restSeconds || 90),
        };
        const state = stored?.state || createInitialExtraState(exercise, entry.actualSets);
        const planned = getInitialPrescription({ scheme, schemeParams, state });
        const advanced = advanceSessionExercise({
          scheme, schemeParams, state, actualSets: entry.actualSets,
          adjustedSetCount: entry.adjustedSetCount || planned.sets,
          forceHold: shouldHoldProgressionForReason(entry.completionReason),
          holdReason: entry.completionReason ? `${completionReasonLabel(entry.completionReason)}${BUCKET_REASON_SUFFIX}` : '',
        });
        const sessionBest = bestSetOf(entry.actualSets);
        const priorPR = state.prWeight != null ? { weight: state.prWeight, reps: state.prReps || 0 } : null;
        const isNewPR = priorPR != null && (
          sessionBest.weight > priorPR.weight ||
          (sessionBest.weight === priorPR.weight && sessionBest.reps > priorPR.reps)
        );
        const prAfter = (priorPR == null || isNewPR) ? sessionBest : priorPR;

        exerciseLogs.push({
          sessionExerciseId: entry.sessionExerciseId || null,
          assignmentId: null,
          exerciseId: exercise.exerciseId,
          exerciseNameSnapshot: { vi: exercise.nameVi },
          source: 'extra',
          volumeCredits: defaultVolumeCredits(exercise),
          scheme,
          planned,
          plannedSetCount: advanced.plannedSetCount,
          adjustedSetCount: advanced.adjustedSetCount,
          actualSets: entry.actualSets,
          resultBucket: advanced.resultBucket,
          delta: advanced.delta,
          outcome: advanced.outcome,
          nextPrescription: advanced.nextPrescription,
          progressionHeld: advanced.progressionHeld,
          stage5: entry.stage5 || {},
          restSeconds: schemeParams.restSeconds,
          isPR: isNewPR,
          completionReason: entry.completionReason || '',
          completionReasonNote: entry.completionReasonNote || '',
        });
        outcomes.push({
          assignmentId: null,
          exerciseId: exercise.exerciseId,
          exerciseName: exercise.nameVi,
          source: 'extra',
          resultBucket: advanced.resultBucket,
          delta: advanced.delta,
          outcome: advanced.outcome,
          nextPrescription: advanced.nextPrescription,
          progressionHeld: advanced.progressionHeld,
          restSeconds: schemeParams.restSeconds,
          isPR: isNewPR,
          prAfter,
        });
        const persistedState = {
          ...advanced.nextState,
          lastOutcome: advanced.outcome,
          lastSessionId: sessionRef.id,
          lastUpdatedAt: serverTimestamp(),
          prWeight: prAfter.weight,
          prReps: prAfter.reps,
        };
        const persistenceFields = extraExerciseStateFields({
          exists: snap.exists(), exercise, scheme, baseSchemeParams, state: persistedState,
        });
        if (snap.exists()) {
          tx.update(entryRefs[i], { ...persistenceFields, updatedAt: serverTimestamp() });
        } else {
          tx.set(entryRefs[i], { ...persistenceFields, updatedAt: serverTimestamp() });
        }
        writeProgressionAudit({
          key: `extra_${exercise.exerciseId}`,
          exerciseId: exercise.exerciseId,
          beforeState: state,
          afterState: persistedState,
          source: advanced.progressionHeld ? 'safety' : 'engine',
          reason: advanced.resultBucket,
        });
        return;
      }

      if (!snap.exists()) throw new Error(`Assignment ${entry.assignmentId} not found`);
      const assignment = snap.data();

      const planned = getInitialPrescription({
        scheme: assignment.scheme, schemeParams: assignment.schemeParams, state: assignment.state,
      });

      if (entry.substitutedExerciseId) {
        // The original assignment remains untouched. The substitute follows the old
        // exercise's mechanism and level, with the weights the client chose today as its load.
        // That progress belongs to this slot of the programme, so it goes in the log (for the
        // assignment to carry on from if the client keeps the swap), not in the substitute's
        // own memory. When the old mechanism does not suit the substitute, it follows its own
        // remembered progression in extraExerciseStates instead.
        const substituteExercise = getExerciseById(entry.substitutedExerciseId);
        if (!substituteExercise) throw new Error(`${t('td.bai_thay_the_khong_con_trong', { p0: entry.substitutedExerciseId })}`);
        const substituteSnap = substituteSnapsByIndex[i];
        const stored = substituteSnap?.exists() ? substituteSnap.data() : null;
        const carried = substituteProgression(assignment, substituteExercise);
        const scheme = carried ? carried.scheme : (stored?.scheme || substituteExercise.defaultScheme);
        const baseSchemeParams = carried ? carried.schemeParams : (stored?.schemeParams || substituteExercise.defaultParams);
        const schemeParams = {
          ...baseSchemeParams,
          restSeconds: entry.restSeconds > 0 ? entry.restSeconds : (baseSchemeParams.restSeconds || 90),
        };
        const state = carried
          ? seedSubstituteLoad(carried, entry.actualSets)
          : (stored?.state || createInitialExtraState(substituteExercise, entry.actualSets));
        const substitutePlanned = getInitialPrescription({ scheme, schemeParams, state });
        const advanced = advanceSessionExercise({
          scheme,
          schemeParams,
          state,
          actualSets: entry.actualSets,
          adjustedSetCount: entry.adjustedSetCount || substitutePlanned.sets,
          forceHold: activeSafetyAlert(entry.assignmentId) || shouldHoldProgressionForReason(entry.completionReason),
          holdReason: activeSafetyAlert(entry.assignmentId)
            ? BUCKET_SAFETY_HOLD
            : (entry.completionReason ? `${completionReasonLabel(entry.completionReason)}${BUCKET_REASON_SUFFIX}` : ''),
        });
        const sessionBest = bestSetOf(entry.actualSets);
        const priorPR = state.prWeight != null ? { weight: state.prWeight, reps: state.prReps || 0 } : null;
        const isNewPR = priorPR != null && (
          sessionBest.weight > priorPR.weight ||
          (sessionBest.weight === priorPR.weight && sessionBest.reps > priorPR.reps)
        );
        const prAfter = (priorPR == null || isNewPR) ? sessionBest : priorPR;
        exerciseLogs.push({
          sessionExerciseId: entry.sessionExerciseId || null,
          assignmentId: entry.assignmentId,
          exerciseId: assignment.exerciseId,
          substitutedExerciseId: entry.substitutedExerciseId,
          exerciseNameSnapshot: { vi: substituteExercise.nameVi },
          source: 'substitute',
          volumeCredits: defaultVolumeCredits(substituteExercise),
          scheme,
          planned: substitutePlanned,
          originalPlanned: planned,
          plannedSetCount: advanced.plannedSetCount,
          adjustedSetCount: advanced.adjustedSetCount,
          actualSets: entry.actualSets,
          resultBucket: advanced.resultBucket,
          delta: advanced.delta,
          outcome: 'sub',
          progressionOutcome: advanced.outcome,
          nextPrescription: advanced.nextPrescription,
          originalNextPrescription: planned,
          progressionHeld: advanced.progressionHeld,
          ...(carried ? { carriedProgression: true, carriedState: plainState(advanced.nextState) } : {}),
          stage5: entry.stage5 || {},
          isPR: isNewPR,
          completionReason: entry.completionReason || '',
          completionReasonNote: entry.completionReasonNote || '',
        });
        outcomes.push({
          assignmentId: entry.assignmentId,
          exerciseId: substituteExercise.exerciseId,
          exerciseName: substituteExercise.nameVi,
          source: 'substitute',
          outcome: 'sub',
          progressionOutcome: advanced.outcome,
          resultBucket: advanced.resultBucket,
          delta: advanced.delta,
          nextPrescription: advanced.nextPrescription,
          originalNextPrescription: planned,
          substitutedExerciseId: entry.substitutedExerciseId,
          carriedProgression: Boolean(carried),
          progressionHeld: advanced.progressionHeld,
          isPR: isNewPR,
          prAfter,
        });
        const persistedState = {
          ...advanced.nextState,
          lastOutcome: advanced.outcome,
          lastSessionId: sessionRef.id,
          lastUpdatedAt: serverTimestamp(),
          prWeight: prAfter.weight,
          prReps: prAfter.reps,
        };
        if (!carried) {
          const persistenceFields = extraExerciseStateFields({
            exists: Boolean(substituteSnap?.exists()),
            exercise: substituteExercise,
            scheme,
            baseSchemeParams,
            state: persistedState,
          });
          const substituteRef = substituteRefsByIndex[i];
          if (substituteSnap?.exists()) tx.update(substituteRef, { ...persistenceFields, updatedAt: serverTimestamp() });
          else tx.set(substituteRef, { ...persistenceFields, updatedAt: serverTimestamp() });
        }
        writeProgressionAudit({
          key: `substitute_${entry.assignmentId}_${substituteExercise.exerciseId}`,
          assignmentId: entry.assignmentId,
          exerciseId: substituteExercise.exerciseId,
          beforeState: state,
          afterState: persistedState,
          source: advanced.progressionHeld ? 'safety' : 'engine',
          reason: advanced.resultBucket,
        });
        return;
      }

      const loadJump = normalizeLoadJump(entry.loadJump);
      const hasActiveSafetyAlert = activeSafetyAlert(entry.assignmentId);
      const reasonForcesHold = shouldHoldProgressionForReason(entry.completionReason);
      const advanced = advanceSessionExercise({
        scheme: assignment.scheme,
        schemeParams: assignment.schemeParams,
        state: assignment.state,
        actualSets: entry.actualSets,
        adjustedSetCount: entry.adjustedSetCount || planned.sets,
        forceHold: hasActiveSafetyAlert || reasonForcesHold,
        holdReason: hasActiveSafetyAlert
          ? BUCKET_SAFETY_HOLD
          : (entry.completionReason ? `${completionReasonLabel(entry.completionReason)}${BUCKET_REASON_SUFFIX}` : ''),
        // Học viên đã xác nhận tạ lệch lớn so với giáo án (load-jump.js, 2026-11-18).
        loadJumpConfirmed: Boolean(loadJump),
      });
      const { nextPrescription, nextState, resultBucket, delta, outcome, progressionHeld } = advanced;

      // Personal record: heaviest set ever logged for this assignment (reps as tiebreaker
      // at the same weight). No prior PR on record (brand new assignment, or one created
      // before this feature existed) just sets the baseline — the very first logged set
      // isn't awarded a "record" since there's nothing yet to beat.
      const sessionBest = bestSetOf(entry.actualSets);
      const priorPR = assignment.state.prWeight != null
        ? { weight: assignment.state.prWeight, reps: assignment.state.prReps || 0 }
        : null;
      const isNewPR = priorPR != null && (
        sessionBest.weight > priorPR.weight ||
        (sessionBest.weight === priorPR.weight && sessionBest.reps > priorPR.reps)
      );
      const prAfter = (priorPR == null || isNewPR) ? sessionBest : priorPR;

      exerciseLogs.push({
        sessionExerciseId: entry.sessionExerciseId || null,
        assignmentId: entry.assignmentId,
        exerciseId: assignment.exerciseId,
        exerciseNameSnapshot: entry.exerciseNameSnapshot || assignment.exerciseNameSnapshot || null,
        scheme: assignment.scheme,
        planned,
        ...(loadJump ? { loadJump } : {}),
        source: 'assigned',
        plannedSetCount: advanced.plannedSetCount,
        adjustedSetCount: advanced.adjustedSetCount,
        actualSets: entry.actualSets,
        resultBucket,
        delta,
        outcome,
        nextPrescription,
        progressionHeld,
        stage5: entry.stage5 || {},
        isPR: isNewPR,
        completionReason: entry.completionReason || '',
        completionReasonNote: entry.completionReasonNote || '',
      });
      outcomes.push({ assignmentId: entry.assignmentId, resultBucket, delta, outcome, nextPrescription, progressionHeld, isPR: isNewPR, prAfter });

      tx.update(entryRefs[i], {
        state: {
          ...nextState, lastOutcome: outcome, lastSessionId: sessionRef.id, lastUpdatedAt: serverTimestamp(),
          prWeight: prAfter.weight, prReps: prAfter.reps,
        },
        updatedAt: serverTimestamp(),
      });
      writeProgressionAudit({
        key: entry.assignmentId,
        assignmentId: entry.assignmentId,
        exerciseId: assignment.exerciseId,
        beforeState: assignment.state,
        afterState: nextState,
        source: progressionHeld ? 'safety' : 'engine',
        reason: resultBucket,
      });
    });

    skippedExercises.forEach((entry) => {
      exerciseLogs.push(buildSkippedSessionLog(entry));
      outcomes.push({
        assignmentId: entry.assignmentId,
        exerciseId: entry.exerciseId || null,
        exerciseName: entry.exerciseNameSnapshot?.vi || '',
        outcome: 'skipped',
        progressionHeld: true,
        nextPrescription: null,
      });
    });

    painEntries.forEach((entry) => {
      const assignmentId = entry.assignmentId;
      const existingSnap = alertSnapsByAssignmentId.get(assignmentId);
      const existing = existingSnap?.exists() ? existingSnap.data() : null;
      const exerciseId = entry.substitutedExerciseId || entry.exerciseId || existing?.exerciseId || '';
      const reasonNote = entry.completionReasonNote || entry.skipReasonNote || '';
      const alertRef = doc(db, 'students', studentUid, 'coachingAlerts', `exercise_${assignmentId}`);
      tx.set(alertRef, {
        studentUid,
        type: 'exercise-pain',
        assignmentId,
        exerciseId,
        exerciseName: entry.exerciseNameSnapshot?.vi || getExerciseById(exerciseId)?.nameVi || '',
        status: 'open',
        progressionHeld: true,
        latestSessionId: safeSessionId,
        latestNote: reasonNote,
        occurrences: Math.max(0, Number(existing?.occurrences) || 0) + 1,
        firstDetectedAt: existing?.firstDetectedAt || serverTimestamp(),
        lastDetectedAt: serverTimestamp(),
        acknowledgedAt: null,
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: '',
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'students', studentUid, 'coachingAlertEvents', `${safeSessionId}_${assignmentId}`), {
        studentUid,
        alertId: `exercise_${assignmentId}`,
        type: 'exercise-pain',
        assignmentId,
        exerciseId,
        sessionId: safeSessionId,
        note: reasonNote,
        source: 'workout',
        createdBy: studentUid,
        createdAt: serverTimestamp(),
      });
      writeProgressionAudit({
        key: `pain_${assignmentId}`,
        assignmentId,
        exerciseId,
        beforeState: {},
        afterState: {},
        source: 'safety',
        reason: 'Học viên báo đau hoặc khó chịu', // i18n-data
        extraChanges: existing?.status !== 'resolved' && existing ? [] : [{ field: 'progressionHold', before: false, after: true }],
      });
    });

    if (generalPainAlertRef) {
      const existing = generalPainAlertSnap?.exists() ? generalPainAlertSnap.data() : null;
      tx.set(generalPainAlertRef, {
        studentUid,
        type: 'general-joint-pain',
        assignmentId: null,
        exerciseId: null,
        exerciseName: '',
        status: 'open',
        progressionHeld: false,
        blocksVolumeIncrease: true,
        latestSessionId: safeSessionId,
        latestNote: normalizedEarlyEnd.note,
        occurrences: Math.max(0, Number(existing?.occurrences) || 0) + 1,
        firstDetectedAt: existing?.firstDetectedAt || serverTimestamp(),
        lastDetectedAt: serverTimestamp(),
        acknowledgedAt: null,
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: '',
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'students', studentUid, 'coachingAlertEvents', `${safeSessionId}_general_joint_pain`), {
        studentUid,
        alertId: 'general_joint_pain',
        type: 'general-joint-pain',
        assignmentId: null,
        exerciseId: null,
        sessionId: safeSessionId,
        note: normalizedEarlyEnd.note,
        source: 'workout-early-end',
        createdBy: studentUid,
        createdAt: serverTimestamp(),
      });
    }

    const performedAssignmentIds = [...new Set(exerciseLogs.map((log) => log.assignmentId).filter(Boolean))];
    const performedExerciseIdList = [...new Set(exerciseLogs.map((log) => log.substitutedExerciseId || log.exerciseId).filter(Boolean))];
    tx.set(sessionRef, {
      dayLabel, performedAt, clientNote, coachNote: '', durationSeconds,
      loggedAt: serverTimestamp(),
      studentUid,
      performedAssignmentIds,
      performedExerciseIds: performedExerciseIdList,
      exerciseLogs,
      completionContext: {
        endedEarly: completionContext?.endedEarly === true,
        earlyEndReason: normalizedEarlyEnd.reason,
        earlyEndReasonNote: normalizedEarlyEnd.note,
        incompleteAssignmentIds: Array.isArray(completionContext?.incompleteAssignmentIds)
          ? completionContext.incompleteAssignmentIds.map(String).slice(0, 50)
          : [],
        // Học viên đổi thứ tự bài (2026-11-18): thứ tự thật của các bài giáo án trong buổi.
        ...(completionContext?.exerciseOrderChanged === true ? {
          exerciseOrderChanged: true,
          exerciseOrderKept: completionContext.exerciseOrderKept === true,
          exerciseOrder: Array.isArray(completionContext.exerciseOrder)
            ? completionContext.exerciseOrder.map(String).slice(0, 50)
            : [],
        } : {}),
      },
    });
    if (activeDraftSnap.exists() && matchesWorkoutDraftSession(activeDraftSnap.data(), safeSessionId)) {
      tx.delete(activeDraftRef);
    }

    return outcomes;
  });

  return results;
}

export async function listExtraExerciseStates(studentUid) {
  const snap = await getDocs(collection(db, 'students', studentUid, 'extraExerciseStates'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listSessionHistory(studentUid, { max = 20 } = {}) {
  const col = collection(db, 'students', studentUid, 'sessions');
  const constraints = [orderBy('loggedAt', 'desc')];
  if (Number.isFinite(Number(max)) && Number(max) > 0) constraints.push(limit(Math.trunc(Number(max))));
  const snap = await getDocs(query(col, ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

function boundedPageSize(value, fallback = 20, ceiling = 100) {
  const parsed = Math.trunc(Number(value));
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(ceiling, parsed) : fallback;
}

/**
 * Cursor-based session history used by the Coach UI. The extra document is
 * only a has-more sentinel and is never rendered or billed again as part of
 * the next page cursor.
 */
export async function listSessionHistoryPage(studentUid, { max = 20, after = null } = {}) {
  const pageSize = boundedPageSize(max);
  const constraints = [orderBy('loggedAt', 'desc')];
  if (after) constraints.push(startAfter(after));
  constraints.push(limit(pageSize + 1));
  const snap = await getDocs(query(collection(db, 'students', studentUid, 'sessions'), ...constraints));
  const pageDocs = snap.docs.slice(0, pageSize);
  return {
    items: pageDocs.map((item) => ({ id: item.id, ...item.data() })),
    cursor: pageDocs[pageDocs.length - 1] || after || null,
    hasMore: snap.docs.length > pageSize,
  };
}

/**
 * Bounded analytics read: enough data for 4/8/12-week trends and, when an
 * active phase started earlier, the full current phase. This intentionally
 * does not load the student's lifetime history.
 */
export async function listSessionHistorySince(studentUid, { since } = {}) {
  const start = since instanceof Date ? since : new Date(since);
  if (!Number.isFinite(start.getTime())) throw new Error(t('td.moc_thoi_gian_thong_ke_khong'));
  const snap = await getDocs(query(
    collection(db, 'students', studentUid, 'sessions'),
    where('performedAt', '>=', start),
    orderBy('performedAt', 'desc'),
  ));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
}

// ------------------------------------------------------------
// Exercise notes — immutable journal entries scoped to one session + exercise.
// ------------------------------------------------------------

export async function createExerciseNote(studentUid, {
  sessionId, sessionLabel = '', sessionExerciseId = '', assignmentId = '', exerciseId,
  exerciseName = '', authorUid, authorRole, authorName = '', visibility = NOTE_VISIBILITY.SHARED,
  replyToNoteId = '', body,
}) {
  const normalizedBody = normalizeExerciseNoteText(body);
  const normalizedSessionId = String(sessionId || '').trim().replaceAll('/', '_');
  const normalizedExerciseId = String(exerciseId || '').trim();
  if (!normalizedBody) throw new Error(t('td.ghi_chu_dang_de_trong'));
  if (!normalizedSessionId || !normalizedExerciseId || !authorUid) throw new Error(t('td.thieu_thong_tin_buoi_tap_hoac'));
  const ref = await addDoc(collection(db, 'students', studentUid, 'exerciseNotes'), {
    studentUid,
    sessionId: normalizedSessionId,
    sessionLabel: String(sessionLabel || '').trim().slice(0, 120),
    sessionExerciseId: String(sessionExerciseId || '').trim().slice(0, 180),
    assignmentId: String(assignmentId || '').trim().slice(0, 180),
    exerciseId: normalizedExerciseId.slice(0, 180),
    exerciseName: String(exerciseName || '').trim().slice(0, 180),
    authorUid,
    authorRole: authorRole === 'coach' ? 'coach' : 'student',
    authorName: String(authorName || '').trim().slice(0, 120),
    visibility: normalizeExerciseNoteVisibility(authorRole, visibility),
    replyToNoteId: String(replyToNoteId || '').trim().slice(0, 180),
    body: normalizedBody,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id };
}

export async function listExerciseNotesForExercise(studentUid, exerciseId, { sharedOnly = false } = {}) {
  const constraints = [where('exerciseId', '==', String(exerciseId || '').trim())];
  if (sharedOnly) constraints.push(where('visibility', '==', NOTE_VISIBILITY.SHARED));
  const snap = await getDocs(query(collection(db, 'students', studentUid, 'exerciseNotes'), ...constraints));
  return sortExerciseNotes(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
}

export async function getExerciseNote(studentUid, noteId) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'exerciseNotes', noteId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ------------------------------------------------------------
// Coach notifications + per-device Web Push registration.
// Notification documents are written only by the trusted Cloud Function.
// ------------------------------------------------------------

export function subscribeCoachNotifications(coachUid, onItems, onError = () => {}) {
  const q = query(collection(db, 'coaches', coachUid, 'notifications'), orderBy('createdAt', 'desc'), limit(80));
  return onSnapshot(q, (snap) => onItems(snap.docs.map((item) => ({ id: item.id, ...item.data() }))), onError);
}

// One lightweight, coach-scoped stream for daily triage. Alert documents are
// materialized by trusted Cloud Functions; the browser only reads and records
// David's handling decision.
export function subscribeCoachReviewAlerts(coachUid, onItems, onError = () => {}, { max = 20 } = {}) {
  const pageSize = boundedPageSize(max);
  const q = query(
    collection(db, 'coaches', coachUid, 'reviewAlerts'),
    orderBy('lastDetectedAt', 'desc'),
    limit(pageSize + 1),
  );
  return onSnapshot(q, (snap) => {
    const pageDocs = snap.docs.slice(0, pageSize);
    onItems(pageDocs.map((item) => ({ id: item.id, ...item.data() })), {
      cursor: pageDocs[pageDocs.length - 1] || null,
      hasMore: snap.docs.length > pageSize,
    });
  }, onError);
}

export async function listCoachReviewAlertsPage(coachUid, { max = 20, after = null } = {}) {
  const pageSize = boundedPageSize(max);
  const constraints = [orderBy('lastDetectedAt', 'desc')];
  if (after) constraints.push(startAfter(after));
  constraints.push(limit(pageSize + 1));
  const snap = await getDocs(query(collection(db, 'coaches', coachUid, 'reviewAlerts'), ...constraints));
  const pageDocs = snap.docs.slice(0, pageSize);
  return {
    items: pageDocs.map((item) => ({ id: item.id, ...item.data() })),
    cursor: pageDocs[pageDocs.length - 1] || after || null,
    hasMore: snap.docs.length > pageSize,
  };
}

async function reviewAlertCount(coachUid, constraints = []) {
  const source = collection(db, 'coaches', coachUid, 'reviewAlerts');
  const snap = await getCountFromServer(constraints.length ? query(source, ...constraints) : source);
  return snap.data().count;
}

// Every status an alert can have except 'resolved' (the rules allow only these four).
const ACTIVE_ALERT_STATUSES = ['open', 'acknowledged', 'in_progress'];

/** Exact counters, reading only the urgent and technical alerts that are still waiting. */
export async function getCoachReviewAlertSummary(coachUid) {
  const source = collection(db, 'coaches', coachUid, 'reviewAlerts');
  const [open, acknowledged, inProgress, resolved, urgentSnap, technicalSnap] = await Promise.all([
    reviewAlertCount(coachUid, [where('status', '==', 'open')]),
    reviewAlertCount(coachUid, [where('status', '==', 'acknowledged')]),
    reviewAlertCount(coachUid, [where('status', '==', 'in_progress')]),
    reviewAlertCount(coachUid, [where('status', '==', 'resolved')]),
    getDocs(query(source, where('priority', '==', 'urgent'), where('status', 'in', ACTIVE_ALERT_STATUSES))),
    getDocs(query(source, where('type', '==', 'technical-error'), where('status', 'in', ACTIVE_ALERT_STATUSES))),
  ]);
  // Only alerts still waiting are read, so handled ones never add to the load. The documents
  // are handed back too: the dashboard shows every one of them, however many routine alerts
  // are paged in.
  const pinned = new Map();
  [...urgentSnap.docs, ...technicalSnap.docs].forEach((item) => pinned.set(item.id, { id: item.id, ...item.data() }));
  return {
    open,
    urgent: urgentSnap.docs.length,
    technical: technicalSnap.docs.length,
    inProgress: acknowledged + inProgress,
    resolved,
    pinned: [...pinned.values()],
  };
}

export async function updateCoachReviewAlert(coachUid, alertId, {
  action, note = '', reviewDate = null, expectedVersion = null,
}) {
  const actionStatus = {
    viewed: 'acknowledged', 'adjust-program': 'in_progress', 'contact-client': 'in_progress',
    complete: 'resolved', reopen: 'open',
  };
  const status = actionStatus[action];
  if (!status) throw new Error(t('td.thao_tac_xu_ly_canh_bao'));
  const ref = doc(db, 'coaches', coachUid, 'reviewAlerts', alertId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(t('td.canh_bao_nay_khong_con_ton'));
    const current = snap.data();
    const version = Math.max(1, Number(current.version) || 1);
    if (expectedVersion != null && Number(expectedVersion) !== version) {
      throw new Error(t('td.canh_bao_vua_duoc_cap_nhat'));
    }
    tx.update(ref, {
      status, action, coachNote: String(note || '').trim().slice(0, 2000),
      reviewDate: reviewDate || null, handledBy: coachUid,
      handledAt: serverTimestamp(), updatedAt: serverTimestamp(), version: version + 1,
    });
  });
}

export async function setPhaseSchedule(studentUid, phaseId, { plannedStartDate = '', plannedEndDate = '' } = {}) {
  if (plannedStartDate && plannedEndDate && plannedEndDate < plannedStartDate) {
    throw new Error(t('td.ngay_ket_thuc_phai_bang_hoac'));
  }
  await updateDoc(doc(db, 'students', studentUid, 'phases', phaseId), {
    plannedStartDate: String(plannedStartDate || ''),
    plannedEndDate: String(plannedEndDate || ''),
    scheduleUpdatedAt: serverTimestamp(),
  });
}

/** The cycle's goal: tăng cơ, sức mạnh, sức mạnh + tăng cơ, or '' to clear it. */
export async function setPhaseGoal(studentUid, phaseId, goal) {
  await updateDoc(doc(db, 'students', studentUid, 'phases', phaseId), {
    goal: normalizePhaseGoal(goal),
    goalUpdatedAt: serverTimestamp(),
  });
}

export function phaseReviewDocumentId(phaseId, activationRevision = 1) {
  return `${String(phaseId || '').trim()}__r${Math.max(1, Number(activationRevision) || 1)}`;
}

export async function getPhaseReview(studentUid, phaseOrId, activationRevision = 1) {
  const phaseId = typeof phaseOrId === 'object' ? phaseOrId?.id : phaseOrId;
  const revision = typeof phaseOrId === 'object' ? phaseOrId?.activationRevision : activationRevision;
  if (!phaseId) return null;
  const snap = await getDoc(doc(db, 'students', studentUid, 'phaseReviews', phaseReviewDocumentId(phaseId, revision)));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listLockedPhaseReviews(studentUid) {
  const snap = await getDocs(query(
    collection(db, 'students', studentUid, 'phaseReviews'),
    where('status', '==', 'locked'),
  ));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => Number(b.snapshot?.phase?.snapshotAtMs || 0) - Number(a.snapshot?.phase?.snapshotAtMs || 0));
}

export async function createLockedPhaseReview(studentUid, phaseId, snapshot, coachUid) {
  const phaseRef = doc(db, 'students', studentUid, 'phases', phaseId);
  await runTransaction(db, async (tx) => {
    const phaseSnap = await tx.get(phaseRef);
    if (!phaseSnap.exists() || phaseSnap.data().status !== 'active') {
      throw new Error(t('td.chi_co_the_tong_ket_chu'));
    }
    const activationRevision = Math.max(1, Number(phaseSnap.data().activationRevision) || 1);
    const reviewRef = doc(db, 'students', studentUid, 'phaseReviews', phaseReviewDocumentId(phaseId, activationRevision));
    const reviewSnap = await tx.get(reviewRef);
    if (reviewSnap.exists()) throw new Error(t('td.tong_ket_chu_ky_da_duoc'));
    if (snapshot?.status !== 'locked' || snapshot?.phase?.id !== phaseId
        || Math.max(1, Number(snapshot?.phase?.activationRevision) || 1) !== activationRevision) {
      throw new Error(t('td.snapshot_tong_ket_khong_hop_le'));
    }
    tx.set(reviewRef, {
      studentUid,
      phaseId,
      activationRevision,
      phaseName: String(phaseSnap.data().name || snapshot.phase.name || ''),
      status: 'locked',
      schemaVersion: Number(snapshot.schemaVersion) || 1,
      snapshot,
      lockedBy: coachUid,
      lockedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  });
  return phaseReviewDocumentId(phaseId, snapshot?.phase?.activationRevision);
}

export async function listPhaseReviewAppendices(studentUid, reviewId) {
  const snap = await getDocs(collection(db, 'students', studentUid, 'phaseReviews', reviewId, 'appendices'));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
}

export async function addPhaseReviewAppendix(studentUid, reviewId, { body, reason }, coachUid) {
  const safeBody = String(body || '').trim();
  const safeReason = String(reason || '').trim();
  if (!safeBody || !safeReason) throw new Error(t('td.phu_luc_can_co_noi_dung'));
  const reviewRef = doc(db, 'students', studentUid, 'phaseReviews', reviewId);
  const reviewSnap = await getDoc(reviewRef);
  if (!reviewSnap.exists() || reviewSnap.data().status !== 'locked') throw new Error(t('td.tong_ket_chua_duoc_khoa'));
  const review = reviewSnap.data();
  const ref = doc(collection(db, 'students', studentUid, 'phaseReviews', reviewId, 'appendices'));
  await setDoc(ref, {
    studentUid, phaseId: review.phaseId, reviewId,
    body: safeBody.slice(0, 4000), reason: safeReason.slice(0, 1000),
    createdBy: coachUid, createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function listDeloadDecisions(studentUid, phaseOrId = null, activationRevision = 1) {
  const phaseId = typeof phaseOrId === 'object' ? phaseOrId?.id : phaseOrId;
  const revision = typeof phaseOrId === 'object' ? phaseOrId?.activationRevision : activationRevision;
  const source = collection(db, 'students', studentUid, 'deloadDecisions');
  const snap = phaseId ? await getDocs(query(source, where('phaseId', '==', phaseId))) : await getDocs(source);
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .filter((item) => !phaseId || Math.max(1, Number(item.activationRevision) || 1) === Math.max(1, Number(revision) || 1))
    .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
}

export async function createDeloadDecision(studentUid, phaseId, {
  action, reason, scheduledDate = '', recommendationSnapshot = {},
}, coachUid) {
  const allowed = new Set(['no-deload', 'schedule', 'start', 'complete', 'dismiss']);
  const safeAction = String(action || '');
  const safeReason = String(reason || '').trim();
  if (!allowed.has(safeAction)) throw new Error(t('td.quyet_dinh_deload_khong_hop_le'));
  if (!safeReason) throw new Error(t('td.hay_ghi_ly_do_cho_quyet'));
  if (safeAction === 'schedule' && !scheduledDate) throw new Error(t('td.hay_chon_ngay_du_kien_deload'));
  const phaseSnap = await getDoc(doc(db, 'students', studentUid, 'phases', phaseId));
  if (!phaseSnap.exists() || phaseSnap.data().status !== 'active') throw new Error(t('td.chi_luu_quyet_dinh_cho_chu'));
  const activationRevision = Math.max(1, Number(phaseSnap.data().activationRevision) || 1);
  const ref = doc(collection(db, 'students', studentUid, 'deloadDecisions'));
  await setDoc(ref, {
    studentUid, phaseId, activationRevision, phaseName: String(phaseSnap.data().name || ''),
    action: safeAction, reason: safeReason.slice(0, 2000),
    scheduledDate: String(scheduledDate || ''),
    recommendationSnapshot,
    createdBy: coachUid, createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function markCoachNotificationRead(coachUid, notificationId) {
  await updateDoc(doc(db, 'coaches', coachUid, 'notifications', notificationId), { readAt: serverTimestamp() });
}

export async function markAllCoachNotificationsRead(coachUid, notifications = []) {
  const unread = notifications.filter((item) => !item.readAt);
  for (let offset = 0; offset < unread.length; offset += 400) {
    const batch = writeBatch(db);
    unread.slice(offset, offset + 400).forEach((item) => batch.update(
      doc(db, 'coaches', coachUid, 'notifications', item.id),
      { readAt: serverTimestamp() },
    ));
    await batch.commit();
  }
}

export async function saveCoachNotificationDevice(coachUid, deviceId, { token, enabled = true, platform = '' }) {
  const ref = doc(db, 'coaches', coachUid, 'notificationDevices', String(deviceId).replaceAll('/', '_'));
  const existing = await getDoc(ref);
  await setDoc(ref, {
    token: String(token || ''), enabled: enabled === true,
    platform: String(platform || '').slice(0, 300),
    createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCoachNotificationDevice(coachUid, deviceId) {
  await deleteDoc(doc(db, 'coaches', coachUid, 'notificationDevices', String(deviceId).replaceAll('/', '_')));
}

/** The student's own device, for the evening reminder to log their meals (2026-11-04). */
export async function saveStudentNotificationDevice(studentUid, deviceId, { token, enabled = true, platform = '' }) {
  const ref = doc(db, 'students', studentUid, 'notificationDevices', String(deviceId).replaceAll('/', '_'));
  const existing = await getDoc(ref);
  await setDoc(ref, {
    token: String(token || ''), enabled: enabled === true,
    platform: String(platform || '').slice(0, 300),
    createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudentNotificationDevice(studentUid, deviceId) {
  await deleteDoc(doc(db, 'students', studentUid, 'notificationDevices', String(deviceId).replaceAll('/', '_')));
}

// ------------------------------------------------------------
// Active workout draft — one resumable session per student
// ------------------------------------------------------------

function activeWorkoutDraftRef(studentUid) {
  return doc(db, 'students', studentUid, 'workoutDrafts', 'active');
}

function workoutDraftPayload(studentUid, draft, revision) {
  return {
    version: Number(draft.version) || 4,
    studentUid,
    day: String(draft.day || ''),
    phaseId: draft.phaseId || null,
    performedDate: String(draft.performedDate || ''),
    clientNote: String(draft.clientNote || ''),
    sessionStartTime: Number(draft.sessionStartTime) || Date.now(),
    sessionId: String(draft.sessionId || ''),
    exercises: Array.isArray(draft.exercises) ? draft.exercises : [],
    orderChoice: draft.orderChoice === 'keep' || draft.orderChoice === 'today' ? draft.orderChoice : '',
    savedAt: Number(draft.savedAt) || Date.now(),
    deviceId: String(draft.deviceId || ''),
    revision,
    updatedAt: serverTimestamp(),
  };
}

export async function getActiveWorkoutDraft(studentUid) {
  const snap = await getDoc(activeWorkoutDraftRef(studentUid));
  return snap.exists() ? snap.data() : null;
}

export async function saveActiveWorkoutDraft(studentUid, draft, { expectedRevision = null } = {}) {
  const ref = activeWorkoutDraftRef(studentUid);
  const safeSessionId = String(draft?.sessionId || '').trim().replaceAll('/', '_');
  if (!safeSessionId) throw new Error(t('td.ban_nhap_buoi_tap_thieu_ma'));
  const sessionRef = doc(db, 'students', studentUid, 'sessions', safeSessionId);
  return runTransaction(db, async (tx) => {
    const [snap, sessionSnap] = await Promise.all([tx.get(ref), tx.get(sessionRef)]);
    const current = snap.exists() ? snap.data() : null;
    const disposition = workoutDraftWriteDisposition({
      currentDraft: current,
      recordedSession: sessionSnap.exists(),
      expectedRevision,
    });
    if (disposition === 'ended') {
      if (snap.exists() && matchesWorkoutDraftSession(snap.data(), safeSessionId)) tx.delete(ref);
      return { status: 'ended', revision: null };
    }
    const currentRevision = Math.max(0, Math.trunc(Number(current?.revision) || 0));
    if (disposition === 'conflict') {
      return { status: 'conflict', draft: current, revision: currentRevision };
    }
    // Read the same documents that switching phases changes. A concurrent
    // switch retries this transaction before a stale tab can recreate a draft.
    const assignmentIds = [...new Set((draft.exercises || []).filter((item) => item.source !== 'extra').map((item) => item.assignmentId).filter(Boolean))];
    const assignmentSnaps = await Promise.all(assignmentIds.map((id) => tx.get(doc(db, 'students', studentUid, 'assignments', id))));
    if (assignmentSnaps.some((item) => !item.exists() || item.data().active === false || item.data().setupRequired)) {
      throw new Error(t('td.giao_an_da_thay_doi_hay'));
    }
    if (draft.phaseId) {
      const phaseSnap = await tx.get(doc(db, 'students', studentUid, 'phases', draft.phaseId));
      if (!phaseSnap.exists() || phaseSnap.data().status !== 'active') throw new Error(t('td.chu_ky_da_thay_doi_hay'));
    }
    const revision = currentRevision + 1;
    tx.set(ref, workoutDraftPayload(studentUid, draft, revision));
    return { status: 'saved', draft: { ...draft, revision }, revision };
  });
}

export async function deleteActiveWorkoutDraft(studentUid, sessionId = null) {
  const ref = activeWorkoutDraftRef(studentUid);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { status: 'missing' };
    const current = snap.data();
    if (sessionId && current.sessionId !== sessionId) return { status: 'different-session', draft: current };
    tx.delete(ref);
    return { status: 'deleted' };
  });
}

export function subscribeActiveWorkoutDraft(studentUid, onDraft, onError = () => {}) {
  return onSnapshot(activeWorkoutDraftRef(studentUid), (snap) => {
    onDraft(snap.exists() ? snap.data() : null);
  }, onError);
}

export async function listVolumeCheckIns(studentUid, { max = null } = {}) {
  const source = collection(db, 'students', studentUid, 'checkIns');
  const snap = Number.isFinite(Number(max)) && Number(max) > 0
    ? await getDocs(query(source, orderBy('submittedAt', 'desc'), limit(boundedPageSize(max, 50, 200))))
    : await getDocs(source);
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .filter((item) => item.type === 'volume-recovery')
    .sort((a, b) => (b.submittedAt?.toMillis?.() || 0) - (a.submittedAt?.toMillis?.() || 0));
}

export async function listVolumeCheckInsSince(studentUid, { since } = {}) {
  const start = since instanceof Date ? since : new Date(since);
  if (!Number.isFinite(start.getTime())) throw new Error(t('td.moc_thoi_gian_check_in_khong'));
  const snap = await getDocs(query(
    collection(db, 'students', studentUid, 'checkIns'),
    where('submittedAt', '>=', start),
    orderBy('submittedAt', 'desc'),
  ));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .filter((item) => item.type === 'volume-recovery');
}

export async function createVolumeCheckIn(studentUid, { muscleRecovery, fatigue, jointPain, performance, note = '' }) {
  const checkInRef = doc(collection(db, 'students', studentUid, 'checkIns'));
  const jointPainValue = Number(jointPain);
  const alertRef = doc(db, 'students', studentUid, 'coachingAlerts', 'general_joint_pain');
  await runTransaction(db, async (tx) => {
    const alertSnap = jointPainValue >= 2 ? await tx.get(alertRef) : null;
    tx.set(checkInRef, {
      type: 'volume-recovery',
      muscleRecovery,
      fatigue: Number(fatigue),
      jointPain: jointPainValue,
      performance: Number(performance),
      note: String(note || '').trim(),
      submittedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    if (jointPainValue < 2) return;
    const existing = alertSnap?.exists() ? alertSnap.data() : null;
    tx.set(alertRef, {
      studentUid,
      type: 'general-joint-pain',
      assignmentId: null,
      exerciseId: null,
      exerciseName: '',
      status: 'open',
      progressionHeld: false,
      blocksVolumeIncrease: true,
      latestCheckInId: checkInRef.id,
      latestNote: String(note || '').trim(),
      latestJointPain: jointPainValue,
      occurrences: Math.max(0, Number(existing?.occurrences) || 0) + 1,
      firstDetectedAt: existing?.firstDetectedAt || serverTimestamp(),
      lastDetectedAt: serverTimestamp(),
      acknowledgedAt: null,
      resolvedAt: null,
      resolvedBy: null,
      resolutionNote: '',
      updatedAt: serverTimestamp(),
    });
    tx.set(doc(db, 'students', studentUid, 'coachingAlertEvents', `checkin_${checkInRef.id}`), {
      studentUid,
      alertId: 'general_joint_pain',
      type: 'general-joint-pain',
      assignmentId: null,
      exerciseId: null,
      sessionId: null,
      checkInId: checkInRef.id,
      jointPain: jointPainValue,
      note: String(note || '').trim(),
      source: 'check-in',
      createdBy: studentUid,
      createdAt: serverTimestamp(),
    });
  });
  return checkInRef;
}

export async function listCoachingAlerts(studentUid, { max = null, activeOnly = false } = {}) {
  const source = collection(db, 'students', studentUid, 'coachingAlerts');
  const snap = activeOnly
    ? await getDocs(query(source, where('status', '!=', 'resolved')))
    : Number.isFinite(Number(max)) && Number(max) > 0
    ? await getDocs(query(source, orderBy('lastDetectedAt', 'desc'), limit(boundedPageSize(max, 50, 200))))
    : await getDocs(source);
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => (b.lastDetectedAt?.toMillis?.() || 0) - (a.lastDetectedAt?.toMillis?.() || 0));
}

export async function listProgressionAudits(studentUid, { max = 100 } = {}) {
  const source = collection(db, 'students', studentUid, 'progressionAudits');
  const q = max == null ? query(source, orderBy('createdAt', 'desc')) : query(source, orderBy('createdAt', 'desc'), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function resolveCoachingAlert(studentUid, alertId, {
  action, note = '', actorUid = '', reviewDate = null,
} = {}) {
  const allowed = new Set(['acknowledge', 'hold', 'resume']);
  if (!allowed.has(action)) throw new Error(t('td.thao_tac_canh_bao_khong_hop'));
  const alertRef = doc(db, 'students', studentUid, 'coachingAlerts', alertId);
  const auditRef = doc(collection(db, 'students', studentUid, 'progressionAudits'));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(alertRef);
    if (!snap.exists()) throw new Error(t('td.canh_bao_khong_con_ton_tai'));
    const alert = snap.data();
    const nowFields = action === 'resume'
      ? { status: 'resolved', progressionHeld: false, blocksVolumeIncrease: false, resolvedAt: serverTimestamp(), resolvedBy: actorUid }
      : { status: action === 'hold' ? 'holding' : 'acknowledged', acknowledgedAt: serverTimestamp(), acknowledgedBy: actorUid };
    tx.update(alertRef, {
      ...nowFields,
      resolutionNote: String(note || '').trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    if (alert.type === 'exercise-pain' && action === 'resume' && alert.progressionHeld !== false) {
      tx.set(auditRef, {
        studentUid,
        assignmentId: alert.assignmentId || null,
        exerciseId: alert.exerciseId || '',
        changes: [{ field: 'progressionHold', before: true, after: false }],
        source: 'safety-resolved',
        reason: safeAuditReason(note, 'David cho phép progression hoạt động lại'), // i18n-data
        sessionId: null,
        actorUid,
        actorRole: 'coach',
        reviewDate: reviewDate || null,
        createdAt: serverTimestamp(),
      });
    }
  });
}

// ------------------------------------------------------------
// Progress photos — the actual image bytes live in Firebase Storage
// (uploaded/deleted by the caller with the Storage SDK directly, since
// that needs the `storage` instance from firebase-init.js, not `db`);
// these functions only manage the Firestore metadata doc that points at
// each photo (downloadURL, storagePath, takenAt, note).
// ------------------------------------------------------------

export async function listProgressPhotos(studentUid) {
  const col = collection(db, 'students', studentUid, 'progressPhotos');
  const snap = await getDocs(query(col, orderBy('takenAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

const PHOTO_ANGLES = Object.freeze(['front', 'side', 'back']);

export async function addProgressPhoto(studentUid, { takenAt, note = '', downloadURL, storagePath, angle = '', thumbURL = '', thumbPath = '' }) {
  return addDoc(collection(db, 'students', studentUid, 'progressPhotos'), {
    takenAt, note, downloadURL, storagePath,
    // Small copy for photo grids (2026-11-25); older photos have none and grids fall back to downloadURL.
    ...(thumbURL && thumbPath ? { thumbURL, thumbPath } : {}),
    // Photos from before angles existed have none; an unknown value is left out, not stored.
    ...(PHOTO_ANGLES.includes(angle) ? { angle } : {}),
    createdAt: serverTimestamp(),
  });
}

/** Tag or re-tag a photo as front, side or back. */
export async function setProgressPhotoAngle(studentUid, photoId, angle) {
  if (!PHOTO_ANGLES.includes(angle)) throw new Error(t('td.goc_chup_khong_hop_le'));
  await updateDoc(doc(db, 'students', studentUid, 'progressPhotos', photoId), { angle });
}

// Body measurements (cm): the student's own record, the coach reads. One record is one
// measuring day with any of the sites in measurement-sites.js (blank ones are left out).
export async function addBodyMeasurement(studentUid, { loggedAt, note = '', ...sites }) {
  const { values, error } = cleanMeasurements(sites);
  if (error) throw new Error(error);
  return addDoc(collection(db, 'students', studentUid, 'bodyMeasurements'), {
    ...values, loggedAt, ...(note ? { note: String(note).slice(0, 200) } : {}), createdAt: serverTimestamp(),
  });
}

export async function listBodyMeasurements(studentUid, { max = 100 } = {}) {
  const col = collection(db, 'students', studentUid, 'bodyMeasurements');
  const snap = await getDocs(query(col, orderBy('loggedAt', 'desc'), limit(max)));
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function deleteBodyMeasurement(studentUid, logId) {
  await deleteDoc(doc(db, 'students', studentUid, 'bodyMeasurements', logId));
}

export async function deleteProgressPhotoDoc(studentUid, photoId) {
  await deleteDoc(doc(db, 'students', studentUid, 'progressPhotos', photoId));
}

// ------------------------------------------------------------
// Body weight log — paired with the Progress Photos page rather than
// the workout-logging flow, since it's a periodic check-in, not a
// per-session thing.
// ------------------------------------------------------------

export async function listBodyWeightLogs(studentUid, { max = 100, oldestFirst = false } = {}) {
  const col = collection(db, 'students', studentUid, 'bodyWeightLogs');
  // oldestFirst: the first weigh-ins on file, so "since the start" needs no full read.
  const snap = await getDocs(query(col, orderBy('loggedAt', oldestFirst ? 'asc' : 'desc'), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addBodyWeightLog(studentUid, { weight, loggedAt, note = '' }) {
  return addDoc(collection(db, 'students', studentUid, 'bodyWeightLogs'), {
    weight, loggedAt, note, createdAt: serverTimestamp(),
  });
}

/** Sửa số cân của một lần cân đã có (ghi lại trong cùng ngày). Giữ nguyên loggedAt. */
export async function updateBodyWeightLog(studentUid, logId, { weight, note } = {}) {
  const change = { weight, updatedAt: serverTimestamp() };
  if (note !== undefined) change.note = note;
  await updateDoc(doc(db, 'students', studentUid, 'bodyWeightLogs', logId), change);
}

// ------------------------------------------------------------
// Program Library — reusable day templates the coach builds from a real
// student's current assignments (e.g. "Back Day 1"), so a new client's
// program doesn't have to be rebuilt exercise-by-exercise from scratch.
// Coach-owned, not tied to any student — lives under coaches/{coachUid}.
// Deliberately does NOT store weight/Training Max: those are specific to
// each client's actual strength, never reusable, so applying a template
// still asks for a fresh starting value per exercise.
// ------------------------------------------------------------

export async function listProgramTemplates(coachUid) {
  const col = collection(db, 'coaches', coachUid, 'programTemplates');
  const snap = await getDocs(query(col, orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function saveProgramTemplate(coachUid, { name, sourceDayLabel, exercises }) {
  return addDoc(collection(db, 'coaches', coachUid, 'programTemplates'), {
    name, sourceDayLabel, exercises: templateExerciseList(exercises), createdAt: serverTimestamp(),
  });
}

export async function importTemplateExercises(studentUid, exercises, dayLabel) {
  if (!exercises.length || exercises.length > 450) throw new Error(t('td.hay_chon_tu_1_den_450'));
  const phases = await listPhases(studentUid);
  const period = resolvePeriodization(phases);
  const phaseId = period.activePhase?.id || period.draftPhases[0]?.id || period.orderedPhases[0]?.id || null;
  const items = exercises.map((item) => unconfiguredTemplateAssignment(item, dayLabel));
  const batch = writeBatch(db);
  items.forEach(({ initialState, ...item }) => {
    batch.set(doc(collection(db, 'students', studentUid, 'assignments')), {
      ...item, phaseId, state: initialState, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

// ------------------------------------------------------------
// Món theo nhãn dinh dưỡng (nutrition-label-foods.js): David nhập, học viên của David đọc.
// ------------------------------------------------------------

/** Sản phẩm David đã nhập, theo tên; mặc định bỏ sản phẩm đã ẩn. */
export async function listLabelFoods(coachUid, { includeArchived = false } = {}) {
  if (!coachUid) return [];
  const snap = await getDocs(collection(db, 'coaches', coachUid, 'labelFoods'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((food) => includeArchived || !food.archived)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
}

/** Món của tôi (2026-11-10): các bữa học viên tự lưu, mới nhất trước. Coach chỉ đọc. */
export async function listMyDishes(studentUid) {
  if (!studentUid) return [];
  const snap = await getDocs(collection(db, 'students', studentUid, 'myDishes'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}

/** Lưu một món mới ({ name, items } đã qua normalizeMyDish). Trả về id. */
export async function saveMyDish(studentUid, dish) {
  const ref = await addDoc(collection(db, 'students', studentUid, 'myDishes'), {
    name: dish.name, items: dish.items, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteMyDish(studentUid, dishId) {
  await deleteDoc(doc(db, 'students', studentUid, 'myDishes', dishId));
}

/** Sản phẩm của tôi (2026-11-17): sản phẩm đóng gói học viên tự thêm (cùng dạng Món theo nhãn).
 *  Học viên thêm, sửa, ẩn; coach chỉ xem. Mới nhất trước theo tên. */
export async function listMyLabelFoods(studentUid, { includeArchived = false } = {}) {
  if (!studentUid) return [];
  const snap = await getDocs(collection(db, 'students', studentUid, 'myLabelFoods'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), mine: true }))
    .filter((food) => includeArchived || !food.archived)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
}

/** Thêm hoặc sửa một sản phẩm của học viên. raw như normalizeLabelFood nhận; món tự ước tính
 *  (raw.estimated, 2026-12-04) như normalizeEstimatedFood nhận. Trả về id. */
export async function saveMyLabelFood(studentUid, raw, foodId = null) {
  const result = raw?.estimated === true ? normalizeEstimatedFood(raw) : normalizeLabelFood(raw);
  if (!result.ok) throw new Error(result.errors.join(' '));
  const data = { ...result.food, archived: false, updatedAt: serverTimestamp() };
  if (foodId) {
    await updateDoc(doc(db, 'students', studentUid, 'myLabelFoods', foodId), data);
    return foodId;
  }
  const ref = await addDoc(collection(db, 'students', studentUid, 'myLabelFoods'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

/** Xoá một sản phẩm của học viên. Món đã ghi giữ bản sao số liệu nên không đổi. */
export async function deleteMyLabelFood(studentUid, foodId) {
  await deleteDoc(doc(db, 'students', studentUid, 'myLabelFoods', foodId));
}

/** Thêm hoặc sửa một sản phẩm. raw như normalizeLabelFood nhận. Trả về id. */
export async function saveLabelFood(coachUid, raw, foodId = null) {
  const result = normalizeLabelFood(raw);
  if (!result.ok) throw new Error(result.errors.join(' '));
  const data = { ...result.food, archived: false, updatedAt: serverTimestamp() };
  if (foodId) {
    // David sửa và lưu một món tự ước tính đã đưa vào danh sách chung: số giờ là số David đã xem,
    // bỏ dấu "ước tính". Nguồn (sourceRef) giữ nguyên vì updateDoc không đụng trường không gửi.
    if (!result.food.estimated) data.estimated = deleteField();
    await updateDoc(doc(db, 'coaches', coachUid, 'labelFoods', foodId), data);
    return foodId;
  }
  const ref = await addDoc(collection(db, 'coaches', coachUid, 'labelFoods'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

/** Sản phẩm các học viên của David tự thêm (2026-12-01), để David xem và đưa vào danh sách chung.
 *  Học viên nào không đọc được thì bỏ qua, phần còn lại vẫn hiện. */
export async function listClientLabelFoods(coachUid) {
  if (!coachUid) return [];
  const students = await listMyStudents(coachUid);
  const results = await Promise.allSettled(students.map(async (student) => (await listMyLabelFoods(student.id))
    .map((food) => ({ ...food, studentId: student.id, studentName: student.displayName || student.email || '' }))));
  return results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
}

// ---- Quyền thêm món của từng học viên (2026-12-04, food-access.js) ----

/** Cài đặt của học viên; chưa có thì là mặc định (Tiêu chuẩn, 10 lần chụp nhãn/ngày). */
export async function getStudentFoodAccess(studentUid) {
  if (!studentUid) return normalizeFoodAccess(null);
  const snap = await getDoc(doc(db, 'students', studentUid, 'foodAccess', 'main'));
  return normalizeFoodAccess(snap.exists() ? snap.data() : null);
}

/** Coach đặt mức quyền và số lần chụp nhãn. Trả về cài đặt đã lưu. */
export async function setStudentFoodAccess(studentUid, access) {
  const clean = normalizeFoodAccess(access);
  await setDoc(doc(db, 'students', studentUid, 'foodAccess', 'main'), { ...clean, updatedAt: serverTimestamp() });
  return clean;
}

// ---- Món học viên cần thêm (2026-12-02, food-requests.js) ----

/** Yêu cầu thêm món của một học viên, mới nhất trước. */
export async function listMyFoodRequests(studentUid) {
  if (!studentUid) return [];
  const snap = await getDocs(collection(db, 'students', studentUid, 'foodRequests'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}

/** Học viên gửi một yêu cầu. data từ newFoodRequest(). Trả về id. */
export async function sendFoodRequest(studentUid, data) {
  const ref = await addDoc(collection(db, 'students', studentUid, 'foodRequests'), {
    query: String(data.query || ''), note: String(data.note || ''), status: 'open',
    coachReply: '', handledAt: null, createdAt: serverTimestamp(),
  });
  return ref.id;
}

/** Mọi yêu cầu của các học viên của coach, kèm studentId và studentName. Học viên nào lỗi thì bỏ qua. */
export async function listCoachFoodRequests(coachUid) {
  if (!coachUid) return [];
  const students = await listMyStudents(coachUid);
  const results = await Promise.allSettled(students.map(async (student) => (await listMyFoodRequests(student.id))
    .map((item) => ({ ...item, studentId: student.id, studentName: student.displayName || student.email || '' }))));
  return results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
}

/** Coach đánh dấu một yêu cầu: status 'added' | 'skipped' | 'open' (mở lại), kèm lời trả lời ngắn. */
export async function setFoodRequestStatus(studentId, requestId, status, coachReply = '') {
  await updateDoc(doc(db, 'students', studentId, 'foodRequests', requestId), {
    status, coachReply: String(coachReply || '').slice(0, 200),
    handledAt: status === 'open' ? null : serverTimestamp(),
  });
}

/** Sản phẩm khách thêm mà David đã bỏ qua ("mã học viên/mã sản phẩm"), lưu trên doc coach. */
export async function getDismissedClientLabelFoods(coachUid) {
  const snap = await getDoc(doc(db, 'coaches', coachUid));
  const list = snap.exists() ? snap.data().dismissedClientLabelFoods : null;
  return Array.isArray(list) ? list.filter((ref) => typeof ref === 'string') : [];
}

export async function setDismissedClientLabelFoods(coachUid, refs) {
  const list = [...new Set(refs.filter((ref) => typeof ref === 'string' && ref))].slice(-300);
  await updateDoc(doc(db, 'coaches', coachUid), { dismissedClientLabelFoods: list });
  return list;
}

/** Ẩn (hoặc hiện lại) một sản phẩm: học viên không chọn được nữa, món đã ghi vẫn giữ số liệu. */
export async function setLabelFoodArchived(coachUid, foodId, archived = true) {
  await updateDoc(doc(db, 'coaches', coachUid, 'labelFoods', foodId), { archived: archived === true, updatedAt: serverTimestamp() });
}

// ------------------------------------------------------------
// Món David tự thêm vào Món gợi ý (nutrition-coach-dishes.js, 2026-11-10): David sửa, học viên của
// David đọc. Chỉ ẩn, không xoá. dishSettings/main giữ các món có sẵn David đã ẩn.
// ------------------------------------------------------------

/** Món David đã thêm, theo tên; mặc định bỏ món đã ẩn. */
export async function listCoachDishes(coachUid, { includeArchived = false } = {}) {
  if (!coachUid) return [];
  const snap = await getDocs(collection(db, 'coaches', coachUid, 'coachDishes'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((dish) => includeArchived || !dish.archived)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
}

/** Thêm hoặc sửa một món (đã qua normalizeCoachDish). Trả về id. */
export async function saveCoachDish(coachUid, dish, dishId = null) {
  const data = {
    name: dish.name, mealTypes: dish.mealTypes, kind: dish.kind, cook: dish.cook,
    items: dish.items.map((item) => ({ name: item.name, role: item.role, grams: item.grams })),
    archived: false, updatedAt: serverTimestamp(),
  };
  if (dishId) {
    await updateDoc(doc(db, 'coaches', coachUid, 'coachDishes', dishId), data);
    return dishId;
  }
  const ref = await addDoc(collection(db, 'coaches', coachUid, 'coachDishes'), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

export async function setCoachDishArchived(coachUid, dishId, archived = true) {
  await updateDoc(doc(db, 'coaches', coachUid, 'coachDishes', dishId), { archived: archived === true, updatedAt: serverTimestamp() });
}

/** Id các món có sẵn David đã ẩn khỏi Món gợi ý. */
export async function getHiddenBuiltInDishes(coachUid) {
  if (!coachUid) return [];
  const snap = await getDoc(doc(db, 'coaches', coachUid, 'dishSettings', 'main'));
  const list = snap.exists() ? snap.data().hiddenBuiltIn : [];
  return Array.isArray(list) ? list.map(String) : [];
}

export async function saveHiddenBuiltInDishes(coachUid, ids) {
  await setDoc(doc(db, 'coaches', coachUid, 'dishSettings', 'main'), { hiddenBuiltIn: ids, updatedAt: serverTimestamp() });
}

export async function deleteProgramTemplate(coachUid, templateId) {
  await deleteDoc(doc(db, 'coaches', coachUid, 'programTemplates', templateId));
}

// ------------------------------------------------------------
// Program meta (session count/day labels — display-only in Phase 1)
// ------------------------------------------------------------

export async function getProgramMeta(studentUid) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'programMeta', 'current'));
  return snap.exists() ? snap.data() : null;
}

export async function setProgramMeta(studentUid, meta) {
  await setDoc(doc(db, 'students', studentUid, 'programMeta', 'current'), meta, { merge: true });
}

// ------------------------------------------------------------
// Nutrition planning — one active coach-authored plan per student,
// plus one lightweight adherence check-in per calendar day.
// ------------------------------------------------------------

// 2026-11-03: the app no longer builds menus; every client logs for themselves. A plan is the
// coach's targets (calories, macros, micronutrients), the meals a day and the notes. Menus saved
// before (meals, week, gramPlan) stay in Firestore untouched but are dropped when read, so no
// page can show them; a plan saved again is clean.
const MENU_FIELDS = Object.freeze(['meals', 'week', 'gramPlan']);
export function withoutMenu(plan) {
  if (!plan || typeof plan !== 'object') return plan;
  const clean = { ...plan };
  MENU_FIELDS.forEach((key) => { delete clean[key]; });
  return clean;
}

export async function getNutritionPlan(studentUid) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'nutritionPlans', 'current'));
  return snap.exists() ? withoutMenu(snap.data()) : null;
}

/** Meals a day on a plan: a whole number from 1 to 8, or null. */
export function planMealsPerDay(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 8 ? number : null;
}

function normalizeNutritionPlan(plan, coachUid) {
  return {
    goal: String(plan.goal || '').trim(),
    goalType: String(plan.goalType || ''),
    sex: String(plan.sex || ''),
    kcal: Number(plan.kcal) || 0,
    protein: Number(plan.protein) || 0,
    carbs: Number(plan.carbs) || 0,
    fat: Number(plan.fat) || 0,
    mealsPerDay: planMealsPerDay(plan.mealsPerDay),
    notes: String(plan.notes || '').trim(),
    coachUid,
    engineVersion: String(plan.engineVersion || 'manual'),
    standardVersion: String(plan.standardVersion || ''),
    calorieBasis: plan.calorieBasis && typeof plan.calorieBasis === 'object' ? plan.calorieBasis : null,
    micros: plan.micros && typeof plan.micros === 'object' ? plan.micros : null,
    reassessmentWeeks: String(plan.reassessmentWeeks || '2–4'),
    performancePriority: plan.performancePriority !== false,
    functionalFoods: Array.isArray(plan.functionalFoods) ? plan.functionalFoods.map(String) : [],
    supplements: Array.isArray(plan.supplements) ? plan.supplements.map(String) : [],
    dataCompleteness: String(plan.dataCompleteness || ''),
    active: true,
  };
}

export async function saveNutritionPlan(studentUid, coachUid, plan) {
  return publishNutritionPlan(studentUid, coachUid, plan);
}

export async function getNutritionProfile(studentUid) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'nutritionProfile', 'current'));
  return snap.exists() ? snap.data() : null;
}

export async function saveNutritionProfile(studentUid, coachUid, profile) {
  await setDoc(doc(db, 'students', studentUid, 'nutritionProfile', 'current'), {
    sex: String(profile.sex || ''),
    age: Number(profile.age) || 0,
    heightCm: Number(profile.heightCm) || 0,
    weightKg: Number(profile.weightKg) || 0,
    goalType: String(profile.goalType || 'maintain'),
    bodyCondition: String(profile.bodyCondition || 'normal'),
    calorieMethod: String(profile.calorieMethod || 'goal_kcal_per_kg'),
    kcalPerKg: Number(profile.kcalPerKg) || 0,
    proteinPerKg: Number(profile.proteinPerKg) || 1.9,
    fatPerKg: Number(profile.fatPerKg) || .75,
    trainingExperience: ['beginner', 'experienced'].includes(profile.trainingExperience) ? profile.trainingExperience : '',
    moveLevel: String(profile.moveLevel || 'vua'),
    liftLevel: String(profile.liftLevel || '34'),
    trainingLoad: String(profile.trainingLoad || 'moderate'),
    menstrualPhase: String(profile.menstrualPhase || 'usual'),
    workSchedule: String(profile.workSchedule || ''),
    sleepSchedule: String(profile.sleepSchedule || ''),
    trainingTime: String(profile.trainingTime || 'evening'),
    digestion: String(profile.digestion || 'normal'),
    preferences: String(profile.preferences || ''),
    avoidFoods: String(profile.avoidFoods || ''),
    budget: String(profile.budget || ''),
    coachNotes: String(profile.coachNotes || ''),
    coachUid,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function saveNutritionDraft(studentUid, coachUid, plan) {
  const ref = doc(collection(db, 'students', studentUid, 'nutritionPlans'));
  await setDoc(ref, {
    ...normalizeNutritionPlan(plan, coachUid),
    active: false,
    status: 'draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function publishNutritionPlan(studentUid, coachUid, plan) {
  const review = validateNutritionPlanForPublish(plan);
  if (!review.valid) throw new Error(review.errors.join(' '));
  const normalized = normalizeNutritionPlan(plan, coachUid);
  const versionRef = doc(collection(db, 'students', studentUid, 'nutritionPlans'));
  const currentRef = doc(db, 'students', studentUid, 'nutritionPlans', 'current');
  const batch = writeBatch(db);
  batch.set(versionRef, {
    ...normalized,
    versionId: versionRef.id,
    active: false,
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(currentRef, {
    ...normalized,
    active: true,
    status: 'published',
    versionId: versionRef.id,
    publishedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return versionRef.id;
}

export async function listNutritionPlanVersions(studentUid, { max = 20 } = {}) {
  const col = collection(db, 'students', studentUid, 'nutritionPlans');
  const snap = await getDocs(query(col, orderBy('updatedAt', 'desc'), limit(max + 1)));
  return snap.docs
    .filter((d) => d.id !== 'current')
    .slice(0, max)
    .map((d) => withoutMenu({ id: d.id, ...d.data() }));
}

/**
 * Remove one saved plan version from a student's history.
 *
 * Refuses the 'current' document outright. That doc is the one the student's
 * own app reads, and deleting it would leave them with no plan at all — a
 * different and much worse outcome than clearing a draft. The version list
 * already filters 'current' out, so arriving here with it means something
 * upstream is wrong, and failing loudly beats silently wiping a live plan.
 *
 * Deleting a published version does NOT withdraw it from the client: what
 * they see lives in 'current', which this never touches. The caller is
 * responsible for saying so before asking the coach to confirm.
 */
export async function deleteNutritionPlanVersion(studentUid, versionId) {
  const id = String(versionId || '').trim();
  if (!id) throw new Error(t('td.thieu_ma_ban_ke_hoach_can'));
  if (id === 'current') throw new Error(t('td.khong_the_xoa_ke_hoach_dang'));
  await deleteDoc(doc(db, 'students', studentUid, 'nutritionPlans', id));
}

export async function getNutritionCheckin(studentUid, date) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'nutritionCheckins', date));
  return snap.exists() ? snap.data() : null;
}

async function writeScopedNutritionCheckin(ref, planVersionId, values) {
  const incomingVersion = String(planVersionId || '');
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    const existingVersion = snap.exists() ? String(snap.data().planVersionId || '') : '';
    // A new plan published on the same calendar day must not inherit meal
    // ticks, calories or food entries from the previous plan's daily record.
    const replace = Boolean(incomingVersion && existingVersion !== incomingVersion);
    transaction.set(ref, {
      ...values,
      planVersionId: incomingVersion,
      updatedAt: serverTimestamp(),
    }, { merge: !replace });
  });
}

// Daily numbers the progress check reads: calories eaten, steps, and 1-5
// self-ratings for sleep, energy and hunger. Every field is optional — a
// client who only logs weight and calories still gets a usable diagnosis, and
// the engine reports what it could not conclude rather than guessing.
//
// Body weight is deliberately NOT stored here: it lives in bodyWeightLogs so
// the progress chart and the nutrition diagnosis can never disagree.
// Merged into the same daily doc as the meal ticks, so one day is one document.
const DAILY_METRIC_RANGES = {
  kcal: { min: 0, max: 12000 },
  steps: { min: 0, max: 100000 },
  sleep: { min: 1, max: 5 },
  energy: { min: 1, max: 5 },
  hunger: { min: 1, max: 5 },
};

export function normalizeDailyMetrics(metrics = {}) {
  const clean = {};
  for (const [key, range] of Object.entries(DAILY_METRIC_RANGES)) {
    const raw = metrics[key];
    if (raw === '' || raw === null || raw === undefined) { clean[key] = null; continue; }
    const value = Number(raw);
    clean[key] = Number.isFinite(value) ? Math.min(range.max, Math.max(range.min, value)) : null;
  }
  return clean;
}

export async function saveNutritionDailyLog(studentUid, date, metrics = {}, { planVersionId = '' } = {}) {
  await writeScopedNutritionCheckin(doc(db, 'students', studentUid, 'nutritionCheckins', date), planVersionId, {
    date,
    ...normalizeDailyMetrics(metrics),
  });
}

/** The simple mode's day (nutrition-simple.js): which meals had enough protein and vegetables,
 *  whether the step target was met, and the step count if typed. Same daily doc as the rest. */
export async function saveNutritionSimpleDay(studentUid, date, day = {}, { planVersionId = '' } = {}) {
  const clean = normalizeSimpleDay(day);
  await writeScopedNutritionCheckin(doc(db, 'students', studentUid, 'nutritionCheckins', date), planVersionId, { date, ...clean });
  return clean;
}

/** The detailed mode's food log (nutrition-food-log.js): every food the client ate today, by
 *  meal. The whole list is written each time, cleaned; same daily doc as the rest. */
export async function saveNutritionFoodEntries(studentUid, date, entries = [], { planVersionId = '' } = {}) {
  const foodEntries = normalizeFoodEntries(entries);
  await writeScopedNutritionCheckin(doc(db, 'students', studentUid, 'nutritionCheckins', date), planVersionId, { date, foodEntries });
  return foodEntries;
}

export async function listNutritionCheckins(studentUid, { max = 14 } = {}) {
  const col = collection(db, 'students', studentUid, 'nutritionCheckins');
  const snap = await getDocs(query(col, orderBy('date', 'desc'), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ------------------------------------------------------------
// Habit coaching — the student's own plan and daily ticks.
// Only the student writes (see firestore.rules: habitPlan, habitLogs); the
// assigned coach reads. Pure logic lives in habit-utils.js.
// ------------------------------------------------------------

export async function getHabitPlan(studentUid) {
  const snap = await getDoc(doc(db, 'students', studentUid, 'habitPlan', 'current'));
  return normalizeHabitPlan(snap.exists() ? snap.data() : null);
}

/** Ticks as { 'YYYY-MM-DD': { habitId: status } }, newest 60-day window of records. */
export async function listHabitLogs(studentUid, { days = 60 } = {}) {
  const col = collection(db, 'students', studentUid, 'habitLogs');
  const snap = await getDocs(query(col, orderBy('date', 'desc'), limit(days)));
  return logsByDate(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
}

export async function saveHabitPlan(studentUid, plan, today = habitToday()) {
  const habits = (plan?.habits || []).map((habit) => ({ ...habit, id: habit.id || '' }));
  const given = validateHabitPlan({ ...plan, habits });
  if (!given.ok) throw new Error(given.errors[0]);
  const withIds = [];
  for (const habit of habits) withIds.push({ ...habit, id: habit.id || nextHabitId(withIds) });
  const normalized = normalizeHabitPlan({ identity: plan?.identity, habits: withIds }, today);

  const planRef = doc(db, 'students', studentUid, 'habitPlan', 'current');
  const before = await getDoc(planRef);
  const knownIds = new Set(normalizeHabitPlan(before.exists() ? before.data() : null).habits.map((habit) => habit.id));
  const reusedIds = normalized.habits.map((habit) => habit.id).filter((id) => !knownIds.has(id));

  const batch = writeBatch(db);
  batch.set(planRef, { identity: normalized.identity, habits: normalized.habits, updatedAt: serverTimestamp() });
  // Ids h1–h3 are reused. A habit deleted and re-added the same day would inherit
  // the old one's ticks, so clear any that fall in the window still writable.
  if (reusedIds.length) {
    for (const date of [today, addDays(today, -1), addDays(today, -2)]) {
      const logRef = doc(db, 'students', studentUid, 'habitLogs', date);
      const snap = await getDoc(logRef);
      if (!snap.exists()) continue;
      const stale = reusedIds.filter((id) => id in (snap.data().done || {}));
      if (stale.length) batch.set(logRef, { date, done: Object.fromEntries(stale.map((id) => [id, deleteField()])), updatedAt: serverTimestamp() }, { merge: true });
    }
  }
  await batch.commit();
  return normalized;
}

/** Tick, change or clear one habit on one day. A merge write, so two devices
 *  ticking different habits never overwrite each other. */
export async function saveHabitStatus(studentUid, date, habitId, status) {
  if (!isLoggableDay(date)) throw new Error(t('td.chi_ghi_duoc_hom_nay_hoac'));
  await setDoc(doc(db, 'students', studentUid, 'habitLogs', date), {
    date,
    done: { [habitId]: status || deleteField() },
    updatedAt: serverTimestamp(),
  }, { merge: true });
}
