import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle,
  ChevronRight,
  PhoneCall,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ReminderScheduleSettings, TeacherStaff } from '../types';
import { formatIndonesianDateFull, getTodayDateISO } from '../utils/calendarStats';
import { getStoredWaGatewayToken } from '../services/storage';
import {
  createWhatsAppUrl,
  dispatchWhatsAppViaGateway,
  formatDisplayPhoneNumber,
  generateAdminDailySummaryMessage,
  generateDailyUnfilledReminderMessage,
  generatePersonalReminderMessage,
  getCompletionStats,
  getMissedDays,
  getTeachersUnfilledOnDate,
  normalizeWhatsAppNumber,
} from '../utils/whatsapp';

interface BatchReminderModalProps {
  teachers: TeacherStaff[];
  settings: ReminderScheduleSettings;
  onClose: () => void;
  onReminderSent: (teacherId: string) => void;
  onAutoDispatchTodayCompleted?: (sentCount: number, dateISO: string) => void;
  coordinatorName: string;
  initialMode?: 'today' | 'weekly';
}

export const BatchReminderModal: React.FC<BatchReminderModalProps> = ({
  teachers,
  settings,
  onClose,
  onReminderSent,
  onAutoDispatchTodayCompleted,
  coordinatorName,
  initialMode = 'today',
}) => {
  const todayISO = getTodayDateISO();
  const todayLabel = formatIndonesianDateFull(todayISO);

  const [activeMode, setActiveMode] = useState<'today' | 'weekly'>(initialMode);
  const [customInfoNote, setCustomInfoNote] = useState<string>('');
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [isAutoDispatching, setIsAutoDispatching] = useState<boolean>(false);
  const [autoDispatchStatus, setAutoDispatchStatus] = useState<string | null>(null);
  const [adminInfoSentNotice, setAdminInfoSentNotice] = useState<string | null>(null);

  const unfilledToday = useMemo(
    () => getTeachersUnfilledOnDate(teachers, todayISO),
    [teachers, todayISO]
  );

  const incompleteWeekly = useMemo(
    () => teachers.filter((t) => !getCompletionStats(t).is100Percent),
    [teachers]
  );

  const activeList = activeMode === 'today' ? unfilledToday : incompleteWeekly;
  const adminWaNumber = normalizeWhatsAppNumber(
    settings.adminWhatsAppNumber || settings.coordinatorContact || ''
  );
  const gatewayUrl = (settings.whatsappGatewayUrl || '').trim();
  const gatewayToken = getStoredWaGatewayToken();

  const sentCount = activeList.filter((t) => sentMap[t.id]).length;
  const totalTarget = activeList.length;

  const buildMessageForTeacher = (teacher: TeacherStaff): string => {
    if (activeMode === 'today') {
      return generateDailyUnfilledReminderMessage(
        teacher,
        todayISO,
        settings.adminWhatsAppName || coordinatorName,
        adminWaNumber,
        customInfoNote.trim() || undefined,
        settings
      );
    }
    return generatePersonalReminderMessage(
      teacher,
      settings.adminWhatsAppName || coordinatorName,
      'friendly',
      customInfoNote.trim() || undefined,
      adminWaNumber,
      settings
    );
  };

  const handleSendSingle = async (teacher: TeacherStaff) => {
    const msg = buildMessageForTeacher(teacher);

    if (gatewayUrl) {
      const res = await dispatchWhatsAppViaGateway(
        gatewayUrl,
        gatewayToken,
        teacher.phoneNumber,
        msg,
        adminWaNumber
      );
      if (res.success) {
        onReminderSent(teacher.id);
        setSentMap((prev) => ({ ...prev, [teacher.id]: true }));
        setAutoDispatchStatus(res.message);
        return;
      }
    }

    const url = createWhatsAppUrl(teacher.phoneNumber, msg);
    onReminderSent(teacher.id);
    setSentMap((prev) => ({ ...prev, [teacher.id]: true }));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSendNextUnsent = () => {
    const next = activeList.find((t) => !sentMap[t.id]);
    if (next) {
      handleSendSingle(next);
    }
  };

  const handleSendAdminSummary = async () => {
    if (!adminWaNumber) {
      setAdminInfoSentNotice(
        'Nomor WhatsApp Admin belum diatur. Isi di menu Pengaturan Jadwal & Admin WA.'
      );
      return;
    }

    const summaryMsg = generateAdminDailySummaryMessage(
      teachers,
      todayISO,
      settings,
      customInfoNote.trim() || undefined
    );

    if (gatewayUrl) {
      const res = await dispatchWhatsAppViaGateway(
        gatewayUrl,
        gatewayToken,
        adminWaNumber,
        summaryMsg,
        adminWaNumber
      );
      if (res.success) {
        setAdminInfoSentNotice(
          `Info & Rekap otomatis terkirim ke No. Admin WA (${formatDisplayPhoneNumber(adminWaNumber)}) via Gateway!`
        );
        return;
      }
    }

    const waUrl = createWhatsAppUrl(adminWaNumber, summaryMsg);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setAdminInfoSentNotice(
      `Pesan Info & Rekap otomatis disiapkan ke No. Admin WA (${formatDisplayPhoneNumber(adminWaNumber)}).`
    );
  };

  const handleAutoDispatchAllToday = async () => {
    if (activeList.length === 0) return;

    if (!gatewayUrl) {
      // Browser wa.me mode: open next unsent directly to avoid browser popup blocker
      handleSendNextUnsent();
      setAutoDispatchStatus(
        'Mode WhatsApp Web: membuka pengingat guru berikutnya. Hubungkan URL Gateway WA di Pengaturan Jadwal untuk kirim latar belakang tanpa klik satu per satu.'
      );
      return;
    }

    setIsAutoDispatching(true);
    setAutoDispatchStatus(`Memulai pengiriman otomatis ke ${activeList.length} guru/staf...`);
    let successCount = 0;

    for (let i = 0; i < activeList.length; i++) {
      const t = activeList[i];
      if (sentMap[t.id]) continue;
      setAutoDispatchStatus(`Mengirim (${i + 1}/${activeList.length}): ${t.name}...`);
      const msg = buildMessageForTeacher(t);
      const res = await dispatchWhatsAppViaGateway(
        gatewayUrl,
        gatewayToken,
        t.phoneNumber,
        msg,
        adminWaNumber
      );
      if (res.success) {
        successCount += 1;
        onReminderSent(t.id);
        setSentMap((prev) => ({ ...prev, [t.id]: true }));
      }
    }

    if (settings.autoSendAdminSummary && adminWaNumber) {
      const summaryMsg = generateAdminDailySummaryMessage(
        teachers,
        todayISO,
        settings,
        customInfoNote.trim() || undefined
      );
      await dispatchWhatsAppViaGateway(
        gatewayUrl,
        gatewayToken,
        adminWaNumber,
        summaryMsg,
        adminWaNumber
      );
    }

    setIsAutoDispatching(false);
    setAutoDispatchStatus(
      `Selesai! ${successCount} pengingat WA otomatis berhasil dikirim${
        settings.autoSendAdminSummary && adminWaNumber ? ' & laporan dikirim ke No. Admin WA.' : '.'
      }`
    );
    onAutoDispatchTodayCompleted?.(successCount, todayISO);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Pusat WA Otomatis Harian &amp; Reminder Massal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deteksi otomatis guru/staf belum mengisi hari ini ({todayLabel}) &amp; kirim info No. Admin WA
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs + Admin WA Control */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveMode('today')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                  activeMode === 'today'
                    ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Belum Isi Hari Ini ({unfilledToday.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('weekly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeMode === 'weekly'
                    ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Belum 100% Pekan Ini ({incompleteWeekly.length})
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold ${
                  gatewayUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Radio className="w-3 h-3" />
                {gatewayUrl ? 'Gateway WA Otomatis Aktif' : 'Mode WhatsApp Web (wa.me)'}
              </span>
            </div>
          </div>

          {/* Admin WA Info Sender Strip */}
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>
                  No. Admin WA Pengirim Info:{' '}
                  <span className="font-mono">
                    {adminWaNumber ? formatDisplayPhoneNumber(adminWaNumber) : 'Belum Diatur'}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90">
                Admin WA ({settings.adminWhatsAppName || 'Admin Utama'}) menerima ringkasan laporan
                harian &amp; tercantum sebagai kontak info pada setiap pesan guru.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSendAdminSummary}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-xs shrink-0 transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Kirim Info &amp; Rekap ke Admin WA</span>
            </button>
          </div>

          {/* Optional Admin Info / Broadcast Note */}
          <div>
            <input
              type="text"
              value={customInfoNote}
              onChange={(e) => setCustomInfoNote(e.target.value)}
              placeholder="Info tambahan dari Admin WA (opsional, misal: Mohon isi sebelum rapat pukul 16.00 WIB)..."
              className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {adminInfoSentNotice && (
            <div className="text-[11px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 px-3 py-1.5 rounded-lg font-medium border border-emerald-200 dark:border-emerald-800/60">
              {adminInfoSentNotice}
            </div>
          )}
          {autoDispatchStatus && (
            <div className="text-[11px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 px-3 py-1.5 rounded-lg font-medium">
              {autoDispatchStatus}
            </div>
          )}
        </div>

        {/* Progress Strip */}
        <div className="px-6 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span>
              {activeMode === 'today'
                ? `Antrean Belum Isi (${todayLabel}):`
                : 'Antrean Pekan Ini:'}
            </span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {sentCount} / {totalTarget} Guru
            </span>
          </div>

          {totalTarget > 0 && sentCount < totalTarget && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAutoDispatching}
                onClick={handleAutoDispatchAllToday}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#20bd5a] disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {gatewayUrl
                    ? isAutoDispatching
                      ? 'Mengirim Otomatis...'
                      : `Kirim Otomatis Semua (${totalTarget - sentCount})`
                    : 'Kirim Antrean Berikutnya'}
                </span>
                {!gatewayUrl && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>

        {/* List of Target Teachers */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {activeList.length === 0 ? (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
              <CheckCircle className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeMode === 'today'
                  ? `Semua Guru & Staf Sudah Mengisi Hari Ini (${todayLabel})!`
                  : 'Luar Biasa! Semua Sudah 100% Pekan Ini'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tidak ada guru atau staf yang membutuhkan pengingat pada kategori ini.
              </p>
            </div>
          ) : (
            activeList.map((teacher) => {
              const stats = getCompletionStats(teacher);
              const missed = getMissedDays(teacher);
              const isSent = Boolean(sentMap[teacher.id]);

              return (
                <div
                  key={teacher.id}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    isSent
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{teacher.name}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">· {teacher.unit}</span>
                      {isSent && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 rounded">
                          <CheckCircle className="w-3 h-3" /> Terkirim
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{formatDisplayPhoneNumber(teacher.phoneNumber)}</span>
                      <span>·</span>
                      <span className="text-amber-700 dark:text-amber-400 font-semibold font-sans">
                        Pekan ini: {stats.percentage}% ({stats.filledCount}/5 hari)
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 flex-wrap">
                      {activeMode === 'today' ? (
                        <>
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">
                            Belum mengisi hari ini ({todayLabel})
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-400 dark:text-slate-500">Belum isi:</span>
                          <span className="font-semibold text-amber-800 dark:text-amber-300">
                            {missed.join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendSingle(teacher)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      isSent
                        ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
                        : 'bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isSent
                        ? 'Kirim Ulang'
                        : activeMode === 'today'
                        ? 'Kirim WA Hari Ini'
                        : 'Kirim WA'}
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Pesan mencantumkan tanggal aktif dan kontak Admin WA (
            {adminWaNumber ? formatDisplayPhoneNumber(adminWaNumber) : '-'}) secara otomatis.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
