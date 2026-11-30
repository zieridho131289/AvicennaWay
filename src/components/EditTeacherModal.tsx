import React, { useState } from 'react';
import { Check, Mail, Phone, Save, School, Shield, User, UserCheck, X } from 'lucide-react';
import { SchoolUnit, TeacherStaff } from '../types';
import { formatDisplayPhoneNumber, normalizeWhatsAppNumber } from '../utils/whatsapp';

interface EditTeacherModalProps {
  teacher: TeacherStaff | null;
  onSave: (updated: TeacherStaff) => void;
  onClose: () => void;
}

export const EditTeacherModal: React.FC<EditTeacherModalProps> = ({
  teacher,
  onSave,
  onClose,
}) => {
  if (!teacher) return null;

  const [name, setName] = useState(teacher.name);
  const [nip, setNip] = useState(teacher.nip);
  const [role, setRole] = useState(teacher.role);
  const [unit, setUnit] = useState<SchoolUnit>(teacher.unit);
  const [phoneNumber, setPhoneNumber] = useState(teacher.phoneNumber);
  const [email, setEmail] = useState(teacher.email || '');
  const [avatarUrl, setAvatarUrl] = useState(teacher.avatarUrl || '');
  const [isSaved, setIsSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const updated: TeacherStaff = {
      ...teacher,
      name: name.trim(),
      nip: nip.trim(),
      role: role.trim(),
      unit,
      phoneNumber: normalizeWhatsAppNumber(phoneNumber) || teacher.phoneNumber,
      email: email.trim(),
      avatarUrl: avatarUrl.trim() || undefined,
    };

    onSave(updated);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Edit Identitas Lengkap Guru / Staf
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ubah Nama, NIP, Jabatan, Unit, No. WhatsApp, dan Email (Akses Admin)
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

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Top Live Badge Preview */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-700 to-teal-800 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-xs">
              {name
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0])
                .join('') || 'G'}
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-bold text-slate-900 dark:text-white text-sm truncate">{name || 'Nama Guru'}</div>
              <div className="text-slate-500 dark:text-slate-400 truncate">
                {role || 'Jabatan'} · <span className="font-semibold text-emerald-800 dark:text-emerald-400">{unit}</span> · NIP: {nip || '-'}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                WA: {formatDisplayPhoneNumber(phoneNumber)}
              </div>
            </div>
          </div>

          {/* Field 1: Nama Lengkap & Gelar */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Nama Lengkap &amp; Gelar Akademik: <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ahmad Fauzi, M.Pd."
              className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>

          {/* Field 2 & 3: NIP dan Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                NIP / NIY / Nomor Pegawai: <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Contoh: AV-2018-091"
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Unit Sekolah: <span className="text-red-500">*</span>
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as SchoolUnit)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="SD Avicenna">SD Avicenna</option>
                <option value="SMP Avicenna">SMP Avicenna</option>
                <option value="SMA Avicenna">SMA Avicenna</option>
                <option value="Staf &amp; Operasional">Staf &amp; Operasional</option>
              </select>
            </div>
          </div>

          {/* Field 4: Jabatan / Tugas Mengajar */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Jabatan / Mata Pelajaran / Tugas Tambahan: <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Contoh: Guru IPA &amp; Wali Kelas 9A"
              className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Field 5 & 6: WhatsApp & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Nomor WhatsApp (Aktif): <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0812xxxxxxxx / 628xxxxxxxx"
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-medium"
              />
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                Format: {formatDisplayPhoneNumber(phoneNumber)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Email Resmi Sekolah:
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama.guru@avicenna.sch.id"
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* Field 7: Foto Avatar / Profil URL (Opsional) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Link Foto Avatar Profil (Opsional):
            </label>
            <input
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://contoh.sch.id/foto-guru.jpg"
              className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaved}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            >
              {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Tersimpan!' : 'Simpan Identitas Guru'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
