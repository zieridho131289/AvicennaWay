import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderDown,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { getAccessToken, googleSignIn } from '../services/firebaseAuth';
import {
  createMasterGoogleSpreadsheet,
  FullAppDatabasePayload,
  generateMasterAppsScriptCode,
  loadFullMasterSpreadsheet,
  MASTER_SHEET_TABS,
  pullMasterFromAppsScript,
  pushMasterToAppsScript,
  syncFullMasterSpreadsheet,
} from '../services/googleSheets';
import {
  AvicennaValueItem,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
} from '../types';

interface GoogleSheetsModalProps {
  config: GoogleSheetsConfig;
  teachers: TeacherStaff[];
  schoolIdentity: SchoolIdentity;
  avicennaValues: AvicennaValueItem[];
  habits: HabitItem[];
  settings: ReminderScheduleSettings;
  registeredAdmins: RegisteredAdmin[];
  onSaveConfig: (newConfig: GoogleSheetsConfig) => Promise<void> | void;
  onApplyImportedData: (imported: Partial<FullAppDatabasePayload>) => Promise<void> | void;
  onPushAllToCloud?: () => Promise<void> | void;
  onClose: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  config,
  teachers,
  schoolIdentity,
  avicennaValues,
  habits,
  settings,
  registeredAdmins,
  onSaveConfig,
  onApplyImportedData,
  onPushAllToCloud,
  onClose,
}) => {
  const [spreadsheetId, setSpreadsheetId] = useState(config.spreadsheetId);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState(config.spreadsheetUrl);
  const [appsScriptUrl, setAppsScriptUrl] = useState(config.appsScriptWebAppUrl || '');
  const [autoSync, setAutoSync] = useState(config.autoSyncOnSubmit);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<'info' | 'success' | 'error'>('info');
  const [isLoading, setIsLoading] = useState(false);
  const [showAppsScriptCode, setShowAppsScriptCode] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<'push' | 'pull' | null>(null);

  const fullPayload: FullAppDatabasePayload = {
    teachers,
    schoolIdentity,
    avicennaValues,
    habits,
    settings,
    registeredAdmins,
  };

  const handleUrlChange = (val: string) => {
    setSpreadsheetUrl(val);
    const match = val.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      setSpreadsheetId(match[1]);
    } else if (!val.includes('/')) {
      setSpreadsheetId(val);
    }
  };

  const ensureGoogleToken = async (): Promise<boolean> => {
    const existing = await getAccessToken();
    if (existing) return true;
    setStatusType('info');
    setStatusMessage('Membuka login Google untuk mengizinkan akses Master Google Spreadsheet...');
    const res = await googleSignIn();
    return !!res?.accessToken;
  };

  const handleSaveSettings = async () => {
    setIsLoading(true);
    const cleanId = spreadsheetId.trim();
    const cleanScript = appsScriptUrl.trim();
    const updated: GoogleSheetsConfig = {
      ...config,
      spreadsheetId: cleanId,
      spreadsheetUrl:
        spreadsheetUrl.trim() ||
        (cleanId ? `https://docs.google.com/spreadsheets/d/${cleanId}/edit` : ''),
      appsScriptWebAppUrl: cleanScript || undefined,
      autoSyncOnSubmit: autoSync,
      connected: !!cleanId || !!cleanScript,
    };

    try {
      await onSaveConfig(updated);
      let syncedMsg = 'Konfigurasi Master Google Spreadsheet disimpan ke Cloud & semua browser!';

      if (cleanScript) {
        const scriptRes = await pushMasterToAppsScript(cleanScript, fullPayload);
        if (scriptRes.success) {
          syncedMsg =
            'Konfigurasi tersimpan & seluruh data (Guru, Admin Dummy, Logbook) langsung disinkronkan ke Spreadsheet!';
          await onSaveConfig({ ...updated, lastSyncedAt: new Date().toLocaleTimeString('id-ID') });
        }
      } else if (cleanId) {
        const token = await getAccessToken();
        if (token) {
          const sheetRes = await syncFullMasterSpreadsheet(cleanId, fullPayload);
          if (sheetRes.success) {
            syncedMsg = sheetRes.message;
            await onSaveConfig({ ...updated, lastSyncedAt: new Date().toLocaleTimeString('id-ID') });
          }
        }
      }

      if (onPushAllToCloud) {
        await onPushAllToCloud();
      }

      setStatusType('success');
      setStatusMessage(syncedMsg);
    } catch (e: any) {
      setStatusType('error');
      setStatusMessage(e.message || 'Gagal menyimpan konfigurasi Spreadsheet');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateMasterSheet = async () => {
    setIsLoading(true);
    setStatusType('info');
    setStatusMessage('Membuat Master Google Spreadsheet (6 Tab Database) di Google Drive...');
    try {
      const hasToken = await ensureGoogleToken();
      if (!hasToken) {
        setStatusType('error');
        setStatusMessage('Login Google diperlukan untuk membuat Master Spreadsheet baru.');
        return;
      }

      const res = await createMasterGoogleSpreadsheet(fullPayload);
      if (res.success && res.spreadsheetId) {
        const cleanUrl =
          res.spreadsheetUrl ||
          `https://docs.google.com/spreadsheets/d/${res.spreadsheetId}/edit`;
        setSpreadsheetId(res.spreadsheetId);
        setSpreadsheetUrl(cleanUrl);
        const updated: GoogleSheetsConfig = {
          ...config,
          spreadsheetId: res.spreadsheetId,
          spreadsheetUrl: cleanUrl,
          sheetName: MASTER_SHEET_TABS.USERS,
          appsScriptWebAppUrl: appsScriptUrl.trim() || undefined,
          autoSyncOnSubmit: true,
          connected: true,
          lastSyncedAt: new Date().toLocaleTimeString('id-ID'),
        };
        await onSaveConfig(updated);
        if (onPushAllToCloud) {
          await onPushAllToCloud();
        }
        setStatusType('success');
        setStatusMessage(res.message);
      } else {
        setStatusType('error');
        setStatusMessage(res.message);
      }
    } catch (e: any) {
      setStatusType('error');
      setStatusMessage(e.message || 'Gagal membuat Master Google Spreadsheet');
    } finally {
      setIsLoading(false);
    }
  };

  const executePushMaster = async () => {
    setPendingConfirmAction(null);
    setIsLoading(true);
    setStatusType('info');
    setStatusMessage('Menulis ulang seluruh 6 Tab Master ke Google Spreadsheet & Firebase...');
    try {
      let pushed = false;
      let msg = '';

      if (onPushAllToCloud) {
        await onPushAllToCloud();
      }

      if (appsScriptUrl.trim()) {
        const scriptRes = await pushMasterToAppsScript(appsScriptUrl.trim(), fullPayload);
        pushed = scriptRes.success;
        msg = scriptRes.message;
      }

      if (spreadsheetId.trim()) {
        const token = await getAccessToken();
        if (token || !appsScriptUrl.trim()) {
          const hasToken = token ? true : await ensureGoogleToken();
          if (hasToken) {
            const res = await syncFullMasterSpreadsheet(spreadsheetId.trim(), fullPayload);
            pushed = res.success || pushed;
            msg = res.message;
          }
        }
      }

      if (pushed) {
        await onSaveConfig({
          ...config,
          spreadsheetId: spreadsheetId.trim(),
          spreadsheetUrl:
            spreadsheetUrl.trim() ||
            `https://docs.google.com/spreadsheets/d/${spreadsheetId.trim()}/edit`,
          appsScriptWebAppUrl: appsScriptUrl.trim() || undefined,
          autoSyncOnSubmit: autoSync,
          lastSyncedAt: new Date().toLocaleTimeString('id-ID'),
          connected: true,
        });
        setStatusType('success');
      } else {
        setStatusType('error');
      }
      setStatusMessage(msg || 'Silakan isi ID Spreadsheet atau Apps Script Web App URL terlebih dahulu.');
    } catch (e: any) {
      setStatusType('error');
      setStatusMessage(e.message || 'Gagal menyinkronkan ke Master Spreadsheet');
    } finally {
      setIsLoading(false);
    }
  };

  const executePullMaster = async () => {
    setPendingConfirmAction(null);
    setIsLoading(true);
    setStatusType('info');
    setStatusMessage('Menarik seluruh data terbaru dari Master Google Spreadsheet...');
    try {
      let res: { success: boolean; data?: Partial<FullAppDatabasePayload>; message: string } = {
        success: false,
        message: 'Belum ada koneksi spreadsheet.',
      };

      if (appsScriptUrl.trim()) {
        res = await pullMasterFromAppsScript(appsScriptUrl.trim(), fullPayload);
      } else if (spreadsheetId.trim()) {
        const hasToken = await ensureGoogleToken();
        if (hasToken) {
          res = await loadFullMasterSpreadsheet(spreadsheetId.trim(), fullPayload);
        } else {
          res = {
            success: false,
            message: 'Login Google diperlukan untuk membaca langsung dari Google Sheets API.',
          };
        }
      }

      if (res.success && res.data) {
        onApplyImportedData(res.data);
        setStatusType('success');
        setStatusMessage(res.message);
      } else {
        setStatusType('error');
        setStatusMessage(res.message);
      }
    } catch (e: any) {
      setStatusType('error');
      setStatusMessage(e.message || 'Gagal menarik data dari Master Spreadsheet');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyAppsScript = () => {
    navigator.clipboard.writeText(generateMasterAppsScriptCode());
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleExportLogsCSV = () => {
    const headers = [
      'Log_Key',
      'Timestamp',
      'ID_Guru',
      'Nama_Guru',
      'NIP',
      'Unit',
      'No_WhatsApp',
      'Hari',
      'Tanggal',
      'Nilai_Avicenna_Way',
      'Nilai_7_Habits',
      'Catatan_Refleksi',
      'Catatan_Dokumentasi',
    ];
    const rows: string[][] = [headers];
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as const;

    teachers.forEach((t) => {
      days.forEach((d) => {
        const log = t.days[d];
        if (log && log.isFilled) {
          rows.push([
            `"${t.id}_${d}"`,
            `"${log.filledAt || ''}"`,
            `"${t.id}"`,
            `"${t.name}"`,
            `"${t.nip}"`,
            `"${t.unit}"`,
            `"${t.phoneNumber}"`,
            `"${log.day}"`,
            `"${log.date}"`,
            `"${log.characterValue || ''}"`,
            `"${log.habitValue || ''}"`,
            `"${(log.reflection || '').replace(/"/g, '""')}"`,
            `"${(log.notes || '').replace(/"/g, '""')}"`,
          ]);
        }
      });
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map((e) => e.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Isian_Logbook_Avicenna_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusType('success');
    setStatusMessage('CSV Isian Logbook berhasil diunduh!');
  };

  const handleExportMasterUsersCSV = () => {
    const headers = [
      'ID_Guru',
      'Nama_Lengkap',
      'NIP',
      'Jabatan_Role',
      'Unit_Sekolah',
      'No_WhatsApp',
      'Email',
      'Reminder_Terakhir',
      'Apresiasi_Terakhir',
    ];
    const rows: string[][] = [
      headers,
      ...teachers.map((t) => [
        `"${t.id}"`,
        `"${t.name}"`,
        `"${t.nip}"`,
        `"${t.role}"`,
        `"${t.unit}"`,
        `"${t.phoneNumber}"`,
        `"${t.email || ''}"`,
        `"${t.lastReminderSentAt || ''}"`,
        `"${t.lastAppreciationSentAt || ''}"`,
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map((e) => e.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Master_User_Guru_Avicenna_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusType('success');
    setStatusMessage('CSV Master User Guru berhasil diunduh!');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Master Database Google Spreadsheet &amp; Cloud Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Penyimpanan terpusat antar-browser: Data Guru, Isian Logbook, Identitas Sekolah, Nilai &amp; Habits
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

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* 6-Tab Master Schema Card */}
          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="font-bold text-xs text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Struktur Master Google Spreadsheet (6 Tab Terintegrasi + Cloud Firestore)</span>
              </div>
              <span className="text-[10px] font-bold font-mono text-emerald-900 dark:text-emerald-200 bg-emerald-200/80 dark:bg-emerald-900/70 px-2 py-0.5 rounded">
                Multi-Browser Real-Time
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">1. Master_User_Guru</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">{teachers.length} guru/staf</div>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">2. Isian_Logbook</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">Log &amp; 7 Habits</div>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">3. Identitas_Sekolah</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">Profil &amp; Foto</div>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">4. Master_Nilai_Habits</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">
                  {avicennaValues.length}+{habits.length} item
                </div>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">5. Pengaturan_Sistem</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">Jadwal WA</div>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg p-2">
                <div className="font-bold text-emerald-900 dark:text-emerald-300 truncate">6. Master_Admin</div>
                <div className="text-slate-500 dark:text-slate-400 font-mono">{registeredAdmins.length} email</div>
              </div>
            </div>
          </div>

          {/* Feedback Message */}
          {statusMessage && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                statusType === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                  : statusType === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              {statusType === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : statusType === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Confirmation Dialog for Mutating Master Sheet Operations */}
          {pendingConfirmAction && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 dark:text-amber-200 space-y-1">
                  <div className="font-bold">
                    {pendingConfirmAction === 'push'
                      ? 'Konfirmasi: Perbarui Seluruh 6 Tab Master Google Spreadsheet?'
                      : 'Konfirmasi: Muat & Timpa Data Aplikasi dari Master Google Spreadsheet?'}
                  </div>
                  <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
                    {pendingConfirmAction === 'push'
                      ? `Tindakan ini akan memperbarui seluruh isi tab Master_User_Guru (${teachers.length} guru), Isian_Logbook, Identitas_Sekolah, Master_Nilai_Habits, Pengaturan_Sistem, dan Master_Admin di Google Spreadsheet & Cloud Firestore.`
                      : 'Tindakan ini akan membaca data dari Master Google Spreadsheet dan memperbarui daftar guru, isian logbook, identitas sekolah, admin terdaftar, dan pengaturan di aplikasi & Cloud Firestore.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingConfirmAction(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={pendingConfirmAction === 'push' ? executePushMaster : executePullMaster}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs"
                >
                  {pendingConfirmAction === 'push'
                    ? 'Ya, Simpan ke Master Spreadsheet'
                    : 'Ya, Tarik Data dari Spreadsheet'}
                </button>
              </div>
            </div>
          )}

          {/* Section 1: Master Google Spreadsheet Connection */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Link URL atau ID Master Google Spreadsheet:
              </label>
              <input
                type="text"
                value={spreadsheetUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="Klik 'Buat Master Google Spreadsheet Baru' atau tempel URL Google Sheets..."
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex-wrap gap-2">
                <span>
                  ID Terdeteksi:{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-200">{spreadsheetId || '-'}</strong>
                </span>
                {spreadsheetUrl && (
                  <a
                    href={spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-semibold"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Buka Master Spreadsheet</span>
                  </a>
                )}
              </div>
            </div>

            {/* Action Buttons Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleCreateMasterSheet}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Master Spreadsheet</span>
              </button>

              <button
                type="button"
                onClick={() => setPendingConfirmAction('push')}
                disabled={isLoading || (!spreadsheetId.trim() && !appsScriptUrl.trim())}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
              >
                <UploadCloud className={`w-3.5 h-3.5 ${isLoading ? 'animate-pulse' : ''}`} />
                <span>Simpan Semua ke Sheet</span>
              </button>

              <button
                type="button"
                onClick={() => setPendingConfirmAction('pull')}
                disabled={isLoading || (!spreadsheetId.trim() && !appsScriptUrl.trim())}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold transition-colors shadow-xs"
              >
                <FolderDown className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Tarik Data dari Sheet</span>
              </button>
            </div>

            {config.lastSyncedAt && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 text-right">
                Terakhir disinkronkan: <strong className="text-slate-700 dark:text-slate-200">{config.lastSyncedAt}</strong>
              </div>
            )}

            {/* Section 2: Google Apps Script Bridge (Universal Multi-Browser without Login) */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Cloud className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Jembatan Apps Script Web App (Akses Langsung Guru Tanpa Login Google)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    Opsional namun direkomendasikan: pasang skrip di Master Google Spreadsheet agar semua browser (HP Guru / Admin) bisa membaca &amp; menyimpan langsung ke Google Spreadsheet tanpa perlu login OAuth berulang.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAppsScriptCode(!showAppsScriptCode)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                >
                  <Code2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{showAppsScriptCode ? 'Tutup Kode' : 'Lihat Kode Script'}</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  URL Web App Google Apps Script (`.../exec`):
                </label>
                <input
                  type="url"
                  value={appsScriptUrl}
                  onChange={(e) => setAppsScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              {showAppsScriptCode && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Cara Pasang: Buka Master Spreadsheet → Ekstensi → Apps Script → Tempel → Deploy Web App (Anyone)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAppsScript}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-[11px] font-semibold shrink-0"
                    >
                      {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedScript ? 'Tersalin!' : 'Salin Code.gs'}</span>
                    </button>
                  </div>
                  <pre className="p-3 bg-slate-900 dark:bg-slate-950 text-emerald-300 rounded-lg text-[10px] font-mono overflow-x-auto max-h-48 leading-relaxed border border-slate-800">
                    {generateMasterAppsScriptCode()}
                  </pre>
                </div>
              )}
            </div>

            {/* Auto-Sync Toggle */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Sinkronisasi Otomatis Setiap Perubahan &amp; Pengisian Log
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Menyimpan perubahan data user, identitas sekolah, dan logbook ke Cloud &amp; Master Spreadsheet secara otomatis
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* CSV Backup Exports */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Cadangan Format CSV (Master User &amp; Isian Logbook)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Unduh tabel terpisah untuk arsip sekolah atau impor manual ke Google Sheets
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportMasterUsersCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV User Guru</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportLogsCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Logbook</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleSaveSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Konfigurasi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
