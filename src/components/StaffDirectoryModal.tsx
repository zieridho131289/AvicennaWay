import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SchoolUnit, TeacherStaff } from '../types';
import { buildEmptyActiveWeekDays } from '../utils/calendarStats';
import {
  buildTeacherEntitiesFromExcelRows,
  downloadTeacherImportTemplateExcel,
  exportTeachersToExcel,
  ParsedExcelTeacherRow,
  parseTeachersFromExcelFile,
} from '../utils/excelStaff';
import {
  createWhatsAppUrl,
  formatDisplayPhoneNumber,
  normalizeWhatsAppNumber,
} from '../utils/whatsapp';
import { EditTeacherModal } from './EditTeacherModal';

interface StaffDirectoryModalProps {
  teachers: TeacherStaff[];
  schoolName?: string;
  onClose: () => void;
  onUpdateTeacher: (updated: TeacherStaff) => void;
  onAddTeacher: (newTeacher: TeacherStaff) => void;
  onImportTeachers: (imported: TeacherStaff[], mode: 'merge' | 'append') => void;
  onDeleteTeacher: (id: string) => void;
}

export const StaffDirectoryModal: React.FC<StaffDirectoryModalProps> = ({
  teachers,
  schoolName,
  onClose,
  onUpdateTeacher,
  onAddTeacher,
  onImportTeachers,
  onDeleteTeacher,
}) => {
  const [fullEditingTeacher, setFullEditingTeacher] = useState<TeacherStaff | null>(null);

  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newNip, setNewNip] = useState<string>('');
  const [newRole, setNewRole] = useState<string>('');
  const [newUnit, setNewUnit] = useState<SchoolUnit>('SD Avicenna');
  const [newPhone, setNewPhone] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');

  // Excel Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreviewRows, setImportPreviewRows] = useState<ParsedExcelTeacherRow[] | null>(
    null
  );
  const [importFileName, setImportFileName] = useState<string>('');
  const [importMode, setImportMode] = useState<'merge' | 'append'>('merge');
  const [importError, setImportError] = useState<string | null>(null);

  const handleCreateNewTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;

    const newTeacher: TeacherStaff = {
      id: `tch-${Date.now()}`,
      name: newName.trim(),
      nip: newNip.trim() || `AV-2026-${Math.floor(100 + Math.random() * 900)}`,
      role: newRole.trim() || 'Tenaga Pendidik',
      unit: newUnit,
      phoneNumber: normalizeWhatsAppNumber(newPhone),
      email:
        newEmail.trim() ||
        `${newName.toLowerCase().replace(/[^a-z]/g, '')}@avicenna.sch.id`,
      days: buildEmptyActiveWeekDays(),
      dailyLogs: {},
    };

    onAddTeacher(newTeacher);
    setIsAdding(false);
    setNewName('');
    setNewNip('');
    setNewRole('');
    setNewPhone('');
    setNewEmail('');
  };

  const handleExcelFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    try {
      const parsed = await parseTeachersFromExcelFile(file);
      if (parsed.length === 0) {
        setImportError(
          'File Excel kosong atau format kolom belum dikenali. Gunakan tombol "Template Excel" untuk format yang benar.'
        );
        setImportPreviewRows(null);
        return;
      }
      setImportFileName(file.name);
      setImportPreviewRows(parsed);
      setIsAdding(false);
    } catch (err) {
      console.error(err);
      setImportError(
        'Gagal membaca file Excel. Pastikan file berformat .xlsx, .xls, atau .csv yang valid.'
      );
      setImportPreviewRows(null);
    }
  };

  const handleConfirmExcelImport = () => {
    if (!importPreviewRows) return;
    const entities = buildTeacherEntitiesFromExcelRows(
      importPreviewRows,
      teachers,
      importMode
    );
    if (entities.length === 0) {
      setImportError('Tidak ada baris valid (Nama & No. WhatsApp wajib terisi).');
      return;
    }
    onImportTeachers(entities, importMode);
    setImportPreviewRows(null);
    setImportFileName('');
    setImportError(null);
  };

  const handleTestWhatsApp = (phone: string, name: string) => {
    const testMsg = `Halo Bapak/Ibu ${name}, ini adalah pesan uji koneksi nomor WhatsApp dari sistem Daily Log Avicenna Way. Sistem terhubung dengan baik!`;
    const url = createWhatsAppUrl(phone, testMsg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const validImportCount = importPreviewRows
    ? importPreviewRows.filter((r) => r.isValid).length
    : 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Kelola Direktori &amp; Identitas Guru / Staf
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambah manual, ubah identitas full, atau Export / Import massal via file Excel (.xlsx)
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
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Action & Excel Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Total terdaftar:{' '}
              <strong className="text-slate-800 dark:text-slate-100 font-mono">{teachers.length}</strong> guru &amp; staf
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFileSelected}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => downloadTeacherImportTemplateExcel()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold transition-colors"
                title="Unduh template Excel (.xlsx) untuk pengisian data guru baru"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Template Excel</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60 rounded-lg text-xs font-semibold transition-colors"
                title="Import data guru & staf dari file Excel (.xlsx/.xls/.csv)"
              >
                <Upload className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>Import Excel</span>
              </button>

              <button
                type="button"
                onClick={() => exportTeachersToExcel(teachers, schoolName)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 rounded-lg text-xs font-semibold transition-colors"
                title="Export seluruh daftar guru & staf ke file Excel (.xlsx)"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Export Excel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAdding(!isAdding);
                  setImportPreviewRows(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAdding ? 'Tutup Form' : 'Tambah Guru / Staf Baru'}</span>
              </button>
            </div>
          </div>

          {importError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-2">
              <span>{importError}</span>
              <button
                type="button"
                onClick={() => setImportError(null)}
                className="text-rose-600 dark:text-rose-400 hover:text-rose-900 dark:hover:text-rose-200 font-bold"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Excel Import Preview Panel */}
          {importPreviewRows && (
            <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Pratinjau Import Excel: {importFileName}</span>
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Ditemukan <strong>{importPreviewRows.length} baris</strong> ({validImportCount}{' '}
                    baris valid siap disimpan ke Cloud &amp; Spreadsheet).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Mode:</label>
                  <select
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value as 'merge' | 'append')}
                    className="text-xs px-2.5 py-1 border border-amber-300 dark:border-amber-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="merge">Tambah Baru &amp; Update yang Cocok (NIP/Nama)</option>
                    <option value="append">Tambahkan Semua Sebagai Baru</option>
                  </select>
                </div>
              </div>

              <div className="max-h-52 overflow-y-auto bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 rounded-lg">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold sticky top-0">
                    <tr>
                      <th className="py-2 px-2.5">Nama Lengkap</th>
                      <th className="py-2 px-2.5">NIP</th>
                      <th className="py-2 px-2.5">Unit &amp; Jabatan</th>
                      <th className="py-2 px-2.5">No. WA</th>
                      <th className="py-2 px-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {importPreviewRows.map((row, idx) => (
                      <tr key={idx} className={row.isValid ? '' : 'bg-rose-50/70 dark:bg-rose-950/30'}>
                        <td className="py-1.5 px-2.5 font-semibold text-slate-900 dark:text-slate-100">
                          {row.name || '-'}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-600 dark:text-slate-400">
                          {row.nip || '(auto)'}
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-600 dark:text-slate-300">
                          {row.unit} · {row.role}
                        </td>
                        <td className="py-1.5 px-2.5 font-mono text-emerald-800 dark:text-emerald-400">
                          {row.phoneNumber || '-'}
                        </td>
                        <td className="py-1.5 px-2.5">
                          {row.isValid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Siap
                            </span>
                          ) : (
                            <span className="text-rose-700 dark:text-rose-400 font-semibold">{row.note}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setImportPreviewRows(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={validImportCount === 0}
                  onClick={handleConfirmExcelImport}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg shadow-sm"
                >
                  Konfirmasi Import ({validImportCount} Guru/Staf)
                </button>
              </div>
            </div>
          )}

          {/* Add Form */}
          {isAdding && (
            <form
              onSubmit={handleCreateNewTeacher}
              className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Pendaftaran Identitas Guru / Staf Baru:</span>
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">* Wajib diisi</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Nama Lengkap &amp; Gelar: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Muhammad Ilham, M.Pd."
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    NIP / NIY / Nomor Pegawai: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newNip}
                    onChange={(e) => setNewNip(e.target.value)}
                    placeholder="Contoh: AV-2024-082"
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Unit Sekolah: <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value as SchoolUnit)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="SD Avicenna">SD Avicenna</option>
                    <option value="SMP Avicenna">SMP Avicenna</option>
                    <option value="SMA Avicenna">SMA Avicenna</option>
                    <option value="Staf & Operasional">Staf &amp; Operasional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Jabatan / Mapel / Tugas: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    placeholder="Contoh: Guru Matematika"
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Nomor WhatsApp: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="0812xxxxxxxx / 628xxxxxxxx"
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Resmi Sekolah:
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="guru@avicenna.sch.id"
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1 border-t border-emerald-200 dark:border-emerald-800/60">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-sm"
                >
                  Simpan Guru Baru
                </button>
              </div>
            </form>
          )}

          {/* Directory Table */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Guru &amp; Unit</th>
                  <th className="py-2.5 px-3">NIP &amp; Email</th>
                  <th className="py-2.5 px-3">Nomor WhatsApp</th>
                  <th className="py-2.5 px-3 text-right">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-2.5 px-3 align-top">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{teacher.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {teacher.role} ·{' '}
                          <span className="font-semibold text-emerald-800 dark:text-emerald-400">{teacher.unit}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 align-top">
                      <div className="space-y-0.5">
                        <div className="font-mono text-slate-800 dark:text-slate-200 font-medium">
                          NIP: {teacher.nip || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[180px]">
                          {teacher.email || '-'}
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 align-top">
                      <div className="font-mono text-emerald-800 dark:text-emerald-400 font-semibold">
                        {formatDisplayPhoneNumber(teacher.phoneNumber)}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleTestWhatsApp(teacher.phoneNumber, teacher.name)}
                          className="p-1.5 text-[#25D366] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                          title="Tes Hubungi via WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setFullEditingTeacher(teacher)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 rounded-lg text-xs font-semibold transition-colors"
                          title="Edit Identitas Full (Nama, NIP, Jabatan, Unit, WA, Email, Avatar)"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Edit Full</span>
                        </button>
                        <button
                          onClick={() => onDeleteTeacher(teacher.id)}
                          className="p-1.5 text-rose-500 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Hapus Data Guru"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>

      {/* Sub-Modal: Full Edit Teacher Modal */}
      {fullEditingTeacher && (
        <EditTeacherModal
          teacher={fullEditingTeacher}
          onSave={(updated) => {
            onUpdateTeacher(updated);
            setFullEditingTeacher(null);
          }}
          onClose={() => setFullEditingTeacher(null)}
        />
      )}
    </div>
  );
};
