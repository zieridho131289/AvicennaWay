import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  PieChart,
  PlusCircle,
  Search,
  Sparkles,
  TrendingUp,
  User,
  UserCheck,
} from 'lucide-react';
import { DayOfWeek, ReminderScheduleSettings, SchoolIdentity, TeacherStaff } from '../types';
import {
  formatCurrentHHMM,
  formatCurrentHHMMSS,
  formatDailyDispatchStatusParts,
  formatIndonesianDateFull,
  formatLocalDateISO,
  formatLogTimestampParts,
  getActiveWeekRangeLabel,
  getCurrentMonthKey,
  getDayNameIndonesian,
  getIndonesianMonthLabel,
  getSchoolOverallProgressAnalytics,
  getTeacherAllLogs,
  getTeacherMonthlyRecap,
  getTeacherWeekCompletionStats,
  getTeacherWeekDaysBySlots,
  getWeekRangeLabelByOffset,
  getWorkWeekDatesByOffset,
  isWorkingDayISO,
  shiftMonthKey,
} from '../utils/calendarStats';
import {
  createWhatsAppUrl,
  formatDisplayPhoneNumber,
  generatePersonalReminderMessage,
  getCompletionStats,
} from '../utils/whatsapp';

interface WeeklyResumeViewProps {
  teachers: TeacherStaff[];
  settings?: ReminderScheduleSettings;
  onOpenAppreciation: (teacher: TeacherStaff) => void;
  onOpenPersonalReminder: (teacher: TeacherStaff) => void;
  onOpenQuickLog: (teacherId: string, dayOrDate?: DayOfWeek | string) => void;
  onReminderSent: (teacherId: string) => void;
  coordinatorName: string;
  schoolIdentity?: SchoolIdentity;
  isAdmin?: boolean;
  onOpenEditIdentity?: () => void;
  onEditTeacher?: (teacher: TeacherStaff) => void;
}

export const WeeklyResumeView: React.FC<WeeklyResumeViewProps> = ({
  teachers,
  settings,
  onOpenAppreciation,
  onOpenPersonalReminder,
  onOpenQuickLog,
  onReminderSent,
  coordinatorName,
  schoolIdentity,
  isAdmin,
  onOpenEditIdentity,
  onEditTeacher,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | '100' | 'incomplete'>('all');
  const [filterUnit, setFilterUnit] = useState<string>('all');
  const [selectedUserIdFilter, setSelectedUserIdFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedReflectionId, setExpandedReflectionId] = useState<string | null>(null);

  // Live clock for daily Status & WhatsApp rollover + Settings schedule matching
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const refreshClock = () => setLiveNow(new Date());
    const timer = window.setInterval(refreshClock, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshClock();
    };
    window.addEventListener('focus', refreshClock);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshClock);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const todayISO = formatLocalDateISO(liveNow);
  const currentHHMM = formatCurrentHHMM(liveNow);
  const currentHHMMSS = formatCurrentHHMMSS(liveNow);
  const dailyScheduleTime = settings?.dailyReminderTime || '16:00';
  const weeklyScheduleDay = settings?.weeklyResumeDay || 'Jumat';
  const weeklyScheduleTime = settings?.weeklyResumeTime || '15:30';

  // Period & Chart Controls (Weekly / Monthly)
  const [resumePeriodMode, setResumePeriodMode] = useState<'weekly' | 'monthly'>('weekly');
  const [resumeWeekOffset, setResumeWeekOffset] = useState<number>(0);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey());
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const activeWeekLabel = useMemo(() => getActiveWeekRangeLabel(liveNow), [todayISO]);
  const resumeWeekSlots = useMemo(
    () => getWorkWeekDatesByOffset(resumeWeekOffset),
    [resumeWeekOffset]
  );
  const resumeWeekLabel = useMemo(
    () => getWeekRangeLabelByOffset(resumeWeekOffset),
    [resumeWeekOffset]
  );

  const analytics = useMemo(
    () => getSchoolOverallProgressAnalytics(teachers, selectedMonthKey, resumeWeekOffset),
    [teachers, selectedMonthKey, resumeWeekOffset]
  );

  const isTeacher100ForPeriod = (teacher: TeacherStaff): boolean => {
    if (resumePeriodMode === 'weekly') {
      return getTeacherWeekCompletionStats(teacher, resumeWeekSlots).is100Percent;
    }
    return getTeacherMonthlyRecap(teacher, selectedMonthKey).percentage === 100;
  };

  // Filtered teachers
  const filteredTeachers = teachers.filter((teacher) => {
    if (selectedUserIdFilter !== 'all' && teacher.id !== selectedUserIdFilter) return false;

    const isDone100 = isTeacher100ForPeriod(teacher);
    if (filterStatus === '100' && !isDone100) return false;
    if (filterStatus === 'incomplete' && isDone100) return false;
    if (filterUnit !== 'all' && teacher.unit !== filterUnit) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = teacher.name.toLowerCase().includes(q);
      const matchNip = teacher.nip.toLowerCase().includes(q);
      const matchRole = teacher.role.toLowerCase().includes(q);
      const matchUnit = teacher.unit.toLowerCase().includes(q);
      if (!matchName && !matchNip && !matchRole && !matchUnit) return false;
    }

    return true;
  });

  const handleQuickWhatsAppReminder = (teacher: TeacherStaff) => {
    const msg = generatePersonalReminderMessage(
      teacher,
      settings?.adminWhatsAppName || coordinatorName,
      'friendly',
      undefined,
      settings?.adminWhatsAppNumber || settings?.coordinatorContact,
      settings
    );
    const url = createWhatsAppUrl(teacher.phoneNumber, msg);
    onReminderSent(teacher.id);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Donut Chart Geometry (reacts to resumePeriodMode)
  const monthlyBucketsCount = useMemo(() => {
    if (resumePeriodMode !== 'monthly') return null;
    let p100 = 0;
    let inProg = 0;
    let zero = 0;
    let sumPct = 0;
    teachers.forEach((t) => {
      const r = getTeacherMonthlyRecap(t, selectedMonthKey);
      sumPct += r.percentage;
      if (r.percentage === 100) p100 += 1;
      else if (r.filledCount > 0) inProg += 1;
      else zero += 1;
    });
    return {
      perfect100: p100,
      inProgress: inProg,
      zeroFilled: zero,
      avgRate: teachers.length > 0 ? Math.round(sumPct / teachers.length) : 0,
    };
  }, [resumePeriodMode, teachers, selectedMonthKey]);

  const totalTeachers = Math.max(1, analytics.complianceBuckets.total);
  const perfect100 =
    resumePeriodMode === 'weekly'
      ? analytics.complianceBuckets.perfect100
      : monthlyBucketsCount?.perfect100 ?? 0;
  const inProgress =
    resumePeriodMode === 'weekly'
      ? analytics.complianceBuckets.inProgress
      : monthlyBucketsCount?.inProgress ?? 0;
  const zeroFilled =
    resumePeriodMode === 'weekly'
      ? analytics.complianceBuckets.zeroFilled
      : monthlyBucketsCount?.zeroFilled ?? 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const perfectArc = (perfect100 / totalTeachers) * circumference;
  const progressArc = (inProgress / totalTeachers) * circumference;
  const zeroArc = (zeroFilled / totalTeachers) * circumference;
  const overallWeeklyRate =
    teachers.length > 0
      ? Math.round(
          teachers.reduce(
            (acc, t) => acc + getTeacherWeekCompletionStats(t, resumeWeekSlots).percentage,
            0
          ) / teachers.length
        )
      : 0;
  const activeMonthStats =
    analytics.monthlySchoolTrend[analytics.monthlySchoolTrend.length - 1];

  // Overall Bar Chart Items (Weekly Daily Distribution vs 6-Month Trend)
  const barItems =
    resumePeriodMode === 'weekly'
      ? analytics.dailyDistribution.map((d) => ({
          key: d.day,
          label: d.day.slice(0, 3),
          fullLabel: `${d.day} (${d.shortLabel})`,
          percentage: d.percentage,
          detail: `${d.filledCount}/${d.total} guru`,
        }))
      : analytics.monthlySchoolTrend.map((m) => ({
          key: m.monthKey,
          label: m.shortLabel,
          fullLabel: m.monthLabel,
          percentage: m.percentage,
          detail: `${m.filledCount}/${m.totalPossible} log`,
        }));

  const hoveredItem =
    hoveredBarIdx !== null && barItems[hoveredBarIdx]
      ? barItems[hoveredBarIdx]
      : null;

  const count100 = teachers.filter((t) => isTeacher100ForPeriod(t)).length;
  const countIncomplete = teachers.length - count100;

  return (
    <div className="space-y-6">
      {/* Editorial Header & School Context Card */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm group">
        <div className="relative h-44 sm:h-52 w-full overflow-hidden">
          <img
            src={
              schoolIdentity?.heroImageUrl ||
              '/src/assets/images/avicenna_school_campus_1794464193346.jpg'
            }
            alt={schoolIdentity?.name || 'Sekolah Avicenna Leadership'}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-102"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-transparent" />

          {isAdmin && onOpenEditIdentity && (
            <button
              onClick={onOpenEditIdentity}
              className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white rounded-xl text-xs font-semibold border border-white/20 transition-all shadow-md active:scale-95"
              title="Ganti Foto Gedung Sekolah"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-300" />
              <span>Ganti Foto Sekolah</span>
            </button>
          )}

          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Resume Mingguan &amp; Bulanan Daily Log Avicenna Way</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {schoolIdentity?.name
                  ? `Rekapitulasi Kepatuhan ${schoolIdentity.name}`
                  : 'Rekapitulasi & Reminder Kepatuhan Karakter'}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Pekan Aktif Kalender: <strong className="text-white">{activeWeekLabel}</strong> ·{' '}
                {schoolIdentity?.academicYear || 'Tahun Ajaran 2026/2027'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20 text-xs">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <span>
                Jadwal WA Harian: <strong>{dailyScheduleTime} WIB</strong> · Tutup:{' '}
                <strong>Jumat, 17.00 WIB</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* GRAFIK PROGRESS PENGISIAN SECARA KESELURUHAN */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Grafik Progress Pengisian Secara Keseluruhan</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ringkasan visual kepatuhan pengisian Daily Log seluruh guru dan staf per unit sekolah
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setResumePeriodMode('weekly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  resumePeriodMode === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Rekap Mingguan ({resumeWeekLabel})
              </button>
              <button
                type="button"
                onClick={() => setResumePeriodMode('monthly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  resumePeriodMode === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Rekap Bulanan
              </button>
            </div>

            {resumePeriodMode === 'weekly' ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setResumeWeekOffset((w) => w - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Pekan Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 px-2 whitespace-nowrap">
                  {resumeWeekLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setResumeWeekOffset((w) => w + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Pekan Berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {resumeWeekOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => setResumeWeekOffset(0)}
                    className="px-2 py-1 text-[11px] font-semibold rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                  >
                    Pekan Ini
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, -1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 px-2 whitespace-nowrap">
                  {getIndonesianMonthLabel(selectedMonthKey)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Chart 1: Overall Compliance Donut */}
          <div className="lg:col-span-4 flex items-center gap-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  className="stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="12"
                />
                {zeroFilled > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="12"
                    strokeDasharray={`${zeroArc} ${circumference}`}
                    strokeDashoffset={-(perfectArc + progressArc)}
                  />
                )}
                {inProgress > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="12"
                    strokeDasharray={`${progressArc} ${circumference}`}
                    strokeDashoffset={-perfectArc}
                  />
                )}
                {perfect100 > 0 && (
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="12"
                    strokeDasharray={`${perfectArc} ${circumference}`}
                    strokeDashoffset={0}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white leading-none">
                  {resumePeriodMode === 'weekly'
                    ? `${overallWeeklyRate}%`
                    : `${activeMonthStats?.percentage ?? 0}%`}
                </span>
                <span className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {resumePeriodMode === 'weekly' ? 'Rata-rata' : 'Bulan Ini'}
                </span>
              </div>
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                <PieChart className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Status Kepatuhan ({teachers.length})</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                    Tuntas 100%
                  </span>
                  <span className="font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-400">
                    {perfect100} guru
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                    Berprogres
                  </span>
                  <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                    {inProgress} guru
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                    Belum Mengisi
                  </span>
                  <span className="font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                    {zeroFilled} guru
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart 2: Daily (Sen-Jum) or 6-Month Overall Bar Chart */}
          <div className="lg:col-span-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>
                  {resumePeriodMode === 'weekly'
                    ? 'Distribusi Pengisian (Sen – Jum)'
                    : 'Tren Sekolah 6 Bulan'}
                </span>
              </div>
              {hoveredItem && (
                <span className="text-[10px] font-semibold bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-md">
                  {hoveredItem.fullLabel}: {hoveredItem.detail} ({hoveredItem.percentage}%)
                </span>
              )}
            </div>

            <svg viewBox="0 0 320 135" className="w-full h-32 select-none">
              <defs>
                <linearGradient id="schoolOverallGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#047857" />
                  <stop offset="100%" stopColor="#34d399" stopOpacity="0.75" />
                </linearGradient>
              </defs>

              {[0, 50, 100].map((tick) => {
                const y = 16 + 86 - (tick / 100) * 86;
                return (
                  <g key={tick}>
                    <line
                      x1="28"
                      y1={y}
                      x2="310"
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text x="24" y={y + 3} textAnchor="end" className="fill-slate-400 dark:fill-slate-500 text-[8px] font-mono">
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {barItems.map((item, idx) => {
                const slotW = (310 - 32) / Math.max(1, barItems.length);
                const cx = 32 + slotW * idx + slotW / 2;
                const barW = Math.min(28, slotW * 0.56);
                const barH = Math.max(3, (item.percentage / 100) * 86);
                const barY = 16 + 86 - barH;

                return (
                  <g
                    key={item.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                  >
                    <rect
                      x={cx - barW / 2}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={4}
                      fill="url(#schoolOverallGrad)"
                      opacity={hoveredBarIdx === idx ? 1 : 0.85}
                    />
                    <text
                      x={cx}
                      y={barY - 4}
                      textAnchor="middle"
                      className="fill-emerald-900 dark:fill-emerald-300 text-[8px] font-mono font-bold"
                    >
                      {item.percentage}%
                    </text>
                    <text
                      x={cx}
                      y={122}
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-400 text-[9px] font-semibold"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Chart 3: Compliance by School Unit */}
          <div className="lg:col-span-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Capaian per Unit Sekolah
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {resumePeriodMode === 'weekly'
                  ? `Pekan ${resumeWeekLabel}`
                  : getIndonesianMonthLabel(selectedMonthKey)}
              </span>
            </div>

            <div className="space-y-2">
              {analytics.unitStats.map((u) => {
                const rate = resumePeriodMode === 'weekly' ? u.weeklyRate : u.monthlyRate;
                return (
                  <div key={u.unit} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {u.unit}{' '}
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                          ({u.totalTeachers})
                        </span>
                      </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-400 shrink-0">
                        {rate}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          rate >= 80
                            ? 'bg-emerald-600'
                            : rate >= 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar: Period Filter (Mingguan/Bulanan) + Per-User Filter + Unit + Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        {/* Row 1: Period Selector + User Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Filter Rekapitulasi:</span>
            </span>

            <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setResumePeriodMode('weekly')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  resumePeriodMode === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Minggu
              </button>
              <button
                type="button"
                onClick={() => setResumePeriodMode('monthly')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  resumePeriodMode === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Bulan
              </button>
            </div>

            {resumePeriodMode === 'weekly' ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setResumeWeekOffset((w) => w - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Minggu Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  Pekan {resumeWeekLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setResumeWeekOffset((w) => w + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Minggu Berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setResumeWeekOffset(0)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                >
                  Minggu Ini
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, -1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <input
                  type="month"
                  value={selectedMonthKey}
                  onChange={(e) => {
                    if (e.target.value) setSelectedMonthKey(e.target.value);
                  }}
                  className="text-xs px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(getCurrentMonthKey())}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                >
                  Bulan Ini
                </button>
              </div>
            )}
          </div>

          {/* Per-User Filter Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 whitespace-nowrap">
              <User className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Pilih User:</span>
            </label>
            <select
              value={selectedUserIdFilter}
              onChange={(e) => setSelectedUserIdFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-w-[200px]"
            >
              <option value="all">Semua User / Guru / Staf ({teachers.length})</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.unit})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Status Tabs + Unit + Search */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua ({teachers.length})
            </button>
            <button
              onClick={() => setFilterStatus('100')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                filterStatus === '100'
                  ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>100% Apresiasi ({count100})</span>
            </button>
            <button
              onClick={() => setFilterStatus('incomplete')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                filterStatus === 'incomplete'
                  ? 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-400 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              <span>Belum 100% ({countIncomplete})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterUnit}
              onChange={(e) => setFilterUnit(e.target.value)}
              className="text-xs px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Semua Unit Sekolah</option>
              <option value="SD Avicenna">SD Avicenna</option>
              <option value="SMP Avicenna">SMP Avicenna</option>
              <option value="SMA Avicenna">SMA Avicenna</option>
              <option value="Staf & Operasional">Staf &amp; Operasional</option>
            </select>

            <div className="relative flex-1 md:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari guru / NIP..."
                className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Teachers List / Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Status Harian: {formatIndonesianDateFull(todayISO)}</span>
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              ({currentHHMMSS} WIB)
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Jadwal WA Harian (Menu Setting):{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {settings?.autoReminderDaily !== false ? `${dailyScheduleTime} WIB (Aktif)` : 'Nonaktif'}
              </strong>
            </span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">|</span>
            <span>
              Rekap Mingguan:{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {weeklyScheduleDay}, {weeklyScheduleTime} WIB
              </strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
              <tr>
                <th className="py-3 px-4">Guru / Staf</th>
                <th className="py-3 px-4">
                  {resumePeriodMode === 'weekly'
                    ? `Progres Pekan (${resumeWeekLabel})`
                    : `Progres ${getIndonesianMonthLabel(selectedMonthKey)}`}
                </th>
                <th className="py-3 px-4">
                  {resumePeriodMode === 'weekly'
                    ? 'Rincian Hari (Sen – Jum)'
                    : 'Distribusi Pekan & Riwayat Bulan'}
                </th>
                <th className="py-3 px-4">Status &amp; WhatsApp</th>
                <th className="py-3 px-4 text-right">Tindakan Khusus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    Tidak ditemukan data yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => {
                  const weekStats = getTeacherWeekCompletionStats(teacher, resumeWeekSlots);
                  const weekDaysMap = getTeacherWeekDaysBySlots(teacher, resumeWeekSlots);
                  const monthlyRecap = getTeacherMonthlyRecap(teacher, selectedMonthKey);
                  const currentActiveStats = getCompletionStats(teacher);

                  const is100 =
                    resumePeriodMode === 'weekly'
                      ? weekStats.is100Percent
                      : monthlyRecap.percentage === 100;
                  const pct =
                    resumePeriodMode === 'weekly'
                      ? weekStats.percentage
                      : monthlyRecap.percentage;
                  const countText =
                    resumePeriodMode === 'weekly'
                      ? `${weekStats.filledCount}/5 hari`
                      : `${monthlyRecap.filledCount}/${monthlyRecap.totalWorkingDays} hari`;

                  const isExpanded = expandedReflectionId === teacher.id;

                  return (
                    <React.Fragment key={teacher.id}>
                      <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                              <span>{teacher.name}</span>
                              {is100 && (
                                <span title="Bintang 100%">
                                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {teacher.role} ·{' '}
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {teacher.unit}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                              NIP: {teacher.nip || '-'}
                            </div>
                            {isAdmin && onEditTeacher && (
                              <button
                                onClick={() => onEditTeacher(teacher)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 hover:text-emerald-950 dark:hover:text-emerald-300 hover:underline pt-0.5"
                                title="Edit Lengkap Identitas Guru (Nama, NIP, Jabatan, Unit, No WA, Email)"
                              >
                                <UserCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                <span>Edit Identitas</span>
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top w-48">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={`font-mono font-bold tabular-nums ${
                                  is100
                                    ? 'text-emerald-700 dark:text-emerald-400 font-extrabold'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {pct}%
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {countText}
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-2 rounded-full transition-all duration-500 ${
                                  is100
                                    ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                                    : pct >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            {is100 ? (
                              <span className="text-[10px] text-emerald-800 dark:text-emerald-400 font-semibold block">
                                Sempurna 100% · Layak Apresiasi
                              </span>
                            ) : resumePeriodMode === 'weekly' ? (
                              <span className="text-[10px] text-amber-800 dark:text-amber-400 block">
                                Kurang {5 - weekStats.filledCount} hari
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-800 dark:text-amber-400 block">
                                Sisa {Math.max(0, monthlyRecap.totalWorkingDays - monthlyRecap.filledCount)} hari kerja
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          {resumePeriodMode === 'weekly' ? (
                            <>
                              <div className="flex items-center gap-1.5">
                                {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as DayOfWeek[]).map(
                                  (day) => {
                                    const dayData = weekDaysMap[day];
                                    const isFilled = dayData?.isFilled;

                                    return (
                                      <button
                                        key={day}
                                        type="button"
                                        onClick={() =>
                                          setExpandedReflectionId(isExpanded ? null : teacher.id)
                                        }
                                        title={`${day} (${dayData?.date || '-'}): ${
                                          isFilled
                                            ? `Terisi (${dayData?.characterValue || 'Refleksi'}) - Klik untuk detail`
                                            : 'Belum diisi'
                                        }`}
                                        className={`w-7 h-7 rounded-md flex flex-col items-center justify-center text-[9px] font-bold transition-all ${
                                          isFilled
                                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 hover:ring-2 hover:ring-emerald-400'
                                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                        }`}
                                      >
                                        <span>{day.slice(0, 1)}</span>
                                        <span className="text-[7px]">{isFilled ? '✓' : '—'}</span>
                                      </button>
                                    );
                                  }
                                )}
                              </div>
                              {!is100 && weekStats.missedDays.length > 0 && (
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                                  Belum:{' '}
                                  <span className="font-semibold text-rose-700 dark:text-rose-400">
                                    {weekStats.missedDays.join(', ')}
                                  </span>
                                </div>
                              )}
                              <button
                                onClick={() =>
                                  setExpandedReflectionId(isExpanded ? null : teacher.id)
                                }
                                className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline mt-1 flex items-center gap-0.5"
                              >
                                <span>
                                  {isExpanded
                                    ? 'Sembunyikan rincian waktu & log'
                                    : 'Lihat waktu, jam & catatan log'}
                                </span>
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap gap-1">
                                {monthlyRecap.weeklyBuckets.map((wb) => (
                                  <span
                                    key={wb.weekLabel}
                                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded border ${
                                      wb.percentage === 100
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                        : wb.filledCount > 0
                                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'
                                    }`}
                                    title={`${wb.weekLabel} (${wb.rangeLabel})`}
                                  >
                                    {wb.weekLabel.replace('Pekan ', 'P')}: {wb.filledCount}/{wb.targetCount}
                                  </span>
                                ))}
                              </div>
                              <button
                                onClick={() =>
                                  setExpandedReflectionId(isExpanded ? null : teacher.id)
                                }
                                className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
                              >
                                <span>
                                  {isExpanded
                                    ? 'Sembunyikan riwayat bulan'
                                    : `Lihat ${monthlyRecap.filledCount} entri bulan ini (Hari, Tanggal & Jam)`}
                                </span>
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          {(() => {
                            const allLogs = getTeacherAllLogs(teacher);
                            const todayLog = allLogs[todayISO];
                            const isFilledToday = Boolean(todayLog?.isFilled);
                            const todayTs = isFilledToday
                              ? formatLogTimestampParts(todayLog?.filledAt, todayISO)
                              : null;
                            const isWorkDayToday = isWorkingDayISO(todayISO);
                            const remStatus = formatDailyDispatchStatusParts(
                              teacher.lastReminderSentAt,
                              todayISO
                            );
                            const appStatus = formatDailyDispatchStatusParts(
                              teacher.lastAppreciationSentAt,
                              todayISO
                            );
                            const isAutoDailyOn = settings?.autoReminderDaily !== false;
                            const hasGateway = Boolean(settings?.whatsappGatewayUrl?.trim());
                            const isScheduleReached = currentHHMM >= dailyScheduleTime;

                            return (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                                    {formatDisplayPhoneNumber(teacher.phoneNumber)}
                                  </span>
                                </div>

                                {/* Daily Status Badge synced with Menu Setting schedule & current date */}
                                {isFilledToday ? (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    <span>
                                      Sudah Isi Hari Ini · {todayTs?.timeWib}
                                    </span>
                                  </div>
                                ) : !isWorkDayToday ? (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                    <Calendar className="w-3 h-3 shrink-0" />
                                    <span>
                                      Hari Libur ({getDayNameIndonesian(todayISO)})
                                    </span>
                                  </div>
                                ) : remStatus.isToday ? (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    <span>
                                      WA Hari Ini Terkirim ({remStatus.timeWib || `${currentHHMM} WIB`})
                                    </span>
                                  </div>
                                ) : !isAutoDailyOn ? (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                    <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span>Belum Isi Hari Ini (Auto-WA Off)</span>
                                  </div>
                                ) : !isScheduleReached ? (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>
                                      Menunggu Jadwal WA {dailyScheduleTime} WIB
                                    </span>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70">
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span>
                                      Jadwal {dailyScheduleTime} WIB Tercapai ·{' '}
                                      {hasGateway ? 'Siap Auto-WA' : 'Perlu Kirim WA'}
                                    </span>
                                  </div>
                                )}

                                {/* History labels with accurate date check (no stale "Hari ini") */}
                                {remStatus.hasRecord && (
                                  <div
                                    className={`text-[10px] flex items-center gap-1 font-mono tabular-nums ${
                                      remStatus.isToday
                                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                        : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                  >
                                    <MessageCircle className="w-3 h-3 shrink-0" />
                                    <span>Reminder: {remStatus.displayLabel}</span>
                                  </div>
                                )}

                                {appStatus.hasRecord && (
                                  <div className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1 font-mono tabular-nums">
                                    <Award className="w-3 h-3 shrink-0" />
                                    <span>Apresiasi: {appStatus.displayLabel}</span>
                                  </div>
                                )}

                                {(currentActiveStats.is100Percent || is100) &&
                                  !appStatus.isToday &&
                                  settings?.autoWeeklyResume && (
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                      <Clock className="w-3 h-3 shrink-0" />
                                      <span>
                                        Jadwal Rekap: {weeklyScheduleDay}, {weeklyScheduleTime} WIB
                                      </span>
                                    </div>
                                  )}
                              </div>
                            );
                          })()}
                        </td>

                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          {currentActiveStats.is100Percent || is100 ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onOpenAppreciation(teacher)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>Apresiasi Video/Gambar</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onOpenPersonalReminder(teacher)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                                title="Kirim reminder personal otomatis via WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Reminder WA</span>
                              </button>

                              <button
                                onClick={() =>
                                  onOpenQuickLog(
                                    teacher.id,
                                    resumePeriodMode === 'weekly'
                                      ? resumeWeekSlots[0]?.date
                                      : monthlyRecap.workingDates[0]
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors"
                                title="Bantu isi log via kalender"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Isi Log</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/90 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                          <td colSpan={5} className="p-4">
                            {resumePeriodMode === 'weekly' ? (
                              <>
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                                  Rincian Waktu &amp; Refleksi Harian ({resumeWeekLabel}):{' '}
                                  {teacher.name}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                  {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as DayOfWeek[]).map(
                                    (d) => {
                                      const entry = weekDaysMap[d];
                                      const ts = formatLogTimestampParts(entry?.filledAt, entry?.date);
                                      return (
                                        <div
                                          key={d}
                                          className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                            entry?.isFilled
                                              ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 shadow-xs'
                                              : 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                                          }`}
                                        >
                                          <div className="flex items-center justify-between font-bold">
                                            <span
                                              className={
                                                entry?.isFilled
                                                  ? 'text-emerald-900 dark:text-emerald-300'
                                                  : 'text-slate-400 dark:text-slate-500'
                                              }
                                            >
                                              {d} ({ts.dateDisplay})
                                            </span>
                                            <span className="text-[10px]">
                                              {entry?.isFilled ? '✓ Terisi' : 'Kosong'}
                                            </span>
                                          </div>
                                          {entry?.isFilled ? (
                                            <>
                                              <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-400">
                                                {entry.characterValue}
                                              </div>
                                              {entry.habitValue && (
                                                <div className="text-[9px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-1 py-0.5 rounded border border-amber-200 dark:border-amber-800 inline-block">
                                                  {entry.habitValue}
                                                </div>
                                              )}
                                              <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3 pt-0.5">
                                                {entry.reflection}
                                              </p>
                                              <div
                                                className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono tabular-nums pt-1 space-y-0.5"
                                                title={`Waktu Penginputan User: ${ts.submittedFullLabel}`}
                                              >
                                                <div className="flex items-center gap-1 font-semibold">
                                                  <Clock className="w-3 h-3 shrink-0" />
                                                  <span>Input: {ts.timeWib}</span>
                                                </div>
                                                {ts.inputDateISO && !ts.isSameInputDate && (
                                                  <div className="text-[9px] text-slate-500 dark:text-slate-400 pl-4">
                                                    Tgl input: {ts.inputDayName.slice(0, 3)},{' '}
                                                    {ts.inputDateDisplay}
                                                  </div>
                                                )}
                                              </div>
                                            </>
                                          ) : (
                                            <p className="text-[11px] italic text-slate-400 dark:text-slate-500">
                                              Belum ada refleksi yang dicatat
                                            </p>
                                          )}
                                        </div>
                                      );
                                    }
                                  )}
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                                  Riwayat Pengisian Bulanan ({monthlyRecap.monthLabel}):{' '}
                                  {teacher.name} ({monthlyRecap.filledCount} entri)
                                </div>
                                {monthlyRecap.filledLogs.length === 0 ? (
                                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                                    Belum ada logbook tercatat pada bulan {monthlyRecap.monthLabel}.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                    {monthlyRecap.filledLogs.map((log) => {
                                      const ts = formatLogTimestampParts(log.filledAt, log.date);
                                      return (
                                        <div
                                          key={log.date}
                                          className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 space-y-1 text-xs"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-bold text-slate-900 dark:text-white">
                                              {ts.dayName}, {ts.dateDisplay}
                                            </span>
                                            <span
                                              className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold"
                                              title={`Waktu Penginputan User: ${ts.submittedFullLabel}`}
                                            >
                                              {ts.timeWib}
                                            </span>
                                          </div>
                                          {ts.inputDateISO && !ts.isSameInputDate && (
                                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                              Diinput: {ts.inputDayName}, {ts.inputDateDisplay}
                                            </div>
                                          )}
                                          <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400">
                                            {log.characterValue || '-'}
                                          </div>
                                          {log.habitValue && (
                                            <div className="text-[10px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded inline-block">
                                              {log.habitValue}
                                            </div>
                                          )}
                                          <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                                            {log.reflection || '-'}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
