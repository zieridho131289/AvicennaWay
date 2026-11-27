import { DatedDailyLogEntry, DayOfWeek, SchoolUnit, TeacherStaff } from '../types';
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

export function getTodayDateISO(): string {
  return formatLocalDateISO(new Date());
}

export function getCurrentMonthKey(): string {
  return getTodayDateISO().slice(0, 7);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function getDayNameIndonesian(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return WEEKDAYS_ID[dt.getDay()] || 'Senin';
}

export function toDayOfWeekOrNull(dateStr: string): DayOfWeek | null {
  const name = getDayNameIndonesian(dateStr);
  return VALID_WORK_DAYS.includes(name as DayOfWeek) ? (name as DayOfWeek) : null;
}

export function formatIndonesianDateFull(dateStr: string): string {
  if (!dateStr) return '-';
  const dt = parseLocalDate(dateStr);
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
 */
export function getTeacherAllLogs(teacher: TeacherStaff): Record<string, DatedDailyLogEntry> {
  const merged: Record<string, DatedDailyLogEntry> = {};

  VALID_WORK_DAYS.forEach((day) => {
    const entry = teacher.days?.[day];
    if (entry && entry.isFilled && entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
      merged[entry.date] = {
        date: entry.date,
        dayLabel: entry.day || getDayNameIndonesian(entry.date),
        isFilled: true,
        filledAt: entry.filledAt,
        characterValue: entry.characterValue,
        habitValue: entry.habitValue,
        reflection: entry.reflection,
        notes: entry.notes,
      };
    }
  });

  if (teacher.dailyLogs) {
    Object.entries(teacher.dailyLogs).forEach(([dateKey, entry]) => {
      if (entry && entry.isFilled) {
        const cleanDate = entry.date || dateKey;
        merged[cleanDate] = {
          ...entry,
          date: cleanDate,
          dayLabel: entry.dayLabel || getDayNameIndonesian(cleanDate),
        };
      }
    });
  }

  return merged;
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
  monthKey: string
) {
  const units: SchoolUnit[] = ['SD Avicenna', 'SMP Avicenna', 'SMA Avicenna', 'Staf & Operasional'];

  const unitStats = units.map((unit) => {
    const group = teachers.filter((t) => t.unit === unit);
    const totalTeachers = group.length;
    const completed100Count = group.filter((t) => getCompletionStats(t).is100Percent).length;
    const weeklyPossible = totalTeachers * 5;
    const weeklyFilled = group.reduce((sum, t) => sum + getCompletionStats(t).filledCount, 0);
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

  const dailyDistribution = VALID_WORK_DAYS.map((day) => {
    const filledCount = teachers.filter((t) => t.days?.[day]?.isFilled).length;
    const total = teachers.length;
    const percentage = total > 0 ? Math.round((filledCount / total) * 100) : 0;
    return { day, filledCount, total, percentage };
  });

  let perfect100 = 0;
  let inProgress = 0;
  let zeroFilled = 0;

  teachers.forEach((t) => {
    const s = getCompletionStats(t);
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
