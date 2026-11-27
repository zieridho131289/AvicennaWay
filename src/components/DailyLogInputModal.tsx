import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import { AvicennaValueItem, DayOfWeek, HabitItem, TeacherStaff } from '../types';
import {
  formatIndonesianDateFull,
  getActiveWeekRangeLabel,
  getActiveWorkWeekDates,
  getCalendarMonthGrid,
  getIndonesianMonthLabel,
  getTeacherActiveWeekDays,
  getTeacherAllLogs,
  getTeacherMonthlyRecap,
  getTodayDateISO,
  shiftMonthKey,
  toDayOfWeekOrNull,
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
  initialTeacherId?: string;
  initialDate?: string;
}

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const ACTIVE_WEEK_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export const DailyLogInputModal: React.FC<DailyLogInputModalProps> = ({
  teachers,
  avicennaValues,
  habits,
  onClose,
  onSubmitLog,
  initialTeacherId,
  initialDate,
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
  const activeDayOfWeek = toDayOfWeekOrNull(selectedDate);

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                Form Input Daily Log Avicenna Way &amp; 7 Habits
              </h2>
              <p className="text-xs text-slate-500">
                Pilih tanggal pada kalender atau hari kerja untuk mencatat refleksi karakter harian
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Select Teacher */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pilih Guru / Staf:
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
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
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-slate-600">
                  Pekan aktif ({activeWeekLabel}):{' '}
                  <strong className="text-emerald-700 font-mono">
                    {currentStats.percentage}% ({currentStats.filledCount}/5)
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600">
                  Bulan {monthlyRecap.monthLabel}:{' '}
                  <strong className="text-teal-700 font-mono">
                    {monthlyRecap.percentage}% ({monthlyRecap.filledCount}/{monthlyRecap.totalWorkingDays} hari kerja)
                  </strong>
                </span>
              </div>
              {currentStats.is100Percent && (
                <span className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Pekan Ini 100%
                </span>
              )}
            </div>
          )}

          {/* Calendar Picker Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Kalender Pilih Tanggal / Hari Pengisian</span>
                </label>
                <p className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                  Terpilih: {formatIndonesianDateFull(selectedDate)}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePickDate(todayISO)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg transition-colors"
                >
                  Hari Ini
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) handlePickDate(e.target.value);
                  }}
                  className="text-xs px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Interactive Monthly Calendar Grid */}
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between mb-2.5">
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, -1))}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="text-xs font-bold text-slate-900">
                  {getIndonesianMonthLabel(calendarMonthKey)}
                </div>
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, 1))}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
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
                      idx >= 5 ? 'text-slate-400' : 'text-slate-600'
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
                          ? 'bg-emerald-700 text-white border-emerald-700 font-bold shadow-xs ring-2 ring-emerald-200'
                          : isFilled
                          ? cell.inCurrentMonth
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-emerald-50/40 text-emerald-700/70 border-emerald-200/60'
                          : !cell.inCurrentMonth
                          ? 'bg-slate-50/50 text-slate-300 border-transparent hover:bg-slate-100'
                          : cell.isWeekend
                          ? 'bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      } ${isToday && !isSelected ? 'ring-1 ring-amber-400' : ''}`}
                    >
                      <span className="leading-none tabular-nums">{cell.dayNumber}</span>
                      {isFilled && (
                        <span
                          className={`mt-0.5 text-[9px] leading-none font-bold ${
                            isSelected ? 'text-emerald-100' : 'text-emerald-600'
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
              <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700 inline-block" />
                    Tanggal Dipilih
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-400 inline-block" />
                    Sudah Terisi (✓)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs border border-amber-400 inline-block" />
                    Hari Ini
                  </span>
                </div>
                <span className="text-slate-400">Klik tanggal mana saja untuk isi / edit</span>
              </div>
            </div>

            {/* Quick Week Shortcuts (Senin - Jumat) */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Pintasan Cepat Pekan Aktif ({activeWeekLabel}):
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {activeWeekSlots.map((slotMeta) => {
                  const slot = activeWeekDaysMap?.[slotMeta.day];
                  const slotDate = slotMeta.date;
                  const isActiveSlot =
                    selectedDate === slotDate || activeDayOfWeek === slotMeta.day;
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
                          ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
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

            {isDateAlreadyFilled && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                Catatan: Tanggal <strong>{formatIndonesianDateFull(selectedDate)}</strong> sudah terisi
                sebelumnya. Menyimpan form ini akan memperbarui catatan pada tanggal tersebut.
              </p>
            )}
          </div>

          {/* Core Value Selection (Nilai Utama Avicenna Way) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nilai Utama Avicenna Way:
            </label>
            <select
              value={selectedCoreValue}
              onChange={(e) => setSelectedCoreValue(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              {avicennaValues.map((val) => (
                <option key={val.id} value={val.name}>
                  {val.name} - {val.description.slice(0, 48)}...
                </option>
              ))}
            </select>
          </div>

          {/* 7 Habits Selection (Nilai 7 Habits) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>Nilai 7 Habits (Covey Framework):</span>
              <span className="text-[10px] text-amber-700 font-normal">7 Habits Logbook</span>
            </label>
            <select
              value={selectedHabit}
              onChange={(e) => setSelectedHabit(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              {habits.map((habit) => (
                <option key={habit.id} value={habit.name}>
                  {habit.name} - {habit.description.slice(0, 45)}...
                </option>
              ))}
            </select>
          </div>

          {/* Reflection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Refleksi &amp; Aksi Nyata ({formatIndonesianDateFull(selectedDate)}):{' '}
              <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Contoh: Mengintegrasikan nilai kepemimpinan dan Habit 1 (Be Proactive) dalam memandu diskusi sains, memotivasi siswa untuk berani memimpin percobaan..."
              className="w-full text-xs p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Tambahan / Link Dokumentasi (Opsional):
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Dokumentasi kegiatan tersimpan di Google Drive"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Submit button */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isSuccess || !reflection.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-[0.99]"
            >
              {isSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Berhasil Tersimpan &amp; Tersinkronisasi!</span>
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
