import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  FileText,
  Lock,
  PhoneCall,
  Radio,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { ReminderScheduleSettings, TeacherStaff } from '../types';
import { getStoredWaGatewayToken, saveWaGatewayToken } from '../services/storage';
import {
  formatIndonesianDateFull,
  getCutoffUnlockCountdown,
  getTodayDateISO,
} from '../utils/calendarStats';
import {
  createWhatsAppUrl,
  DEFAULT_CERTIFICATE_BODY,
  DEFAULT_CERTIFICATE_TITLE,
  DEFAULT_WA_APPRECIATION_TEMPLATE,
  DEFAULT_WA_DAILY_REMINDER_TEMPLATE,
  DEFAULT_WA_REMINDER_TEMPLATE,
  dispatchWhatsAppViaGateway,
  formatDisplayPhoneNumber,
  generateAdminDailySummaryMessage,
  getTeachersUnfilledOnDate,
  normalizeWhatsAppNumber,
} from '../utils/whatsapp';

interface ReminderScheduleSettingsModalProps {
  settings: ReminderScheduleSettings;
  teachers: TeacherStaff[];
  onSave: (newSettings: ReminderScheduleSettings) => void;
  onOpenDailyAutoWa: () => void;
  onClose: () => void;
}

export const ReminderScheduleSettingsModal: React.FC<
  ReminderScheduleSettingsModalProps
> = ({ settings, teachers, onSave, onOpenDailyAutoWa, onClose }) => {
  const [form, setForm] = useState<ReminderScheduleSettings>({
    ...settings,
    adminWhatsAppNumber: settings.adminWhatsAppNumber || settings.coordinatorContact || '',
    adminWhatsAppName: settings.adminWhatsAppName || 'Admin Utama Avicenna',
    autoSendAdminSummary:
      settings.autoSendAdminSummary !== undefined ? settings.autoSendAdminSummary : true,
    autoLockFilledLog:
      settings.autoLockFilledLog !== undefined ? settings.autoLockFilledLog : true,
    autoCloseAtCutoff:
      settings.autoCloseAtCutoff !== undefined ? settings.autoCloseAtCutoff : true,
    cutoffUnlockUntil: settings.cutoffUnlockUntil || '',
    cutoffUnlockDurationMinutes: settings.cutoffUnlockDurationMinutes || 120,
    cutoffUnlockBy: settings.cutoffUnlockBy || '',
    whatsappGatewayUrl: settings.whatsappGatewayUrl || '',
    waReminderTemplate: settings.waReminderTemplate || DEFAULT_WA_REMINDER_TEMPLATE,
    waDailyReminderTemplate:
      settings.waDailyReminderTemplate || DEFAULT_WA_DAILY_REMINDER_TEMPLATE,
    waAppreciationTemplate:
      settings.waAppreciationTemplate || DEFAULT_WA_APPRECIATION_TEMPLATE,
    certificateTitle: settings.certificateTitle || DEFAULT_CERTIFICATE_TITLE,
    certificateBodyText: settings.certificateBodyText || DEFAULT_CERTIFICATE_BODY,
  });
  const [gatewayToken, setGatewayToken] = useState<string>(getStoredWaGatewayToken());
  const [isSaved, setIsSaved] = useState(false);
  const [simulationTriggered, setSimulationTriggered] = useState(false);
  const [adminTestStatus, setAdminTestStatus] = useState<string | null>(null);
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!form.cutoffUnlockUntil) return;
    const timer = window.setInterval(() => {
      setLiveNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [form.cutoffUnlockUntil]);

  const cutoffCountdown = useMemo(
    () => getCutoffUnlockCountdown(form.cutoffUnlockUntil, liveNow),
    [form.cutoffUnlockUntil, liveNow]
  );

  const todayISO = getTodayDateISO();
  const todayLabel = formatIndonesianDateFull(todayISO);
  const unfilledToday = useMemo(
    () => getTeachersUnfilledOnDate(teachers, todayISO),
    [teachers, todayISO]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedAdminWa = normalizeWhatsAppNumber(
      form.adminWhatsAppNumber || form.coordinatorContact || ''
    );
    saveWaGatewayToken(gatewayToken);
    onSave({
      ...form,
      adminWhatsAppNumber: cleanedAdminWa,
      coordinatorContact: cleanedAdminWa || form.coordinatorContact,
    });
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  const handleRunSimulation = () => {
    setSimulationTriggered(true);
  };

  const handleSendAdminInfoTest = async () => {
    const cleanAdminWa = normalizeWhatsAppNumber(
      form.adminWhatsAppNumber || form.coordinatorContact || ''
    );
    if (!cleanAdminWa) {
      setAdminTestStatus('Isi terlebih dahulu Nomor WhatsApp Admin di atas.');
      return;
    }

    const summaryMsg = generateAdminDailySummaryMessage(teachers, todayISO, form);
    if (form.whatsappGatewayUrl?.trim()) {
      const res = await dispatchWhatsAppViaGateway(
        form.whatsappGatewayUrl.trim(),
        gatewayToken,
        cleanAdminWa,
        summaryMsg,
        cleanAdminWa
      );
      if (res.success) {
        setAdminTestStatus(
          `Berhasil mengirim info & rekap hari ini ke No. Admin WA (${formatDisplayPhoneNumber(cleanAdminWa)}) via Gateway!`
        );
        return;
      }
    }

    window.open(createWhatsAppUrl(cleanAdminWa, summaryMsg), '_blank', 'noopener,noreferrer');
    setAdminTestStatus(
      `Pesan info & rekap otomatis siap dikirim ke No. Admin WA (${formatDisplayPhoneNumber(cleanAdminWa)}).`
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-800 dark:text-emerald-400">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Pengaturan Jadwal, Auto-Lock, WA Otomatis &amp; Admin WA
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Atur penguncian otomatis logbook, pengingat WA guru belum isi, nomor Admin WA, dan template pesan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Otomatisasi Kunci Pengisian Daily Log */}
          <div className="bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  Otomatisasi Kunci Pengisian Daily Log (Avicenna Way &amp; 7 Habits)
                </h3>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-400">
                  Mematikan formulir pengisian secara otomatis ketika log sudah terisi atau batas waktu Jumat 17.00 WIB terlewati. Admin Utama tetap dapat membuka kunci bila diperlukan.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-700 rounded-lg p-3">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    Matikan Pengisian Otomatis Setelah Terisi
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Jika guru sudah mengisi pada suatu tanggal, form input otomatis terkunci agar tidak terjadi duplikasi atau salah baca status
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={form.autoLockFilledLog !== false}
                    onChange={(e) =>
                      setForm({ ...form, autoLockFilledLog: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-700 rounded-lg p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      Tutup Otomatis Setelah Batas Jumat 17.00 WIB
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Pekan yang sudah melewati Jumat pukul 17.00 WIB otomatis ditutup pengisiannya untuk user biasa
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={form.autoCloseAtCutoff !== false}
                      onChange={(e) =>
                        setForm({ ...form, autoCloseAtCutoff: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {form.autoCloseAtCutoff !== false && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-[11px]">
                      {cutoffCountdown.isActive ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                          <Unlock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Buka Kunci Aktif (s/d {cutoffCountdown.untilTimeLabel} WIB · Sisa{' '}
                            <span className="font-mono">{cutoffCountdown.remainingLabel}</span>)
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          Akses susulan melewati batas waktu saat ini terkunci untuk user.
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {cutoffCountdown.isActive ? (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              cutoffUnlockUntil: '',
                              cutoffUnlockBy: '',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Kunci Kembali</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              cutoffUnlockUntil: new Date(Date.now() + 120 * 60_000).toISOString(),
                              cutoffUnlockDurationMinutes: 120,
                              cutoffUnlockBy: 'Admin Utama',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                        >
                          <Unlock className="w-3 h-3" />
                          <span>Buka Kunci 120 Menit</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Nomor WhatsApp Admin Pengirim Info */}
          <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                  <PhoneCall className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Nomor WhatsApp Admin Pengirim Info Otomatis</span>
                </h3>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-400">
                  Menerima laporan harian guru yang belum mengisi dan tampil sebagai kontak info resmi
                </p>
              </div>
              <button
                type="button"
                onClick={handleSendAdminInfoTest}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold shrink-0"
              >
                <Send className="w-3 h-3" />
                <span>Kirim Info ke Admin WA</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nomor WhatsApp Admin Utama:
                </label>
                <input
                  type="text"
                  value={form.adminWhatsAppNumber || ''}
                  onChange={(e) =>
                    setForm({ ...form, adminWhatsAppNumber: e.target.value })
                  }
                  placeholder="Contoh: 081211223344 / 6281211223344"
                  className="w-full text-xs px-3 py-2 border border-emerald-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Pengirim / Admin WA:
                </label>
                <input
                  type="text"
                  value={form.adminWhatsAppName || ''}
                  onChange={(e) =>
                    setForm({ ...form, adminWhatsAppName: e.target.value })
                  }
                  placeholder="Contoh: Admin Utama Avicenna"
                  className="w-full text-xs px-3 py-2 border border-emerald-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(form.autoSendAdminSummary)}
                onChange={(e) =>
                  setForm({ ...form, autoSendAdminSummary: e.target.checked })
                }
                className="rounded border-emerald-400 text-emerald-700 focus:ring-emerald-500"
              />
              <span>
                Otomatis kirim ringkasan rekap harian &amp; daftar guru belum mengisi ke No. Admin WA
              </span>
            </label>

            {adminTestStatus && (
              <div className="text-[11px] bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 px-3 py-1.5 rounded-lg">
                {adminTestStatus}
              </div>
            )}
          </div>

          {/* Daily Reminder Setting */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  WA Otomatis Harian (Guru Belum Mengisi Hari Itu)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mendeteksi otomatis guru/staf yang belum mengisi pada tanggal hari ini (Senin – Jumat)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.autoReminderDaily}
                  onChange={(e) =>
                    setForm({ ...form, autoReminderDaily: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {form.autoReminderDaily && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  Jam Kirim Otomatis:
                </label>
                <input
                  type="time"
                  value={form.dailyReminderTime}
                  onChange={(e) =>
                    setForm({ ...form, dailyReminderTime: e.target.value })
                  }
                  className="text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">WIB</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDailyAutoWa();
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-lg text-xs font-bold shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim WA Hari Ini ({unfilledToday.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Optional WA HTTP Gateway / Webhook */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Radio className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Integrasi Webhook / Gateway WhatsApp (Opsional — Untuk Kirim Background)</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Isi URL API Gateway (misal Fonnte, Wablas, n8n, atau endpoint webhook sekolah) agar
              pengiriman berjalan otomatis tanpa membuka tab WhatsApp Web. Kosongkan untuk memakai
              antrean `wa.me`.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  URL Endpoint Gateway WA:
                </label>
                <input
                  type="url"
                  value={form.whatsappGatewayUrl || ''}
                  onChange={(e) =>
                    setForm({ ...form, whatsappGatewayUrl: e.target.value })
                  }
                  placeholder="https://api.fonnte.com/send"
                  className="w-full text-xs px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Token / API Key Gateway (Tersimpan Lokal Browser):
                </label>
                <input
                  type="password"
                  value={gatewayToken}
                  onChange={(e) => setGatewayToken(e.target.value)}
                  placeholder="Opsional (tidak disimpan ke Cloud publik)"
                  className="w-full text-xs px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Weekly Resume Setting */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Rekap &amp; Resume Mingguan Otomatis
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kompilasi mingguan: pisahkan 100% (Apresiasi) dan &lt;100% (Reminder)
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.autoWeeklyResume}
                  onChange={(e) =>
                    setForm({ ...form, autoWeeklyResume: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {form.autoWeeklyResume && (
              <div className="pt-2 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                    Hari Rekap:
                  </label>
                  <select
                    value={form.weeklyResumeDay}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        weeklyResumeDay: e.target.value as 'Jumat' | 'Sabtu',
                      })
                    }
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Jumat">Jumat Sore</option>
                    <option value="Sabtu">Sabtu Pagi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                    Pukul:
                  </label>
                  <input
                    type="time"
                    value={form.weeklyResumeTime}
                    onChange={(e) =>
                      setForm({ ...form, weeklyResumeTime: e.target.value })
                    }
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* School & Coordinator Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Sekolah:
              </label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Penanggung Jawab / Koordinator:
              </label>
              <input
                type="text"
                value={form.schoolCoordinatorName}
                onChange={(e) =>
                  setForm({ ...form, schoolCoordinatorName: e.target.value })
                }
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Customizable WA & Certificate Wording Section */}
          <div className="bg-amber-50/50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/70 rounded-xl p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/70 dark:border-amber-800/60 pb-2.5">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  <span>Setting Kata-Kata Teks WA &amp; Sertifikat Apresiasi</span>
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Sesuaikan kalimat pengingat WA guru, pesan apresiasi 100%, dan isi teks sertifikat.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    waReminderTemplate: DEFAULT_WA_REMINDER_TEMPLATE,
                    waDailyReminderTemplate: DEFAULT_WA_DAILY_REMINDER_TEMPLATE,
                    waAppreciationTemplate: DEFAULT_WA_APPRECIATION_TEMPLATE,
                    certificateTitle: DEFAULT_CERTIFICATE_TITLE,
                    certificateBodyText: DEFAULT_CERTIFICATE_BODY,
                  }))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 rounded-lg text-[11px] font-semibold shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Kata Default</span>
              </button>
            </div>

            <div className="text-[10px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 rounded-lg p-2 leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">Variabel Otomatis yang Dapat Dipakai:</strong>{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{nama}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{unit}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{jabatan}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{progres}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{hari_terisi}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{hari_kosong}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{pekan_aktif}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{tanggal}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{koordinator}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{admin_wa}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{judul_sertifikat}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{kalimat_sertifikat}'}</code>,{' '}
              <code className="text-emerald-800 dark:text-emerald-400">{'{link}'}</code>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Judul Utama Sertifikat Apresiasi 100%:
                </label>
                <input
                  type="text"
                  value={form.certificateTitle || ''}
                  onChange={(e) =>
                    setForm({ ...form, certificateTitle: e.target.value })
                  }
                  placeholder="Contoh: BINTANG AVICENNA WAY"
                  className="w-full text-xs px-3 py-2 border border-amber-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Kalimat Kutipan pada Sertifikat &amp; WA Sertifikat:
                </label>
                <textarea
                  rows={2}
                  value={form.certificateBodyText || ''}
                  onChange={(e) =>
                    setForm({ ...form, certificateBodyText: e.target.value })
                  }
                  className="w-full text-xs p-2.5 border border-amber-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Template Teks WA Apresiasi &amp; Sertifikat (100%):
                </label>
                <textarea
                  rows={4}
                  value={form.waAppreciationTemplate || ''}
                  onChange={(e) =>
                    setForm({ ...form, waAppreciationTemplate: e.target.value })
                  }
                  className="w-full text-xs p-2.5 border border-amber-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Template Teks WA Pengingat Mingguan / Personal Guru:
                </label>
                <textarea
                  rows={4}
                  value={form.waReminderTemplate || ''}
                  onChange={(e) =>
                    setForm({ ...form, waReminderTemplate: e.target.value })
                  }
                  className="w-full text-xs p-2.5 border border-amber-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Template Teks WA Otomatis Harian (Belum Isi Hari Ini):
                </label>
                <textarea
                  rows={4}
                  value={form.waDailyReminderTemplate || ''}
                  onChange={(e) =>
                    setForm({ ...form, waDailyReminderTemplate: e.target.value })
                  }
                  className="w-full text-xs p-2.5 border border-amber-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Live Daily Detection Preview */}
          <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 block">
                  Deteksi Real-Time Guru Belum Isi Hari Ini ({todayLabel})
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  Cek langsung daftar penerima reminder WA otomatis hari ini
                </span>
              </div>
              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Cek Hari Ini</span>
              </button>
            </div>

            {simulationTriggered && (
              <div className="mt-2.5 p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-emerald-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-400 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Jadwal: Pukul {form.dailyReminderTime} WIB · Terdeteksi{' '}
                      {unfilledToday.length} guru/staf belum mengisi hari ini
                    </span>
                  </span>
                </div>
                {unfilledToday.length > 0 && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Daftar: {unfilledToday.map((t) => t.name).join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Footer Save */}
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaved}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-sm"
            >
              {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Tersimpan!' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
