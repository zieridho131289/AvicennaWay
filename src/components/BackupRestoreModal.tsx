import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FolderDown,
  Lock,
  Plus,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { getAccessToken, googleSignIn } from '../services/firebaseAuth';
import {
  createMasterGoogleSpreadsheet,
  FullAppDatabasePayload,
  loadFullMasterSpreadsheet,
  MASTER_SHEET_TABS,
  pullMasterFromAppsScript,
  pushMasterToAppsScript,
  syncFullMasterSpreadsheet,
} from '../services/googleSheets';
import {
  AdminSession,
  AvicennaValueItem,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
} from '../types';
import {
  AppBackupDataPayload,
  buildBackupEnvelope,
  countFilledLogsAcrossTeachers,
  downloadJsonBackup,
  parseAndValidateJsonBackup,
  ParsedBackupPreview,
} from '../utils/backup';

interface BackupRestoreModalProps {
  isAdmin: boolean;
  adminSession: AdminSession;
  teachers: TeacherStaff[];
  schoolIdentity: SchoolIdentity;
  avicennaValues: AvicennaValueItem[];
  habits: HabitItem[];
  settings: ReminderScheduleSettings;
  registeredAdmins: RegisteredAdmin[];
  sheetsConfig: GoogleSheetsConfig;
  onRestoreData: (
    payload: AppBackupDataPayload,
    mode: 'replace' | 'merge_teachers',
    sourceLabel: string
  ) => Promise<void>;
  onSaveSheetsConfig: (newConfig: GoogleSheetsConfig) => Promise<void> | void;
  onOpenSheetsSettings: () => void;
  onClose: () => void;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  isAdmin,
  adminSession,
  teachers,
  schoolIdentity,
  avicennaValues,
  habits,
  settings,
  registeredAdmins,
  sheetsConfig,
  onRestoreData,
  onSaveSheetsConfig,
  onOpenSheetsSettings,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<'info' | 'success' | 'error'>('info');
  const [isBusy, setIsBusy] = useState(false);

  // JSON restore preview state
  const [jsonPreview, setJsonPreview] = useState<ParsedBackupPreview | null>(null);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge_teachers'>('replace');
  const [includeSheetsConfig, setIncludeSheetsConfig] = useState(true);
  const [selectedFileName, setSelectedFileName] = useState('');

  // Spreadsheet action confirmation state
  const [pendingSheetAction, setPendingSheetAction] = useState<'backup' | 'restore' | null>(null);

  const currentTotalLogs = useMemo(() => countFilledLogsAcrossTeachers(teachers), [teachers]);

  const fullPayload: FullAppDatabasePayload = {
    teachers,
    schoolIdentity,
    avicennaValues,
    habits,
    settings,
    registeredAdmins,
  };

  const hasSheetConnection = Boolean(
    sheetsConfig.spreadsheetId?.trim() || sheetsConfig.appsScriptWebAppUrl?.trim()
  );

  // Strict defense-in-depth guard: non-admin cannot use backup/restore
  if (!isAdmin) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-rose-200 dark:border-rose-800 shadow-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Akses Dibatasi Khusus Admin
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Fitur Backup &amp; Restore (JSON dan Google Spreadsheet) hanya dapat diakses dan dijalankan oleh Admin Utama yang sudah login.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            Tutup
          </button>
        </div>
      </div>
    );
  }

  const ensureGoogleToken = async (): Promise<boolean> => {
    const existing = await getAccessToken();
    if (existing) return true;
    setStatusType('info');
    setStatusMessage('Membuka login Google untuk izin akses Google Spreadsheet...');
    const res = await googleSignIn();
    return Boolean(res?.accessToken);
  };

  // === JSON BACKUP ===
  const handleDownloadJsonBackup = () => {
    try {
      const exportedBy = adminSession.adminEmail || adminSession.adminName || 'Admin Utama';
      const envelope = buildBackupEnvelope(
        {
          teachers,
          schoolIdentity,
          avicennaValues,
          habits,
          settings,
          registeredAdmins,
          sheetsConfig,
        },
        exportedBy
      );
      const filename = downloadJsonBackup(envelope);
      setStatusType('success');
      setStatusMessage(
        `Backup JSON berhasil diunduh (${filename}) berisi ${envelope.summary.teachersCount} guru/staf & ${envelope.summary.totalFilledLogs} logbook terisi.`
      );
    } catch (err) {
      setStatusType('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal membuat file backup JSON.'
      );
    }
  };

  // === JSON FILE SELECTION & VALIDATION ===
  const handleSelectJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setJsonPreview(null);
    setStatusMessage(null);

    try {
      const rawText = await file.text();
      const parsed = parseAndValidateJsonBackup(rawText, schoolIdentity, settings);
      if (!parsed.ok) {
        setStatusType('error');
        setStatusMessage(parsed.error);
        return;
      }
      setJsonPreview(parsed.preview);
      setIncludeSheetsConfig(parsed.preview.hasSheetsConfig);
      setStatusType('info');
      setStatusMessage(
        `File "${file.name}" valid. Periksa ringkasan data di bawah lalu klik "Konfirmasi Restore JSON".`
      );
    } catch {
      setStatusType('error');
      setStatusMessage('Gagal membaca file JSON yang dipilih.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // === JSON RESTORE EXECUTION ===
  const handleConfirmJsonRestore = async () => {
    if (!jsonPreview || isBusy) return;
    setIsBusy(true);
    setStatusType('info');
    setStatusMessage('Memulihkan data dari file JSON ke aplikasi, Firebase & Spreadsheet...');
    try {
      const payloadToApply: AppBackupDataPayload = {
        ...jsonPreview.payload,
        ...(includeSheetsConfig ? {} : { sheetsConfig: undefined }),
      };
      if (!includeSheetsConfig) {
        delete payloadToApply.sheetsConfig;
      }

      await onRestoreData(payloadToApply, restoreMode, `File JSON (${selectedFileName || 'backup.json'})`);
      setJsonPreview(null);
      setSelectedFileName('');
      setStatusType('success');
      setStatusMessage(
        `Restore JSON berhasil (${restoreMode === 'replace' ? 'Timpa Penuh' : 'Gabung Data Guru'}) dan tersinkronisasi!`
      );
    } catch (err) {
      setStatusType('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat restore data JSON.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // === GOOGLE SPREADSHEET BACKUP ===
  const executeSheetBackup = async () => {
    setPendingSheetAction(null);
    setIsBusy(true);
    setStatusType('info');
    setStatusMessage('Menyimpan backup penuh (6 Tab) ke Master Google Spreadsheet...');
    try {
      let pushed = false;
      let message = '';

      if (sheetsConfig.appsScriptWebAppUrl?.trim()) {
        const res = await pushMasterToAppsScript(
          sheetsConfig.appsScriptWebAppUrl.trim(),
          fullPayload
        );
        pushed = res.success;
        message = res.message;
      }

      if (sheetsConfig.spreadsheetId?.trim()) {
        const existingToken = await getAccessToken();
        if (existingToken || !sheetsConfig.appsScriptWebAppUrl?.trim()) {
          const hasToken = existingToken ? true : await ensureGoogleToken();
          if (hasToken) {
            const res = await syncFullMasterSpreadsheet(
              sheetsConfig.spreadsheetId.trim(),
              fullPayload
            );
            pushed = res.success || pushed;
            message = res.message;
          }
        }
      }

      if (pushed) {
        await onSaveSheetsConfig({
          ...sheetsConfig,
          connected: true,
          lastSyncedAt: new Date().toLocaleTimeString('id-ID'),
        });
        setStatusType('success');
        setStatusMessage(message || 'Backup penuh ke Master Google Spreadsheet berhasil!');
      } else {
        setStatusType('error');
        setStatusMessage(
          message || 'Belum ada koneksi Spreadsheet. Klik "Atur Koneksi" atau buat Spreadsheet baru.'
        );
      }
    } catch (err) {
      setStatusType('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal backup ke Google Spreadsheet.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // === GOOGLE SPREADSHEET RESTORE ===
  const executeSheetRestore = async () => {
    setPendingSheetAction(null);
    setIsBusy(true);
    setStatusType('info');
    setStatusMessage('Menarik & memulihkan seluruh data dari Master Google Spreadsheet...');
    try {
      let res: { success: boolean; data?: Partial<FullAppDatabasePayload>; message: string } = {
        success: false,
        message: 'Belum ada koneksi Spreadsheet.',
      };

      if (sheetsConfig.appsScriptWebAppUrl?.trim()) {
        res = await pullMasterFromAppsScript(
          sheetsConfig.appsScriptWebAppUrl.trim(),
          fullPayload
        );
      } else if (sheetsConfig.spreadsheetId?.trim()) {
        const hasToken = await ensureGoogleToken();
        if (hasToken) {
          res = await loadFullMasterSpreadsheet(
            sheetsConfig.spreadsheetId.trim(),
            fullPayload
          );
        } else {
          res = {
            success: false,
            message: 'Login Google diperlukan untuk memulihkan data dari Google Spreadsheet.',
          };
        }
      }

      if (res.success && res.data) {
        const restoredPayload: AppBackupDataPayload = {
          teachers: res.data.teachers ?? teachers,
          ...(res.data.schoolIdentity ? { schoolIdentity: res.data.schoolIdentity } : {}),
          ...(res.data.avicennaValues ? { avicennaValues: res.data.avicennaValues } : {}),
          ...(res.data.habits ? { habits: res.data.habits } : {}),
          ...(res.data.settings ? { settings: res.data.settings } : {}),
          ...(res.data.registeredAdmins ? { registeredAdmins: res.data.registeredAdmins } : {}),
        };
        await onRestoreData(restoredPayload, 'replace', 'Master Google Spreadsheet');
        setStatusType('success');
        setStatusMessage(res.message || 'Restore data dari Google Spreadsheet berhasil!');
      } else {
        setStatusType('error');
        setStatusMessage(res.message);
      }
    } catch (err) {
      setStatusType('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal restore dari Google Spreadsheet.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // === CREATE NEW SPREADSHEET BACKUP COPY ===
  const handleCreateBackupSpreadsheet = async () => {
    setIsBusy(true);
    setStatusType('info');
    setStatusMessage('Membuat file Master Google Spreadsheet backup baru di Google Drive...');
    try {
      const hasToken = await ensureGoogleToken();
      if (!hasToken) {
        setStatusType('error');
        setStatusMessage('Login Google diperlukan untuk membuat Spreadsheet backup baru.');
        return;
      }

      const res = await createMasterGoogleSpreadsheet(fullPayload);
      if (res.success && res.spreadsheetId) {
        const cleanUrl =
          res.spreadsheetUrl ||
          `https://docs.google.com/spreadsheets/d/${res.spreadsheetId}/edit`;
        await onSaveSheetsConfig({
          ...sheetsConfig,
          spreadsheetId: res.spreadsheetId,
          spreadsheetUrl: cleanUrl,
          sheetName: MASTER_SHEET_TABS.USERS,
          connected: true,
          lastSyncedAt: new Date().toLocaleTimeString('id-ID'),
        });
        setStatusType('success');
        setStatusMessage(
          `Spreadsheet backup baru berhasil dibuat & terhubung! (${res.spreadsheetId})`
        );
      } else {
        setStatusType('error');
        setStatusMessage(res.message);
      }
    } catch (err) {
      setStatusType('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal membuat Spreadsheet backup baru.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const formatExportDate = (iso: string) => {
    if (!iso || iso === '-') return '-';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-800 dark:text-emerald-400">
              <DatabaseBackup className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                  Backup &amp; Restore Database
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                  <Lock className="w-2.5 h-2.5" />
                  Khusus Admin
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cadangkan dan pulihkan seluruh data sekolah dalam format JSON &amp; Google Spreadsheet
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

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Active Data Snapshot Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                {teachers.length}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Guru &amp; Staf
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="text-lg font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                {currentTotalLogs}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Total Log Terisi
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="text-lg font-extrabold font-mono text-teal-700 dark:text-teal-400">
                {avicennaValues.length}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Nilai Avicenna
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="text-lg font-extrabold font-mono text-amber-600 dark:text-amber-400">
                {habits.length}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                7 Habits
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 col-span-2 sm:col-span-1">
              <div className="text-lg font-extrabold font-mono text-indigo-700 dark:text-indigo-400">
                {registeredAdmins.length}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Akun Admin
              </div>
            </div>
          </div>

          {/* Status Feedback Banner */}
          {statusMessage && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
                statusType === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : statusType === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              {statusType === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : statusType === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <RefreshCw className={`w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 ${isBusy ? 'animate-spin' : ''}`} />
              )}
              <span className="leading-relaxed">{statusMessage}</span>
            </div>
          )}

          {/* SECTION 1: JSON BACKUP & RESTORE */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <FileJson className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Backup &amp; Restore Format JSON
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Arsip lokal lengkap (Guru, Logbook, Nilai Avicenna, 7 Habits, Identitas Sekolah, Pengaturan &amp; Admin). Tanpa token rahasia.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleDownloadJsonBackup}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-all hover:scale-[1.01]"
              >
                <Download className="w-4 h-4" />
                <span>Download Backup JSON</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 text-xs font-bold shadow-xs transition-all hover:scale-[1.01]"
              >
                <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Pilih File JSON untuk Restore</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleSelectJsonFile}
                className="hidden"
              />
            </div>

            {/* JSON Restore Confirmation Preview */}
            {jsonPreview && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <div className="font-bold text-amber-950 dark:text-amber-200">
                        Pratinjau File Restore: {selectedFileName}
                      </div>
                      <div className="text-[11px] text-amber-800 dark:text-amber-300/90">
                        Diekspor: {formatExportDate(jsonPreview.exportedAt)} · Oleh: {jsonPreview.exportedBy}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setJsonPreview(null);
                      setSelectedFileName('');
                    }}
                    className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                  >
                    Batalkan
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-white/80 dark:bg-slate-900/80 rounded-lg p-2.5 border border-amber-200 dark:border-amber-800/60">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Sekolah:</span>{' '}
                    <strong className="text-slate-900 dark:text-white">{jsonPreview.schoolName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Guru/Staf:</span>{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">{jsonPreview.teachersCount}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Log Terisi:</span>{' '}
                    <strong className="font-mono text-emerald-700 dark:text-emerald-400">{jsonPreview.totalFilledLogs}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Nilai/Habits:</span>{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {jsonPreview.avicennaValuesCount}+{jsonPreview.habitsCount}
                    </strong>
                  </div>
                </div>

                {/* Restore Mode Selector */}
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap gap-3">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-800 dark:text-slate-200">
                      <input
                        type="radio"
                        name="restoreMode"
                        checked={restoreMode === 'replace'}
                        onChange={() => setRestoreMode('replace')}
                        className="text-emerald-700 focus:ring-emerald-500"
                      />
                      <span className="font-semibold">Timpa Penuh</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">(sesuaikan seluruh data dengan file backup)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-800 dark:text-slate-200">
                      <input
                        type="radio"
                        name="restoreMode"
                        checked={restoreMode === 'merge_teachers'}
                        onChange={() => setRestoreMode('merge_teachers')}
                        className="text-emerald-700 focus:ring-emerald-500"
                      />
                      <span className="font-semibold">Gabung Data Guru</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">(tidak menghapus guru yang sudah ada)</span>
                    </label>
                  </div>

                  {jsonPreview.hasSheetsConfig && (
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={includeSheetsConfig}
                        onChange={(e) => setIncludeSheetsConfig(e.target.checked)}
                        className="rounded border-slate-400 text-emerald-700 focus:ring-emerald-500"
                      />
                      <span>Ikut pulihkan tautan konfigurasi Google Spreadsheet</span>
                    </label>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setJsonPreview(null);
                      setSelectedFileName('');
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleConfirmJsonRestore}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isBusy ? 'Memulihkan...' : 'Konfirmasi Restore JSON'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: GOOGLE SPREADSHEET BACKUP & RESTORE */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Backup &amp; Restore Google Spreadsheet (6 Tab Master)
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {hasSheetConnection
                      ? `Terhubung ke Spreadsheet ${sheetsConfig.spreadsheetId ? `(${sheetsConfig.spreadsheetId.slice(0, 18)}...)` : 'via Apps Script'}${
                          sheetsConfig.lastSyncedAt ? ` · Terakhir sinkron: ${sheetsConfig.lastSyncedAt}` : ''
                        }`
                      : 'Belum terhubung ke Google Spreadsheet. Anda dapat membuat baru atau mengatur URL koneksi.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {sheetsConfig.spreadsheetUrl && (
                  <a
                    href={sheetsConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/40"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Buka Sheet</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onOpenSheetsSettings}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Settings2 className="w-3 h-3" />
                  <span>Atur Koneksi</span>
                </button>
              </div>
            </div>

            {pendingSheetAction && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-amber-950 dark:text-amber-200">
                      {pendingSheetAction === 'backup'
                        ? 'Konfirmasi Backup ke Google Spreadsheet?'
                        : 'Konfirmasi Restore dari Google Spreadsheet?'}
                    </div>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300/90 mt-0.5">
                      {pendingSheetAction === 'backup'
                        ? `Seluruh 6 Tab Master akan diperbarui dengan data saat ini (${teachers.length} guru/staf & ${currentTotalLogs} logbook).`
                        : 'Data aplikasi dan Cloud Firestore akan diperbarui mengikuti isi terbaru dari Master Google Spreadsheet.'}
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingSheetAction(null)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={pendingSheetAction === 'backup' ? executeSheetBackup : executeSheetRestore}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
                  >
                    {pendingSheetAction === 'backup' ? 'Ya, Backup Sekarang' : 'Ya, Restore Sekarang'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={isBusy || !hasSheetConnection}
                onClick={() => setPendingSheetAction('backup')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Backup ke Spreadsheet</span>
              </button>

              <button
                type="button"
                disabled={isBusy || !hasSheetConnection}
                onClick={() => setPendingSheetAction('restore')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-800 dark:text-slate-100 border border-emerald-300 dark:border-emerald-700 text-xs font-bold shadow-xs transition-colors"
              >
                <FolderDown className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Restore dari Spreadsheet</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleCreateBackupSpreadsheet}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Sheet Backup Baru</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Login aktif: <strong className="text-slate-700 dark:text-slate-200">{adminSession.adminName || adminSession.adminEmail}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
