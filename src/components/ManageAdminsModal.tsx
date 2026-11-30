import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Mail,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { DUMMY_ADMIN_TEMPLATES } from '../data/mockData';
import { SUPER_ADMIN_EMAIL } from '../services/firebaseAuth';
import { emailToAdminDocId } from '../services/firestoreDb';
import { RegisteredAdmin } from '../types';

interface ManageAdminsModalProps {
  registeredAdmins: RegisteredAdmin[];
  currentAdminEmail: string;
  onSaveAdmins: (admins: RegisteredAdmin[]) => Promise<void> | void;
  onCreateDummyAccounts: () => Promise<void> | void;
  onClose: () => void;
}

export const ManageAdminsModal: React.FC<ManageAdminsModalProps> = ({
  registeredAdmins,
  currentAdminEmail,
  onSaveAdmins,
  onCreateDummyAccounts,
  onClose,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [roleInput, setRoleInput] = useState('Koordinator Admin Sekolah');
  const [isDummyInput, setIsDummyInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSyncingDummy, setIsSyncingDummy] = useState(false);

  const dummyCount = registeredAdmins.filter((a) => a.isDummy).length;
  const hasAllDefaultDummies = DUMMY_ADMIN_TEMPLATES.every((tpl) =>
    registeredAdmins.some((a) => a.email.trim().toLowerCase() === tpl.email.trim().toLowerCase())
  );

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }

    if (registeredAdmins.some((a) => a.email.trim().toLowerCase() === normalizedEmail)) {
      setErrorMsg('Email ini sudah terdaftar sebagai Admin Utama.');
      return;
    }

    const newAdmin: RegisteredAdmin = {
      id: emailToAdminDocId(normalizedEmail),
      email: normalizedEmail,
      name: nameInput.trim() || normalizedEmail.split('@')[0],
      role: roleInput.trim() || 'Admin Utama',
      isDummy: isDummyInput,
      isActive: true,
      addedAt: new Date().toISOString().split('T')[0],
      addedBy: currentAdminEmail || SUPER_ADMIN_EMAIL,
    };

    const updated = [...registeredAdmins, newAdmin];
    await onSaveAdmins(updated);
    setEmailInput('');
    setNameInput('');
    setRoleInput('Koordinator Admin Sekolah');
    setIsDummyInput(false);
    setSuccessMsg(
      isDummyInput
        ? `Akun dummy ${normalizedEmail} berhasil dibuat oleh Admin Utama ke Firebase & Spreadsheet.`
        : `Email ${normalizedEmail} berhasil didaftarkan ke Firebase & Spreadsheet.`
    );
  };

  const handleToggleActive = async (target: RegisteredAdmin) => {
    if (target.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL) return;
    const updated = registeredAdmins.map((a) =>
      a.id === target.id ? { ...a, isActive: !a.isActive } : a
    );
    await onSaveAdmins(updated);
  };

  const handleDeleteAdmin = async (target: RegisteredAdmin) => {
    if (target.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL) return;
    const updated = registeredAdmins.filter((a) => a.id !== target.id);
    await onSaveAdmins(updated);
    setSuccessMsg(`Email ${target.email} dihapus dari daftar Admin Utama.`);
  };

  const handleGenerateDummies = async () => {
    setIsSyncingDummy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onCreateDummyAccounts();
      setSuccessMsg(
        'Akun dummy Admin Utama berhasil dibuatkan dan disinkronkan ke Firebase & Master Spreadsheet!'
      );
    } finally {
      setIsSyncingDummy(false);
    }
  };

  const handleClearAllDummies = async () => {
    setIsSyncingDummy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const cleaned = registeredAdmins.filter((a) => !a.isDummy);
      await onSaveAdmins(cleaned);
      setSuccessMsg(
        'Semua akun dummy berhasil dihapus dari daftar login, Firebase, & Master Spreadsheet.'
      );
    } finally {
      setIsSyncingDummy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Daftar Email Admin Utama (Firebase &amp; Spreadsheet)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Akun dummy tidak muncul otomatis dan hanya tampil saat dibuatkan di sini oleh Admin Utama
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
          {/* Info Banner + Explicit Dummy Creation/Removal Action */}
          <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950 dark:text-emerald-200 space-y-0.5">
              <div className="font-bold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Kontrol Akun Dummy oleh Admin Utama ({dummyCount} aktif/tersimpan)</span>
              </div>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90">
                Akun dummy hanya muncul di menu Login Admin Utama jika dibuatkan secara manual oleh Admin Utama dan tercatat di Firestore &amp; Master Spreadsheet.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {!hasAllDefaultDummies && (
                <button
                  type="button"
                  onClick={handleGenerateDummies}
                  disabled={isSyncingDummy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDummy ? 'animate-spin' : ''}`} />
                  <span>{isSyncingDummy ? 'Memproses...' : 'Buatkan Akun Dummy'}</span>
                </button>
              )}
              {dummyCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllDummies}
                  disabled={isSyncingDummy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 disabled:opacity-60 rounded-lg text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Akun Dummy</span>
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form Daftarkan Email Admin Baru */}
          <form onSubmit={handleAddAdmin} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Daftarkan Email Admin Utama Baru</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Email Google / Sekolah:
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="nama@gmail.com atau @avicenna.sch.id"
                  className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Lengkap Admin:
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Contoh: Ust. Ahmad Fauzi"
                  className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Jabatan / Peran:
                </label>
                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  placeholder="Koordinator Avicenna Way"
                  className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDummyInput}
                  onChange={(e) => setIsDummyInput(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-emerald-700 focus:ring-emerald-500"
                />
                <span>Tandai sebagai Akun Dummy</span>
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Daftarkan Admin</span>
              </button>
            </div>
          </form>

          {/* List Registered Admins */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span>Akun Email Terdaftar ({registeredAdmins.length})</span>
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                Aktif: {registeredAdmins.filter((a) => a.isActive).length} akun
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800/50">
              {registeredAdmins.map((admin) => {
                const isRoot = admin.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
                return (
                  <div
                    key={admin.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Mail className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white font-mono truncate">
                          {admin.email}
                        </span>
                        {isRoot && (
                          <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-1.5 py-0.5 rounded">
                            Super Admin Utama
                          </span>
                        )}
                        {admin.isDummy && (
                          <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 px-1.5 py-0.5 rounded">
                            Akun Dummy
                          </span>
                        )}
                        {!admin.isActive && (
                          <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 px-1.5 py-0.5 rounded">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {admin.name} · {admin.role}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isRoot ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(admin)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              admin.isActive
                                ? 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                                : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                            }`}
                          >
                            {admin.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(admin)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                            title="Hapus akses admin"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                          <Shield className="w-3 h-3" />
                          <span>Terkunci</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
