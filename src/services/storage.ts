import {
  DEFAULT_7_HABITS,
  DEFAULT_AVICENNA_VALUES,
  DEFAULT_SCHOOL_IDENTITY,
  DEFAULT_SHEETS_CONFIG,
  INITIAL_REGISTERED_ADMINS,
  INITIAL_SCHEDULE_SETTINGS,
  INITIAL_TEACHERS,
} from '../data/mockData';
import {
  AdminSession,
  AvicennaValueItem,
  DatedDailyLogEntry,
  DayOfWeek,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
  ThemeMode,
} from '../types';
import {
  formatRealClockTimestamp,
  getActiveWorkWeekDates,
  getDayNameIndonesian,
  getTodayDateISO,
  normalizeDateToISO,
  toDayOfWeekOrNull,
} from '../utils/calendarStats';

const TEACHERS_STORAGE_KEY = 'avicenna_way_teachers_v2';
const SETTINGS_STORAGE_KEY = 'avicenna_way_settings_v2';
const VALUES_STORAGE_KEY = 'avicenna_core_values_v1';
const HABITS_STORAGE_KEY = 'avicenna_7_habits_v1';
const SHEETS_CONFIG_KEY = 'avicenna_sheets_config_v1';
const ADMIN_SESSION_KEY = 'avicenna_admin_session_v1';
const SCHOOL_IDENTITY_KEY = 'avicenna_school_identity_v1';
const REGISTERED_ADMINS_KEY = 'avicenna_registered_admins_v2';
const THEME_STORAGE_KEY = 'avicenna_theme_mode_v1';

// THEME MODE (Light / Dark)
export function getStoredTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {
    console.error(e);
  }
}

// SCHOOL IDENTITY
export function getStoredSchoolIdentity(): SchoolIdentity {
  try {
    const raw = localStorage.getItem(SCHOOL_IDENTITY_KEY);
    if (!raw) {
      localStorage.setItem(SCHOOL_IDENTITY_KEY, JSON.stringify(DEFAULT_SCHOOL_IDENTITY));
      return DEFAULT_SCHOOL_IDENTITY;
    }
    return JSON.parse(raw) as SchoolIdentity;
  } catch (e) {
    return DEFAULT_SCHOOL_IDENTITY;
  }
}

export function saveSchoolIdentity(identity: SchoolIdentity): void {
  try {
    localStorage.setItem(SCHOOL_IDENTITY_KEY, JSON.stringify(identity));
  } catch (e) {
    console.error(e);
  }
}

// TEACHERS
export function getStoredTeachers(): TeacherStaff[] {
  try {
    const raw = localStorage.getItem(TEACHERS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(INITIAL_TEACHERS));
      return INITIAL_TEACHERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TeacherStaff[]) : INITIAL_TEACHERS;
  } catch (e) {
    console.error('Failed to load teachers from storage', e);
    return INITIAL_TEACHERS;
  }
}

export function saveTeachers(teachers: TeacherStaff[]): void {
  try {
    localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(teachers));
  } catch (e) {
    console.error('Failed to save teachers to storage', e);
  }
}

// AVICENNA VALUES CRUD (Tambah / Kurangi secara manual)
export function getStoredAvicennaValues(): AvicennaValueItem[] {
  try {
    const raw = localStorage.getItem(VALUES_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(VALUES_STORAGE_KEY, JSON.stringify(DEFAULT_AVICENNA_VALUES));
      return DEFAULT_AVICENNA_VALUES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AvicennaValueItem[]) : DEFAULT_AVICENNA_VALUES;
  } catch (e) {
    return DEFAULT_AVICENNA_VALUES;
  }
}

export function saveAvicennaValues(values: AvicennaValueItem[]): void {
  try {
    localStorage.setItem(VALUES_STORAGE_KEY, JSON.stringify(values));
  } catch (e) {
    console.error(e);
  }
}

export function addAvicennaValue(name: string, description: string, color: string = 'emerald'): AvicennaValueItem[] {
  const current = getStoredAvicennaValues();
  const newItem: AvicennaValueItem = {
    id: `val-${Date.now()}`,
    name,
    description,
    color,
  };
  const updated = [...current, newItem];
  saveAvicennaValues(updated);
  return updated;
}

export function updateAvicennaValue(updatedItem: AvicennaValueItem): AvicennaValueItem[] {
  const current = getStoredAvicennaValues();
  const updated = current.map((item) => (item.id === updatedItem.id ? updatedItem : item));
  saveAvicennaValues(updated);
  return updated;
}

export function deleteAvicennaValue(id: string): AvicennaValueItem[] {
  const current = getStoredAvicennaValues();
  const updated = current.filter((item) => item.id !== id);
  saveAvicennaValues(updated);
  return updated;
}

// 7 HABITS CRUD (Tambah / Kurangi secara manual)
export function getStoredHabits(): HabitItem[] {
  try {
    const raw = localStorage.getItem(HABITS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(DEFAULT_7_HABITS));
      return DEFAULT_7_HABITS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HabitItem[]) : DEFAULT_7_HABITS;
  } catch (e) {
    return DEFAULT_7_HABITS;
  }
}

export function saveHabits(habits: HabitItem[]): void {
  try {
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
  } catch (e) {
    console.error(e);
  }
}

export function addHabit(name: string, description: string): HabitItem[] {
  const current = getStoredHabits();
  const newItem: HabitItem = {
    id: `hbt-${Date.now()}`,
    habitNumber: current.length + 1,
    name,
    description,
  };
  const updated = [...current, newItem];
  saveHabits(updated);
  return updated;
}

export function updateHabit(updatedItem: HabitItem): HabitItem[] {
  const current = getStoredHabits();
  const updated = current.map((item) => (item.id === updatedItem.id ? updatedItem : item));
  saveHabits(updated);
  return updated;
}

export function deleteHabit(id: string): HabitItem[] {
  const current = getStoredHabits();
  const updated = current.filter((item) => item.id !== id);
  saveHabits(updated);
  return updated;
}

// GOOGLE SHEETS CONFIG
export function getStoredSheetsConfig(): GoogleSheetsConfig {
  try {
    const raw = localStorage.getItem(SHEETS_CONFIG_KEY);
    if (!raw) {
      localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(DEFAULT_SHEETS_CONFIG));
      return DEFAULT_SHEETS_CONFIG;
    }
    return JSON.parse(raw) as GoogleSheetsConfig;
  } catch (e) {
    return DEFAULT_SHEETS_CONFIG;
  }
}

export function saveSheetsConfig(config: GoogleSheetsConfig): void {
  try {
    localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error(e);
  }
}

// REGISTERED ADMINS
export function getStoredRegisteredAdmins(): RegisteredAdmin[] {
  try {
    const raw = localStorage.getItem(REGISTERED_ADMINS_KEY);
    if (!raw) {
      localStorage.setItem(REGISTERED_ADMINS_KEY, JSON.stringify(INITIAL_REGISTERED_ADMINS));
      return INITIAL_REGISTERED_ADMINS;
    }
    const parsed = JSON.parse(raw) as RegisteredAdmin[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REGISTERED_ADMINS;
  } catch (e) {
    return INITIAL_REGISTERED_ADMINS;
  }
}

export function saveRegisteredAdmins(admins: RegisteredAdmin[]): void {
  try {
    localStorage.setItem(REGISTERED_ADMINS_KEY, JSON.stringify(admins));
  } catch (e) {
    console.error(e);
  }
}

// ADMIN SESSION
export function getStoredAdminSession(): AdminSession {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) {
      return {
        isLoggedIn: false,
        adminName: '',
        adminEmail: '',
        authMethod: 'google',
      };
    }
    return JSON.parse(raw) as AdminSession;
  } catch (e) {
    return {
      isLoggedIn: false,
      adminName: '',
      adminEmail: '',
      authMethod: 'google',
    };
  }
}

export function saveAdminSession(session: AdminSession): void {
  try {
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch (e) {
    console.error(e);
  }
}

// SETTINGS
export function getStoredSettings(): ReminderScheduleSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(INITIAL_SCHEDULE_SETTINGS));
      return INITIAL_SCHEDULE_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<ReminderScheduleSettings>;
    return {
      ...INITIAL_SCHEDULE_SETTINGS,
      ...parsed,
      autoLockFilledLog:
        parsed.autoLockFilledLog !== undefined
          ? Boolean(parsed.autoLockFilledLog)
          : INITIAL_SCHEDULE_SETTINGS.autoLockFilledLog,
      autoCloseAtCutoff:
        parsed.autoCloseAtCutoff !== undefined
          ? Boolean(parsed.autoCloseAtCutoff)
          : INITIAL_SCHEDULE_SETTINGS.autoCloseAtCutoff,
      cutoffUnlockUntil: typeof parsed.cutoffUnlockUntil === 'string' ? parsed.cutoffUnlockUntil : '',
      cutoffUnlockDurationMinutes:
        typeof parsed.cutoffUnlockDurationMinutes === 'number' && parsed.cutoffUnlockDurationMinutes > 0
          ? parsed.cutoffUnlockDurationMinutes
          : 120,
      cutoffUnlockBy: typeof parsed.cutoffUnlockBy === 'string' ? parsed.cutoffUnlockBy : '',
    };
  } catch (e) {
    return INITIAL_SCHEDULE_SETTINGS;
  }
}

export function saveSettings(settings: ReminderScheduleSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error(e);
  }
}

const WA_GATEWAY_TOKEN_KEY = 'avicenna_wa_gateway_secret_v1';

export function getStoredWaGatewayToken(): string {
  try {
    return localStorage.getItem(WA_GATEWAY_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveWaGatewayToken(token: string): void {
  try {
    if (token.trim()) {
      localStorage.setItem(WA_GATEWAY_TOKEN_KEY, token.trim());
    } else {
      localStorage.removeItem(WA_GATEWAY_TOKEN_KEY);
    }
  } catch (e) {
    console.error(e);
  }
}

// SUBMIT DAILY LOG (Supports Calendar Date YYYY-MM-DD or DayOfWeek + 7 Habits)
export function submitDailyLog(
  teacherId: string,
  selectedDateOrDay: string,
  characterValue: string,
  habitValue: string,
  reflection: string,
  notes?: string,
  currentTeachers?: TeacherStaff[]
): TeacherStaff[] {
  const current =
    currentTeachers && currentTeachers.length > 0 ? currentTeachers : getStoredTeachers();
  const timeStr = formatRealClockTimestamp(new Date());
  const normalizedSelected = normalizeDateToISO(selectedDateOrDay);

  const updated = current.map((t) => {
    if (t.id === teacherId) {
      let targetDate = normalizedSelected;
      if (!targetDate) {
        const legacyDay = selectedDateOrDay as DayOfWeek;
        const activeSlot = getActiveWorkWeekDates().find((s) => s.day === legacyDay);
        targetDate =
          activeSlot?.date || normalizeDateToISO(t.days?.[legacyDay]?.date) || getTodayDateISO();
      }
      const dayLabel = getDayNameIndonesian(targetDate);
      const dayOfWeek = toDayOfWeekOrNull(targetDate);

      const newDatedEntry: DatedDailyLogEntry = {
        date: targetDate,
        dayLabel,
        isFilled: true,
        filledAt: timeStr,
        characterValue,
        habitValue,
        reflection,
        notes,
      };

      const nextDailyLogs: Record<string, DatedDailyLogEntry> = {
        ...(t.dailyLogs || {}),
        [targetDate]: newDatedEntry,
      };

      const nextDays = { ...t.days };
      if (dayOfWeek) {
        const activeSlot = getActiveWorkWeekDates().find((s) => s.day === dayOfWeek);
        const currentSlotDate =
          normalizeDateToISO(nextDays[dayOfWeek]?.date) || activeSlot?.date || getTodayDateISO();
        if (targetDate >= currentSlotDate) {
          nextDays[dayOfWeek] = {
            day: dayOfWeek,
            date: targetDate,
            isFilled: true,
            filledAt: timeStr,
            characterValue,
            habitValue,
            reflection,
            notes,
          };
        }
      }

      return {
        ...t,
        days: nextDays,
        dailyLogs: nextDailyLogs,
      };
    }
    return t;
  });

  saveTeachers(updated);
  return updated;
}

export function recordReminderSent(
  teacherId: string,
  currentTeachers?: TeacherStaff[]
): TeacherStaff[] {
  return recordBatchRemindersSent([teacherId], currentTeachers);
}

export function recordBatchRemindersSent(
  teacherIds: string[],
  currentTeachers?: TeacherStaff[]
): TeacherStaff[] {
  const current =
    currentTeachers && currentTeachers.length > 0 ? currentTeachers : getStoredTeachers();
  const idSet = new Set(teacherIds);
  if (idSet.size === 0) return current;
  const timestampStr = formatRealClockTimestamp(new Date());
  const updated = current.map((t) => {
    if (idSet.has(t.id)) {
      return {
        ...t,
        lastReminderSentAt: timestampStr,
      };
    }
    return t;
  });
  saveTeachers(updated);
  return updated;
}

export function recordAppreciationSent(
  teacherId: string,
  currentTeachers?: TeacherStaff[]
): TeacherStaff[] {
  const current =
    currentTeachers && currentTeachers.length > 0 ? currentTeachers : getStoredTeachers();
  const timestampStr = formatRealClockTimestamp(new Date());
  const updated = current.map((t) => {
    if (t.id === teacherId) {
      return {
        ...t,
        lastAppreciationSentAt: timestampStr,
      };
    }
    return t;
  });
  saveTeachers(updated);
  return updated;
}

export function resetToDefaultData(): TeacherStaff[] {
  localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(INITIAL_TEACHERS));
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(INITIAL_SCHEDULE_SETTINGS));
  localStorage.setItem(VALUES_STORAGE_KEY, JSON.stringify(DEFAULT_AVICENNA_VALUES));
  localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(DEFAULT_7_HABITS));
  localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(DEFAULT_SHEETS_CONFIG));
  localStorage.setItem(SCHOOL_IDENTITY_KEY, JSON.stringify(DEFAULT_SCHOOL_IDENTITY));
  localStorage.setItem(REGISTERED_ADMINS_KEY, JSON.stringify(INITIAL_REGISTERED_ADMINS));
  return INITIAL_TEACHERS;
}
