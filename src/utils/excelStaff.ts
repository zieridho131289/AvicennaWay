import * as XLSX from 'xlsx';
import { DayOfWeek, SchoolUnit, TeacherStaff } from '../types';
import { getTodayDateISO } from './calendarStats';
import { getCompletionStats, normalizeWhatsAppNumber } from './whatsapp';

export interface ParsedExcelTeacherRow {
  id?: string;
  name: string;
  nip: string;
  role: string;
  unit: SchoolUnit;
  phoneNumber: string;
  email: string;
  isValid: boolean;
  note?: string;
}

function normalizeUnit(raw: string): SchoolUnit {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('sma')) return 'SMA Avicenna';
  if (lower.includes('smp')) return 'SMP Avicenna';
  if (lower.includes('sd')) return 'SD Avicenna';
  if (lower.includes('staf') || lower.includes('staff') || lower.includes('tu') || lower.includes('operasional')) {
    return 'Staf & Operasional';
  }
  return 'SD Avicenna';
}

function buildEmptyWeekDays() {
  return {
    Senin: { day: 'Senin' as DayOfWeek, date: '2026-11-09', isFilled: false },
    Selasa: { day: 'Selasa' as DayOfWeek, date: '2026-11-10', isFilled: false },
    Rabu: { day: 'Rabu' as DayOfWeek, date: '2026-11-11', isFilled: false },
    Kamis: { day: 'Kamis' as DayOfWeek, date: '2026-11-12', isFilled: false },
    Jumat: { day: 'Jumat' as DayOfWeek, date: '2026-11-13', isFilled: false },
  };
}

function getFieldByAliases(row: Record<string, unknown>, aliases: string[]): string {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    const exact = entries.find(
      ([k]) => k.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === alias
    );
    if (exact && String(exact[1] ?? '').trim() !== '') {
      return String(exact[1]).trim();
    }
  }
  for (const alias of aliases) {
    const partial = entries.find(([k]) =>
      k.trim().toLowerCase().replace(/[^a-z0-9]/g, '').includes(alias)
    );
    if (partial && String(partial[1] ?? '').trim() !== '') {
      return String(partial[1]).trim();
    }
  }
  return '';
}

export function exportTeachersToExcel(
  teachers: TeacherStaff[],
  schoolName: string = 'Avicenna'
): void {
  const rows = teachers.map((t, index) => {
    const stats = getCompletionStats(t);
    return {
      No: index + 1,
      ID_Guru: t.id,
      Nama_Lengkap: t.name,
      NIP: t.nip || '',
      Jabatan_Role: t.role || '',
      Unit_Sekolah: t.unit,
      No_WhatsApp: t.phoneNumber || '',
      Email: t.email || '',
      Progres_Pekan_Ini: `${stats.percentage}% (${stats.filledCount}/5)`,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 30 },
    { wch: 16 },
    { wch: 28 },
    { wch: 20 },
    { wch: 18 },
    { wch: 30 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Direktori_Guru_Staf');

  const safeSlug = schoolName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const filename = `Data_Guru_Staf_${safeSlug || 'Avicenna'}_${getTodayDateISO()}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

export function downloadTeacherImportTemplateExcel(): void {
  const sampleRows = [
    {
      Nama_Lengkap: 'Ahmad Fauzan, S.Pd.',
      NIP: 'AV-2026-201',
      Jabatan_Role: 'Guru IPA & Wali Kelas 7A',
      Unit_Sekolah: 'SMP Avicenna',
      No_WhatsApp: '081234567890',
      Email: 'ahmad.fauzan@avicenna.sch.id',
    },
    {
      Nama_Lengkap: 'Rina Marlina, M.Pd.',
      NIP: 'AV-2026-202',
      Jabatan_Role: 'Guru Bahasa Indonesia',
      Unit_Sekolah: 'SMA Avicenna',
      No_WhatsApp: '085612345678',
      Email: 'rina.marlina@avicenna.sch.id',
    },
    {
      Nama_Lengkap: 'Siti Aminah, S.E.',
      NIP: 'AV-2026-203',
      Jabatan_Role: 'Staf Administrasi & TU',
      Unit_Sekolah: 'Staf & Operasional',
      No_WhatsApp: '081398765432',
      Email: 'siti.aminah@avicenna.sch.id',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 28 },
    { wch: 16 },
    { wch: 28 },
    { wch: 20 },
    { wch: 18 },
    { wch: 32 },
  ];

  const guideRows = [
    { Kolom: 'Nama_Lengkap', Keterangan: 'Wajib diisi. Nama lengkap beserta gelar guru/staf.' },
    { Kolom: 'NIP', Keterangan: 'Nomor Induk Pegawai / NIY (opsional, dibuat otomatis jika kosong).' },
    { Kolom: 'Jabatan_Role', Keterangan: 'Jabatan, mapel, atau tugas utama (contoh: Guru Matematika).' },
    { Kolom: 'Unit_Sekolah', Keterangan: 'Pilihan valid: SD Avicenna | SMP Avicenna | SMA Avicenna | Staf & Operasional' },
    { Kolom: 'No_WhatsApp', Keterangan: 'Wajib diisi. Bisa diawali 08... atau 628... untuk reminder WA.' },
    { Kolom: 'Email', Keterangan: 'Email resmi sekolah (opsional).' },
  ];
  const guideSheet = XLSX.utils.json_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 18 }, { wch: 68 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template_Guru_Staf');
  XLSX.utils.book_append_sheet(workbook, guideSheet, 'Panduan_Pengisian');
  XLSX.writeFile(workbook, 'Template_Import_Guru_Staf_Avicenna.xlsx');
}

export async function parseTeachersFromExcelFile(
  file: File
): Promise<ParsedExcelTeacherRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
  });

  return rawRows
    .map((row) => {
      const id = getFieldByAliases(row, ['idguru', 'id']);
      const name = getFieldByAliases(row, ['namalengkap', 'namaguru', 'nama', 'name']);
      const nip = getFieldByAliases(row, ['nip', 'niy', 'nomorpegawai']);
      const role = getFieldByAliases(row, ['jabatanrole', 'jabatan', 'role', 'mapel', 'tugas']);
      const unitRaw = getFieldByAliases(row, ['unitsekolah', 'unit', 'jenjang']);
      const phoneRaw = getFieldByAliases(row, ['nowhatsapp', 'whatsapp', 'nowa', 'nohp', 'phone', 'telepon', 'telp']);
      const email = getFieldByAliases(row, ['email', 'surel']);

      const normalizedPhone = normalizeWhatsAppNumber(phoneRaw);
      const hasName = name.length >= 2;
      const hasPhone = normalizedPhone.length >= 8;

      return {
        id: id || undefined,
        name,
        nip,
        role: role || 'Tenaga Pendidik',
        unit: normalizeUnit(unitRaw),
        phoneNumber: normalizedPhone,
        email:
          email ||
          (hasName
            ? `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@avicenna.sch.id`
            : ''),
        isValid: hasName && hasPhone,
        note: !hasName
          ? 'Nama kosong'
          : !hasPhone
          ? 'No. WA belum valid'
          : undefined,
      };
    })
    .filter((r) => r.name || r.phoneNumber || r.nip);
}

export function buildTeacherEntitiesFromExcelRows(
  rows: ParsedExcelTeacherRow[],
  existingTeachers: TeacherStaff[],
  mode: 'merge' | 'append'
): TeacherStaff[] {
  const timestamp = Date.now();
  const validRows = rows.filter((r) => r.isValid);

  return validRows.map((row, idx) => {
    const matched =
      mode === 'merge'
        ? existingTeachers.find(
            (t) =>
              (row.id && t.id === row.id) ||
              (row.nip && t.nip && t.nip.toLowerCase() === row.nip.toLowerCase()) ||
              t.name.toLowerCase() === row.name.toLowerCase()
          )
        : undefined;

    if (matched) {
      return {
        ...matched,
        name: row.name,
        nip: row.nip || matched.nip,
        role: row.role || matched.role,
        unit: row.unit,
        phoneNumber: row.phoneNumber || matched.phoneNumber,
        email: row.email || matched.email,
      };
    }

    return {
      id: row.id && !existingTeachers.some((t) => t.id === row.id) ? row.id : `tch-${timestamp}-${idx}`,
      name: row.name,
      nip: row.nip || `AV-2026-${Math.floor(100 + Math.random() * 900)}`,
      role: row.role || 'Tenaga Pendidik',
      unit: row.unit,
      phoneNumber: row.phoneNumber,
      email: row.email,
      days: buildEmptyWeekDays(),
      dailyLogs: {},
    };
  });
}
