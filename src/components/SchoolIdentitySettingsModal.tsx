import React, { useRef, useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  Globe,
  Image as ImageIcon,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  School,
  Sparkles,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { DEFAULT_SCHOOL_IDENTITY } from '../data/mockData';
import { SchoolIdentity } from '../types';

interface SchoolIdentitySettingsModalProps {
  identity: SchoolIdentity;
  onSave: (newIdentity: SchoolIdentity) => void;
  onClose: () => void;
}

export const SchoolIdentitySettingsModal: React.FC<SchoolIdentitySettingsModalProps> = ({
  identity,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<SchoolIdentity>(identity);
  const [isSaved, setIsSaved] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  const handleReset = () => {
    if (window.confirm('Kembalikan ke identitas default Sekolah Avicenna?')) {
      setForm(DEFAULT_SCHOOL_IDENTITY);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Harap pilih file berupa gambar (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 5 MB.');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawUrl = event.target?.result as string;
      if (!rawUrl) return;

      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressedUrl = canvas.toDataURL('image/jpeg', 0.72);
          setForm((prev) => ({ ...prev, heroImageUrl: compressedUrl }));
        } else {
          setForm((prev) => ({ ...prev, heroImageUrl: rawUrl }));
        }
      };
      img.onerror = () => {
        setForm((prev) => ({ ...prev, heroImageUrl: rawUrl }));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLogoUploadError('Harap pilih file gambar logo (PNG, JPG, WebP, atau SVG).');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setLogoUploadError('Ukuran file logo maksimal 3 MB.');
      return;
    }

    setLogoUploadError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawUrl = event.target?.result as string;
      if (!rawUrl) return;

      const img = new Image();
      img.onload = () => {
        const maxSize = 192;
        const scale = Math.min(maxSize / Math.max(img.width, img.height), 1);
        const targetW = Math.max(32, Math.round(img.width * scale));
        const targetH = Math.max(32, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const pngUrl = canvas.toDataURL('image/png');
          setForm((prev) => ({ ...prev, logoUrl: pngUrl }));
        } else {
          setForm((prev) => ({ ...prev, logoUrl: rawUrl }));
        }
      };
      img.onerror = () => {
        setLogoUploadError('Gagal memproses file gambar logo.');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const currentHero =
    form.heroImageUrl ||
    '/src/assets/images/avicenna_school_campus_1794464193346.jpg';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <School className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Pengaturan Identitas &amp; Foto Sekolah
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ubah foto gedung sekolah, nama lembaga, logo inisial, dan pejabat sertifikat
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
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* SECTION 1: FOTO SEKOLAH (BERANDA & RESUME) */}
          <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Foto Gedung Sekolah (Tampil di Beranda &amp; Resume)</span>
              </h4>
              <span className="text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 font-semibold px-2 py-0.5 rounded">
                Dapat Diedit Admin
              </span>
            </div>

            {/* Current Image Preview */}
            <div className="relative h-44 w-full rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner group">
              <img
                src={currentHero}
                alt={form.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end p-3">
                <span className="text-[11px] text-white font-medium drop-shadow">
                  Pratinjau Banner Foto Sekolah Aktif
                </span>
              </div>
            </div>

            {uploadError && (
              <div className="text-xs text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg border border-rose-200 dark:border-rose-800/60">
                {uploadError}
              </div>
            )}

            {/* Upload & URL Input Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Foto dari Komputer</span>
                </button>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 text-center">
                  Mendukung file JPG, PNG, WebP (maks 5 MB)
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      heroImageUrl:
                        '/src/assets/images/avicenna_school_campus_1794464193346.jpg',
                    }))
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Gunakan Foto Kampus Default</span>
                </button>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 text-center">
                  Foto gedung kampus Avicenna asli
                </p>
              </div>
            </div>

            {/* Manual URL field */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Atau Tempelkan Link URL Foto Eksternal:
              </label>
              <input
                type="text"
                value={form.heroImageUrl || ''}
                onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                placeholder="https://contoh.sch.id/gedung-sekolah.jpg"
                className="w-full text-xs px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* SECTION 1B: LOGO PROFIL WEBSITE */}
          <div className="space-y-3 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Logo Profil Website (Tampil di Navbar, Favicon &amp; Sertifikat)</span>
              </h4>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                  className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Pakai Inisial Saja</span>
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {/* Live Brand Badge Preview */}
              <div className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 shadow-2xs shrink-0">
                {form.logoUrl ? (
                  <img
                    src={form.logoUrl}
                    alt="Pratinjau Logo Website"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white"
                  />
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold text-sm">
                    {form.logoInitial || 'AW'}
                  </span>
                )}
                <div className="text-left">
                  <div className="text-xs font-bold text-slate-900 dark:text-white max-w-[160px] truncate">
                    {form.name || 'Avicenna Way'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {form.logoUrl ? 'Logo Gambar Aktif' : 'Menggunakan Inisial'}
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                <input
                  type="file"
                  ref={logoInputRef}
                  onChange={handleLogoUpload}
                  accept="image/*"
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo Website</span>
                  </button>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    PNG/JPG/WebP (otomatis dioptimasi 192×192 px)
                  </span>
                </div>
                {logoUploadError && (
                  <div className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded border border-rose-200 dark:border-rose-800/60">
                    {logoUploadError}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SECTION 2: PROFIL LEMBAGA */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-1">
              <Building2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Profil Lembaga &amp; Lembaga Pendidikan</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Resmi Sekolah / Lembaga:
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Sekolah Avicenna Leadership"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Inisial Logo (1-4 Karakter):
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={form.logoInitial}
                  onChange={(e) =>
                    setForm({ ...form, logoInitial: e.target.value.toUpperCase() })
                  }
                  placeholder="AW"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg font-mono font-bold text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Visi Karakter / Tagline Sekolah:
              </label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Contoh: Membangun Karakter Unggul & Jiwa Kepemimpinan Berintegritas"
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Tahun Ajaran Aktif:
                </label>
                <input
                  type="text"
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="Contoh: Tahun Ajaran 2026/2027"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Website / Portal Sekolah:
                </label>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://avicenna.sch.id"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Alamat Lengkap Sekolah:
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Jl. Raya Fatmawati, Cilandak, Jakarta Selatan"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nomor Telepon / Kontak Resmi:
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="021-75908899"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: PEJABAT PENGESAH */}
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-1">
              <UserCheck className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>Pejabat Penandatangan Piagam &amp; Sertifikat 100%</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Lengkap &amp; Gelar:
                </label>
                <input
                  type="text"
                  required
                  value={form.principalName}
                  onChange={(e) =>
                    setForm({ ...form, principalName: e.target.value })
                  }
                  placeholder="Dr. Irwan Syahputra, M.Pd."
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  NIP / NIY:
                </label>
                <input
                  type="text"
                  value={form.principalNip}
                  onChange={(e) =>
                    setForm({ ...form, principalNip: e.target.value })
                  }
                  placeholder="19780512 200212 1 003"
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Jabatan Pengesah Resmi:
              </label>
              <input
                type="text"
                value={form.principalTitle}
                onChange={(e) =>
                  setForm({ ...form, principalTitle: e.target.value })
                }
                placeholder="Koordinator Avicenna Way & Kepala Lembaga"
                className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg"
              />
            </div>
          </div>

          {/* Footer Save & Reset */}
          <div className="pt-3 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Kembalikan Default</span>
            </button>

            <div className="flex items-center gap-2">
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
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition-colors"
              >
                {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isSaved ? 'Tersimpan!' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
