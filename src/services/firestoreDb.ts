import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AvicennaValueItem,
  DatedDailyLogEntry,
  DayOfWeek,
  DailyLogDayStatus,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
} from '../types';
import { auth, db } from './firebaseAuth';
import { INITIAL_SCHEDULE_SETTINGS } from '../data/mockData';
import { isLogEntryFilled, normalizeDateToISO } from '../utils/calendarStats';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeDaysMap(days: Record<DayOfWeek, DailyLogDayStatus>): Record<string, Record<string, unknown>> {
  const result: Record<string, Record<string, unknown>> = {};
  const dayList: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  for (const d of dayList) {
    const entry = days?.[d] || { day: d, date: '', isFilled: false };
    const filled = isLogEntryFilled(entry);
    const cleanDate = normalizeDateToISO(entry.date) || entry.date || '';
    const cleanEntry: Record<string, unknown> = {
      day: entry.day || d,
      date: cleanDate,
      isFilled: filled,
    };
    if (entry.filledAt) cleanEntry.filledAt = entry.filledAt;
    if (entry.characterValue) cleanEntry.characterValue = entry.characterValue;
    if (entry.habitValue) cleanEntry.habitValue = entry.habitValue;
    if (entry.reflection) cleanEntry.reflection = entry.reflection;
    if (entry.notes) cleanEntry.notes = entry.notes;
    result[d] = cleanEntry;
  }
  return result;
}

function sanitizeDailyLogsMap(
  dailyLogs?: Record<string, DatedDailyLogEntry>
): Record<string, Record<string, unknown>> {
  if (!dailyLogs) return {};
  const result: Record<string, Record<string, unknown>> = {};
  const entries: Array<[string, DatedDailyLogEntry]> = [];
  Object.entries(dailyLogs).forEach(([k, entry]) => {
    if (!entry || !isLogEntryFilled(entry)) return;
    const cleanDate = normalizeDateToISO(entry.date) || normalizeDateToISO(k);
    if (!cleanDate) return;
    entries.push([cleanDate, { ...entry, date: cleanDate, isFilled: true }]);
  });

  entries
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 400)
    .forEach(([dateKey, entry]) => {
      const cleanEntry: Record<string, unknown> = {
        date: entry.date || dateKey,
        dayLabel: (entry.dayLabel || 'Senin').slice(0, 20),
        isFilled: true,
      };
      if (entry.filledAt) cleanEntry.filledAt = entry.filledAt.slice(0, 60);
      if (entry.characterValue) cleanEntry.characterValue = entry.characterValue.slice(0, 180);
      if (entry.habitValue) cleanEntry.habitValue = entry.habitValue.slice(0, 200);
      if (entry.reflection) cleanEntry.reflection = entry.reflection.slice(0, 2000);
      if (entry.notes) cleanEntry.notes = entry.notes.slice(0, 500);
      result[dateKey] = cleanEntry;
    });
  return result;
}

function buildTeacherPublicPayload(teacher: TeacherStaff) {
  const payload: Record<string, unknown> = {
    id: teacher.id,
    name: teacher.name.slice(0, 180),
    nip: (teacher.nip || '').slice(0, 80),
    role: (teacher.role || '').slice(0, 180),
    unit: teacher.unit,
    days: sanitizeDaysMap(teacher.days),
    dailyLogs: sanitizeDailyLogsMap(teacher.dailyLogs),
    isActive: true,
    updatedAt: new Date().toISOString(),
  };
  if (teacher.avatarUrl) payload.avatarUrl = teacher.avatarUrl.slice(0, 250000);
  if (teacher.lastReminderSentAt) payload.lastReminderSentAt = teacher.lastReminderSentAt.slice(0, 100);
  if (teacher.lastAppreciationSentAt) payload.lastAppreciationSentAt = teacher.lastAppreciationSentAt.slice(0, 100);
  return payload;
}

function buildTeacherPrivatePayload(teacher: TeacherStaff) {
  return {
    id: teacher.id,
    phoneNumber: (teacher.phoneNumber || '').slice(0, 40),
    email: (teacher.email || '').slice(0, 200),
    updatedAt: new Date().toISOString(),
  };
}

// ==========================================
// WRITES TO CLOUD FIRESTORE
// ==========================================

export async function saveSchoolIdentityCloud(identity: SchoolIdentity): Promise<void> {
  const path = 'app_config/school_identity';
  try {
    const payload: Record<string, unknown> = {
      name: identity.name.slice(0, 200),
      tagline: (identity.tagline || '').slice(0, 300),
      logoInitial: (identity.logoInitial || 'AW').slice(0, 10),
      academicYear: (identity.academicYear || '').slice(0, 60),
      address: (identity.address || '').slice(0, 300),
      phone: (identity.phone || '').slice(0, 50),
      website: (identity.website || '').slice(0, 200),
      principalName: (identity.principalName || '').slice(0, 150),
      principalNip: (identity.principalNip || '').slice(0, 80),
      principalTitle: (identity.principalTitle || '').slice(0, 150),
      heroImageUrl: (identity.heroImageUrl || '').slice(0, 750000),
      logoUrl: (identity.logoUrl || '').slice(0, 250000),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'app_config', 'school_identity'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveScheduleSettingsCloud(settings: ReminderScheduleSettings): Promise<void> {
  const path = 'app_config/schedule_settings';
  try {
    const payload: Record<string, unknown> = {
      autoReminderDaily: Boolean(settings.autoReminderDaily),
      dailyReminderTime: (settings.dailyReminderTime || '16:00').slice(0, 20),
      autoWeeklyResume: Boolean(settings.autoWeeklyResume),
      weeklyResumeDay: settings.weeklyResumeDay === 'Sabtu' ? 'Sabtu' : 'Jumat',
      weeklyResumeTime: (settings.weeklyResumeTime || '15:30').slice(0, 20),
      schoolName: String(settings.schoolName ?? '').slice(0, 200),
      schoolCoordinatorName: String(settings.schoolCoordinatorName ?? '').slice(0, 200),
      coordinatorContact: String(settings.coordinatorContact ?? '').slice(0, 50),
      adminWhatsAppNumber: String(settings.adminWhatsAppNumber ?? settings.coordinatorContact ?? '').slice(0, 50),
      adminWhatsAppName: String(settings.adminWhatsAppName ?? 'Admin Utama Avicenna').slice(0, 150),
      autoSendAdminSummary: Boolean(settings.autoSendAdminSummary),
      whatsappGatewayUrl: String(settings.whatsappGatewayUrl ?? '').slice(0, 500),
      lastAutoReminderDate: String(settings.lastAutoReminderDate ?? '').slice(0, 40),
      waReminderTemplate: String(settings.waReminderTemplate ?? '').slice(0, 2000),
      waDailyReminderTemplate: String(settings.waDailyReminderTemplate ?? '').slice(0, 2000),
      waAppreciationTemplate: String(settings.waAppreciationTemplate ?? '').slice(0, 2000),
      certificateTitle: String(settings.certificateTitle ?? '').slice(0, 200),
      certificateBodyText: String(settings.certificateBodyText ?? '').slice(0, 1000),
      autoLockFilledLog:
        settings.autoLockFilledLog !== undefined ? Boolean(settings.autoLockFilledLog) : true,
      autoCloseAtCutoff:
        settings.autoCloseAtCutoff !== undefined ? Boolean(settings.autoCloseAtCutoff) : true,
      cutoffUnlockUntil: String(settings.cutoffUnlockUntil ?? '').slice(0, 60),
      cutoffUnlockDurationMinutes: Math.max(
        0,
        Math.min(10080, Number(settings.cutoffUnlockDurationMinutes ?? 120) || 120)
      ),
      cutoffUnlockBy: String(settings.cutoffUnlockBy ?? '').slice(0, 150),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'app_config', 'schedule_settings'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSheetsConfigCloud(config: GoogleSheetsConfig): Promise<void> {
  const path = 'app_config/sheets_config';
  try {
    const payload: Record<string, unknown> = {
      connected: Boolean(config.connected),
      spreadsheetId: (config.spreadsheetId || '').slice(0, 200),
      spreadsheetUrl: (config.spreadsheetUrl || '').slice(0, 500),
      sheetName: (config.sheetName || 'DailyLog_AvicennaWay').slice(0, 120),
      autoSyncOnSubmit: Boolean(config.autoSyncOnSubmit),
      updatedAt: new Date().toISOString(),
    };
    if (config.lastSyncedAt) payload.lastSyncedAt = config.lastSyncedAt.slice(0, 100);
    if (config.appsScriptWebAppUrl) payload.appsScriptWebAppUrl = config.appsScriptWebAppUrl.slice(0, 500);
    await setDoc(doc(db, 'app_config', 'sheets_config'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTeacherCloud(teacher: TeacherStaff, includePrivate: boolean = true): Promise<void> {
  const pubPath = `teachers/${teacher.id}`;
  try {
    await setDoc(doc(db, 'teachers', teacher.id), buildTeacherPublicPayload(teacher));
    if (includePrivate) {
      await setDoc(doc(db, 'teachers_private', teacher.id), buildTeacherPrivatePayload(teacher));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pubPath);
  }
}

export async function updateTeacherLogDaysCloud(teacher: TeacherStaff): Promise<void> {
  const pubPath = `teachers/${teacher.id}`;
  try {
    await updateDoc(doc(db, 'teachers', teacher.id), {
      days: sanitizeDaysMap(teacher.days),
      dailyLogs: sanitizeDailyLogsMap(teacher.dailyLogs),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, pubPath);
  }
}

export async function deleteTeacherCloud(teacherId: string): Promise<void> {
  const path = `teachers/${teacherId}`;
  try {
    await deleteDoc(doc(db, 'teachers', teacherId));
    await deleteDoc(doc(db, 'teachers_private', teacherId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncAllTeachersCloud(teachers: TeacherStaff[], includePrivate: boolean = true): Promise<void> {
  const path = 'teachers';
  try {
    const existingSnap = await getDocs(collection(db, 'teachers'));
    const nextIds = new Set(teachers.map((t) => t.id));

    const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
    existingSnap.forEach((d) => {
      if (!nextIds.has(d.id)) {
        ops.push((b) => {
          b.delete(d.ref);
          if (includePrivate) {
            b.delete(doc(db, 'teachers_private', d.id));
          }
        });
      }
    });

    teachers.forEach((t) => {
      const pubPayload = buildTeacherPublicPayload(t);
      const privPayload = includePrivate ? buildTeacherPrivatePayload(t) : null;
      ops.push((b) => {
        b.set(doc(db, 'teachers', t.id), pubPayload);
        if (privPayload) {
          b.set(doc(db, 'teachers_private', t.id), privPayload);
        }
      });
    });

    const CHUNK_SIZE = 180; // max 360 writes/deletes per batch (< 500 Firestore limit)
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      ops.slice(i, i + CHUNK_SIZE).forEach((fn) => fn(batch));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncAvicennaValuesCloud(values: AvicennaValueItem[]): Promise<void> {
  const path = 'avicenna_values';
  try {
    const existingSnap = await getDocs(query(collection(db, 'avicenna_values'), where('isActive', '==', true)));
    const newIds = new Set(values.map((v) => v.id));
    const batch = writeBatch(db);

    existingSnap.forEach((d) => {
      if (!newIds.has(d.id)) {
        batch.delete(d.ref);
      }
    });

    values.forEach((v, idx) => {
      batch.set(doc(db, 'avicenna_values', v.id), {
        id: v.id,
        name: v.name.slice(0, 150),
        description: (v.description || '').slice(0, 500),
        color: (v.color || 'emerald').slice(0, 40),
        isActive: true,
        sortOrder: idx + 1,
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncHabitsCloud(habits: HabitItem[]): Promise<void> {
  const path = 'seven_habits';
  try {
    const existingSnap = await getDocs(query(collection(db, 'seven_habits'), where('isActive', '==', true)));
    const newIds = new Set(habits.map((h) => h.id));
    const batch = writeBatch(db);

    existingSnap.forEach((d) => {
      if (!newIds.has(d.id)) {
        batch.delete(d.ref);
      }
    });

    habits.forEach((h) => {
      batch.set(doc(db, 'seven_habits', h.id), {
        id: h.id,
        habitNumber: Number(h.habitNumber) || 1,
        name: h.name.slice(0, 180),
        description: (h.description || '').slice(0, 500),
        isActive: true,
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function emailToAdminDocId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 128);
}

export async function sha256Hex(value: string): Promise<string> {
  const normalized = value.trim().toLowerCase();
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function saveRegisteredAdminCloud(admin: RegisteredAdmin): Promise<void> {
  const normalizedEmail = admin.email.trim().toLowerCase();
  const docId = emailToAdminDocId(normalizedEmail);
  const path = `admin_accounts/${docId}`;
  try {
    const hashId = await sha256Hex(normalizedEmail);
    const batch = writeBatch(db);
    batch.set(doc(db, 'admin_accounts', docId), {
      id: docId,
      email: normalizedEmail.slice(0, 200),
      name: admin.name.slice(0, 150),
      role: (admin.role || 'Admin Utama').slice(0, 150),
      isDummy: Boolean(admin.isDummy),
      isActive: Boolean(admin.isActive),
      addedAt: (admin.addedAt || new Date().toISOString().split('T')[0]).slice(0, 100),
      addedBy: (admin.addedBy || 'admin').slice(0, 200),
    });
    batch.set(doc(db, 'admin_email_hashes', hashId), {
      id: hashId,
      name: admin.name.slice(0, 150),
      role: (admin.role || 'Admin Utama').slice(0, 150),
      isDummy: Boolean(admin.isDummy),
      isActive: Boolean(admin.isActive),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRegisteredAdminCloud(admin: RegisteredAdmin): Promise<void> {
  const normalizedEmail = admin.email.trim().toLowerCase();
  const docId = emailToAdminDocId(normalizedEmail);
  const path = `admin_accounts/${docId}`;
  try {
    const hashId = await sha256Hex(normalizedEmail);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admin_accounts', docId));
    batch.delete(doc(db, 'admin_email_hashes', hashId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncRegisteredAdminsCloud(admins: RegisteredAdmin[]): Promise<void> {
  const path = 'admin_accounts';
  try {
    const existingSnap = await getDocs(collection(db, 'admin_accounts'));
    const nextIds = new Set(admins.map((a) => emailToAdminDocId(a.email)));
    const batch = writeBatch(db);

    for (const d of existingSnap.docs) {
      if (d.id !== 'zieridho13_gmail_com' && !nextIds.has(d.id)) {
        const oldEmail = d.data().email as string | undefined;
        batch.delete(d.ref);
        if (oldEmail) {
          const oldHash = await sha256Hex(oldEmail);
          batch.delete(doc(db, 'admin_email_hashes', oldHash));
        }
      }
    }

    for (const admin of admins) {
      const normalizedEmail = admin.email.trim().toLowerCase();
      const docId = emailToAdminDocId(normalizedEmail);
      const hashId = await sha256Hex(normalizedEmail);
      batch.set(doc(db, 'admin_accounts', docId), {
        id: docId,
        email: normalizedEmail.slice(0, 200),
        name: admin.name.slice(0, 150),
        role: (admin.role || 'Admin Utama').slice(0, 150),
        isDummy: Boolean(admin.isDummy),
        isActive: Boolean(admin.isActive),
        addedAt: (admin.addedAt || new Date().toISOString().split('T')[0]).slice(0, 100),
        addedBy: (admin.addedBy || 'admin').slice(0, 200),
      });
      batch.set(doc(db, 'admin_email_hashes', hashId), {
        id: hashId,
        name: admin.name.slice(0, 150),
        role: (admin.role || 'Admin Utama').slice(0, 150),
        isDummy: Boolean(admin.isDummy),
        isActive: Boolean(admin.isActive),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function isCloudDatabaseInitialized(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'app_config', 'school_identity'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function verifyAdminEmailInFirestore(email: string): Promise<{
  checked: boolean;
  found: boolean;
  isActive: boolean;
  cloudBootstrapped?: boolean;
  name?: string;
  role?: string;
  isDummy?: boolean;
}> {
  try {
    const hashId = await sha256Hex(email);
    const snap = await getDoc(doc(db, 'admin_email_hashes', hashId));
    if (!snap.exists()) {
      const cloudBootstrapped = await isCloudDatabaseInitialized();
      return { checked: true, found: false, isActive: false, cloudBootstrapped };
    }
    const data = snap.data();
    return {
      checked: true,
      found: true,
      isActive: Boolean(data.isActive),
      cloudBootstrapped: true,
      name: data.name as string,
      role: data.role as string,
      isDummy: Boolean(data.isDummy),
    };
  } catch (error) {
    console.warn('Firestore admin hash verify notice:', error);
    return { checked: false, found: false, isActive: false };
  }
}

export async function seedCloudDatabaseIfNeeded(data: {
  schoolIdentity: SchoolIdentity;
  scheduleSettings: ReminderScheduleSettings;
  sheetsConfig: GoogleSheetsConfig;
  avicennaValues: AvicennaValueItem[];
  habits: HabitItem[];
  teachers: TeacherStaff[];
  registeredAdmins: RegisteredAdmin[];
}): Promise<boolean> {
  try {
    let seededAny = false;
    const identitySnap = await getDoc(doc(db, 'app_config', 'school_identity'));
    if (!identitySnap.exists()) {
      await saveSchoolIdentityCloud(data.schoolIdentity);
      await saveScheduleSettingsCloud(data.scheduleSettings);
      await saveSheetsConfigCloud(data.sheetsConfig);
      await syncAvicennaValuesCloud(data.avicennaValues);
      await syncHabitsCloud(data.habits);
      await syncAllTeachersCloud(data.teachers, true);
      seededAny = true;
    }

    // Ensure Registered Admins (including all Dummy Admin accounts) are seeded in Firebase
    const adminsSnap = await getDocs(collection(db, 'admin_accounts'));
    if (adminsSnap.empty && data.registeredAdmins.length > 0) {
      await syncRegisteredAdminsCloud(data.registeredAdmins);
      seededAny = true;
    }

    return seededAny;
  } catch (error) {
    console.warn('Cloud seed skipped/deferred:', error);
    return false;
  }
}

// ==========================================
// REAL-TIME LISTENERS ACROSS BROWSERS
// ==========================================

export interface CloudSubscriptionsCallbacks {
  onSchoolIdentity?: (identity: SchoolIdentity) => void;
  onScheduleSettings?: (settings: ReminderScheduleSettings) => void;
  onSheetsConfig?: (config: GoogleSheetsConfig) => void;
  onAvicennaValues?: (values: AvicennaValueItem[]) => void;
  onHabits?: (habits: HabitItem[]) => void;
  onTeachersPublic?: (teachers: TeacherStaff[]) => void;
  onTeachersPrivate?: (privateMap: Record<string, { phoneNumber: string; email: string }>) => void;
}

export function subscribeToPublicCloudData(callbacks: CloudSubscriptionsCallbacks): () => void {
  const unsubscribers: Unsubscribe[] = [];

  if (callbacks.onSchoolIdentity) {
    const unsub = onSnapshot(
      doc(db, 'app_config', 'school_identity'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onSchoolIdentity?.(snap.data() as SchoolIdentity);
        }
      },
      (error) => {
        console.warn('school_identity listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  if (callbacks.onScheduleSettings) {
    const unsub = onSnapshot(
      doc(db, 'app_config', 'schedule_settings'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<ReminderScheduleSettings>;
          callbacks.onScheduleSettings?.({
            ...INITIAL_SCHEDULE_SETTINGS,
            ...data,
            autoLockFilledLog:
              data.autoLockFilledLog !== undefined
                ? Boolean(data.autoLockFilledLog)
                : INITIAL_SCHEDULE_SETTINGS.autoLockFilledLog,
            autoCloseAtCutoff:
              data.autoCloseAtCutoff !== undefined
                ? Boolean(data.autoCloseAtCutoff)
                : INITIAL_SCHEDULE_SETTINGS.autoCloseAtCutoff,
            cutoffUnlockUntil: typeof data.cutoffUnlockUntil === 'string' ? data.cutoffUnlockUntil : '',
            cutoffUnlockDurationMinutes:
              typeof data.cutoffUnlockDurationMinutes === 'number'
                ? data.cutoffUnlockDurationMinutes
                : INITIAL_SCHEDULE_SETTINGS.cutoffUnlockDurationMinutes ?? 120,
            cutoffUnlockBy: typeof data.cutoffUnlockBy === 'string' ? data.cutoffUnlockBy : '',
          });
        }
      },
      (error) => {
        console.warn('schedule_settings listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  if (callbacks.onSheetsConfig) {
    const unsub = onSnapshot(
      doc(db, 'app_config', 'sheets_config'),
      (snap) => {
        if (snap.exists()) {
          callbacks.onSheetsConfig?.(snap.data() as GoogleSheetsConfig);
        }
      },
      (error) => {
        console.warn('sheets_config listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  if (callbacks.onAvicennaValues) {
    const q = query(collection(db, 'avicenna_values'), where('isActive', '==', true));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as AvicennaValueItem & { sortOrder?: number })
            .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
            .map(({ id, name, description, color }) => ({ id, name, description, color }));
          callbacks.onAvicennaValues?.(list);
        } else if (await isCloudDatabaseInitialized()) {
          callbacks.onAvicennaValues?.([]);
        }
      },
      (error) => {
        console.warn('avicenna_values listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  if (callbacks.onHabits) {
    const q = query(collection(db, 'seven_habits'), where('isActive', '==', true));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as HabitItem)
            .sort((a, b) => a.habitNumber - b.habitNumber)
            .map(({ id, habitNumber, name, description }) => ({
              id,
              habitNumber,
              name,
              description,
            }));
          callbacks.onHabits?.(list);
        } else if (await isCloudDatabaseInitialized()) {
          callbacks.onHabits?.([]);
        }
      },
      (error) => {
        console.warn('seven_habits listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  if (callbacks.onTeachersPublic) {
    const q = query(collection(db, 'teachers'), where('isActive', '==', true));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: raw.id,
              name: raw.name,
              nip: raw.nip || '',
              role: raw.role || '',
              unit: raw.unit,
              phoneNumber: '',
              email: '',
              avatarUrl: raw.avatarUrl || undefined,
              days: raw.days,
              dailyLogs: (raw.dailyLogs as Record<string, DatedDailyLogEntry>) || {},
              lastReminderSentAt: raw.lastReminderSentAt,
              lastAppreciationSentAt: raw.lastAppreciationSentAt,
            } as TeacherStaff;
          });
          callbacks.onTeachersPublic?.(list);
        } else if (await isCloudDatabaseInitialized()) {
          callbacks.onTeachersPublic?.([]);
        }
      },
      (error) => {
        console.warn('teachers listener notice:', error.message);
      }
    );
    unsubscribers.push(unsub);
  }

  return () => {
    unsubscribers.forEach((u) => u());
  };
}

export function subscribeToAdminPrivateTeacherData(
  onPrivateData: (privateMap: Record<string, { phoneNumber: string; email: string }>) => void
): () => void {
  const q = query(collection(db, 'teachers_private'));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, { phoneNumber: string; email: string }> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        map[d.id] = {
          phoneNumber: data.phoneNumber || '',
          email: data.email || '',
        };
      });
      onPrivateData(map);
    },
    (error) => {
      console.warn('teachers_private listener notice:', error.message);
    }
  );
}

export function subscribeToRegisteredAdminsCloud(
  onAdmins: (admins: RegisteredAdmin[]) => void
): () => void {
  const q = query(collection(db, 'admin_accounts'));
  return onSnapshot(
    q,
    async (snap) => {
      if (!snap.empty) {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id || d.id,
            email: data.email || '',
            name: data.name || 'Admin Utama',
            role: data.role || 'Admin Utama',
            isDummy: Boolean(data.isDummy),
            isActive: Boolean(data.isActive),
            addedAt: data.addedAt || '',
            addedBy: data.addedBy || '',
          } as RegisteredAdmin;
        });
        onAdmins(list);
      } else if (await isCloudDatabaseInitialized()) {
        onAdmins([
          {
            id: 'zieridho13_gmail_com',
            email: 'zieridho13@gmail.com',
            name: 'Admin Utama (@zieridho13)',
            role: 'Super Admin & Pengembang',
            isDummy: false,
            isActive: true,
            addedAt: '2026-11-12',
            addedBy: 'system',
          },
        ]);
      }
    },
    (error) => {
      console.warn('admin_accounts listener notice:', error.message);
    }
  );
}
