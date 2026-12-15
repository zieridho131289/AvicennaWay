import { DailyLogDayStatus, DatedDailyLogEntry, DayOfWeek, SchoolUnit, TeacherStaff } from '../types';
import { getCompletionStats } from './whatsapp';

const WEEKDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const VALID_WORK_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrentHHMM(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatCurrentHHMMSS(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(
    date.getSeconds()
  ).padStart(2, '0')}`;
}

export function formatRealClockTimestamp(date: Date = new Date()): string {
  return `${formatLocalDateISO(date)} ${formatCurrentHHMMSS(date)}`;
}

export function getTodayDateISO(): string {
  return formatLocalDateISO(new Date());
}

export function getCurrentMonthKey(): string {
  return getTodayDateISO().slice(0, 7);
}

/**
 * Normalizes dates from strings ("YYYY-MM-DD", "YYYY-MM-DD HH:mm", ISO timestamps,
 * "DD/MM/YYYY", "YYYY/MM/DD") or Excel/Sheets numeric serials into local "YYYY-MM-DD".
 */
export function normalizeDateToISO(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 25000 && raw < 90000) {
    const wholeDays = Math.floor(raw);
    const utcMs = Date.UTC(1899, 11, 30 + wholeDays);
    const dt = new Date(utcMs);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = String(raw).trim();
  if (!str) return '';

  // Exact YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // ISO timestamp with time/timezone (e.g. "2026-11-25T17:00:00.000Z" from Apps Script)
  if (/[T ].*(Z|[+-]\d{2}:?\d{2})$/i.test(str) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) {
    const dt = new Date(str);
    if (!Number.isNaN(dt.getTime())) {
      return formatLocalDateISO(dt);
    }
  }

  // Local "YYYY-MM-DD HH:mm(:ss)" or "YYYY/MM/DD"
  const ymdMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[\s,].*)?$/);
  if (ymdMatch) {
    const y = ymdMatch[1];
    const m = ymdMatch[2].padStart(2, '0');
    const d = ymdMatch[3].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // "DD/MM/YYYY" or "DD-MM-YYYY"
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[\s,].*)?$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${y}-${m}-${d}`;
  }

  return '';
}

export function parseLocalDate(dateStr: string): Date {
  const normalized = normalizeDateToISO(dateStr) || dateStr;
  const [y, m, d] = normalized.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function isWorkingDayISO(dateStr: string): boolean {
  const normalized = normalizeDateToISO(dateStr);
  if (!normalized) return false;
  const dow = parseLocalDate(normalized).getDay();
  return dow >= 1 && dow <= 5;
}

export function getDayNameIndonesian(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return WEEKDAYS_ID[dt.getDay()] || 'Senin';
}

export function toDayOfWeekOrNull(dateStr: string): DayOfWeek | null {
  const name = getDayNameIndonesian(dateStr);
  return VALID_WORK_DAYS.includes(name as DayOfWeek) ? (name as DayOfWeek) : null;
}

/**
 * Checks if a logbook entry actually contains filled data (handles boolean/string flags or populated fields).
 */
export function isLogEntryFilled(
  entry: Partial<DailyLogDayStatus | DatedDailyLogEntry> | null | undefined
): boolean {
  if (!entry) return false;
  const rawFilled: unknown = entry.isFilled;
  if (rawFilled === true) return true;
  if (typeof rawFilled === 'string' && rawFilled.trim().toLowerCase() === 'true') {
    return true;
  }
  const hasReflection = Boolean(entry.reflection && entry.reflection.trim().length > 0 && entry.reflection.trim() !== '-');
  const hasCharacterAndTimestamp = Boolean(
    entry.characterValue &&
      entry.characterValue.trim().length > 0 &&
      entry.characterValue.trim() !== '-' &&
      entry.filledAt &&
      entry.filledAt.trim().length > 0
  );
  return hasReflection || hasCharacterAndTimestamp;
}

export interface FormattedLogTimestampParts {
  dayName: string;
  dateISO: string;
  dateDisplay: string;
  inputDateISO: string;
  inputDayName: string;
  inputDateDisplay: string;
  isSameInputDate: boolean;
  timePart: string;
  timeWib: string;
  submittedFullLabel: string;
  fullLabel: string;
}

function extractTimeFromTimestamp(rawTimestamp: string): string {
  if (!rawTimestamp) return '';

  // ISO format with timezone / T separator
  if (/[T ].*(Z|[+-]\d{2}:?\d{2})$/i.test(rawTimestamp) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(rawTimestamp)) {
    const dt = new Date(rawTimestamp);
    if (!Number.isNaN(dt.getTime())) {
      const hh = String(dt.getHours()).padStart(2, '0');
      const mm = String(dt.getMinutes()).padStart(2, '0');
      const ss = String(dt.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    }
  }

  // Strip leading date expressions so DD.MM.YYYY never gets confused for HH.MM
  const withoutLeadingDate = rawTimestamp
    .replace(/^\d{4}[-/]\d{1,2}[-/]\d{1,2}[\s,T]*/, '')
    .replace(/^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}[\s,]*/, '')
    .trim();

  const target = withoutLeadingDate || rawTimestamp;
  const hmsMatch = target.match(/\b(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*WIB)?\b/i);
  if (hmsMatch) {
    const hhNum = Number(hmsMatch[1]);
    const mmNum = Number(hmsMatch[2]);
    const ssNum = hmsMatch[3] !== undefined ? Number(hmsMatch[3]) : null;
    if (hhNum >= 0 && hhNum <= 23 && mmNum >= 0 && mmNum <= 59 && (ssNum === null || (ssNum >= 0 && ssNum <= 59))) {
      const hh = String(hhNum).padStart(2, '0');
      const mm = String(mmNum).padStart(2, '0');
      return ssNum !== null ? `${hh}:${mm}:${String(ssNum).padStart(2, '0')}` : `${hh}:${mm}`;
    }
  }

  return '';
}

function formatShortDateDisplay(dateISO: string): string {
  if (!dateISO) return '-';
  const dt = parseLocalDate(dateISO);
  return `${dt.getDate()} ${SHORT_MONTHS_ID[dt.getMonth()]} ${dt.getFullYear()}`;
}

/**
 * Formats filledAt + fallback date into Hari, Tanggal, real submission Jam WIB, and Waktu lengkap.
 */
export function formatLogTimestampParts(
  filledAt?: string,
  fallbackDate?: string
): FormattedLogTimestampParts {
  const rawTimestamp = (filledAt || '').trim();
  const dateFromFallback = normalizeDateToISO(fallbackDate);
  const dateFromTimestamp = normalizeDateToISO(rawTimestamp);
  const dateISO = dateFromFallback || dateFromTimestamp;
  const inputDateISO = dateFromTimestamp || dateFromFallback;

  const timePart = extractTimeFromTimestamp(rawTimestamp);

  const dayName = dateISO ? getDayNameIndonesian(dateISO) : '-';
  const dateDisplay = formatShortDateDisplay(dateISO);
  const inputDayName = inputDateISO ? getDayNameIndonesian(inputDateISO) : '-';
  const inputDateDisplay = formatShortDateDisplay(inputDateISO);
  const isSameInputDate = Boolean(inputDateISO && dateISO && inputDateISO === dateISO);

  const timeWib = timePart ? `${timePart} WIB` : 'Waktu belum tercatat';
  const submittedFullLabel = inputDateISO
    ? timePart
      ? `${inputDayName}, ${inputDateDisplay} · ${timeWib}`
      : `${inputDayName}, ${inputDateDisplay}`
    : rawTimestamp || '-';

  const fullLabel = dateISO
    ? timePart
      ? `${dayName}, ${dateDisplay} · ${timeWib}`
      : `${dayName}, ${dateDisplay}`
    : rawTimestamp || '-';

  return {
    dayName,
    dateISO,
    dateDisplay,
    inputDateISO,
    inputDayName,
    inputDateDisplay,
    isSameInputDate,
    timePart,
    timeWib,
    submittedFullLabel,
    fullLabel,
  };
}

export interface DailyDispatchStatusParts {
  hasRecord: boolean;
  dateISO: string;
  isToday: boolean;
  timeWib: string;
  displayLabel: string;
}

/**
 * Parses lastReminderSentAt / lastAppreciationSentAt and compares against today's date
 * so Status & WhatsApp updates accurately every day instead of keeping stale "Hari ini" labels.
 */
export function formatDailyDispatchStatusParts(
  rawTimestamp?: string,
  todayISO: string = getTodayDateISO()
): DailyDispatchStatusParts {
  const raw = (rawTimestamp || '').trim();
  if (!raw) {
    return {
      hasRecord: false,
      dateISO: '',
      isToday: false,
      timeWib: '',
      displayLabel: '-',
    };
  }

  const dateISO = normalizeDateToISO(raw);
  const timePart = extractTimeFromTimestamp(raw);
  const timeWib = timePart ? `${timePart} WIB` : '';

  if (dateISO) {
    const isToday = dateISO === todayISO;
    const dayName = getDayNameIndonesian(dateISO);
    const shortDate = formatShortDateDisplay(dateISO);
    const displayLabel = isToday
      ? timeWib
        ? `Hari ini · ${timeWib}`
        : 'Hari ini'
      : timeWib
      ? `${dayName.slice(0, 3)}, ${shortDate} · ${timeWib}`
      : `${dayName.slice(0, 3)}, ${shortDate}`;

    return {
      hasRecord: true,
      dateISO,
      isToday,
      timeWib,
      displayLabel,
    };
  }

  // Legacy string without date (e.g. "Hari ini 14:20") -> don't misreport as today
  return {
    hasRecord: true,
    dateISO: '',
    isToday: false,
    timeWib,
    displayLabel: timeWib ? `Riwayat lalu (${timeWib})` : raw,
  };
}

export interface ActiveWorkDaySlot {
  day: DayOfWeek;
  date: string;
  shortLabel: string;
}

/**
 * Computes Monday–Friday of the active calendar week for refDate (defaults to today).
 */
export function getActiveWorkWeekDates(refDate: Date = new Date()): ActiveWorkDaySlot[] {
  const base = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  const dow = base.getDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday);

  return VALID_WORK_DAYS.map((day, idx) => {
    const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const iso = formatLocalDateISO(dt);
    const shortLabel = `${dt.getDate()} ${SHORT_MONTHS_ID[dt.getMonth()]}`;
    return { day, date: iso, shortLabel };
  });
}

export function getWorkWeekDatesByOffset(
  weekOffset: number = 0,
  refDate: Date = new Date()
): ActiveWorkDaySlot[] {
  const shifted = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() + weekOffset * 7
  );
  return getActiveWorkWeekDates(shifted);
}

/**
 * Formats active work week range in Indonesian, e.g. "23 – 27 November 2026"
 */
export function getActiveWeekRangeLabel(refDate: Date = new Date()): string {
  const slots = getActiveWorkWeekDates(refDate);
  const start = parseLocalDate(slots[0].date);
  const end = parseLocalDate(slots[slots.length - 1].date);

  const sDay = start.getDate();
  const sMonth = MONTHS_ID[start.getMonth()];
  const sYear = start.getFullYear();

  const eDay = end.getDate();
  const eMonth = MONTHS_ID[end.getMonth()];
  const eYear = end.getFullYear();

  if (sYear === eYear && start.getMonth() === end.getMonth()) {
    return `${sDay} – ${eDay} ${eMonth} ${eYear}`;
  }
  if (sYear === eYear) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}`;
  }
  return `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
}

export function getWeekRangeLabelByOffset(
  weekOffset: number = 0,
  refDate: Date = new Date()
): string {
  const shifted = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() + weekOffset * 7
  );
  return getActiveWeekRangeLabel(shifted);
}

export function buildEmptyActiveWeekDays(
  refDate: Date = new Date()
): Record<DayOfWeek, DailyLogDayStatus> {
  const slots = getActiveWorkWeekDates(refDate);
  const map = {} as Record<DayOfWeek, DailyLogDayStatus>;
  slots.forEach((slot) => {
    map[slot.day] = {
      day: slot.day,
      date: slot.date,
      isFilled: false,
    };
  });
  return map;
}

export function formatIndonesianDateFull(dateStr: string): string {
  const normalized = normalizeDateToISO(dateStr);
  if (!normalized) return '-';
  const dt = parseLocalDate(normalized);
  const dayName = WEEKDAYS_ID[dt.getDay()];
  const dayNum = dt.getDate();
  const monthName = MONTHS_ID[dt.getMonth()];
  const year = dt.getFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

export function getIndonesianMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${MONTHS_ID[m - 1]} ${y}`;
}

export function getShortMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${SHORT_MONTHS_ID[m - 1]} '${String(y).slice(-2)}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 11) - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function getWorkingDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return [];
  const daysInMonth = new Date(y, m, 0).getDate();
  const result: string[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m - 1, d);
    const dow = dt.getDay();
    if (dow >= 1 && dow <= 5) {
      result.push(formatLocalDateISO(dt));
    }
  }
  return result;
}

export function getCalendarMonthGrid(monthKey: string): {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
}[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  // Monday-first grid (0 = Mon ... 6 = Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: {
    dateStr: string;
    dayNumber: number;
    inCurrentMonth: boolean;
    isWeekend: boolean;
  }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const dt = new Date(y, m - 1, -i);
    const dow = dt.getDay();
    cells.push({
      dateStr: formatLocalDateISO(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: false,
      isWeekend: dow === 0 || dow === 6,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m - 1, d);
    const dow = dt.getDay();
    cells.push({
      dateStr: formatLocalDateISO(dt),
      dayNumber: d,
      inCurrentMonth: true,
      isWeekend: dow === 0 || dow === 6,
    });
  }

  while (cells.length % 7 !== 0) {
    const last = parseLocalDate(cells[cells.length - 1].dateStr);
    const next = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
    const dow = next.getDay();
    cells.push({
      dateStr: formatLocalDateISO(next),
      dayNumber: next.getDate(),
      inCurrentMonth: false,
      isWeekend: dow === 0 || dow === 6,
    });
  }

  return cells;
}

/**
 * Merges legacy weekly `days` and calendar-keyed `dailyLogs` into a unified date map.
 * Normalizes dates and handles any string/boolean filled representations cleanly.
 */
export function getTeacherAllLogs(teacher: TeacherStaff): Record<string, DatedDailyLogEntry> {
  const merged: Record<string, DatedDailyLogEntry> = {};

  VALID_WORK_DAYS.forEach((day) => {
    const entry = teacher.days?.[day];
    if (entry && isLogEntryFilled(entry)) {
      const cleanDate =
        normalizeDateToISO(entry.date) || normalizeDateToISO(entry.filledAt);
      if (cleanDate) {
        merged[cleanDate] = {
          date: cleanDate,
          dayLabel: entry.day || getDayNameIndonesian(cleanDate),
          isFilled: true,
          filledAt: entry.filledAt,
          characterValue: entry.characterValue,
          habitValue: entry.habitValue,
          reflection: entry.reflection,
          notes: entry.notes,
        };
      }
    }
  });

  if (teacher.dailyLogs) {
    Object.entries(teacher.dailyLogs).forEach(([dateKey, entry]) => {
      if (entry && isLogEntryFilled(entry)) {
        const cleanDate =
          normalizeDateToISO(entry.date) ||
          normalizeDateToISO(dateKey) ||
          normalizeDateToISO(entry.filledAt);
        if (cleanDate) {
          const prev = merged[cleanDate];
          merged[cleanDate] = {
            ...prev,
            ...entry,
            date: cleanDate,
            dayLabel: entry.dayLabel || prev?.dayLabel || getDayNameIndonesian(cleanDate),
            isFilled: true,
            filledAt: entry.filledAt || prev?.filledAt,
            characterValue: entry.characterValue || prev?.characterValue,
            habitValue: entry.habitValue || prev?.habitValue,
            reflection: entry.reflection || prev?.reflection,
            notes: entry.notes || prev?.notes,
          };
        }
      }
    });
  }

  return merged;
}

/**
 * Resolves the teacher's Senin–Jumat daily log entries for any given week's slots.
 */
export function getTeacherWeekDaysBySlots(
  teacher: TeacherStaff,
  slots: ActiveWorkDaySlot[]
): Record<DayOfWeek, DailyLogDayStatus & { shortLabel: string }> {
  const allLogs = getTeacherAllLogs(teacher);
  const result = {} as Record<DayOfWeek, DailyLogDayStatus & { shortLabel: string }>;

  slots.forEach((slot) => {
    const dated = allLogs[slot.date];
    const legacySlot = teacher.days?.[slot.day];
    const legacyNormalizedDate = normalizeDateToISO(legacySlot?.date);
    if (dated && isLogEntryFilled(dated)) {
      result[slot.day] = {
        day: slot.day,
        date: slot.date,
        shortLabel: slot.shortLabel,
        isFilled: true,
        filledAt: dated.filledAt,
        characterValue: dated.characterValue,
        habitValue: dated.habitValue,
        reflection: dated.reflection,
        notes: dated.notes,
      };
    } else if (legacySlot && isLogEntryFilled(legacySlot) && legacyNormalizedDate === slot.date) {
      result[slot.day] = {
        ...legacySlot,
        day: slot.day,
        date: slot.date,
        shortLabel: slot.shortLabel,
        isFilled: true,
      };
    } else {
      result[slot.day] = {
        day: slot.day,
        date: slot.date,
        shortLabel: slot.shortLabel,
        isFilled: false,
      };
    }
  });

  return result;
}

/**
 * Resolves the teacher's Senin–Jumat daily log entries strictly for the real active calendar week.
 */
export function getTeacherActiveWeekDays(
  teacher: TeacherStaff,
  refDate: Date = new Date()
): Record<DayOfWeek, DailyLogDayStatus & { shortLabel: string }> {
  return getTeacherWeekDaysBySlots(teacher, getActiveWorkWeekDates(refDate));
}

export function getTeacherWeekCompletionStats(
  teacher: TeacherStaff,
  slots: ActiveWorkDaySlot[]
): {
  filledCount: number;
  totalDays: number;
  percentage: number;
  is100Percent: boolean;
  missedDays: DayOfWeek[];
} {
  const weekDays = getTeacherWeekDaysBySlots(teacher, slots);
  const filledCount = VALID_WORK_DAYS.filter((day) => weekDays[day]?.isFilled).length;
  const totalDays = VALID_WORK_DAYS.length;
  const percentage = Math.round((filledCount / totalDays) * 100);
  const missedDays = VALID_WORK_DAYS.filter((day) => !weekDays[day]?.isFilled);

  return {
    filledCount,
    totalDays,
    percentage,
    is100Percent: percentage === 100,
    missedDays,
  };
}

export interface SubmissionLockStatus {
  isLocked: boolean;
  lockReasonType: 'open' | 'filled' | 'cutoff' | 'admin_unlocked' | 'cutoff_unlocked';
  title: string;
  description: string;
  unlockRemainingMinutes?: number;
  unlockRemainingLabel?: string;
  unlockUntilTimeLabel?: string;
  unlockBy?: string;
}

export function getCutoffUnlockCountdown(
  cutoffUnlockUntil?: string,
  nowDate: Date = new Date()
): {
  isActive: boolean;
  remainingSeconds: number;
  remainingMinutes: number;
  remainingLabel: string;
  untilTimeLabel: string;
} {
  const raw = (cutoffUnlockUntil || '').trim();
  if (!raw) {
    return {
      isActive: false,
      remainingSeconds: 0,
      remainingMinutes: 0,
      remainingLabel: '0 menit',
      untilTimeLabel: '',
    };
  }
  const untilMs = Date.parse(raw);
  if (Number.isNaN(untilMs)) {
    return {
      isActive: false,
      remainingSeconds: 0,
      remainingMinutes: 0,
      remainingLabel: '0 menit',
      untilTimeLabel: '',
    };
  }
  const diffMs = untilMs - nowDate.getTime();
  if (diffMs <= 0) {
    return {
      isActive: false,
      remainingSeconds: 0,
      remainingMinutes: 0,
      remainingLabel: '0 menit',
      untilTimeLabel: '',
    };
  }
  const remainingSeconds = Math.ceil(diffMs / 1000);
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const remainingLabel = `${mins} mnt ${String(secs).padStart(2, '0')} dtk`;
  const untilDt = new Date(untilMs);
  const untilTimeLabel = `${String(untilDt.getHours()).padStart(2, '0')}:${String(
    untilDt.getMinutes()
  ).padStart(2, '0')} WIB`;

  return {
    isActive: true,
    remainingSeconds,
    remainingMinutes: Math.max(1, Math.ceil(diffMs / 60000)),
    remainingLabel,
    untilTimeLabel,
  };
}

/**
 * Determines whether Daily Log Avicenna Way & 7 Habits should be automatically locked/shut off
 * for the given teacher + date, respecting Admin's saved timed cutoff unlock (e.g. 120 minutes).
 */
export function getSubmissionLockStatus(
  selectedDate: string,
  isDateAlreadyFilled: boolean,
  settings?: {
    autoLockFilledLog?: boolean;
    autoCloseAtCutoff?: boolean;
    cutoffUnlockUntil?: string;
    cutoffUnlockDurationMinutes?: number;
    cutoffUnlockBy?: string;
  },
  adminUnlocked: boolean = false,
  nowDate: Date = new Date()
): SubmissionLockStatus {
  const autoLockFilled = settings?.autoLockFilledLog !== false;
  if (isDateAlreadyFilled && autoLockFilled) {
    if (adminUnlocked) {
      return {
        isLocked: false,
        lockReasonType: 'admin_unlocked',
        title: 'Mode Edit Admin Aktif',
        description: 'Kunci pengisian dibuka sementara oleh Admin Utama untuk pembaruan data.',
      };
    }
    return {
      isLocked: true,
      lockReasonType: 'filled',
      title: 'Pengisian Dimatikan Otomatis (Sudah Terisi)',
      description:
        'Data Daily Log Avicenna Way & 7 Habits untuk tanggal ini sudah tercatat masuk di sistem, sehingga formulir dinonaktifkan otomatis agar tidak ganda atau terbaca ulang.',
    };
  }

  const autoCloseCutoff = settings?.autoCloseAtCutoff !== false;
  const normalized = normalizeDateToISO(selectedDate);
  if (autoCloseCutoff && normalized) {
    const slots = getActiveWorkWeekDates(parseLocalDate(normalized));
    const fridayISO = slots[slots.length - 1]?.date || normalized;
    const [fy, fm, fd] = fridayISO.split('-').map(Number);
    const fridayCutoff = new Date(fy, (fm || 1) - 1, fd || 1, 17, 0, 0, 0);
    if (nowDate.getTime() > fridayCutoff.getTime()) {
      const unlockCountdown = getCutoffUnlockCountdown(settings?.cutoffUnlockUntil, nowDate);
      if (unlockCountdown.isActive) {
        return {
          isLocked: false,
          lockReasonType: 'cutoff_unlocked',
          title: 'Buka Kunci Aktif — User Dapat Langsung Mengisi Kembali',
          description: `Admin telah membuka kunci pengisian yang melewati batas Jumat 17.00 WIB (${formatIndonesianDateFull(
            fridayISO
          )}). Seluruh user dapat langsung mengisi hingga pukul ${
            unlockCountdown.untilTimeLabel
          } (sisa ${unlockCountdown.remainingLabel}).`,
          unlockRemainingMinutes: unlockCountdown.remainingMinutes,
          unlockRemainingLabel: unlockCountdown.remainingLabel,
          unlockUntilTimeLabel: unlockCountdown.untilTimeLabel,
          unlockBy: settings?.cutoffUnlockBy || 'Admin Utama',
        };
      }

      if (adminUnlocked) {
        return {
          isLocked: false,
          lockReasonType: 'admin_unlocked',
          title: 'Mode Buka Kunci & Edit (Admin)',
          description:
            'Kunci pengisian dibuka untuk Admin. Klik "Simpan Buka Kunci (120 Menit)" agar seluruh user dapat langsung mengisi kembali Daily Log yang melewati batas waktu.',
        };
      }

      return {
        isLocked: true,
        lockReasonType: 'cutoff',
        title: 'Pengisian Ditutup Otomatis (Melewati Batas Jumat 17.00 WIB)',
        description: `Batas akhir pengisian pekan tersebut (${formatIndonesianDateFull(
          fridayISO
        )} pukul 17.00 WIB) telah terlewati. Hanya Admin Utama yang dapat membuka kunci agar user dapat mengisi kembali.`,
      };
    }
  }

  return {
    isLocked: false,
    lockReasonType: 'open',
    title: 'Pengisian Terbuka',
    description: 'Silakan pilih nilai karakter Avicenna Way & 7 Habits untuk tanggal terpilih.',
  };
}

export interface MonthlyWeekBucket {
  weekLabel: string;
  rangeLabel: string;
  filledCount: number;
  targetCount: number;
  percentage: number;
}

export interface MonthlyTeacherRecap {
  monthKey: string;
  monthLabel: string;
  workingDates: string[];
  totalWorkingDays: number;
  filledLogs: DatedDailyLogEntry[];
  filledCount: number;
  percentage: number;
  weeklyBuckets: MonthlyWeekBucket[];
  valueBreakdown: { name: string; count: number }[];
  habitBreakdown: { name: string; count: number }[];
  logsByDate: Record<string, DatedDailyLogEntry>;
}

export function getTeacherMonthlyRecap(
  teacher: TeacherStaff,
  monthKey: string
): MonthlyTeacherRecap {
  const allLogs = getTeacherAllLogs(teacher);
  const workingDates = getWorkingDaysInMonth(monthKey);
  const totalWorkingDays = workingDates.length;

  const filledLogs = Object.values(allLogs)
    .filter((entry) => entry.isFilled && entry.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const filledSet = new Set(filledLogs.map((l) => l.date));
  const filledCount = filledLogs.length;
  const percentage =
    totalWorkingDays > 0
      ? Math.min(100, Math.round((filledCount / totalWorkingDays) * 100))
      : 0;

  // Group working days of the month into calendar weeks (Pekan 1 .. Pekan 5/6)
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const bucketsMap = new Map<
    number,
    { startDay: number; endDay: number; targetDates: string[]; filledCount: number }
  >();

  const firstDowOffset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m - 1, d);
    const dateStr = formatLocalDateISO(dt);
    const weekIdx = Math.floor((d - 1 + firstDowOffset) / 7) + 1;
    if (!bucketsMap.has(weekIdx)) {
      bucketsMap.set(weekIdx, {
        startDay: d,
        endDay: d,
        targetDates: [],
        filledCount: 0,
      });
    }
    const bucket = bucketsMap.get(weekIdx)!;
    bucket.endDay = d;
    const dow = dt.getDay();
    if (dow >= 1 && dow <= 5) {
      bucket.targetDates.push(dateStr);
    }
    if (filledSet.has(dateStr)) {
      bucket.filledCount += 1;
    }
  }

  const weeklyBuckets: MonthlyWeekBucket[] = Array.from(bucketsMap.entries())
    .filter(([, b]) => b.targetDates.length > 0 || b.filledCount > 0)
    .map(([weekIdx, b]) => {
      const target = b.targetDates.length || 1;
      return {
        weekLabel: `Pekan ${weekIdx}`,
        rangeLabel: `${b.startDay}–${b.endDay} ${SHORT_MONTHS_ID[(m || 1) - 1]}`,
        filledCount: b.filledCount,
        targetCount: b.targetDates.length,
        percentage: Math.min(100, Math.round((b.filledCount / target) * 100)),
      };
    });

  // Value & Habit breakdowns
  const valCounts = new Map<string, number>();
  const habitCounts = new Map<string, number>();
  filledLogs.forEach((l) => {
    if (l.characterValue) {
      valCounts.set(l.characterValue, (valCounts.get(l.characterValue) || 0) + 1);
    }
    if (l.habitValue) {
      habitCounts.set(l.habitValue, (habitCounts.get(l.habitValue) || 0) + 1);
    }
  });

  const valueBreakdown = Array.from(valCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const habitBreakdown = Array.from(habitCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const logsByDate: Record<string, DatedDailyLogEntry> = {};
  filledLogs.forEach((l) => {
    logsByDate[l.date] = l;
  });

  return {
    monthKey,
    monthLabel: getIndonesianMonthLabel(monthKey),
    workingDates,
    totalWorkingDays,
    filledLogs,
    filledCount,
    percentage,
    weeklyBuckets,
    valueBreakdown,
    habitBreakdown,
    logsByDate,
  };
}

export function getTeacherMultiMonthTrend(
  teacher: TeacherStaff,
  endMonthKey: string,
  monthsCount: number = 6
): {
  monthKey: string;
  shortLabel: string;
  monthLabel: string;
  filledCount: number;
  totalWorkingDays: number;
  percentage: number;
}[] {
  const result = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const mk = shiftMonthKey(endMonthKey, -i);
    const recap = getTeacherMonthlyRecap(teacher, mk);
    result.push({
      monthKey: mk,
      shortLabel: getShortMonthLabel(mk),
      monthLabel: recap.monthLabel,
      filledCount: recap.filledCount,
      totalWorkingDays: recap.totalWorkingDays,
      percentage: recap.percentage,
    });
  }
  return result;
}

export function getSchoolOverallProgressAnalytics(
  teachers: TeacherStaff[],
  monthKey: string,
  weekOffset: number = 0
) {
  const units: SchoolUnit[] = ['SD Avicenna', 'SMP Avicenna', 'SMA Avicenna', 'Staf & Operasional'];
  const weekSlots = getWorkWeekDatesByOffset(weekOffset);

  const unitStats = units.map((unit) => {
    const group = teachers.filter((t) => t.unit === unit);
    const totalTeachers = group.length;
    const completed100Count = group.filter(
      (t) => getTeacherWeekCompletionStats(t, weekSlots).is100Percent
    ).length;
    const weeklyPossible = totalTeachers * 5;
    const weeklyFilled = group.reduce(
      (sum, t) => sum + getTeacherWeekCompletionStats(t, weekSlots).filledCount,
      0
    );
    const weeklyRate = weeklyPossible > 0 ? Math.round((weeklyFilled / weeklyPossible) * 100) : 0;

    const monthlyRates = group.map((t) => getTeacherMonthlyRecap(t, monthKey).percentage);
    const monthlyRate =
      monthlyRates.length > 0
        ? Math.round(monthlyRates.reduce((a, b) => a + b, 0) / monthlyRates.length)
        : 0;
    const monthlyFilledCount = group.reduce(
      (sum, t) => sum + getTeacherMonthlyRecap(t, monthKey).filledCount,
      0
    );

    return {
      unit,
      shortUnit: unit.replace(' Avicenna', '').replace(' & Operasional', ''),
      totalTeachers,
      completed100Count,
      weeklyRate,
      monthlyRate,
      monthlyFilledCount,
    };
  });

  const dailyDistribution = weekSlots.map((slot) => {
    const filledCount = teachers.filter(
      (t) => getTeacherWeekDaysBySlots(t, weekSlots)[slot.day]?.isFilled
    ).length;
    const total = teachers.length;
    const percentage = total > 0 ? Math.round((filledCount / total) * 100) : 0;
    return { day: slot.day, date: slot.date, shortLabel: slot.shortLabel, filledCount, total, percentage };
  });

  let perfect100 = 0;
  let inProgress = 0;
  let zeroFilled = 0;

  teachers.forEach((t) => {
    const s = getTeacherWeekCompletionStats(t, weekSlots);
    if (s.is100Percent) perfect100 += 1;
    else if (s.filledCount > 0) inProgress += 1;
    else zeroFilled += 1;
  });

  const monthlySchoolTrend = [];
  for (let i = 5; i >= 0; i--) {
    const mk = shiftMonthKey(monthKey, -i);
    const workingDays = getWorkingDaysInMonth(mk).length || 1;
    const totalPossible = teachers.length * workingDays;
    const totalFilled = teachers.reduce(
      (sum, t) => sum + getTeacherMonthlyRecap(t, mk).filledCount,
      0
    );
    const percentage =
      totalPossible > 0 ? Math.min(100, Math.round((totalFilled / totalPossible) * 100)) : 0;
    monthlySchoolTrend.push({
      monthKey: mk,
      shortLabel: getShortMonthLabel(mk),
      monthLabel: getIndonesianMonthLabel(mk),
      filledCount: totalFilled,
      totalPossible,
      percentage,
    });
  }

  return {
    unitStats,
    dailyDistribution,
    complianceBuckets: {
      perfect100,
      inProgress,
      zeroFilled,
      total: teachers.length,
    },
    monthlySchoolTrend,
  };
}
