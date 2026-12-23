const { onDocumentCreated, onDocumentDeleted, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const Anthropic = require('@anthropic-ai/sdk');
const { NUTRITION_ENABLED } = require('./features');
const foodLabel = require('./food-label-reader');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldPath, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');
const { getMessaging } = require('firebase-admin/messaging');
const { classifyProgrammeEdit, isFreshStudentEdit } = require('./programme-edit-utils');
const {
  buildSessionReviewAlerts, buildProgressionReviewAlerts, buildCheckInReviewAlert, buildFeedbackReviewAlert, buildAuditReviewAlert,
  buildDeloadReviewAlert, buildPhaseReviewDueAlert, buildTrainingGapAlert,
  buildNutritionGapAlert, lastNutritionLogDay, hasNutritionLog,
} = require('./review-alert-builder');
const { buildTechnicalReviewAlert } = require('./technical-issue-utils');
const { refreshStudentActivity, vietnamDay } = require('./student-activity-utils');
const {
  PROGRESS_PHOTO_BUCKET, StudentDeletionError, deleteStudentAccountData,
} = require('./student-deletion-service');

initializeApp();
const db = getFirestore();
const APP_BASE_URL = process.env.APP_BASE_URL || 'https://david-coaching.vercel.app';

exports.deleteStudentAccountData = onCall({
  region: 'asia-southeast1', timeoutSeconds: 540, memory: '512MiB',
}, async (request) => {
  try {
    return await deleteStudentAccountData({
      db,
      auth: getAuth(),
      bucket: getStorage().bucket(PROGRESS_PHOTO_BUCKET),
      callerUid: request.auth?.uid,
      studentUid: request.data?.studentUid,
    });
  } catch (error) {
    if (error instanceof StudentDeletionError) {
      throw new HttpsError(error.code, error.message);
    }
    console.error('deleteStudentAccountData failed', {
      callerUid: request.auth?.uid || null,
      studentUid: request.data?.studentUid || null,
      code: error?.code || null,
      message: error?.message || String(error),
    });
    throw new HttpsError('internal', 'Hệ thống chưa thể xóa trọn vẹn dữ liệu. Hãy thử lại; tiến trình an toàn sẽ tiếp tục từ bước còn dở.');
  }
});

function phaseReviewDocumentId(phaseId, activationRevision = 1) {
  return `${String(phaseId || '').trim()}__r${Math.max(1, Number(activationRevision) || 1)}`;
}

function preview(value, max = 110) {
  const text = String(value || '').trim().replace(/\s+/g, ' ');
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

async function materializeReviewAlerts(alerts) {
  const valid = (alerts || []).filter((item) => item?.data?.coachUid && item?.id);
  await Promise.all(valid.map(async ({ id, data }) => {
    const ref = db.doc(`coaches/${data.coachUid}/reviewAlerts/${id}`);
    try {
      await ref.create({ ...data, createdAt: FieldValue.serverTimestamp(), lastDetectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } catch (error) {
      // Firestore code 6 / ALREADY_EXISTS is the expected result of an event retry.
      if (Number(error?.code) !== 6 && error?.code !== 'already-exists') throw error;
    }
  }));
}

async function mirrorTechnicalIssue(event, ownerType) {
  const issue = event.data?.after?.exists ? event.data.after.data() : event.data?.before?.data();
  if (!issue) return;
  const ownerId = ownerType === 'coach' ? event.params.coachId : event.params.studentId;
  const issueId = event.params.issueId;
  const ownerSnap = await db.doc(`${ownerType === 'coach' ? 'coaches' : 'students'}/${ownerId}`).get();
  if (!ownerSnap.exists) return;
  const alert = buildTechnicalReviewAlert({ ownerType, ownerId, issueId, issue, owner: ownerSnap.data() });
  if (!alert) return;
  const ref = db.doc(`coaches/${alert.data.coachUid}/reviewAlerts/${alert.id}`);
  if (!event.data?.after?.exists) {
    await ref.delete().catch((error) => {
      if (Number(error?.code) !== 5 && error?.code !== 'not-found') throw error;
    });
    return;
  }
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(ref);
    if (!existing.exists) {
      tx.create(ref, { ...alert.data, createdAt: FieldValue.serverTimestamp(), lastDetectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      return;
    }
    const current = existing.data();
    const repeatedAfterResolution = current.status === 'resolved'
      && Number(alert.data.occurrences) > Number(current.occurrences || 0);
    tx.update(ref, {
      title: alert.data.title, summary: alert.data.summary, latestNote: alert.data.latestNote,
      priority: alert.data.priority, supportCode: alert.data.supportCode, errorCode: alert.data.errorCode,
      appVersion: alert.data.appVersion, device: alert.data.device, page: alert.data.page,
      online: alert.data.online, saveState: alert.data.saveState, occurrences: alert.data.occurrences,
      status: repeatedAfterResolution ? 'open' : current.status,
      action: repeatedAfterResolution ? 'reopen' : current.action,
      handledBy: repeatedAfterResolution ? null : current.handledBy,
      handledAt: repeatedAfterResolution ? null : current.handledAt,
      lastDetectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      version: Math.max(1, Number(current.version) || 1) + 1,
    });
  });
}

exports.mirrorStudentTechnicalIssue = onDocumentWritten({
  document: 'students/{studentId}/technicalIssues/{issueId}', region: 'asia-southeast1',
}, (event) => mirrorTechnicalIssue(event, 'student'));

exports.mirrorCoachTechnicalIssue = onDocumentWritten({
  document: 'coaches/{coachId}/technicalIssues/{issueId}', region: 'asia-southeast1',
}, (event) => mirrorTechnicalIssue(event, 'coach'));

exports.cleanupTechnicalIssues = onSchedule({
  schedule: 'every sunday 03:20', timeZone: 'Asia/Ho_Chi_Minh', region: 'asia-southeast1',
}, async () => {
  const cutoff = Timestamp.fromMillis(Date.now() - 90 * 24 * 60 * 60 * 1000);
  while (true) {
    const expired = await db.collectionGroup('technicalIssues').where('lastSeenAt', '<', cutoff).limit(400).get();
    if (expired.empty) return;
    const batch = db.batch();
    expired.docs.forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
});

exports.notifyCoachOfExerciseFeedback = onDocumentCreated({
  document: 'students/{studentId}/exerciseNotes/{noteId}',
  region: 'asia-southeast1',
}, async (event) => {
  const note = event.data?.data();
  if (!note || note.authorRole !== 'student' || note.visibility !== 'shared') return;
  const { studentId, noteId } = event.params;
  const studentSnap = await db.doc(`students/${studentId}`).get();
  if (!studentSnap.exists) return;
  const student = studentSnap.data();
  const coachUid = String(student.coachUid || '');
  if (!coachUid) return;

  const target = new URL('/coach.html', APP_BASE_URL);
  target.searchParams.set('student', studentId);
  target.searchParams.set('note', noteId);
  target.searchParams.set('session', String(note.sessionId || ''));
  target.searchParams.set('exercise', String(note.exerciseId || ''));
  const notificationRef = db.doc(`coaches/${coachUid}/notifications/${noteId}`);
  const reviewAlert = buildFeedbackReviewAlert({ studentId, student, noteId, note });
  await materializeReviewAlerts(reviewAlert ? [reviewAlert] : []);
  const created = await db.runTransaction(async (tx) => {
    const existing = await tx.get(notificationRef);
    if (existing.exists) return false;
    tx.create(notificationRef, {
      type: 'exercise-feedback', studentUid: studentId,
      studentName: String(student.displayName || note.authorName || 'Học viên'),
      noteId, sessionId: String(note.sessionId || ''), sessionLabel: String(note.sessionLabel || ''),
      exerciseId: String(note.exerciseId || ''), exerciseName: String(note.exerciseName || 'Bài tập'),
      preview: preview(note.body), link: target.href, readAt: null,
      createdAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
  if (!created) return;

  const devices = await db.collection(`coaches/${coachUid}/notificationDevices`).where('enabled', '==', true).get();
  const records = devices.docs.map((doc) => ({ ref: doc.ref, token: doc.data().token })).filter((item) => item.token);
  if (!records.length) return;
  const response = await getMessaging().sendEachForMulticast({
    tokens: records.map((item) => item.token),
    data: {
      type: 'exercise-feedback', noteId, link: target.href,
      title: `${student.displayName || 'Học viên'} gửi phản hồi`,
      body: `${note.exerciseName || 'Bài tập'} · ${preview(note.body, 80)}`,
    },
    webpush: { fcmOptions: { link: target.href } },
  });
  const invalidCodes = new Set(['messaging/invalid-registration-token', 'messaging/registration-token-not-registered']);
  const cleanup = [];
  response.responses.forEach((item, index) => {
    if (!item.success && invalidCodes.has(item.error?.code)) cleanup.push(records[index].ref.delete());
  });
  await Promise.all(cleanup);
});

exports.cleanupCoachFeedbackOnStudentDelete = onDocumentDeleted({
  document: 'students/{studentId}',
  region: 'asia-southeast1',
}, async (event) => {
  const student = event.data?.data();
  const coachUid = String(student?.coachUid || '');
  async function deleteQuery(query) {
    while (true) {
      const snapshot = await query.limit(400).get();
      if (snapshot.empty) return;
      const batch = db.batch();
      snapshot.docs.forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }
  }
  if (coachUid) {
    await deleteQuery(db.collection(`coaches/${coachUid}/notifications`).where('studentUid', '==', event.params.studentId));
    await deleteQuery(db.collection(`coaches/${coachUid}/reviewAlerts`).where('studentUid', '==', event.params.studentId));
  }
  const phaseReviews = await db.collection(`students/${event.params.studentId}/phaseReviews`).get();
  for (const review of phaseReviews.docs) {
    await deleteQuery(review.ref.collection('appendices'));
    await review.ref.delete();
  }
  for (const collectionName of ['coachingAlerts', 'coachingAlertEvents', 'progressionAudits', 'deloadDecisions', 'technicalIssues']) {
    await deleteQuery(db.collection(`students/${event.params.studentId}/${collectionName}`));
  }
});

const PROGRAM_CHANGE_LIMIT = 12;

/**
 * Tell the coach when a student rewrites their own programme.
 *
 * Students can drop, swap or add an exercise during a session and choose "save
 * for future sessions". Nothing announced that. One client had quietly removed
 * nine exercises — an entire training day among them — and it only came to
 * light because the coach's screen looked cluttered. Only "đau" ever raised an
 * alert; "không đủ thời gian" and "không có thiết bị", by far the commonest
 * reasons, were silent.
 *
 * Clients cannot write into coaches/{uid}/notifications — the rules forbid it
 * outright — so this has to run with admin credentials, the same way exercise
 * feedback already does.
 *
 * One notification per session, not per exercise: a nine-exercise edit arriving
 * as nine separate alerts would be its own kind of useless. The session id is
 * the document id, so the writes that land together simply accumulate into one
 * entry, and the push goes out only with the first.
 */
exports.notifyCoachOfProgrammeEdit = onDocumentWritten({
  document: 'students/{studentId}/assignments/{assignmentId}',
  region: 'asia-southeast1',
}, async (event) => {
  const before = event.data?.before?.exists ? event.data.before.data() : null;
  const after = event.data?.after?.exists ? event.data.after.data() : null;
  if (!isFreshStudentEdit(before, after)) return;
  const edit = classifyProgrammeEdit(before, after);
  if (!edit) return;
  // Used as part of a document id below, and a slash there would make the path
  // invalid and throw. programChangeAddAssignmentId() guards the same way.
  const sessionId = String(after.sourceSessionId || '').trim().replaceAll('/', '_');
  if (!sessionId) return;

  const { studentId } = event.params;
  const studentSnap = await db.doc(`students/${studentId}`).get();
  if (!studentSnap.exists) return;
  const student = studentSnap.data();
  const coachUid = String(student.coachUid || '');
  if (!coachUid) return;

  const target = new URL('/coach.html', APP_BASE_URL);
  target.searchParams.set('student', studentId);
  const studentName = String(student.displayName || 'Học viên');
  const notificationRef = db.doc(`coaches/${coachUid}/notifications/programme-${sessionId}`);

  const created = await db.runTransaction(async (tx) => {
    const existing = await tx.get(notificationRef);
    const line = `${edit.verb} ${edit.exerciseName}`;
    if (existing.exists) {
      const changes = Array.isArray(existing.data().changes) ? existing.data().changes : [];
      if (changes.includes(line) || changes.length >= PROGRAM_CHANGE_LIMIT) return false;
      const next = [...changes, line];
      tx.update(notificationRef, {
        changes: next,
        preview: preview(next.join(' · ')),
        exerciseName: `${next.length} thay đổi`,
      });
      return false;
    }
    tx.create(notificationRef, {
      type: 'programme-edit', studentUid: studentId, studentName,
      sessionId, changes: [line],
      exerciseName: '1 thay đổi',
      preview: preview(line),
      link: target.href, readAt: null,
      createdAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
  // Push only for the first change of a session. The others land in the same
  // entry, so a second buzz would say the same thing about the same edit.
  if (!created) return;

  const devices = await db.collection(`coaches/${coachUid}/notificationDevices`).where('enabled', '==', true).get();
  const records = devices.docs.map((item) => ({ ref: item.ref, token: item.data().token })).filter((item) => item.token);
  if (!records.length) return;
  const response = await getMessaging().sendEachForMulticast({
    tokens: records.map((item) => item.token),
    data: {
      type: 'programme-edit', studentUid: studentId, link: target.href,
      title: `${studentName} vừa sửa giáo án`,
      // Deliberately not a count: the sibling writes are still arriving, and a
      // number stated here would be wrong more often than right.
      body: 'Học viên đã lưu thay đổi bài tập cho những buổi sau. Mở để xem lại.',
    },
    webpush: { fcmOptions: { link: target.href } },
  });
  const invalidCodes = new Set(['messaging/invalid-registration-token', 'messaging/registration-token-not-registered']);
  const cleanup = [];
  response.responses.forEach((item, index) => {
    if (!item.success && invalidCodes.has(item.error?.code)) cleanup.push(records[index].ref.delete());
  });
  await Promise.all(cleanup);
});

exports.createWorkoutReviewAlerts = onDocumentCreated({
  document: 'students/{studentId}/sessions/{sessionId}', region: 'asia-southeast1',
}, async (event) => {
  const session = event.data?.data();
  if (!session) return;
  const { studentId, sessionId } = event.params;
  const [studentSnap, recentSnap, phaseSnap, assignmentSnap, checkInSnap, coachingAlertSnap] = await Promise.all([
    db.doc(`students/${studentId}`).get(),
    db.collection(`students/${studentId}/sessions`).orderBy('loggedAt', 'desc').limit(12).get(),
    db.collection(`students/${studentId}/phases`).where('status', '==', 'active').limit(2).get(),
    db.collection(`students/${studentId}/assignments`).get(),
    db.collection(`students/${studentId}/checkIns`).get(),
    db.collection(`students/${studentId}/coachingAlerts`).get(),
  ]);
  if (!studentSnap.exists) return;
  const recentSessions = recentSnap.docs.map((item) => ({ id: item.id, ...item.data() }));
  const previousSessions = recentSessions.filter((item) => item.id !== sessionId);
  const alerts = buildSessionReviewAlerts({ studentId, student: studentSnap.data(), sessionId, session, previousSessions });
  alerts.push(...buildProgressionReviewAlerts({ studentId, student: studentSnap.data(), sessionId, session, previousSessions }));
  if (phaseSnap.size === 1) {
    const phaseDoc = phaseSnap.docs[0];
    const deloadAlert = buildDeloadReviewAlert({
      studentId, student: studentSnap.data(), phase: { id: phaseDoc.id, ...phaseDoc.data() },
      assignments: assignmentSnap.docs.map((item) => ({ id: item.id, ...item.data() })),
      sessions: recentSessions,
      checkIns: checkInSnap.docs.map((item) => ({ id: item.id, ...item.data() })),
      coachingAlerts: coachingAlertSnap.docs.map((item) => ({ id: item.id, ...item.data() })),
    });
    if (deloadAlert) alerts.push(deloadAlert);
  }
  await materializeReviewAlerts(alerts);
});

// Keeps students/{id}.activity (last session, recent session days) current for the coach's
// student list. Recomputed from the sessions on every change, so a deleted session cannot
// leave it stale.
exports.updateStudentActivity = onDocumentWritten({
  document: 'students/{studentId}/sessions/{sessionId}', region: 'asia-southeast1',
}, async (event) => {
  try {
    await refreshStudentActivity({ db, studentUid: event.params.studentId });
  } catch (error) {
    console.error('updateStudentActivity failed', { studentId: event.params.studentId, message: error?.message || String(error) });
  }
});

// Fills the summary in for students whose sessions predate the trigger, and repairs drift.
// Coach only; touches only the caller's own students.
exports.refreshStudentActivities = onCall({
  region: 'asia-southeast1', timeoutSeconds: 120, memory: '256MiB',
}, async (request) => {
  const callerUid = request.auth?.uid;
  if (!callerUid) throw new HttpsError('unauthenticated', 'Cần đăng nhập.');
  const coach = await db.doc(`coaches/${callerUid}`).get();
  if (!coach.exists) throw new HttpsError('permission-denied', 'Chỉ huấn luyện viên được cập nhật.');
  const students = await db.collection('students').where('coachUid', '==', callerUid).get();
  const queue = students.docs.map((item) => item.id);
  let refreshed = 0;
  const workers = Array.from({ length: Math.min(5, queue.length) }, async () => {
    while (queue.length) {
      const studentUid = queue.shift();
      try {
        const result = await refreshStudentActivity({ db, studentUid });
        if (result.updated) refreshed++;
      } catch (error) {
        console.error('refreshStudentActivities: one student failed', { studentUid, message: error?.message || String(error) });
      }
    }
  });
  await Promise.all(workers);
  return { refreshed, total: students.size };
});

exports.refreshPhaseReviewDueAlerts = onSchedule({
  schedule: 'every day 08:00', timeZone: 'Asia/Ho_Chi_Minh', region: 'asia-southeast1',
}, async () => {
  const students = await db.collection('students').get();
  for (const studentDoc of students.docs) {
    const active = await studentDoc.ref.collection('phases').where('status', '==', 'active').limit(2).get();
    if (active.size !== 1) continue;
    const phaseDoc = active.docs[0];
    const reviewSnap = await studentDoc.ref.collection('phaseReviews')
      .doc(phaseReviewDocumentId(phaseDoc.id, phaseDoc.data().activationRevision)).get();
    const alert = buildPhaseReviewDueAlert({
      studentId: studentDoc.id, student: studentDoc.data(),
      phase: { id: phaseDoc.id, ...phaseDoc.data() },
      phaseReview: reviewSnap.exists ? reviewSnap.data() : null,
    });
    await materializeReviewAlerts(alert ? [alert] : []);
  }
});

// Every morning: students with an active programme and 4+ days without a session get one
// "Lâu chưa tập" alert in the review queue (one per gap), and the coach gets one push
// notification listing the new ones, so David can message them the same day.
exports.refreshTrainingGapAlerts = onSchedule({
  schedule: 'every day 08:00', timeZone: 'Asia/Ho_Chi_Minh', region: 'asia-southeast1',
}, async () => {
  const today = vietnamDay(Date.now());
  const students = await db.collection('students').get();
  const created = new Map(); // coachUid -> student names
  for (const studentDoc of students.docs) {
    const student = studentDoc.data();
    const lastMs = student.activity?.lastSessionAt?.toMillis?.() || 0;
    if (!lastMs || !student.coachUid) continue;
    const alert = buildTrainingGapAlert({ studentId: studentDoc.id, student, lastSessionDay: vietnamDay(lastMs), today });
    if (!alert) continue;
    const active = await studentDoc.ref.collection('phases').where('status', '==', 'active').limit(1).get();
    if (active.empty) continue;
    const ref = db.doc(`coaches/${alert.data.coachUid}/reviewAlerts/${alert.id}`);
    try {
      await ref.create({ ...alert.data, createdAt: FieldValue.serverTimestamp(), lastDetectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } catch (error) {
      if (Number(error?.code) !== 6 && error?.code !== 'already-exists') throw error;
      continue; // raised on an earlier morning
    }
    if (!created.has(alert.data.coachUid)) created.set(alert.data.coachUid, []);
    created.get(alert.data.coachUid).push(alert.data.studentName);
  }
  for (const [coachUid, names] of created) {
    const devices = await db.collection(`coaches/${coachUid}/notificationDevices`).where('enabled', '==', true).get();
    const records = devices.docs.map((doc) => ({ ref: doc.ref, token: doc.data().token })).filter((item) => item.token);
    if (!records.length) continue;
    const link = new URL('/coach.html', APP_BASE_URL).href;
    const response = await getMessaging().sendEachForMulticast({
      tokens: records.map((item) => item.token),
      data: {
        type: 'training-gap', link,
        title: names.length === 1 ? `${names[0]} đã lâu chưa tập` : `${names.length} học viên đã lâu chưa tập`,
        body: `${names.slice(0, 4).join(', ')}${names.length > 4 ? '…' : ''} · 4 ngày trở lên chưa có buổi nào.`,
      },
      webpush: { fcmOptions: { link } },
    });
    const invalidCodes = new Set(['messaging/invalid-registration-token', 'messaging/registration-token-not-registered']);
    await Promise.all(response.responses
      .map((item, index) => (!item.success && invalidCodes.has(item.error?.code) ? records[index].ref.delete() : null))
      .filter(Boolean));
  }
});

// Every morning: clients with a nutrition plan who have not logged for 3+ days (or never, 3+
// days after the plan was sent) get one "Lâu chưa ghi dinh dưỡng" alert in the review queue,
// and the coach gets one push notification listing the new ones.
exports.refreshNutritionGapAlerts = onSchedule({
  schedule: 'every day 08:00', timeZone: 'Asia/Ho_Chi_Minh', region: 'asia-southeast1',
}, async () => {
  if (!NUTRITION_ENABLED) return; // tạm ngưng: xem features.js
  const today = vietnamDay(Date.now());
  const students = await db.collection('students').get();
  const created = new Map(); // coachUid -> student names
  for (const studentDoc of students.docs) {
    const student = studentDoc.data();
    if (!student.coachUid) continue;
    const planSnap = await studentDoc.ref.collection('nutritionPlans').doc('current').get();
    if (!planSnap.exists) continue;
    const plan = planSnap.data();
    const sentMs = plan.publishedAt?.toMillis?.() || plan.updatedAt?.toMillis?.() || 0;
    if (!sentMs) continue;
    const recent = await studentDoc.ref.collection('nutritionCheckins').orderBy(FieldPath.documentId(), 'desc').limit(10).get();
    const alert = buildNutritionGapAlert({
      studentId: studentDoc.id, student, today,
      lastLogDay: lastNutritionLogDay(recent.docs.map((doc) => ({ id: doc.id, ...doc.data() }))),
      planDay: vietnamDay(sentMs), planVersionId: plan.versionId || '',
    });
    if (!alert) continue;
    const ref = db.doc(`coaches/${alert.data.coachUid}/reviewAlerts/${alert.id}`);
    try {
      await ref.create({ ...alert.data, createdAt: FieldValue.serverTimestamp(), lastDetectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    } catch (error) {
      if (Number(error?.code) !== 6 && error?.code !== 'already-exists') throw error;
      continue; // raised on an earlier morning
    }
    if (!created.has(alert.data.coachUid)) created.set(alert.data.coachUid, []);
    created.get(alert.data.coachUid).push(alert.data.studentName);
  }
  for (const [coachUid, names] of created) {
    await sendToDevices(db.collection(`coaches/${coachUid}/notificationDevices`), {
      type: 'nutrition-gap', link: new URL('/coach.html', APP_BASE_URL).href,
      title: names.length === 1 ? `${names[0]} lâu chưa ghi dinh dưỡng` : `${names.length} học viên lâu chưa ghi dinh dưỡng`,
      body: `${names.slice(0, 4).join(', ')}${names.length > 4 ? '…' : ''} · 3 ngày trở lên chưa ghi bữa nào.`,
    });
  }
});

// Every evening at 20:00: a client with a nutrition plan who turned the reminder on and has not
// logged anything today gets one gentle push to log their meals. Never more than one a day.
exports.remindNutritionLogging = onSchedule({
  schedule: 'every day 20:00', timeZone: 'Asia/Ho_Chi_Minh', region: 'asia-southeast1',
}, async () => {
  if (!NUTRITION_ENABLED) return; // tạm ngưng: xem features.js
  const today = vietnamDay(Date.now());
  const students = await db.collection('students').get();
  for (const studentDoc of students.docs) {
    const devices = studentDoc.ref.collection('notificationDevices');
    const anyDevice = await devices.where('enabled', '==', true).limit(1).get();
    if (anyDevice.empty) continue;
    const planSnap = await studentDoc.ref.collection('nutritionPlans').doc('current').get();
    if (!planSnap.exists) continue;
    const todaySnap = await studentDoc.ref.collection('nutritionCheckins').doc(today).get();
    if (todaySnap.exists && hasNutritionLog(todaySnap.data())) continue;
    const simple = studentDoc.data().nutritionSettings?.mode !== 'detailed';
    await sendToDevices(devices, {
      type: 'nutrition-reminder', tag: 'nutrition-reminder',
      link: new URL('/nutrition.html', APP_BASE_URL).href,
      title: 'Hôm nay bạn ăn thế nào?',
      body: simple
        ? 'Chỉ mất 10 giây: tick những bữa đủ đạm và rau hôm nay để David theo dõi.'
        : 'Bạn chưa ghi bữa nào hôm nay. Ghi lại các món đã ăn để David theo dõi.',
    });
  }
});

/** Send one data message to every enabled device in a collection; drop tokens the browser revoked. */
async function sendToDevices(collectionRef, data) {
  const devices = await collectionRef.where('enabled', '==', true).get();
  const records = devices.docs.map((doc) => ({ ref: doc.ref, token: doc.data().token })).filter((item) => item.token);
  if (!records.length) return 0;
  const response = await getMessaging().sendEachForMulticast({
    tokens: records.map((item) => item.token), data, webpush: { fcmOptions: { link: data.link } },
  });
  const invalidCodes = new Set(['messaging/invalid-registration-token', 'messaging/registration-token-not-registered']);
  await Promise.all(response.responses
    .map((item, index) => (!item.success && invalidCodes.has(item.error?.code) ? records[index].ref.delete() : null))
    .filter(Boolean));
  return response.successCount;
}

exports.createCheckInReviewAlert = onDocumentCreated({
  document: 'students/{studentId}/checkIns/{checkInId}', region: 'asia-southeast1',
}, async (event) => {
  const checkIn = event.data?.data();
  if (!checkIn || checkIn.type !== 'volume-recovery') return;
  const { studentId, checkInId } = event.params;
  const studentSnap = await db.doc(`students/${studentId}`).get();
  if (!studentSnap.exists) return;
  const alert = buildCheckInReviewAlert({ studentId, student: studentSnap.data(), checkInId, checkIn });
  await materializeReviewAlerts(alert ? [alert] : []);
});

exports.createProgressionAuditReviewAlert = onDocumentCreated({
  document: 'students/{studentId}/progressionAudits/{auditId}', region: 'asia-southeast1',
}, async (event) => {
  const audit = event.data?.data();
  if (!audit) return;
  const { studentId, auditId } = event.params;
  const studentSnap = await db.doc(`students/${studentId}`).get();
  if (!studentSnap.exists) return;
  const alert = buildAuditReviewAlert({ studentId, student: studentSnap.data(), auditId, audit });
  await materializeReviewAlerts(alert ? [alert] : []);
});

// ------------------------------------------------------------
// Đọc ảnh nhãn dinh dưỡng (2026-11-17): coach (Món theo nhãn) và học viên (Sản phẩm của tôi).
// Ảnh chỉ dùng để đọc rồi bỏ: không lưu, không ghi log nội dung. Mỗi người 10 lượt/ngày.
// Key Anthropic nằm trong Secret Manager: firebase functions:secrets:set ANTHROPIC_API_KEY
// ------------------------------------------------------------
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');

exports.readFoodLabel = onCall({
  region: 'asia-southeast1', timeoutSeconds: 90, memory: '512MiB', secrets: [ANTHROPIC_API_KEY],
}, async (request) => {
  // Tạm ngưng (features.js): từ chối trước khi đọc dữ liệu, trừ lượt hay gọi Claude API.
  if (!NUTRITION_ENABLED) throw new HttpsError('failed-precondition', 'paused', { reason: 'paused' });
  try {
    return await readFoodLabelFor(request);
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    // Lỗi bất ngờ: chỉ ghi loại lỗi, không ghi ảnh hay nội dung nhãn. App báo "lỗi máy chủ" thay vì "không đọc được nhãn".
    console.error('readFoodLabel: unexpected error', { uid: request.auth?.uid || null, name: error?.name || null, code: error?.code || null });
    throw new HttpsError('internal', 'server', { reason: 'server' });
  }
});

async function readFoodLabelFor(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'login');
  const [coach, student, access] = await Promise.all([
    db.doc(`coaches/${uid}`).get(), db.doc(`students/${uid}`).get(), db.doc(`students/${uid}/foodAccess/main`).get(),
  ]);
  if (!coach.exists && !student.exists) throw new HttpsError('permission-denied', 'role');
  // Số lần chụp mỗi ngày: coach giữ mặc định; học viên theo cài đặt David đặt (2026-12-04). 0 là tắt chụp nhãn.
  const limit = coach.exists ? foodLabel.MAX_READS_PER_DAY : foodLabel.photoLimitFor(access.exists ? access.data() : null);
  if (limit <= 0) throw new HttpsError('permission-denied', 'photoOff', { reason: 'photoOff' });
  let images;
  try { images = foodLabel.validateImages(request.data?.images); } catch (error) { throw new HttpsError('invalid-argument', 'images'); }
  let quota;
  const now = new Date();
  try { quota = await foodLabel.reserveRead(db, uid, now, limit); } catch (error) {
    if (error.code === 'resource-exhausted') throw new HttpsError('resource-exhausted', 'quota', { limit });
    throw error;
  }
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
  let response;
  try {
    response = await client.beta.messages.create(foodLabel.buildRequest(images));
  } catch (error) {
    // Claude chưa trả lời: trả lại lượt, báo đúng lý do (key/cài đặt, hết tiền, hay đang bận).
    const failure = foodLabel.classifyApiError(error);
    console.error('readFoodLabel: Claude API error', { uid, reason: failure.reason, ...failure.log });
    try { await foodLabel.releaseRead(db, uid, now); } catch (releaseError) {
      console.error('readFoodLabel: could not release the read', { uid, name: releaseError?.name || null });
    }
    throw new HttpsError(failure.code, 'api', { reason: failure.reason });
  }
  // Chỉ ghi số lượng dùng, không ghi ảnh hay nội dung nhãn.
  console.log('readFoodLabel usage', {
    uid, role: coach.exists ? 'coach' : 'student', images: images.length, model: response?.model,
    inputTokens: response?.usage?.input_tokens ?? null, outputTokens: response?.usage?.output_tokens ?? null,
    stopReason: response?.stop_reason ?? null,
  });
  let raw;
  try { raw = foodLabel.parseResponse(response); } catch (error) {
    const reason = error.reason || 'badJson';
    console.error('readFoodLabel: unreadable', { uid, reason, stopReason: response?.stop_reason ?? null });
    throw new HttpsError(error.code === 'failed-precondition' ? 'failed-precondition' : 'internal', 'unreadable', { reason });
  }
  return { ...foodLabel.normalizeLabelReading(raw), quota };
}
