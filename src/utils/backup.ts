import {
  AvicennaValueItem,
  DailyLogDayStatus,
  DatedDailyLogEntry,
  DayOfWeek,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  SchoolUnit,
  TeacherStaff,
} from '../types';
import {
  buildEmptyActiveWeekDays,
  getDayNameIndonesian,
  isLogEntryFilled,
  normalizeDateToISO,
} from './calendarStats';

export interface AppBackupDataPayload {
  teachers?: TeacherStaff[];
  schoolIdentity?: SchoolIdentity;
  avicennaValues?: AvicennaValueItem[];
  habits?: HabitItem[];
  settings?: ReminderScheduleSettings;
  registeredAdmins?: RegisteredAdmin[];
  sheetsConfig?: GoogleSheetsConfig;
}

export interface AppBackupEnvelope {
  appName: string;
  schemaVersion: number;
  exportedAt: string;
  exportedBy: string;
  summary: {
    teachersCount: number;
    totalFilledLogs: number;
    avicennaValuesCount: number;
    habitsCount: number;
    registeredAdminsCount: number;
  };
  data: AppBackupDataPayload;
}

export interface ParsedBackupPreview {
  exportedAt: string;
  exportedBy: string;
  schemaVersion: number;
  schoolName: string;
  teachersCount: number;
  totalFilledLogs: number;
  avicennaValuesCount: number;
  habitsCount: number;
  registeredAdminsCount: number;
  hasSchoolIdentity: boolean;
  hasSettings: boolean;
  hasSheetsConfig: boolean;
  payload: AppBackupDataPayload;
}

const VALID_UNITS: SchoolUnit[] = [
  'SD Avicenna',
  'SMP Avicenna',
  'SMA Avicenna',
  'Staf & Operasional',
];
const VALID_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

function sanitizeId(raw: unknown, fallback: string): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return cleaned || fallback;
}

function sanitizeUnit(raw: unknown): SchoolUnit {
  const str = String(raw ?? '').trim() as SchoolUnit;
  return VALID_UNITS.includes(str) ? str : 'SMP Avicenna';
}

export function countFilledLogsAcrossTeachers(teachers: TeacherStaff[]): number {
  let count = 0;
  for (const teacher of teachers) {
    const seenDates = new Set<string>();
    if (teacher.dailyLogs) {
      for (const [key, entry] of Object.entries(teacher.dailyLogs)) {
        if (entry && isLogEntryFilled(entry)) {
          const iso = normalizeDateToISO(entry.date) || normalizeDateToISO(key);
          if (iso) seenDates.add(iso);
        }
      }
    }
    if (teacher.days) {
      for (const d of VALID_DAYS) {
        const entry = teacher.days[d];
        if (entry && isLogEntryFilled(entry)) {
          const iso = normalizeDateToISO(entry.date) || d;
          seenDates.add(iso);
        }
      }
    }
    count += seenDates.size;
  }
  return count;
}

export function buildBackupEnvelope(
  data: {
    teachers: TeacherStaff[];
    schoolIdentity: SchoolIdentity;
    avicennaValues: AvicennaValueItem[];
    habits: HabitItem[];
    settings: ReminderScheduleSettings;
    registeredAdmins: RegisteredAdmin[];
    sheetsConfig?: GoogleSheetsConfig;
  },
  exportedBy: string
): AppBackupEnvelope {
  // Exclude secrets/session tokens — sheetsConfig only keeps non-secret metadata
  const safeSheetsConfig: GoogleSheetsConfig | undefined = data.sheetsConfig
    ? {
        connected: Boolean(data.sheetsConfig.connected),
        spreadsheetId: data.sheetsConfig.spreadsheetId || '',
        spreadsheetUrl: data.sheetsConfig.spreadsheetUrl || '',
        sheetName: data.sheetsConfig.sheetName || 'Master_User_Guru',
        lastSyncedAt: data.sheetsConfig.lastSyncedAt || '',
        autoSyncOnSubmit: Boolean(data.sheetsConfig.autoSyncOnSubmit),
        appsScriptWebAppUrl: data.sheetsConfig.appsScriptWebAppUrl || '',
      }
    : undefined;

  return {
    appName: 'Avicenna Way Daily Log',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: exportedBy || 'Admin Utama',
    summary: {
      teachersCount: data.teachers.length,
      totalFilledLogs: countFilledLogsAcrossTeachers(data.teachers),
      avicennaValuesCount: data.avicennaValues.length,
      habitsCount: data.habits.length,
      registeredAdminsCount: data.registeredAdmins.length,
    },
    data: {
      teachers: data.teachers,
      schoolIdentity: data.schoolIdentity,
      avicennaValues: data.avicennaValues,
      habits: data.habits,
      settings: data.settings,
      registeredAdmins: data.registeredAdmins,
      ...(safeSheetsConfig ? { sheetsConfig: safeSheetsConfig } : {}),
    },
  };
}

export function downloadJsonBackup(envelope: AppBackupEnvelope): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  const timeStamp = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
  ].join('');
  const filename = `Backup_Avicenna_Way_${stamp}_${timeStamp}.json`;

  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function sanitizeTeacher(raw: Record<string, unknown>, idx: number): TeacherStaff | null {
  const name = String(raw.name ?? '').trim().slice(0, 180);
  if (!name) return null;

  const id = sanitizeId(raw.id, `tch_restored_${Date.now()}_${idx}`);
  const emptyDays = buildEmptyActiveWeekDays();
  const rawDays = (raw.days && typeof raw.days === 'object' ? raw.days : {}) as Record<
    string,
    Partial<DailyLogDayStatus>
  >;

  const days = {} as Record<DayOfWeek, DailyLogDayStatus>;
  for (const d of VALID_DAYS) {
    const entry = rawDays[d];
    if (entry && typeof entry === 'object') {
      const filled = isLogEntryFilled(entry);
      const cleanDate = normalizeDateToISO(entry.date) || emptyDays[d].date;
      days[d] = {
        day: d,
        date: cleanDate,
        isFilled: filled,
        ...(entry.filledAt ? { filledAt: String(entry.filledAt).slice(0, 60) } : {}),
        ...(entry.characterValue ? { characterValue: String(entry.characterValue).slice(0, 180) } : {}),
        ...(entry.habitValue ? { habitValue: String(entry.habitValue).slice(0, 200) } : {}),
        ...(entry.reflection ? { reflection: String(entry.reflection).slice(0, 2000) } : {}),
        ...(entry.notes ? { notes: String(entry.notes).slice(0, 500) } : {}),
      };
    } else {
      days[d] = emptyDays[d];
    }
  }

  const dailyLogs: Record<string, DatedDailyLogEntry> = {};
  if (raw.dailyLogs && typeof raw.dailyLogs === 'object') {
    const entries = Object.entries(raw.dailyLogs as Record<string, Partial<DatedDailyLogEntry>>);
    entries.forEach(([key, entry]) => {
      if (!entry || typeof entry !== 'object') return;
      const cleanDate = normalizeDateToISO(entry.date) || normalizeDateToISO(key);
      if (!cleanDate || !isLogEntryFilled(entry)) return;
      dailyLogs[cleanDate] = {
        date: cleanDate,
        dayLabel: String(entry.dayLabel || getDayNameIndonesian(cleanDate)).slice(0, 20),
        isFilled: true,
        ...(entry.filledAt ? { filledAt: String(entry.filledAt).slice(0, 60) } : {}),
        ...(entry.characterValue ? { characterValue: String(entry.characterValue).slice(0, 180) } : {}),
        ...(entry.habitValue ? { habitValue: String(entry.habitValue).slice(0, 200) } : {}),
        ...(entry.reflection ? { reflection: String(entry.reflection).slice(0, 2000) } : {}),
        ...(entry.notes ? { notes: String(entry.notes).slice(0, 500) } : {}),
      };
    });
  }

  const teacher: TeacherStaff = {
    id,
    name,
    nip: String(raw.nip ?? '').slice(0, 80),
    role: String(raw.role ?? 'Guru').slice(0, 180),
    unit: sanitizeUnit(raw.unit),
    phoneNumber: String(raw.phoneNumber ?? '').slice(0, 40),
    email: String(raw.email ?? '').slice(0, 200),
    days,
    dailyLogs,
  };

  if (typeof raw.avatarUrl === 'string' && raw.avatarUrl) {
    teacher.avatarUrl = raw.avatarUrl.slice(0, 250000);
  }
  if (typeof raw.lastReminderSentAt === 'string' && raw.lastReminderSentAt) {
    teacher.lastReminderSentAt = raw.lastReminderSentAt.slice(0, 100);
  }
  if (typeof raw.lastAppreciationSentAt === 'string' && raw.lastAppreciationSentAt) {
    teacher.lastAppreciationSentAt = raw.lastAppreciationSentAt.slice(0, 100);
  }
  return teacher;
}

export function parseAndValidateJsonBackup(
  rawText: string,
  fallbackSchoolIdentity: SchoolIdentity,
  fallbackSettings: ReminderScheduleSettings
): { ok: true; preview: ParsedBackupPreview } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File JSON tidak valid atau rusak. Pastikan memilih file backup (.json) yang benar.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Struktur file JSON tidak sesuai format backup Avicenna Way.' };
  }

  const root = parsed as Record<string, unknown>;
  const dataObj = (
    root.data && typeof root.data === 'object' && !Array.isArray(root.data) ? root.data : root
  ) as Record<string, unknown>;

  const hasRecognizedSection =
    Array.isArray(dataObj.teachers) ||
    Array.isArray(dataObj.avicennaValues) ||
    Array.isArray(dataObj.habits) ||
    Array.isArray(dataObj.registeredAdmins) ||
    (dataObj.schoolIdentity && typeof dataObj.schoolIdentity === 'object') ||
    (dataObj.settings && typeof dataObj.settings === 'object');

  if (!hasRecognizedSection) {
    return {
      ok: false,
      error: 'File JSON tidak memuat data aplikasi Avicenna Way (Guru, Nilai, Habits, Identitas, atau Pengaturan).',
    };
  }

  const teachers: TeacherStaff[] = Array.isArray(dataObj.teachers)
    ? dataObj.teachers
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => sanitizeTeacher(item, idx))
        .filter((t): t is TeacherStaff => Boolean(t))
    : [];

  const avicennaValues: AvicennaValueItem[] | undefined = Array.isArray(dataObj.avicennaValues)
    ? dataObj.avicennaValues
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id: sanitizeId(item.id, `val_${idx + 1}`),
          name: String(item.name ?? '').trim().slice(0, 150),
          description: String(item.description ?? '').trim().slice(0, 500),
          color: String(item.color ?? 'emerald').trim().slice(0, 40) || 'emerald',
        }))
        .filter((v) => v.name.length > 0)
    : undefined;

  const habits: HabitItem[] | undefined = Array.isArray(dataObj.habits)
    ? dataObj.habits
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          id: sanitizeId(item.id, `hbt_${idx + 1}`),
          habitNumber: Number(item.habitNumber) || idx + 1,
          name: String(item.name ?? '').trim().slice(0, 180),
          description: String(item.description ?? '').trim().slice(0, 500),
        }))
        .filter((h) => h.name.length > 0)
    : undefined;

  const registeredAdmins: RegisteredAdmin[] | undefined = Array.isArray(dataObj.registeredAdmins)
    ? dataObj.registeredAdmins
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => {
          const email = String(item.email ?? '').trim().toLowerCase().slice(0, 200);
          return {
            id: sanitizeId(item.id || email.replace(/[^a-z0-9_-]/g, '_'), `adm_${Date.now()}`),
            email,
            name: String(item.name ?? 'Admin').trim().slice(0, 150) || 'Admin',
            role: String(item.role ?? 'Admin Utama').trim().slice(0, 150) || 'Admin Utama',
            isDummy: Boolean(item.isDummy),
            isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
            addedAt: String(item.addedAt ?? new Date().toISOString().split('T')[0]).slice(0, 100),
            addedBy: String(item.addedBy ?? 'restore').slice(0, 200),
          };
        })
        .filter((a) => a.email.length >= 3 && a.email.includes('@'))
    : undefined;

  let schoolIdentity: SchoolIdentity | undefined;
  if (dataObj.schoolIdentity && typeof dataObj.schoolIdentity === 'object') {
    const si = dataObj.schoolIdentity as Record<string, unknown>;
    schoolIdentity = {
      ...fallbackSchoolIdentity,
      name: String(si.name ?? fallbackSchoolIdentity.name).trim().slice(0, 200) || fallbackSchoolIdentity.name,
      tagline: String(si.tagline ?? fallbackSchoolIdentity.tagline).slice(0, 300),
      logoInitial: String(si.logoInitial ?? fallbackSchoolIdentity.logoInitial).slice(0, 10) || 'AW',
      academicYear: String(si.academicYear ?? fallbackSchoolIdentity.academicYear).slice(0, 60),
      address: String(si.address ?? fallbackSchoolIdentity.address).slice(0, 300),
      phone: String(si.phone ?? fallbackSchoolIdentity.phone).slice(0, 50),
      website: String(si.website ?? fallbackSchoolIdentity.website).slice(0, 200),
      principalName: String(si.principalName ?? fallbackSchoolIdentity.principalName).slice(0, 150),
      principalNip: String(si.principalNip ?? fallbackSchoolIdentity.principalNip).slice(0, 80),
      principalTitle: String(si.principalTitle ?? fallbackSchoolIdentity.principalTitle).slice(0, 150),
      heroImageUrl:
        typeof si.heroImageUrl === 'string'
          ? si.heroImageUrl.slice(0, 750000)
          : fallbackSchoolIdentity.heroImageUrl,
      logoUrl:
        typeof si.logoUrl === 'string'
          ? si.logoUrl.slice(0, 250000)
          : fallbackSchoolIdentity.logoUrl,
    };
  }

  let settings: ReminderScheduleSettings | undefined;
  if (dataObj.settings && typeof dataObj.settings === 'object') {
    const st = dataObj.settings as Record<string, unknown>;
    settings = {
      ...fallbackSettings,
      autoReminderDaily:
        st.autoReminderDaily !== undefined
          ? Boolean(st.autoReminderDaily)
          : fallbackSettings.autoReminderDaily,
      dailyReminderTime: String(st.dailyReminderTime ?? fallbackSettings.dailyReminderTime).slice(0, 20),
      autoWeeklyResume:
        st.autoWeeklyResume !== undefined
          ? Boolean(st.autoWeeklyResume)
          : fallbackSettings.autoWeeklyResume,
      weeklyResumeDay: st.weeklyResumeDay === 'Sabtu' ? 'Sabtu' : 'Jumat',
      weeklyResumeTime: String(st.weeklyResumeTime ?? fallbackSettings.weeklyResumeTime).slice(0, 20),
      schoolName: String(st.schoolName ?? fallbackSettings.schoolName).slice(0, 200),
      schoolCoordinatorName: String(
        st.schoolCoordinatorName ?? fallbackSettings.schoolCoordinatorName
      ).slice(0, 200),
      coordinatorContact: String(st.coordinatorContact ?? fallbackSettings.coordinatorContact).slice(0, 50),
      adminWhatsAppNumber: String(
        st.adminWhatsAppNumber ?? fallbackSettings.adminWhatsAppNumber ?? ''
      ).slice(0, 50),
      adminWhatsAppName: String(
        st.adminWhatsAppName ?? fallbackSettings.adminWhatsAppName ?? 'Admin Utama Avicenna'
      ).slice(0, 150),
      autoSendAdminSummary:
        st.autoSendAdminSummary !== undefined
          ? Boolean(st.autoSendAdminSummary)
          : fallbackSettings.autoSendAdminSummary,
      whatsappGatewayUrl: String(
        st.whatsappGatewayUrl ?? fallbackSettings.whatsappGatewayUrl ?? ''
      ).slice(0, 500),
      lastAutoReminderDate: String(
        st.lastAutoReminderDate ?? fallbackSettings.lastAutoReminderDate ?? ''
      ).slice(0, 40),
      waReminderTemplate: String(
        st.waReminderTemplate ?? fallbackSettings.waReminderTemplate ?? ''
      ).slice(0, 2000),
      waDailyReminderTemplate: String(
        st.waDailyReminderTemplate ?? fallbackSettings.waDailyReminderTemplate ?? ''
      ).slice(0, 2000),
      waAppreciationTemplate: String(
        st.waAppreciationTemplate ?? fallbackSettings.waAppreciationTemplate ?? ''
      ).slice(0, 2000),
      certificateTitle: String(
        st.certificateTitle ?? fallbackSettings.certificateTitle ?? ''
      ).slice(0, 200),
      certificateBodyText: String(
        st.certificateBodyText ?? fallbackSettings.certificateBodyText ?? ''
      ).slice(0, 1000),
      autoLockFilledLog:
        st.autoLockFilledLog !== undefined
          ? Boolean(st.autoLockFilledLog)
          : fallbackSettings.autoLockFilledLog,
      autoCloseAtCutoff:
        st.autoCloseAtCutoff !== undefined
          ? Boolean(st.autoCloseAtCutoff)
          : fallbackSettings.autoCloseAtCutoff,
      cutoffUnlockUntil: String(
        st.cutoffUnlockUntil ?? fallbackSettings.cutoffUnlockUntil ?? ''
      ).slice(0, 60),
      cutoffUnlockDurationMinutes: Math.max(
        0,
        Math.min(10080, Number(st.cutoffUnlockDurationMinutes ?? 120) || 120)
      ),
      cutoffUnlockBy: String(
        st.cutoffUnlockBy ?? fallbackSettings.cutoffUnlockBy ?? ''
      ).slice(0, 150),
    };
  }

  let sheetsConfig: GoogleSheetsConfig | undefined;
  if (dataObj.sheetsConfig && typeof dataObj.sheetsConfig === 'object') {
    const sc = dataObj.sheetsConfig as Record<string, unknown>;
    sheetsConfig = {
      connected: Boolean(sc.connected),
      spreadsheetId: String(sc.spreadsheetId ?? '').slice(0, 200),
      spreadsheetUrl: String(sc.spreadsheetUrl ?? '').slice(0, 500),
      sheetName: String(sc.sheetName ?? 'Master_User_Guru').slice(0, 120),
      lastSyncedAt: sc.lastSyncedAt ? String(sc.lastSyncedAt).slice(0, 100) : '',
      autoSyncOnSubmit: sc.autoSyncOnSubmit !== undefined ? Boolean(sc.autoSyncOnSubmit) : true,
      appsScriptWebAppUrl: sc.appsScriptWebAppUrl ? String(sc.appsScriptWebAppUrl).slice(0, 500) : '',
    };
  }

  const payload: AppBackupDataPayload = {
    ...(Array.isArray(dataObj.teachers) ? { teachers } : {}),
    ...(schoolIdentity ? { schoolIdentity } : {}),
    ...(avicennaValues ? { avicennaValues } : {}),
    ...(habits ? { habits } : {}),
    ...(settings ? { settings } : {}),
    ...(registeredAdmins ? { registeredAdmins } : {}),
    ...(sheetsConfig ? { sheetsConfig } : {}),
  };

  return {
    ok: true,
    preview: {
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
      exportedBy: typeof root.exportedBy === 'string' ? root.exportedBy : 'Admin',
      schemaVersion: typeof root.schemaVersion === 'number' ? root.schemaVersion : 1,
      schoolName: schoolIdentity?.name || fallbackSchoolIdentity.name,
      teachersCount: Array.isArray(dataObj.teachers) ? teachers.length : 0,
      totalFilledLogs: Array.isArray(dataObj.teachers) ? countFilledLogsAcrossTeachers(teachers) : 0,
      avicennaValuesCount: avicennaValues?.length ?? 0,
      habitsCount: habits?.length ?? 0,
      registeredAdminsCount: registeredAdmins?.length ?? 0,
      hasSchoolIdentity: Boolean(schoolIdentity),
      hasSettings: Boolean(settings),
      hasSheetsConfig: Boolean(sheetsConfig),
      payload,
    },
  };
}
