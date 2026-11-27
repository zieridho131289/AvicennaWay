import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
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
  UserCheck,
} from 'lucide-react';
import { DayOfWeek, SchoolIdentity, TeacherStaff } from '../types';
import {
  getActiveWeekRangeLabel,
  getCurrentMonthKey,
  getIndonesianMonthLabel,
  getSchoolOverallProgressAnalytics,
  getTeacherActiveWeekDays,
  shiftMonthKey,
} from '../utils/calendarStats';
import {
  createWhatsAppUrl,
  formatDisplayPhoneNumber,
  generatePersonalReminderMessage,
  getCompletionStats,
  getMissedDays,
} from '../utils/whatsapp';

interface WeeklyResumeViewProps {
  teachers: TeacherStaff[];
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
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedReflectionId, setExpandedReflectionId] = useState<string | null>(null);

  // Overall Chart Controls
  const [chartMode, setChartMode] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey());
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const activeWeekLabel = useMemo(() => getActiveWeekRangeLabel(), []);
  const analytics = useMemo(
    () => getSchoolOverallProgressAnalytics(teachers, selectedMonthKey),
    [teachers, selectedMonthKey]
  );

  // Filtered teachers
  const filteredTeachers = teachers.filter((teacher) => {
    const stats = getCompletionStats(teacher);
    if (filterStatus === '100' && !stats.is100Percent) return false;
    if (filterStatus === 'incomplete' && stats.is100Percent) return false;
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
    const msg = generatePersonalReminderMessage(teacher, coordinatorName, 'friendly');
    const url = createWhatsAppUrl(teacher.phoneNumber, msg);
    onReminderSent(teacher.id);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Donut Chart Geometry
  const totalTeachers = Math.max(1, analytics.complianceBuckets.total);
  const { perfect100, inProgress, zeroFilled } = analytics.complianceBuckets;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const perfectArc = (perfect100 / totalTeachers) * circumference;
  const progressArc = (inProgress / totalTeachers) * circumference;
  const zeroArc = (zeroFilled / totalTeachers) * circumference;
  const overallWeeklyRate =
    teachers.length > 0
      ? Math.round(
          teachers.reduce((acc, t) => acc + getCompletionStats(t).percentage, 0) /
            teachers.length
        )
      : 0;
  const activeMonthStats =
    analytics.monthlySchoolTrend[analytics.monthlySchoolTrend.length - 1];

  // Overall Bar Chart Items (Weekly Daily Distribution vs 6-Month Trend)
  const barItems =
    chartMode === 'weekly'
      ? analytics.dailyDistribution.map((d) => ({
          key: d.day,
          label: d.day.slice(0, 3),
          fullLabel: d.day,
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

  return (
    <div className="space-y-6">
      {/* Editorial Header & School Context Card */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm group">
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
                Batas Penutupan: <strong>Jumat, 17.00 WIB</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* GRAFIK PROGRESS PENGISIAN SECARA KESELURUHAN */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-700" />
              <span>Grafik Progress Pengisian Secara Keseluruhan</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ringkasan visual kepatuhan pengisian Daily Log seluruh guru dan staf per unit sekolah
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setChartMode('weekly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  chartMode === 'weekly'
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pekan Aktif ({activeWeekLabel})
              </button>
              <button
                type="button"
                onClick={() => setChartMode('monthly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  chartMode === 'monthly'
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tren Bulanan
              </button>
            </div>

            {chartMode === 'monthly' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, -1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-800 px-2">
                  {getIndonesianMonthLabel(selectedMonthKey)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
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
          <div className="lg:col-span-4 flex items-center gap-4 bg-slate-50/70 rounded-xl border border-slate-200/80 p-4">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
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
                <span className="text-lg font-extrabold font-mono text-slate-900 leading-none">
                  {chartMode === 'weekly'
                    ? `${overallWeeklyRate}%`
                    : `${activeMonthStats?.percentage ?? 0}%`}
                </span>
                <span className="text-[9px] text-slate-500 mt-0.5">
                  {chartMode === 'weekly' ? 'Rata-rata' : 'Bulan Ini'}
                </span>
              </div>
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <PieChart className="w-3.5 h-3.5 text-emerald-700" />
                <span>Status Kepatuhan ({teachers.length})</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                    Tuntas 100%
                  </span>
                  <span className="font-mono font-bold text-emerald-800">{perfect100} guru</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                    Berprogres
                  </span>
                  <span className="font-mono font-bold text-amber-700">{inProgress} guru</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                    Belum Mengisi
                  </span>
                  <span className="font-mono font-bold text-rose-700">{zeroFilled} guru</span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart 2: Daily (Sen-Jum) or 6-Month Overall Bar Chart */}
          <div className="lg:col-span-4 bg-slate-50/70 rounded-xl border border-slate-200/80 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                <span>
                  {chartMode === 'weekly'
                    ? 'Distribusi Pengisian (Sen – Jum)'
                    : 'Tren Sekolah 6 Bulan'}
                </span>
              </div>
              {hoveredItem && (
                <span className="text-[10px] font-semibold bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md">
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
                      stroke="#e2e8f0"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text x="24" y={y + 3} textAnchor="end" className="fill-slate-400 text-[8px] font-mono">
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
                      className="fill-emerald-900 text-[8px] font-mono font-bold"
                    >
                      {item.percentage}%
                    </text>
                    <text
                      x={cx}
                      y={122}
                      textAnchor="middle"
                      className="fill-slate-600 text-[9px] font-semibold"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Chart 3: Compliance by School Unit */}
          <div className="lg:col-span-4 bg-slate-50/70 rounded-xl border border-slate-200/80 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Capaian per Unit Sekolah
              </span>
              <span className="text-[10px] text-slate-500">
                {chartMode === 'weekly'
                  ? `Pekan ${activeWeekLabel}`
                  : getIndonesianMonthLabel(selectedMonthKey)}
              </span>
            </div>

            <div className="space-y-2">
              {analytics.unitStats.map((u) => {
                const rate = chartMode === 'weekly' ? u.weeklyRate : u.monthlyRate;
                return (
                  <div key={u.unit} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 truncate">
                        {u.unit}{' '}
                        <span className="text-slate-400 font-normal">({u.totalTeachers})</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-800 shrink-0">
                        {rate}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden">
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

      {/* Control Bar: Filter Tabs & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterStatus === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({teachers.length})
          </button>
          <button
            onClick={() => setFilterStatus('100')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              filterStatus === '100'
                ? 'bg-white text-emerald-800 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>
              100% Apresiasi ({teachers.filter((t) => getCompletionStats(t).is100Percent).length})
            </span>
          </button>
          <button
            onClick={() => setFilterStatus('incomplete')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              filterStatus === 'incomplete'
                ? 'bg-white text-amber-800 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>
              Belum 100% ({teachers.filter((t) => !getCompletionStats(t).is100Percent).length})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterUnit}
            onChange={(e) => setFilterUnit(e.target.value)}
            className="text-xs px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
              className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>
        </div>
      </div>

      {/* Teachers List / Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Guru / Staf</th>
                <th className="py-3 px-4">Progres Minggu Ini</th>
                <th className="py-3 px-4">Rincian Hari (Sen - Jum)</th>
                <th className="py-3 px-4">Status &amp; WhatsApp</th>
                <th className="py-3 px-4 text-right">Tindakan Khusus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Tidak ditemukan data yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => {
                  const stats = getCompletionStats(teacher);
                  const missedDays = getMissedDays(teacher);
                  const activeWeekDaysMap = getTeacherActiveWeekDays(teacher);
                  const is100 = stats.is100Percent;
                  const isExpanded = expandedReflectionId === teacher.id;

                  return (
                    <React.Fragment key={teacher.id}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                              <span>{teacher.name}</span>
                              {is100 && (
                                <span title="Bintang 100%">
                                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {teacher.role} ·{' '}
                              <span className="font-medium text-slate-700">{teacher.unit}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              NIP: {teacher.nip || '-'}
                            </div>
                            {isAdmin && onEditTeacher && (
                              <button
                                onClick={() => onEditTeacher(teacher)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 hover:underline pt-0.5"
                                title="Edit Lengkap Identitas Guru (Nama, NIP, Jabatan, Unit, No WA, Email)"
                              >
                                <UserCheck className="w-3 h-3 text-emerald-700" />
                                <span>Edit Identitas</span>
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top w-44">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={`font-mono font-bold tabular-nums ${
                                  is100 ? 'text-emerald-700 font-extrabold' : 'text-slate-700'
                                }`}
                              >
                                {stats.percentage}%
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {stats.filledCount}/5 hari
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-2 rounded-full transition-all duration-500 ${
                                  is100
                                    ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                                    : stats.percentage >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${stats.percentage}%` }}
                              />
                            </div>
                            {is100 ? (
                              <span className="text-[10px] text-emerald-800 font-semibold block">
                                Sempurna 100% · Layak Apresiasi
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-800 block">
                                Kurang {5 - stats.filledCount} hari
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-1.5">
                            {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as DayOfWeek[]).map(
                              (day) => {
                                const dayData = activeWeekDaysMap[day];
                                const isFilled = dayData?.isFilled;

                                return (
                                  <button
                                    key={day}
                                    type="button"
                                    onClick={() =>
                                      setExpandedReflectionId(isExpanded ? null : teacher.id)
                                    }
                                    title={`${day}: ${
                                      isFilled
                                        ? `Terisi (${dayData?.characterValue || 'Refleksi'}) - Klik untuk baca`
                                        : 'Belum diisi'
                                    }`}
                                    className={`w-7 h-7 rounded-md flex flex-col items-center justify-center text-[9px] font-bold transition-all ${
                                      isFilled
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:ring-2 hover:ring-emerald-400'
                                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}
                                  >
                                    <span>{day.slice(0, 1)}</span>
                                    <span className="text-[7px]">{isFilled ? '✓' : '—'}</span>
                                  </button>
                                );
                              }
                            )}
                          </div>
                          {!is100 && missedDays.length > 0 && (
                            <div className="text-[10px] text-slate-500 mt-1">
                              Belum:{' '}
                              <span className="font-semibold text-rose-700">
                                {missedDays.join(', ')}
                              </span>
                            </div>
                          )}
                          {is100 && (
                            <button
                              onClick={() =>
                                setExpandedReflectionId(isExpanded ? null : teacher.id)
                              }
                              className="text-[10px] text-emerald-700 hover:underline mt-1 flex items-center gap-0.5"
                            >
                              <span>{isExpanded ? 'Sembunyikan log' : 'Lihat catatan log'}</span>
                              <ChevronDown
                                className={`w-3 h-3 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-slate-800">
                                {formatDisplayPhoneNumber(teacher.phoneNumber)}
                              </span>
                            </div>

                            {teacher.lastReminderSentAt && (
                              <div className="text-[10px] text-emerald-700 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Reminder: {teacher.lastReminderSentAt}</span>
                              </div>
                            )}

                            {teacher.lastAppreciationSentAt && (
                              <div className="text-[10px] text-amber-700 flex items-center gap-1">
                                <Award className="w-3 h-3" />
                                <span>Apresiasi: {teacher.lastAppreciationSentAt}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          {is100 ? (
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
                                onClick={() => onOpenQuickLog(teacher.id)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors"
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
                        <tr className="bg-slate-50/90 border-b border-slate-200">
                          <td colSpan={5} className="p-4">
                            <div className="text-xs font-bold text-slate-800 mb-2">
                              Rincian Refleksi Harian Avicenna Way: {teacher.name}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                              {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as DayOfWeek[]).map(
                                (d) => {
                                  const entry = activeWeekDaysMap[d];
                                  return (
                                    <div
                                      key={d}
                                      className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                        entry?.isFilled
                                          ? 'bg-white border-emerald-200 shadow-xs'
                                          : 'bg-slate-100/60 border-slate-200 text-slate-400'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between font-bold">
                                        <span
                                          className={
                                            entry?.isFilled ? 'text-emerald-900' : 'text-slate-400'
                                          }
                                        >
                                          {d}
                                        </span>
                                        <span className="text-[10px]">
                                          {entry?.isFilled ? '✓ Terisi' : 'Kosong'}
                                        </span>
                                      </div>
                                      {entry?.isFilled ? (
                                        <>
                                          <div className="text-[10px] font-semibold text-emerald-800">
                                            {entry.characterValue}
                                          </div>
                                          {entry.habitValue && (
                                            <div className="text-[9px] font-medium text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200 inline-block">
                                              {entry.habitValue}
                                            </div>
                                          )}
                                          <p className="text-[11px] text-slate-600 line-clamp-3 pt-0.5">
                                            {entry.reflection}
                                          </p>
                                          {entry.filledAt && (
                                            <div className="text-[9px] text-slate-400 font-mono pt-1">
                                              {entry.filledAt}
                                            </div>
                                          )}
                                        </>
                                      ) : (
                                        <p className="text-[11px] italic text-slate-400">
                                          Belum ada refleksi yang dicatat
                                        </p>
                                      )}
                                    </div>
                                  );
                                }
                              )}
                            </div>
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
