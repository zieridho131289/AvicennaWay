import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MessageCircle,
  Plus,
  Sparkles,
  TrendingUp,
  User,
  UserCheck,
} from 'lucide-react';
import { DayOfWeek, TeacherStaff } from '../types';
import {
  formatIndonesianDateFull,
  getActiveWeekRangeLabel,
  getCalendarMonthGrid,
  getCurrentMonthKey,
  getIndonesianMonthLabel,
  getTeacherActiveWeekDays,
  getTeacherMonthlyRecap,
  getTeacherMultiMonthTrend,
  getTodayDateISO,
  shiftMonthKey,
} from '../utils/calendarStats';
import {
  createWhatsAppUrl,
  formatDisplayPhoneNumber,
  generatePersonalReminderMessage,
  getCompletionStats,
  getMissedDays,
} from '../utils/whatsapp';

interface TeacherPersonalProgressViewProps {
  teachers: TeacherStaff[];
  selectedTeacherId: string;
  onSelectTeacherId: (id: string) => void;
  onOpenQuickLog: (teacherId: string, dayOrDate?: DayOfWeek | string) => void;
  onOpenAppreciation: (teacher: TeacherStaff) => void;
  schoolName: string;
  isAdmin?: boolean;
  onEditTeacher?: (teacher: TeacherStaff) => void;
}

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const TeacherPersonalProgressView: React.FC<TeacherPersonalProgressViewProps> = ({
  teachers,
  selectedTeacherId,
  onSelectTeacherId,
  onOpenQuickLog,
  onOpenAppreciation,
  isAdmin,
  onEditTeacher,
}) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey());
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const currentTeacher =
    teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  const monthlyRecap = useMemo(
    () =>
      currentTeacher
        ? getTeacherMonthlyRecap(currentTeacher, selectedMonthKey)
        : null,
    [currentTeacher, selectedMonthKey]
  );

  const multiMonthTrend = useMemo(
    () =>
      currentTeacher
        ? getTeacherMultiMonthTrend(currentTeacher, selectedMonthKey, 6)
        : [],
    [currentTeacher, selectedMonthKey]
  );

  const calendarCells = useMemo(
    () => getCalendarMonthGrid(selectedMonthKey),
    [selectedMonthKey]
  );

  if (!currentTeacher || !monthlyRecap) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Belum ada data guru terdaftar.
      </div>
    );
  }

  const stats = getCompletionStats(currentTeacher);
  const missedDays = getMissedDays(currentTeacher);
  const activeWeekDaysMap = getTeacherActiveWeekDays(currentTeacher);
  const activeWeekLabel = getActiveWeekRangeLabel();
  const is100 = stats.is100Percent;
  const todayISO = getTodayDateISO();

  const handleSelfReminderWhatsApp = () => {
    const msg = generatePersonalReminderMessage(
      currentTeacher,
      'Sistem Portal Daily Log',
      'encouraging'
    );
    const url = createWhatsAppUrl(currentTeacher.phoneNumber, msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Compute SVG points for 6-month trend line
  const chartW = 520;
  const chartH = 190;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const trendPoints = multiMonthTrend.map((m, idx) => {
    const slotW = plotW / Math.max(1, multiMonthTrend.length);
    const cx = padLeft + slotW * idx + slotW / 2;
    const cy = padTop + plotH - (m.percentage / 100) * plotH;
    return { ...m, cx, cy, slotW };
  });

  const polylineStr = trendPoints.map((p) => `${p.cx},${p.cy}`).join(' ');
  const activeHoverPoint =
    hoveredTrendIdx !== null && trendPoints[hoveredTrendIdx]
      ? trendPoints[hoveredTrendIdx]
      : trendPoints[trendPoints.length - 1];

  return (
    <div className="space-y-6">
      {/* Teacher Profile Switcher & Month Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0">
              {currentTeacher.name
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0])
                .join('')}
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>Portal Progres &amp; Rekapitulasi Bulanan Guru</span>
                <span>·</span>
                <span className="font-semibold text-emerald-800">{currentTeacher.unit}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                {currentTeacher.name}
              </h2>
              <div className="text-xs text-slate-500 font-mono flex items-center gap-2 flex-wrap">
                <span>NIP: {currentTeacher.nip || '-'}</span>
                <span>·</span>
                <span>WA: {formatDisplayPhoneNumber(currentTeacher.phoneNumber)}</span>
                {isAdmin && onEditTeacher && (
                  <>
                    <span>·</span>
                    <button
                      onClick={() => onEditTeacher(currentTeacher)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950 hover:underline font-sans"
                      title="Edit Identitas Full (Nama, NIP, Jabatan, Unit, No. WhatsApp, Email)"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Edit Identitas Guru</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <label className="text-xs text-slate-500 font-medium hidden md:inline">
              Pilih Nama Guru:
            </label>
            <select
              value={currentTeacher.id}
              onChange={(e) => onSelectTeacherId(e.target.value)}
              className="text-xs px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.unit})
                </option>
              ))}
            </select>

            <button
              onClick={() => onOpenQuickLog(currentTeacher.id, todayISO)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Isi Logbook</span>
            </button>
          </div>
        </div>

        {/* Month Filter Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <span>Periode Rekapitulasi Bulanan:</span>
            <strong className="text-slate-900">{monthlyRecap.monthLabel}</strong>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, -1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonthKey}
              onChange={(e) => {
                if (e.target.value) setSelectedMonthKey(e.target.value);
              }}
              className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => setSelectedMonthKey(shiftMonthKey(selectedMonthKey, 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonthKey(getCurrentMonthKey())}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
            >
              Bulan Ini
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards: Weekly + Monthly Recap + Missed Days + Award */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Rekap Bulanan */}
        <div className="p-5 bg-white rounded-2xl border border-emerald-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Capaian {monthlyRecap.monthLabel}</span>
            <BarChart3 className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono tabular-nums text-emerald-800">
                {monthlyRecap.percentage}%
              </span>
              <span className="text-xs text-slate-500">
                ({monthlyRecap.filledCount}/{monthlyRecap.totalWorkingDays} hari kerja)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden">
              <div
                className="h-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-700"
                style={{ width: `${monthlyRecap.percentage}%` }}
              />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            Total <strong className="text-slate-700">{monthlyRecap.filledCount} entri</strong> tercatat di bulan ini
          </div>
        </div>

        {/* Card 2: Kepatuhan Pekan Ini */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Pekan Aktif ({activeWeekLabel})</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900">
                {stats.percentage}%
              </span>
              <span className="text-xs text-slate-500">
                ({stats.filledCount}/5 hari)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden">
              <div
                className={`h-2.5 rounded-full transition-all duration-700 ${
                  is100
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                    : 'bg-emerald-600'
                }`}
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500">
            {is100 ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tuntas sempurna 100%
              </span>
            ) : (
              <span className="text-amber-700 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Sisa {missedDays.length} hari belum diisi
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Hari Belum Terisi */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Hari Pekan Ini Belum Terisi</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            {missedDays.length === 0 ? (
              <div className="py-2 text-emerald-700 font-bold text-xs flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Semua hari pekan ini tercatat rapi</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 py-1">
                {missedDays.map((d) => {
                  const slotDate = activeWeekDaysMap[d]?.date || d;
                  return (
                    <button
                      key={d}
                      onClick={() => onOpenQuickLog(currentTeacher.id, slotDate)}
                      className="px-2 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-semibold hover:bg-amber-100 transition-colors flex items-center gap-1"
                      title={`Klik untuk isi hari ${d} (${slotDate})`}
                    >
                      <span>{d}</span>
                      <Plus className="w-3 h-3 text-amber-700" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            Klik hari atau pilih tanggal pada kalender di bawah
          </div>
        </div>

        {/* Card 4: Status Penghargaan */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Status Penghargaan</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            {is100 ? (
              <div>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-lg inline-block">
                  🌟 Bintang Teladan Avicenna Way
                </span>
                <p className="text-[11px] text-slate-600 mt-1.5">
                  Piagam digital &amp; video apresiasi aktif.
                </p>
              </div>
            ) : (
              <div>
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                  Sedang Berprogres
                </span>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Lengkapi pekan berjalan untuk membuka piagam.
                </p>
              </div>
            )}
          </div>
          <div className="mt-3">
            {is100 ? (
              <button
                onClick={() => onOpenAppreciation(currentTeacher)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Buka Piagam Apresiasi</span>
              </button>
            ) : (
              <button
                onClick={handleSelfReminderWhatsApp}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Kirim Link WA Saya</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* REPORT GRAFIK PENGISIAN PER GURU (Saat Memilih Nama Guru) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 6-Month Teacher Trend Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>Grafik Tren Pengisian 6 Bulan Terakhir — {currentTeacher.name}</span>
              </h3>
              <p className="text-xs text-slate-500">
                Arahkan kursor atau klik batang bulan untuk melihat detail rekapitulasi bulanan
              </p>
            </div>
            {activeHoverPoint && (
              <div className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 px-2.5 py-1 rounded-lg font-medium shrink-0">
                <span className="font-bold">{activeHoverPoint.monthLabel}:</span>{' '}
                <span className="font-mono font-bold">{activeHoverPoint.percentage}%</span> (
                {activeHoverPoint.filledCount}/{activeHoverPoint.totalWorkingDays} hari)
              </div>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full min-w-[380px] h-48 select-none"
              role="img"
              aria-label={`Grafik tren pengisian bulanan ${currentTeacher.name}`}
            >
              <defs>
                <linearGradient id="teacherBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.65" />
                </linearGradient>
                <linearGradient id="teacherBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d97706" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.85" />
                </linearGradient>
              </defs>

              {/* Y Axis Grid Lines */}
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padTop + plotH - (tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[9px] font-mono"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {trendPoints.map((pt, idx) => {
                const barW = Math.min(42, pt.slotW * 0.56);
                const barH = Math.max(3, (pt.percentage / 100) * plotH);
                const barX = pt.cx - barW / 2;
                const barY = padTop + plotH - barH;
                const isSelectedMonth = pt.monthKey === selectedMonthKey;

                return (
                  <g
                    key={pt.monthKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredTrendIdx(idx)}
                    onMouseLeave={() => setHoveredTrendIdx(null)}
                    onClick={() => setSelectedMonthKey(pt.monthKey)}
                  >
                    <rect
                      x={barX}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={
                        isSelectedMonth
                          ? 'url(#teacherBarActiveGrad)'
                          : 'url(#teacherBarGrad)'
                      }
                      opacity={hoveredTrendIdx === idx || isSelectedMonth ? 1 : 0.85}
                    />
                    <text
                      x={pt.cx}
                      y={barY - 5}
                      textAnchor="middle"
                      className={`text-[9px] font-mono font-bold ${
                        isSelectedMonth ? 'fill-amber-700' : 'fill-emerald-800'
                      }`}
                    >
                      {pt.percentage}%
                    </text>
                    <text
                      x={pt.cx}
                      y={chartH - 12}
                      textAnchor="middle"
                      className={`text-[10px] font-semibold ${
                        isSelectedMonth ? 'fill-slate-900' : 'fill-slate-500'
                      }`}
                    >
                      {pt.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Trend Overlay Line */}
              {trendPoints.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />
              )}

              {/* Dots */}
              {trendPoints.map((pt, idx) => (
                <circle
                  key={`dot-${pt.monthKey}`}
                  cx={pt.cx}
                  cy={pt.cy}
                  r={hoveredTrendIdx === idx || pt.monthKey === selectedMonthKey ? 4.5 : 3}
                  fill="#ffffff"
                  stroke={pt.monthKey === selectedMonthKey ? '#d97706' : '#0f766e'}
                  strokeWidth="2"
                  className="pointer-events-none"
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Right: Weekly Breakdown in Selected Month + Values/Habits */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Rekap Pekan {monthlyRecap.monthLabel}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Distribusi pengisian per pekan kalender &amp; nilai karakter dominan
            </p>

            <div className="space-y-2.5">
              {monthlyRecap.weeklyBuckets.map((wb) => (
                <div key={wb.weekLabel} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {wb.weekLabel}{' '}
                      <span className="text-[11px] font-normal text-slate-400">
                        ({wb.rangeLabel})
                      </span>
                    </span>
                    <span className="font-mono font-bold text-emerald-800">
                      {wb.filledCount}/{wb.targetCount} hari ({wb.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        wb.percentage === 100
                          ? 'bg-emerald-600'
                          : wb.percentage > 0
                          ? 'bg-amber-500'
                          : 'bg-slate-200'
                      }`}
                      style={{ width: `${wb.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-slate-800">
              Nilai Karakter &amp; 7 Habits Terpilih ({monthlyRecap.monthLabel}):
            </div>
            {monthlyRecap.valueBreakdown.length === 0 &&
            monthlyRecap.habitBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                Belum ada pengisian tercatat pada bulan {monthlyRecap.monthLabel}.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {monthlyRecap.valueBreakdown.slice(0, 3).map((v) => (
                  <span
                    key={v.name}
                    className="text-[10px] font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-md"
                  >
                    {v.name.split('(')[0].trim()} · {v.count}x
                  </span>
                ))}
                {monthlyRecap.habitBreakdown.slice(0, 2).map((h) => (
                  <span
                    key={h.name}
                    className="text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md"
                  >
                    {h.name.split('(')[0].trim()} · {h.count}x
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Monthly Calendar Recap + Detailed Monthly Logbook Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Calendar Grid */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Kalender Kehadiran Logbook
              </h3>
              <p className="text-xs text-slate-500">
                Klik tanggal di kalender untuk mengisi atau mengubah catatan
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
              {monthlyRecap.monthLabel}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 pt-1">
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

            {calendarCells.map((cell) => {
              const log = monthlyRecap.logsByDate[cell.dateStr];
              const isFilled = Boolean(log?.isFilled);
              const isToday = cell.dateStr === todayISO;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => onOpenQuickLog(currentTeacher.id, cell.dateStr)}
                  title={`${formatIndonesianDateFull(cell.dateStr)}${
                    isFilled ? ` — ${log.characterValue || 'Terisi'} (Klik untuk edit)` : ' — Klik untuk isi logbook'
                  }`}
                  className={`h-11 rounded-lg border text-xs flex flex-col items-center justify-center transition-all ${
                    isFilled
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold hover:bg-emerald-100'
                      : !cell.inCurrentMonth
                      ? 'bg-slate-50/40 border-transparent text-slate-300 hover:bg-slate-100'
                      : cell.isWeekend
                      ? 'bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'
                  } ${isToday ? 'ring-2 ring-amber-400' : ''}`}
                >
                  <span className="leading-none tabular-nums">{cell.dayNumber}</span>
                  {isFilled ? (
                    <span className="text-[9px] text-emerald-700 leading-none mt-1">✓</span>
                  ) : cell.inCurrentMonth && !cell.isWeekend ? (
                    <span className="text-[9px] text-slate-300 leading-none mt-1">+</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Detailed Monthly Logbook Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Rincian Rekapitulasi Logbook — {monthlyRecap.monthLabel}
              </h3>
              <p className="text-xs text-slate-500">
                Daftar lengkap seluruh catatan harian {currentTeacher.name} pada bulan terpilih
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenQuickLog(currentTeacher.id, todayISO)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Tanggal</span>
            </button>
          </div>

          {monthlyRecap.filledLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 px-4">
              <Calendar className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-600">
                Belum ada logbook tercatat pada bulan {monthlyRecap.monthLabel}.
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
                Klik salah satu tanggal di kalender atau tombol di bawah untuk mulai mengisi.
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenQuickLog(
                    currentTeacher.id,
                    monthlyRecap.workingDates[0] || todayISO
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Isi Logbook {monthlyRecap.monthLabel}</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Tanggal &amp; Hari</th>
                    <th className="py-2.5 px-3">Nilai &amp; 7 Habits</th>
                    <th className="py-2.5 px-3">Refleksi</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyRecap.filledLogs.map((log) => (
                    <tr key={log.date} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 align-top whitespace-nowrap">
                        <div className="font-bold text-slate-900">{log.dayLabel}</div>
                        <div className="text-[11px] font-mono text-slate-500">{log.date}</div>
                        {log.filledAt && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {log.filledAt.split(' ')[1] || ''} WIB
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top min-w-[160px]">
                        <div className="font-semibold text-emerald-800 leading-snug">
                          {log.characterValue || '-'}
                        </div>
                        {log.habitValue && (
                          <span className="inline-block mt-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                            {log.habitValue}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top text-slate-600 leading-relaxed min-w-[190px]">
                        <p className="line-clamp-3">{log.reflection || '-'}</p>
                        {log.notes && (
                          <p className="text-[10px] text-slate-400 mt-1 italic">
                            Catatan: {log.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top text-right">
                        <button
                          type="button"
                          onClick={() => onOpenQuickLog(currentTeacher.id, log.date)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] border border-emerald-200 transition-colors"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 5-Day Interactive Timeline & Log Cards (Pekan Berjalan) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Catatan Pengisian Pekan Aktif ({activeWeekLabel})
            </h3>
            <p className="text-xs text-slate-500">
              Senin – Jumat kalender aktif · Refleksi Nilai Avicenna Way dan 7 Habits
            </p>
          </div>

          <button
            onClick={() => onOpenQuickLog(currentTeacher.id, todayISO)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Isi Logbook Hari Ini</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as DayOfWeek[]).map((day) => {
            const entry = activeWeekDaysMap[day];
            const isFilled = entry?.isFilled;

            return (
              <div
                key={day}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  isFilled
                    ? 'bg-white border-emerald-300 shadow-2xs hover:border-emerald-400'
                    : 'bg-slate-50/70 border-dashed border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{day}</span>
                      {entry?.date && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {entry.date}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isFilled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isFilled ? 'Terisi ✓' : 'Belum'}
                    </span>
                  </div>

                  {isFilled ? (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold text-emerald-900 leading-tight">
                        {entry.characterValue || 'Nilai Avicenna'}
                      </div>
                      {entry.habitValue && (
                        <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded leading-tight">
                          {entry.habitValue}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-600 line-clamp-4 leading-relaxed">
                        {entry.reflection}
                      </p>
                    </div>
                  ) : (
                    <div className="py-4 text-center">
                      <p className="text-[11px] text-slate-400 italic">
                        Belum ada catatan refleksi
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100">
                  {isFilled ? (
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{entry.filledAt ? entry.filledAt.split(' ')[1] : ''} WIB</span>
                      <button
                        onClick={() => onOpenQuickLog(currentTeacher.id, entry.date || day)}
                        className="text-emerald-700 hover:underline font-sans font-semibold"
                      >
                        Edit
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => onOpenQuickLog(currentTeacher.id, entry?.date || day)}
                      className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Isi {day}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
