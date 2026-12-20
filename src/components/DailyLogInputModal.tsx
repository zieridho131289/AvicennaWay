import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  KeyRound,
  AlertTriangle,
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  AvicennaValueItem,
  DayOfWeek,
  HabitItem,
  ReminderScheduleSettings,
  TeacherStaff,
} from '../types';
import {
  formatCurrentHHMMSS,
  formatIndonesianDateFull,
  formatLocalDateISO,
  formatLogTimestampParts,
  getActiveWeekRangeLabel,
  getActiveWorkWeekDates,
  getCalendarMonthGrid,
  getIndonesianMonthLabel,
  getSubmissionLockStatus,
  getTeacherActiveWeekDays,
  getTeacherAllLogs,
  getTeacherMonthlyRecap,
  getTodayDateISO,
  parseLocalDate,
  shiftMonthKey,
} from '../utils/calendarStats';
import { getCompletionStats } from '../utils/whatsapp';

interface DailyLogInputModalProps {
  teachers: TeacherStaff[];
  avicennaValues: AvicennaValueItem[];
  habits: HabitItem[];
  onClose: () => void;
  onSubmitLog: (
    teacherId: string,
    selectedDate: string,
    characterValue: string,
    habitValue: string,
    reflection: string,
    notes?: string
  ) => void;
  onSaveCutoffUnlock?: (durationMinutes: number | null) => Promise<void> | void;
  initialTeacherId?: string;
  initialDate?: string;
  isAdmin?: boolean;
  settings?: ReminderScheduleSettings;
}

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const ACTIVE_WEEK_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export const DailyLogInputModal: React.FC<DailyLogInputModalProps> = ({
  teachers,
  avicennaValues,
  habits,
  onClose,
  onSubmitLog,
  onSaveCutoffUnlock,
  initialTeacherId,
  initialDate,
  isAdmin = false,
  settings,
}) => {
  const defaultTeacherId = initialTeacherId || teachers[0]?.id || '';

  const activeWeekSlots = useMemo(() => getActiveWorkWeekDates(), []);
  const activeWeekLabel = useMemo(() => getActiveWeekRangeLabel(), []);

  const resolveInitialDate = (): string => {
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) {
      return initialDate;
    }
    if (initialDate && ACTIVE_WEEK_DAYS.includes(initialDate as DayOfWeek)) {
      const slot = activeWeekSlots.find((s) => s.day === initialDate);
      if (slot?.date) return slot.date;
    }
    return getTodayDateISO();
  };

  const resolvedStartDate = resolveInitialDate();

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(defaultTeacherId);
  const [selectedDate, setSelectedDate] = useState<string>(resolvedStartDate);
  const [calendarMonthKey, setCalendarMonthKey] = useState<string>(
    resolvedStartDate.slice(0, 7)
  );
  const [selectedCoreValue, setSelectedCoreValue] = useState<string>(
    avicennaValues[0]?.name || 'Leadership (Kepemimpinan)'
  );
  const [selectedHabit, setSelectedHabit] = useState<string>(
    habits[0]?.name || 'Habit 1: Be Proactive (Jadilah Proaktif)'
  );
  const [reflection, setReflection] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [cutoffEditOpen, setCutoffEditOpen] = useState<boolean>(false);
  const [unlockDurationMinutes, setUnlockDurationMinutes] = useState<number>(
    settings?.cutoffUnlockDurationMinutes && settings.cutoffUnlockDurationMinutes > 0
      ? settings.cutoffUnlockDurationMinutes
      : 120
  );
  const [isSavingUnlock, setIsSavingUnlock] = useState<boolean>(false);
  const [showAllValues, setShowAllValues] = useState<boolean>(false);
  const [showAllHabits, setShowAllHabits] = useState<boolean>(false);
  const [unlockFeedback, setUnlockFeedback] = useState<string | null>(null);
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedTeacher = teachers.find((t) => t.id === selectedTeacherId);
  const currentStats = selectedTeacher ? getCompletionStats(selectedTeacher) : null;

  const allTeacherLogs = useMemo(
    () => (selectedTeacher ? getTeacherAllLogs(selectedTeacher) : {}),
    [selectedTeacher]
  );

  const activeWeekDaysMap = useMemo(
    () => (selectedTeacher ? getTeacherActiveWeekDays(selectedTeacher) : null),
    [selectedTeacher]
  );

  const monthlyRecap = useMemo(
    () =>
      selectedTeacher
        ? getTeacherMonthlyRecap(selectedTeacher, calendarMonthKey)
        : null,
    [selectedTeacher, calendarMonthKey]
  );

  const calendarGrid = useMemo(
    () => getCalendarMonthGrid(calendarMonthKey),
    [calendarMonthKey]
  );

  const existingDateEntry = allTeacherLogs[selectedDate];
  const isDateAlreadyFilled = Boolean(existingDateEntry?.isFilled);
  const todayISO = getTodayDateISO();

  const isSelectedDatePastCutoff = useMemo(() => {
    if (!selectedDate || settings?.autoCloseAtCutoff === false) return false;
    const slots = getActiveWorkWeekDates(parseLocalDate(selectedDate));
    const fridayISO = slots[slots.length - 1]?.date || selectedDate;
    const [fy, fm, fd] = fridayISO.split('-').map(Number);
    const fridayCutoff = new Date(fy, (fm || 1) - 1, fd || 1, 17, 0, 0, 0);
    return liveNow.getTime() > fridayCutoff.getTime();
  }, [selectedDate, settings?.autoCloseAtCutoff, liveNow]);

  const lockStatus = useMemo(
    () =>
      getSubmissionLockStatus(
        selectedDate,
        isDateAlreadyFilled,
        settings,
        isAdmin && adminUnlocked,
        liveNow
      ),
    [selectedDate, isDateAlreadyFilled, settings, isAdmin, adminUnlocked, liveNow]
  );

  const existingTimestamp = useMemo(
    () => formatLogTimestampParts(existingDateEntry?.filledAt, selectedDate),
    [existingDateEntry?.filledAt, selectedDate]
  );

  // Reset local admin unlock when switching teacher or date (saved 120-minute cutoff unlock remains active)
  useEffect(() => {
    setAdminUnlocked(false);
    setCutoffEditOpen(false);
    setUnlockFeedback(null);
  }, [selectedTeacherId, selectedDate]);

  const handleAdminTempUnlock = () => {
    if (!isAdmin) return;
    setAdminUnlocked(true);
    setUnlockFeedback(
      'Form terbuka sementara untuk Admin. Klik "Simpan Buka Kunci (120 Menit)" agar user dapat langsung mengisi kembali.'
    );
  };

  const handleAdminOpenCutoffEdit = () => {
    if (!isAdmin) return;
    setAdminUnlocked(true);
    setCutoffEditOpen((prev) => !prev);
  };

  const handleSaveTimedCutoffUnlock = async () => {
    if (!isAdmin || !onSaveCutoffUnlock) return;
    const safeMinutes = Math.max(5, Math.min(10080, Math.round(Number(unlockDurationMinutes) || 120)));
    setUnlockDurationMinutes(safeMinutes);
    setIsSavingUnlock(true);
    try {
      await onSaveCutoffUnlock(safeMinutes);
      setAdminUnlocked(false);
      setCutoffEditOpen(false);
      setUnlockFeedback(
        `Buka kunci selama ${safeMinutes} menit berhasil disimpan! Seluruh user sekarang dapat langsung mengisi Daily Log.`
      );
    } finally {
      setIsSavingUnlock(false);
    }
  };

  const handleReLockCutoff = async () => {
    if (!isAdmin || !onSaveCutoffUnlock) return;
    setIsSavingUnlock(true);
    try {
      await onSaveCutoffUnlock(null);
      setAdminUnlocked(false);
      setCutoffEditOpen(false);
      setUnlockFeedback('Pengisian melewati batas waktu telah dikunci kembali oleh Admin.');
    } finally {
      setIsSavingUnlock(false);
    }
  };

  // Sync existing entry values when teacher or selected date changes
  useEffect(() => {
    const existing = allTeacherLogs[selectedDate];
    if (existing && existing.isFilled) {
      if (existing.characterValue) {
        setSelectedCoreValue(existing.characterValue);
      }
      if (existing.habitValue) {
        setSelectedHabit(existing.habitValue);
      }
      setReflection(existing.reflection || '');
      setNotes(existing.notes || '');
    } else {
      setSelectedCoreValue(avicennaValues[0]?.name || 'Leadership (Kepemimpinan)');
      setSelectedHabit(habits[0]?.name || 'Habit 1: Be Proactive (Jadilah Proaktif)');
      setReflection('');
      setNotes('');
    }
  }, [selectedTeacherId, selectedDate, allTeacherLogs, avicennaValues, habits]);

  const handlePickDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const nextMonth = dateStr.slice(0, 7);
    if (nextMonth && nextMonth !== calendarMonthKey) {
      setCalendarMonthKey(nextMonth);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockStatus.isLocked) return;
    if (!selectedTeacherId || !selectedDate || !reflection.trim()) return;

    onSubmitLog(
      selectedTeacherId,
      selectedDate,
      selectedCoreValue,
      selectedHabit,
      reflection.trim(),
      notes.trim() || undefined
    );

    setIsSuccess(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-800 dark:text-emerald-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Form Input Daily Log Avicenna Way &amp; 7 Habits
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih tanggal pada kalender atau hari kerja · Pengisian terkunci otomatis setelah data tercatat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Select Teacher */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pilih Guru / Staf:
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.unit}) - NIP: {t.nip || '-'}
                </option>
              ))}
            </select>
          </div>

          {/* Current Progress Alert */}
          {selectedTeacher && currentStats && monthlyRecap && (
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-slate-600 dark:text-slate-300">
                  Pekan aktif ({activeWeekLabel}):{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                    {currentStats.percentage}% ({currentStats.filledCount}/5)
                  </strong>
                </span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="text-slate-600 dark:text-slate-300">
                  Bulan {monthlyRecap.monthLabel}:{' '}
                  <strong className="text-teal-700 dark:text-teal-400 font-mono tabular-nums">
                    {monthlyRecap.percentage}% ({monthlyRecap.filledCount}/{monthlyRecap.totalWorkingDays} hari kerja)
                  </strong>
                </span>
              </div>
              {currentStats.is100Percent && (
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Pekan Ini 100%
                </span>
              )}
            </div>
          )}

          {/* Calendar Picker Section */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Kalender Pilih Tanggal / Hari Pengisian</span>
                </label>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-400 font-semibold mt-0.5">
                  Terpilih: {formatIndonesianDateFull(selectedDate)}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePickDate(todayISO)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors"
                >
                  Hari Ini
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) handlePickDate(e.target.value);
                  }}
                  className="text-xs px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Interactive Monthly Calendar Grid */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
              <div className="flex items-center justify-between mb-2.5">
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, -1))}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {getIndonesianMonthLabel(calendarMonthKey)}
                </div>
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, 1))}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAY_HEADERS.map((wh, idx) => (
                  <div
                    key={wh}
                    className={`text-center text-[10px] font-bold py-1 ${
                      idx >= 5
                        ? 'text-slate-400 dark:text-slate-500'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {wh}
                  </div>
                ))}
              </div>

              {/* Calendar Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarGrid.map((cell) => {
                  const isSelected = cell.dateStr === selectedDate;
                  const isFilled = Boolean(allTeacherLogs[cell.dateStr]?.isFilled);
                  const isToday = cell.dateStr === todayISO;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => handlePickDate(cell.dateStr)}
                      title={`${formatIndonesianDateFull(cell.dateStr)}${
                        isFilled ? ' (Sudah Terisi)' : ' (Belum Diisi)'
                      }`}
                      className={`relative h-9 rounded-lg text-xs font-medium transition-all flex flex-col items-center justify-center border ${
                        isSelected
                          ? 'bg-emerald-700 text-white border-emerald-700 font-bold shadow-xs ring-2 ring-emerald-200 dark:ring-emerald-800'
                          : isFilled
                          ? cell.inCurrentMonth
                            ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/70'
                            : 'bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-700/70 dark:text-emerald-400/70 border-emerald-200/60 dark:border-emerald-800/50'
                          : !cell.inCurrentMonth
                          ? 'bg-slate-50/50 dark:bg-slate-900/40 text-slate-300 dark:text-slate-700 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                          : cell.isWeekend
                          ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      } ${isToday && !isSelected ? 'ring-1 ring-amber-400' : ''}`}
                    >
                      <span className="leading-none tabular-nums">{cell.dayNumber}</span>
                      {isFilled && (
                        <span
                          className={`mt-0.5 text-[9px] leading-none font-bold ${
                            isSelected ? 'text-emerald-100' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700 inline-block" />
                    Tanggal Dipilih
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 dark:bg-emerald-950 border border-emerald-400 inline-block" />
                    Sudah Terisi (✓)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs border border-amber-400 inline-block" />
                    Hari Ini
                  </span>
                </div>
                <span className="text-slate-400 dark:text-slate-500">Klik tanggal mana saja untuk cek / isi</span>
              </div>
            </div>

            {/* Quick Week Shortcuts (Senin - Jumat) */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Pintasan Cepat Pekan Aktif ({activeWeekLabel}):
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {activeWeekSlots.map((slotMeta) => {
                  const slot = activeWeekDaysMap?.[slotMeta.day];
                  const slotDate = slotMeta.date;
                  const isActiveSlot = selectedDate === slotDate;
                  const filled = Boolean(slot?.isFilled);

                  return (
                    <button
                      key={slotMeta.day}
                      type="button"
                      onClick={() => handlePickDate(slotDate)}
                      className={`py-1.5 px-1 text-[11px] rounded-lg border text-center transition-all flex flex-col items-center justify-center gap-0.5 ${
                        isActiveSlot
                          ? 'bg-emerald-700 text-white border-emerald-700 font-bold shadow-2xs'
                          : filled
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{slotMeta.day}</span>
                      <span className="text-[9px] opacity-75 font-mono">
                        {slotMeta.shortLabel}
                      </span>
                      <span className="text-[9px] opacity-85">
                        {filled ? '✓ Terisi' : 'Kosong'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Lock / Filled / Cutoff / Timed Unlock Status Banner */}
            {(lockStatus.isLocked ||
              isDateAlreadyFilled ||
              lockStatus.lockReasonType === 'admin_unlocked' ||
              lockStatus.lockReasonType === 'cutoff_unlocked') && (
              <div
                className={`rounded-xl border p-3.5 text-xs space-y-2.5 ${
                  lockStatus.isLocked
                    ? lockStatus.lockReasonType === 'filled'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                    : lockStatus.lockReasonType === 'cutoff_unlocked'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100'
                    : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2">
                    {lockStatus.isLocked ? (
                      <Lock
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          lockStatus.lockReasonType === 'filled'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      />
                    ) : lockStatus.lockReasonType === 'cutoff_unlocked' ? (
                      <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : lockStatus.lockReasonType === 'admin_unlocked' ? (
                      <Unlock className="w-4 h-4 mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" />
                    )}
                    <div className="space-y-1">
                      <div className="font-bold flex items-center gap-2 flex-wrap">
                        <span>{lockStatus.title}</span>
                        {lockStatus.lockReasonType === 'cutoff_unlocked' &&
                          lockStatus.unlockRemainingLabel && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/70 border border-emerald-300 dark:border-emerald-700 text-[10px] font-mono font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                              <Clock className="w-3 h-3" />
                              <span>Sisa {lockStatus.unlockRemainingLabel}</span>
                            </span>
                          )}
                      </div>
                      <p className="text-[11px] opacity-90">{lockStatus.description}</p>
                      {!isAdmin && lockStatus.lockReasonType === 'cutoff' && (
                        <p className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                          Fitur Buka Kunci &amp; Edit hanya dapat diakses oleh Admin Utama yang sudah login.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Admin-only controls for already-filled date */}
                  {isAdmin && isDateAlreadyFilled && (
                    <button
                      type="button"
                      onClick={() => setAdminUnlocked((u) => !u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border shrink-0 transition-colors ${
                        lockStatus.isLocked
                          ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                          : 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                      }`}
                    >
                      {lockStatus.isLocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Buka Kunci / Edit (Admin)</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Kunci Kembali</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Admin-only Action Suite for Cutoff Lock (Buka Kunci, Edit, Simpan Buka Kunci 120 Menit) */}
                {isAdmin && isSelectedDatePastCutoff && !isDateAlreadyFilled && (
                  <div className="pt-2.5 border-t border-current/15 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-80 flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        <span>Kontrol Admin Utama (Akses Pengisian Terlewati):</span>
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {lockStatus.lockReasonType === 'cutoff' && (
                          <button
                            type="button"
                            onClick={handleAdminTempUnlock}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/50 transition-colors"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Buka Kunci</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleAdminOpenCutoffEdit}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                            cutoffEditOpen
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/50'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSavingUnlock}
                          onClick={handleSaveTimedCutoffUnlock}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white shadow-xs transition-colors"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>
                            {isSavingUnlock
                              ? 'Menyimpan...'
                              : `Simpan Buka Kunci (${unlockDurationMinutes} Menit)`}
                          </span>
                        </button>

                        {(lockStatus.lockReasonType === 'cutoff_unlocked' ||
                          lockStatus.lockReasonType === 'admin_unlocked') && (
                          <button
                            type="button"
                            disabled={isSavingUnlock}
                            onClick={handleReLockCutoff}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Kunci Kembali</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Edit Duration Panel */}
                    {cutoffEditOpen && (
                      <div className="p-2.5 rounded-lg bg-white/90 dark:bg-slate-900 border border-amber-300/80 dark:border-slate-700 space-y-2 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Atur Durasi Buka Kunci untuk User (Default 120 Menit):
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[60, 120, 180, 240].map((mins) => (
                              <button
                                key={mins}
                                type="button"
                                onClick={() => setUnlockDurationMinutes(mins)}
                                className={`px-2 py-1 rounded border font-mono text-[10px] font-bold transition-colors ${
                                  unlockDurationMinutes === mins
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                              >
                                {mins}m
                              </button>
                            ))}
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={5}
                                max={10080}
                                value={unlockDurationMinutes}
                                onChange={(e) =>
                                  setUnlockDurationMinutes(Math.max(5, Number(e.target.value) || 120))
                                }
                                className="w-16 px-2 py-1 text-[11px] font-mono border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                              />
                              <span className="text-slate-500 dark:text-slate-400">menit</span>
                            </div>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Anda juga dapat langsung mengedit pilihan nilai karakter &amp; refleksi di bawah, atau klik{' '}
                          <strong>Simpan Buka Kunci ({unlockDurationMinutes} Menit)</strong> agar seluruh user dapat langsung mengisi sendiri.
                        </p>
                      </div>
                    )}

                    {unlockFeedback && (
                      <div className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300">
                        {unlockFeedback}
                      </div>
                    )}
                  </div>
                )}

                {isDateAlreadyFilled && (
                  <div className="pt-2 border-t border-current/15 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold">
                      <Clock className="w-3 h-3" />
                      <span>Waktu Input Tercatat: {existingTimestamp.submittedFullLabel}</span>
                    </span>
                    {existingDateEntry?.characterValue && (
                      <span>
                        Avicenna Way: <strong>{existingDateEntry.characterValue}</strong>
                      </span>
                    )}
                    {existingDateEntry?.habitValue && (
                      <span>
                        7 Habits: <strong>{existingDateEntry.habitValue}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Core Value Selection (Nilai Utama Avicenna Way) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nilai Utama Avicenna Way:
              </label>
              <button
                type="button"
                onClick={() => setShowAllValues((prev) => !prev)}
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {showAllValues ? 'Tutup Daftar Lengkap' : `Baca Semua (${avicennaValues.length})`}
              </button>
            </div>
            <select
              value={selectedCoreValue}
              onChange={(e) => setSelectedCoreValue(e.target.value)}
              disabled={lockStatus.isLocked || isSuccess}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {avicennaValues.map((val) => (
                <option key={val.id} value={val.name}>
                  {val.name}
                </option>
              ))}
            </select>

            {/* Full readable text for the currently selected Avicenna Way value */}
            {(() => {
              const activeVal = avicennaValues.find((v) => v.name === selectedCoreValue);
              if (!activeVal) return null;
              return (
                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1">
                  <div className="text-xs font-bold text-emerald-950 dark:text-emerald-200 whitespace-pre-line break-words leading-snug">
                    {activeVal.name}
                  </div>
                  {activeVal.description && (
                    <p className="text-xs text-emerald-900/90 dark:text-emerald-100/90 whitespace-pre-line break-words leading-relaxed">
                      {activeVal.description}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Expandable full list of all Avicenna Way values */}
            {showAllValues && (
              <div className="max-h-56 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                {avicennaValues.map((val, idx) => {
                  const isPicked = val.name === selectedCoreValue;
                  return (
                    <button
                      key={val.id}
                      type="button"
                      disabled={lockStatus.isLocked || isSuccess}
                      onClick={() => {
                        setSelectedCoreValue(val.name);
                        setShowAllValues(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all disabled:cursor-not-allowed ${
                        isPicked
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-1 ring-emerald-500/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white whitespace-pre-line break-words">
                        {idx + 1}. {val.name}
                      </div>
                      {val.description && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-line break-words leading-relaxed">
                          {val.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 7 Habits Selection (Nilai 7 Habits) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nilai 7 Habits (Covey Framework):
              </label>
              <button
                type="button"
                onClick={() => setShowAllHabits((prev) => !prev)}
                className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline"
              >
                {showAllHabits ? 'Tutup Daftar Lengkap' : `Baca Semua (${habits.length})`}
              </button>
            </div>
            <select
              value={selectedHabit}
              onChange={(e) => setSelectedHabit(e.target.value)}
              disabled={lockStatus.isLocked || isSuccess}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {habits.map((habit) => (
                <option key={habit.id} value={habit.name}>
                  {habit.name}
                </option>
              ))}
            </select>

            {/* Full readable text for the currently selected Habit */}
            {(() => {
              const activeHabit = habits.find((h) => h.name === selectedHabit);
              if (!activeHabit) return null;
              return (
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-1">
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200 whitespace-pre-line break-words leading-snug">
                    {activeHabit.name}
                  </div>
                  {activeHabit.description && (
                    <p className="text-xs text-amber-900/90 dark:text-amber-100/90 whitespace-pre-line break-words leading-relaxed">
                      {activeHabit.description}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Expandable full list of all 7 Habits */}
            {showAllHabits && (
              <div className="max-h-56 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                {habits.map((habit, idx) => {
                  const isPicked = habit.name === selectedHabit;
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      disabled={lockStatus.isLocked || isSuccess}
                      onClick={() => {
                        setSelectedHabit(habit.name);
                        setShowAllHabits(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all disabled:cursor-not-allowed ${
                        isPicked
                          ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 ring-1 ring-amber-500/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white whitespace-pre-line break-words">
                        {habit.habitNumber || idx + 1}. {habit.name}
                      </div>
                      {habit.description && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-line break-words leading-relaxed">
                          {habit.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reflection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Refleksi &amp; Aksi Nyata ({formatIndonesianDateFull(selectedDate)}):{' '}
              <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              disabled={lockStatus.isLocked || isSuccess}
              placeholder="Contoh: Mengintegrasikan nilai kepemimpinan dan Habit 1 (Be Proactive) dalam memandu diskusi sains, memotivasi siswa untuk berani memimpin percobaan..."
              className="w-full text-xs p-3 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Tambahan / Link Dokumentasi (Opsional):
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={lockStatus.isLocked || isSuccess}
              placeholder="Contoh: Dokumentasi kegiatan tersimpan di Google Drive"
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Live real-time submission clock indicator */}
          {!lockStatus.isLocked && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-[11px] text-emerald-900 dark:text-emerald-200">
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Waktu Penginputan Real-Time (otomatis tercatat saat simpan):</span>
              </span>
              <span className="font-mono font-bold tabular-nums shrink-0">
                {formatIndonesianDateFull(formatLocalDateISO(liveNow))} · {formatCurrentHHMMSS(liveNow)} WIB
              </span>
            </div>
          )}

          {/* Submit button */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={lockStatus.isLocked || isSuccess || !reflection.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-[0.99]"
            >
              {isSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Berhasil Tersimpan &amp; Tersinkronisasi!</span>
                </>
              ) : lockStatus.isLocked ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    {lockStatus.lockReasonType === 'filled'
                      ? 'Pengisian Dimatikan Otomatis (Sudah Terisi)'
                      : 'Pengisian Ditutup Otomatis (Melewati Batas Waktu)'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {isDateAlreadyFilled
                      ? `Perbarui Log (${selectedDate})`
                      : `Simpan Daily Log (${selectedDate})`}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
