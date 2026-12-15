import {
  AvicennaValueItem,
  DailyLogDayStatus,
  DatedDailyLogEntry,
  DayOfWeek,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  SchoolUnit,
  TeacherStaff,
} from '../types';
import {
  buildEmptyActiveWeekDays,
  getDayNameIndonesian,
  getTeacherAllLogs,
  normalizeDateToISO,
  toDayOfWeekOrNull,
} from '../utils/calendarStats';
import { clearAccessToken, getAccessToken } from './firebaseAuth';

export const MASTER_SHEET_TABS = {
  USERS: 'Master_User_Guru',
  LOGS: 'Isian_Logbook',
  SCHOOL: 'Identitas_Sekolah',
  VALUES_HABITS: 'Master_Nilai_Habits',
  SETTINGS: 'Pengaturan_Sistem',
  ADMINS: 'Master_Admin',
} as const;

export interface FullAppDatabasePayload {
  teachers: TeacherStaff[];
  schoolIdentity: SchoolIdentity;
  avicennaValues: AvicennaValueItem[];
  habits: HabitItem[];
  settings: ReminderScheduleSettings;
  registeredAdmins: RegisteredAdmin[];
}

const VALID_DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

function safeSheetCell(val: string | undefined | null, maxLen: number = 45000): string {
  if (!val) return '';
  if (val.length <= maxLen) return val;
  if (val.startsWith('data:image/')) {
    return '[GAMBAR_TERSIMPAN_DI_CLOUD_FIRESTORE]';
  }
  return val.slice(0, maxLen);
}

function buildEmptyDays(): Record<DayOfWeek, DailyLogDayStatus> {
  return buildEmptyActiveWeekDays();
}

function buildMasterTabRows(data: FullAppDatabasePayload) {
  const nowIso = new Date().toISOString();

  // 1. Master_User_Guru
  const userRows: (string | number)[][] = [
    [
      'ID_Guru',
      'Nama_Lengkap',
      'NIP',
      'Jabatan_Role',
      'Unit_Sekolah',
      'No_WhatsApp',
      'Email',
      'Foto_Avatar_URL',
      'Reminder_Terakhir',
      'Apresiasi_Terakhir',
      'Diperbarui_Pada',
    ],
    ...data.teachers.map((t) => [
      t.id,
      t.name,
      t.nip,
      t.role,
      t.unit,
      t.phoneNumber,
      t.email || '',
      safeSheetCell(t.avatarUrl, 40000),
      t.lastReminderSentAt || '',
      t.lastAppreciationSentAt || '',
      nowIso,
    ]),
  ];

  // 2. Isian_Logbook
  const logRows: (string | number)[][] = [
    [
      'Log_Key',
      'Timestamp',
      'ID_Guru',
      'Nama_Guru',
      'NIP',
      'Unit_Sekolah',
      'No_WhatsApp',
      'Hari',
      'Tanggal',
      'Nilai_Avicenna_Way',
      'Nilai_7_Habits',
      'Catatan_Refleksi',
      'Catatan_Dokumentasi',
    ],
  ];

  data.teachers.forEach((t) => {
    const datedLogs = Object.values(getTeacherAllLogs(t)).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    datedLogs.forEach((log) => {
      if (log && log.isFilled) {
        logRows.push([
          `${t.id}_${log.date}`,
          log.filledAt || nowIso,
          t.id,
          t.name,
          t.nip,
          t.unit,
          t.phoneNumber,
          log.dayLabel || getDayNameIndonesian(log.date),
          log.date,
          log.characterValue || '-',
          log.habitValue || '-',
          log.reflection || '-',
          log.notes || '-',
        ]);
      }
    });
  });

  // 3. Identitas_Sekolah
  const s = data.schoolIdentity;
  const schoolRows: (string | number)[][] = [
    ['Field_Key', 'Nilai_Konfigurasi', 'Diperbarui_Pada'],
    ['name', s.name, nowIso],
    ['tagline', s.tagline, nowIso],
    ['logoInitial', s.logoInitial, nowIso],
    ['academicYear', s.academicYear, nowIso],
    ['address', s.address, nowIso],
    ['phone', s.phone, nowIso],
    ['website', s.website, nowIso],
    ['principalName', s.principalName, nowIso],
    ['principalNip', s.principalNip, nowIso],
    ['principalTitle', s.principalTitle, nowIso],
    ['heroImageUrl', safeSheetCell(s.heroImageUrl, 45000), nowIso],
    ['logoUrl', safeSheetCell(s.logoUrl, 45000), nowIso],
  ];

  // 4. Master_Nilai_Habits
  const valueHabitRows: (string | number)[][] = [
    ['ID', 'Kategori', 'Nomor_Urut', 'Nama_Nilai', 'Deskripsi', 'Warna'],
    ...data.avicennaValues.map((v, idx) => [
      v.id,
      'AvicennaWay',
      idx + 1,
      v.name,
      v.description,
      v.color || 'emerald',
    ]),
    ...data.habits.map((h) => [
      h.id,
      '7Habits',
      h.habitNumber,
      h.name,
      h.description,
      'amber',
    ]),
  ];

  // 5. Pengaturan_Sistem
  const cfg = data.settings;
  const settingRows: (string | number)[][] = [
    ['Setting_Key', 'Nilai', 'Keterangan'],
    ['autoReminderDaily', String(cfg.autoReminderDaily), 'Aktifkan reminder harian otomatis'],
    ['dailyReminderTime', cfg.dailyReminderTime, 'Jam reminder harian'],
    ['autoWeeklyResume', String(cfg.autoWeeklyResume), 'Aktifkan resume mingguan otomatis'],
    ['weeklyResumeDay', cfg.weeklyResumeDay, 'Hari rekap mingguan'],
    ['weeklyResumeTime', cfg.weeklyResumeTime, 'Jam rekap mingguan'],
    ['schoolName', cfg.schoolName, 'Nama Sekolah'],
    ['schoolCoordinatorName', cfg.schoolCoordinatorName, 'Nama Koordinator'],
    ['coordinatorContact', cfg.coordinatorContact, 'Kontak WhatsApp Koordinator'],
    ['adminWhatsAppNumber', cfg.adminWhatsAppNumber || cfg.coordinatorContact || '', 'Nomor WhatsApp Admin Pengirim Info Otomatis'],
    ['adminWhatsAppName', cfg.adminWhatsAppName || 'Admin Utama Avicenna', 'Nama Admin Pengirim WA'],
    ['autoSendAdminSummary', String(Boolean(cfg.autoSendAdminSummary)), 'Otomatis kirim rekap info harian ke No. Admin WA'],
    ['whatsappGatewayUrl', cfg.whatsappGatewayUrl || '', 'URL Webhook / Gateway WA Otomatis (Opsional)'],
    ['lastAutoReminderDate', cfg.lastAutoReminderDate || '', 'Tanggal pengiriman WA otomatis harian terakhir'],
    ['waReminderTemplate', cfg.waReminderTemplate || '', 'Template Teks Pengingat WA Guru'],
    ['waDailyReminderTemplate', cfg.waDailyReminderTemplate || '', 'Template Teks WA Otomatis Harian'],
    ['waAppreciationTemplate', cfg.waAppreciationTemplate || '', 'Template Teks WA Apresiasi & Sertifikat 100%'],
    ['certificateTitle', cfg.certificateTitle || '', 'Judul Sertifikat Penghargaan 100%'],
    ['certificateBodyText', cfg.certificateBodyText || '', 'Kalimat Utama Sertifikat Penghargaan'],
    ['autoLockFilledLog', String(cfg.autoLockFilledLog !== false), 'Matikan otomatis form jika tanggal sudah terisi'],
    ['autoCloseAtCutoff', String(cfg.autoCloseAtCutoff !== false), 'Tutup otomatis pengisian setelah Jumat 17.00 WIB'],
    ['cutoffUnlockUntil', cfg.cutoffUnlockUntil || '', 'Batas waktu buka kunci sementara oleh Admin (ISO)'],
    ['cutoffUnlockDurationMinutes', String(cfg.cutoffUnlockDurationMinutes ?? 120), 'Durasi buka kunci sementara (menit)'],
    ['cutoffUnlockBy', cfg.cutoffUnlockBy || '', 'Admin yang membuka kunci sementara'],
  ];

  // 6. Master_Admin (Registered Email Admins & Dummy Admin Accounts)
  const adminRows: (string | number)[][] = [
    [
      'ID_Admin',
      'Email_Terdaftar',
      'Nama_Admin',
      'Jabatan_Role',
      'Tipe_Akun',
      'Status_Aktif',
      'Ditambahkan_Pada',
      'Ditambahkan_Oleh',
    ],
    ...(data.registeredAdmins || []).map((a) => [
      a.id,
      a.email.trim().toLowerCase(),
      a.name,
      a.role,
      a.isDummy ? 'Dummy' : 'Resmi',
      a.isActive ? 'AKTIF' : 'NONAKTIF',
      a.addedAt || nowIso.split('T')[0],
      a.addedBy || 'zieridho13@gmail.com',
    ]),
  ];

  return {
    userRows,
    logRows,
    schoolRows,
    valueHabitRows,
    settingRows,
    adminRows,
  };
}

/**
 * Ensures all 5 Master Tabs exist in the target Spreadsheet
 */
async function ensureMasterTabsExist(spreadsheetId: string, token: string): Promise<void> {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!metaRes.ok) {
    if (metaRes.status === 401) clearAccessToken();
    const err = await metaRes.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Tidak dapat mengakses metadata Google Spreadsheet');
  }
  const meta = await metaRes.json();
  const existingTitles = new Set<string>(
    (meta.sheets || []).map((s: any) => s.properties?.title)
  );

  const requiredTabs = Object.values(MASTER_SHEET_TABS);
  const missingTabs = requiredTabs.filter((t) => !existingTitles.has(t));

  if (missingTabs.length > 0) {
    const addRequests = missingTabs.map((title) => ({
      addSheet: {
        properties: {
          title,
          gridProperties: { rowCount: 1000, columnCount: 15, frozenRowCount: 1 },
        },
      },
    }));

    const batchRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests: addRequests }),
      }
    );

    if (!batchRes.ok) {
      const err = await batchRes.json();
      throw new Error(err.error?.message || 'Gagal menambahkan sheet Master ke spreadsheet');
    }
  }
}

/**
 * Creates a complete 5-Tab Master Google Spreadsheet in Google Drive and populates all initial data
 */
export async function createMasterGoogleSpreadsheet(
  initialData?: FullAppDatabasePayload
): Promise<{
  success: boolean;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  message: string;
}> {
  try {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Silakan Sign in with Google terlebih dahulu agar sistem dapat membuat Master Spreadsheet di Google Drive Anda.');
    }

    const title = `MASTER DATABASE - Avicenna Way Daily Log (${new Date().getFullYear()})`;
    const url = 'https://sheets.googleapis.com/v4/spreadsheets';

    const sheetsPayload = Object.values(MASTER_SHEET_TABS).map((tabTitle) => ({
      properties: {
        title: tabTitle,
        gridProperties: {
          rowCount: 1000,
          columnCount: 15,
          frozenRowCount: 1,
        },
      },
    }));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: { title },
        sheets: sheetsPayload,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Gagal membuat Master Google Spreadsheet');
    }

    const created = await response.json();
    const spreadsheetId = created.spreadsheetId as string;
    const spreadsheetUrl = created.spreadsheetUrl as string;

    if (initialData) {
      await syncFullMasterSpreadsheet(spreadsheetId, initialData);
    }

    return {
      success: true,
      spreadsheetId,
      spreadsheetUrl,
      message: 'Master Google Spreadsheet (5 Tab Lengkap) berhasil dibuat & diisi data awal!',
    };
  } catch (e: any) {
    return {
      success: false,
      message: e.message || 'Gagal membuat Master Google Spreadsheet',
    };
  }
}

/**
 * Overwrites/Syncs all 5 Master Tabs cleanly (User/Guru, Isian Logbook, Identitas Sekolah, Nilai & Habits, Pengaturan)
 */
export async function syncFullMasterSpreadsheet(
  spreadsheetId: string,
  data: FullAppDatabasePayload
): Promise<{ success: boolean; rowCount: number; message: string }> {
  try {
    const token = await getAccessToken();
    if (!token) {
      return {
        success: false,
        rowCount: 0,
        message: 'Token Google OAuth belum aktif. Silakan Login dengan Google untuk menyinkronkan ke Master Spreadsheet.',
      };
    }

    await ensureMasterTabsExist(spreadsheetId, token);

    const { userRows, logRows, schoolRows, valueHabitRows, settingRows, adminRows } =
      buildMasterTabRows(data);

    // 1. Clear all 6 tabs first to prevent stale/duplicate rows after edits or deletions
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ranges: [
            `${MASTER_SHEET_TABS.USERS}!A1:Z1000`,
            `${MASTER_SHEET_TABS.LOGS}!A1:Z2000`,
            `${MASTER_SHEET_TABS.SCHOOL}!A1:Z200`,
            `${MASTER_SHEET_TABS.VALUES_HABITS}!A1:Z500`,
            `${MASTER_SHEET_TABS.SETTINGS}!A1:Z200`,
            `${MASTER_SHEET_TABS.ADMINS}!A1:Z500`,
          ],
        }),
      }
    );

    // 2. Write all 6 Master Tabs in one atomic batchUpdate
    const updateRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: [
            { range: `${MASTER_SHEET_TABS.USERS}!A1`, values: userRows },
            { range: `${MASTER_SHEET_TABS.LOGS}!A1`, values: logRows },
            { range: `${MASTER_SHEET_TABS.SCHOOL}!A1`, values: schoolRows },
            { range: `${MASTER_SHEET_TABS.VALUES_HABITS}!A1`, values: valueHabitRows },
            { range: `${MASTER_SHEET_TABS.SETTINGS}!A1`, values: settingRows },
            { range: `${MASTER_SHEET_TABS.ADMINS}!A1`, values: adminRows },
          ],
        }),
      }
    );

    if (!updateRes.ok) {
      if (updateRes.status === 401) clearAccessToken();
      const err = await updateRes.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Gagal menulis batch data ke Master Google Spreadsheet');
    }

    const totalWritten = (userRows.length - 1) + (logRows.length - 1);
    return {
      success: true,
      rowCount: totalWritten,
      message: `Sinkronisasi Master Spreadsheet berhasil! (${userRows.length - 1} Guru/Staf, ${logRows.length - 1} Logbook & ${adminRows.length - 1} Email Admin tersimpan)`,
    };
  } catch (e: any) {
    return {
      success: false,
      rowCount: 0,
      message: e.message || 'Gagal menyinkronkan ke Master Google Spreadsheet',
    };
  }
}

/**
 * Helper to parse raw 6-tab sheet arrays back into strongly typed app state
 */
function parseMasterSheetRanges(
  userValues: string[][],
  logValues: string[][],
  schoolValues: string[][],
  valueHabitValues: string[][],
  settingValues: string[][],
  adminValues: string[][],
  fallbackData: FullAppDatabasePayload
): Partial<FullAppDatabasePayload> {
  const result: Partial<FullAppDatabasePayload> = {};

  // 1. Parse Identitas Sekolah
  if (schoolValues && schoolValues.length > 1) {
    const schoolMap: Record<string, string> = {};
    schoolValues.slice(1).forEach((row) => {
      if (row[0]) schoolMap[row[0]] = row[1] || '';
    });
    const parsedHero =
      schoolMap.heroImageUrl && schoolMap.heroImageUrl !== '[GAMBAR_TERSIMPAN_DI_CLOUD_FIRESTORE]'
        ? schoolMap.heroImageUrl
        : fallbackData.schoolIdentity.heroImageUrl;
    const parsedLogo =
      schoolMap.logoUrl && schoolMap.logoUrl !== '[GAMBAR_TERSIMPAN_DI_CLOUD_FIRESTORE]'
        ? schoolMap.logoUrl
        : fallbackData.schoolIdentity.logoUrl;

    result.schoolIdentity = {
      name: schoolMap.name || fallbackData.schoolIdentity.name,
      tagline: schoolMap.tagline || fallbackData.schoolIdentity.tagline,
      logoInitial: schoolMap.logoInitial || fallbackData.schoolIdentity.logoInitial,
      academicYear: schoolMap.academicYear || fallbackData.schoolIdentity.academicYear,
      address: schoolMap.address || fallbackData.schoolIdentity.address,
      phone: schoolMap.phone || fallbackData.schoolIdentity.phone,
      website: schoolMap.website || fallbackData.schoolIdentity.website,
      principalName: schoolMap.principalName || fallbackData.schoolIdentity.principalName,
      principalNip: schoolMap.principalNip || fallbackData.schoolIdentity.principalNip,
      principalTitle: schoolMap.principalTitle || fallbackData.schoolIdentity.principalTitle,
      heroImageUrl: parsedHero,
      logoUrl: parsedLogo,
    };
  }

  // 2. Parse Master Nilai & 7 Habits
  if (valueHabitValues && valueHabitValues.length >= 1 && valueHabitValues[0]?.[0] === 'ID') {
    const parsedValues: AvicennaValueItem[] = [];
    const parsedHabits: HabitItem[] = [];
    valueHabitValues.slice(1).forEach((row) => {
      const [id, kategori, nomor, nama, deskripsi, warna] = row;
      if (!id || !nama) return;
      if (kategori === 'AvicennaWay') {
        parsedValues.push({
          id,
          name: nama,
          description: deskripsi || '',
          color: warna || 'emerald',
        });
      } else if (kategori === '7Habits') {
        parsedHabits.push({
          id,
          habitNumber: Number(nomor) || parsedHabits.length + 1,
          name: nama,
          description: deskripsi || '',
        });
      }
    });
    result.avicennaValues = parsedValues;
    result.habits = parsedHabits.sort((a, b) => a.habitNumber - b.habitNumber);
  }

  // 3. Parse Pengaturan Sistem
  if (settingValues && settingValues.length > 1) {
    const sMap: Record<string, string> = {};
    settingValues.slice(1).forEach((row) => {
      const key = String(row[0] ?? '').trim();
      if (key) sMap[key] = row[1] !== undefined && row[1] !== null ? String(row[1]).trim() : '';
    });
    result.settings = {
      autoReminderDaily: (sMap.autoReminderDaily || '').toLowerCase() === 'true',
      dailyReminderTime: sMap.dailyReminderTime || fallbackData.settings.dailyReminderTime,
      autoWeeklyResume: (sMap.autoWeeklyResume || '').toLowerCase() === 'true',
      weeklyResumeDay: sMap.weeklyResumeDay === 'Sabtu' ? 'Sabtu' : 'Jumat',
      weeklyResumeTime: sMap.weeklyResumeTime || fallbackData.settings.weeklyResumeTime,
      schoolName: sMap.schoolName || fallbackData.settings.schoolName,
      schoolCoordinatorName: sMap.schoolCoordinatorName || fallbackData.settings.schoolCoordinatorName,
      coordinatorContact: sMap.coordinatorContact || fallbackData.settings.coordinatorContact,
      adminWhatsAppNumber: sMap.adminWhatsAppNumber || sMap.coordinatorContact || fallbackData.settings.adminWhatsAppNumber || '',
      adminWhatsAppName: sMap.adminWhatsAppName || fallbackData.settings.adminWhatsAppName || 'Admin Utama Avicenna',
      autoSendAdminSummary: (sMap.autoSendAdminSummary || '').toLowerCase() === 'true',
      whatsappGatewayUrl: sMap.whatsappGatewayUrl || fallbackData.settings.whatsappGatewayUrl || '',
      lastAutoReminderDate: sMap.lastAutoReminderDate || fallbackData.settings.lastAutoReminderDate || '',
      waReminderTemplate: sMap.waReminderTemplate || fallbackData.settings.waReminderTemplate || '',
      waDailyReminderTemplate: sMap.waDailyReminderTemplate || fallbackData.settings.waDailyReminderTemplate || '',
      waAppreciationTemplate: sMap.waAppreciationTemplate || fallbackData.settings.waAppreciationTemplate || '',
      certificateTitle: sMap.certificateTitle || fallbackData.settings.certificateTitle || '',
      certificateBodyText: sMap.certificateBodyText || fallbackData.settings.certificateBodyText || '',
      autoLockFilledLog:
        sMap.autoLockFilledLog !== undefined
          ? sMap.autoLockFilledLog.toLowerCase() !== 'false'
          : fallbackData.settings.autoLockFilledLog ?? true,
      autoCloseAtCutoff:
        sMap.autoCloseAtCutoff !== undefined
          ? sMap.autoCloseAtCutoff.toLowerCase() !== 'false'
          : fallbackData.settings.autoCloseAtCutoff ?? true,
      cutoffUnlockUntil: sMap.cutoffUnlockUntil ?? fallbackData.settings.cutoffUnlockUntil ?? '',
      cutoffUnlockDurationMinutes: sMap.cutoffUnlockDurationMinutes
        ? Number(sMap.cutoffUnlockDurationMinutes) || 120
        : fallbackData.settings.cutoffUnlockDurationMinutes ?? 120,
      cutoffUnlockBy: sMap.cutoffUnlockBy ?? fallbackData.settings.cutoffUnlockBy ?? '',
    };
  }

  // 4. Parse Master_User_Guru + Isian_Logbook
  if (userValues && userValues.length >= 1 && userValues[0]?.[0] === 'ID_Guru') {
    const teacherMap = new Map<string, TeacherStaff>();

    userValues.slice(1).forEach((row) => {
      const [idRaw, nameRaw, nipRaw, roleRaw, unitRaw, phoneRaw, emailRaw, avatarRaw, lastRemRaw, lastAppRaw] = row;
      const id = String(idRaw ?? '').trim();
      const name = String(nameRaw ?? '').trim();
      if (!id || !name) return;
      const validUnits: SchoolUnit[] = ['SD Avicenna', 'SMP Avicenna', 'SMA Avicenna', 'Staf & Operasional'];
      const unitStr = String(unitRaw ?? '').trim();
      const safeUnit = validUnits.includes(unitStr as SchoolUnit) ? (unitStr as SchoolUnit) : 'SMP Avicenna';
      const avatarUrl = String(avatarRaw ?? '').trim();
      teacherMap.set(id, {
        id,
        name,
        nip: String(nipRaw ?? '').trim(),
        role: String(roleRaw ?? '').trim() || 'Guru',
        unit: safeUnit,
        phoneNumber: String(phoneRaw ?? '').trim(),
        email: String(emailRaw ?? '').trim(),
        avatarUrl:
          avatarUrl && avatarUrl !== '[GAMBAR_TERSIMPAN_DI_CLOUD_FIRESTORE]' ? avatarUrl : undefined,
        days: buildEmptyDays(),
        dailyLogs: {},
        lastReminderSentAt: String(lastRemRaw ?? '').trim() || undefined,
        lastAppreciationSentAt: String(lastAppRaw ?? '').trim() || undefined,
      });
    });

    if (logValues && logValues.length > 1) {
      logValues.slice(1).forEach((row) => {
        const [, timestampRaw, teacherIdRaw, , , , , dayRaw, dateRaw, charVal, habitVal, reflection, notes] = row;
        const teacherId = String(teacherIdRaw ?? '').trim();
        const teacher = teacherMap.get(teacherId);
        if (!teacher) return;

        const cleanDate =
          normalizeDateToISO(dateRaw) || normalizeDateToISO(timestampRaw);
        if (!cleanDate) return;

        const dayLabel = (dayRaw && String(dayRaw).trim()) || getDayNameIndonesian(cleanDate);
        const timestamp = timestampRaw !== undefined && timestampRaw !== null ? String(timestampRaw).trim() : '';
        const cleanChar = charVal && String(charVal).trim() !== '-' ? String(charVal).trim() : undefined;
        const cleanHabit = habitVal && String(habitVal).trim() !== '-' ? String(habitVal).trim() : undefined;
        const cleanReflection = reflection && String(reflection).trim() !== '-' ? String(reflection).trim() : undefined;
        const cleanNotes = notes && String(notes).trim() !== '-' ? String(notes).trim() : undefined;

        if (!teacher.dailyLogs) teacher.dailyLogs = {};
        teacher.dailyLogs[cleanDate] = {
          date: cleanDate,
          dayLabel,
          isFilled: true,
          filledAt: timestamp || undefined,
          characterValue: cleanChar,
          habitValue: cleanHabit,
          reflection: cleanReflection,
          notes: cleanNotes,
        };

        const dayStr = String(dayRaw ?? '').trim();
        const dayOfWeek = VALID_DAYS.includes(dayStr as DayOfWeek)
          ? (dayStr as DayOfWeek)
          : toDayOfWeekOrNull(cleanDate);

        if (dayOfWeek) {
          const existingSlot = teacher.days[dayOfWeek];
          if (!existingSlot?.isFilled || cleanDate >= (normalizeDateToISO(existingSlot.date) || '')) {
            teacher.days[dayOfWeek] = {
              day: dayOfWeek,
              date: cleanDate,
              isFilled: true,
              filledAt: timestamp || undefined,
              characterValue: cleanChar,
              habitValue: cleanHabit,
              reflection: cleanReflection,
              notes: cleanNotes,
            };
          }
        }
      });
    }

    result.teachers = Array.from(teacherMap.values());
  }

  // 5. Parse Master_Admin
  if (adminValues && adminValues.length >= 1 && adminValues[0]?.[0] === 'ID_Admin') {
    const parsedAdmins: RegisteredAdmin[] = [];
    adminValues.slice(1).forEach((row) => {
      const [id, email, name, role, tipeAkun, statusAktif, addedAt, addedBy] = row;
      if (!email || !String(email).includes('@')) return;
      const cleanEmail = String(email).trim().toLowerCase();
      parsedAdmins.push({
        id: id || cleanEmail.replace(/[^a-z0-9_-]/g, '_'),
        email: cleanEmail,
        name: name || 'Admin Utama',
        role: role || 'Admin Utama',
        isDummy: String(tipeAkun || '').toLowerCase() === 'dummy',
        isActive: String(statusAktif || 'AKTIF').toUpperCase() !== 'NONAKTIF',
        addedAt: addedAt || new Date().toISOString().split('T')[0],
        addedBy: addedBy || 'spreadsheet',
      });
    });
    if (!parsedAdmins.some((a) => a.email === 'zieridho13@gmail.com')) {
      parsedAdmins.unshift({
        id: 'zieridho13_gmail_com',
        email: 'zieridho13@gmail.com',
        name: 'Admin Utama (@zieridho13)',
        role: 'Super Admin & Pengembang',
        isDummy: false,
        isActive: true,
        addedAt: '2026-11-12',
        addedBy: 'system',
      });
    }
    result.registeredAdmins = parsedAdmins;
  }

  return result;
}

/**
 * Pulls/Loads ALL data from the Master Google Spreadsheet via Google Sheets API
 */
export async function loadFullMasterSpreadsheet(
  spreadsheetId: string,
  fallbackData: FullAppDatabasePayload
): Promise<{ success: boolean; data?: Partial<FullAppDatabasePayload>; message: string }> {
  try {
    const token = await getAccessToken();
    if (!token) {
      return {
        success: false,
        message: 'Silakan Sign in with Google terlebih dahulu untuk menarik data dari Master Google Spreadsheet.',
      };
    }

    const ranges = [
      `${MASTER_SHEET_TABS.USERS}!A1:K1000`,
      `${MASTER_SHEET_TABS.LOGS}!A1:M2000`,
      `${MASTER_SHEET_TABS.SCHOOL}!A1:C100`,
      `${MASTER_SHEET_TABS.VALUES_HABITS}!A1:F500`,
      `${MASTER_SHEET_TABS.SETTINGS}!A1:C100`,
      `${MASTER_SHEET_TABS.ADMINS}!A1:H500`,
    ]
      .map((r) => `ranges=${encodeURIComponent(r)}`)
      .join('&');

    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      if (res.status === 401) clearAccessToken();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Gagal membaca data dari Master Google Spreadsheet');
    }

    const json = await res.json();
    const vr = json.valueRanges || [];
    const parsed = parseMasterSheetRanges(
      vr[0]?.values || [],
      vr[1]?.values || [],
      vr[2]?.values || [],
      vr[3]?.values || [],
      vr[4]?.values || [],
      vr[5]?.values || [],
      fallbackData
    );

    return {
      success: true,
      data: parsed,
      message: `Data Master berhasil ditarik dari Google Spreadsheet (${parsed.teachers?.length ?? 0} Guru/Staf & ${parsed.registeredAdmins?.length ?? 0} Admin).`,
    };
  } catch (e: any) {
    return {
      success: false,
      message: e.message || 'Gagal membaca Master Google Spreadsheet',
    };
  }
}

/**
 * Legacy-compatible single log append (also kept for quick submits)
 */
export async function appendLogToGoogleSheet(
  spreadsheetId: string,
  teacher: TeacherStaff,
  log: DailyLogDayStatus
): Promise<{ success: boolean; message: string }> {
  try {
    const token = await getAccessToken();
    if (!token) {
      return {
        success: false,
        message: 'Belum login ke Akun Google.',
      };
    }

    const range = `${MASTER_SHEET_TABS.LOGS}!A:M`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW`;

    const row = [
      `${teacher.id}_${log.date || log.day}`,
      log.filledAt || new Date().toISOString(),
      teacher.id,
      teacher.name,
      teacher.nip,
      teacher.unit,
      teacher.phoneNumber,
      log.day,
      log.date,
      log.characterValue || '-',
      log.habitValue || '-',
      log.reflection || '-',
      log.notes || '-',
    ];

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [row] }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Gagal mengirim log ke Google Sheets');
    }

    return {
      success: true,
      message: 'Berhasil tersinkronisasi ke Master Google Spreadsheet!',
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Gagal sinkron ke Google Sheets',
    };
  }
}

// ==========================================
// GOOGLE APPS SCRIPT WEB APP BRIDGE (CROSS-BROWSER ZERO-AUTH)
// ==========================================

export async function pullMasterFromAppsScript(
  webAppUrl: string,
  fallbackData: FullAppDatabasePayload
): Promise<{ success: boolean; data?: Partial<FullAppDatabasePayload>; message: string }> {
  try {
    const res = await fetch(`${webAppUrl}?action=getAll`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.message || 'Apps Script mengembalikan error');
    }

    const parsed = parseMasterSheetRanges(
      json.users || [],
      json.logs || [],
      json.school || [],
      json.valuesHabits || [],
      json.settings || [],
      json.admins || [],
      fallbackData
    );

    return {
      success: true,
      data: parsed,
      message: 'Data berhasil dimuat langsung dari Master Spreadsheet (Apps Script)!',
    };
  } catch (e: any) {
    return {
      success: false,
      message: `Gagal memuat via Apps Script: ${e.message}`,
    };
  }
}

export async function pushMasterToAppsScript(
  webAppUrl: string,
  data: FullAppDatabasePayload
): Promise<{ success: boolean; message: string }> {
  try {
    const tabs = buildMasterTabRows(data);
    const res = await fetch(webAppUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'syncAll',
        users: tabs.userRows,
        logs: tabs.logRows,
        school: tabs.schoolRows,
        valuesHabits: tabs.valueHabitRows,
        settings: tabs.settingRows,
        admins: tabs.adminRows,
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.message || 'Apps Script gagal menyimpan');
    }
    return {
      success: true,
      message: 'Semua perubahan berhasil disimpan ke Master Google Spreadsheet!',
    };
  } catch (e: any) {
    return {
      success: false,
      message: `Gagal menyimpan ke Apps Script: ${e.message}`,
    };
  }
}

export function generateMasterAppsScriptCode(): string {
  return `// =========================================================================
// MASTER DATABASE BRIDGE - DAILY LOG AVICENNA WAY
// Tempelkan kode ini di Master Google Spreadsheet:
// Menu: Ekstensi (Extensions) > Apps Script > Tempel > Deploy > Web App
// Set "Who has access" (Yang memiliki akses) = "Anyone" (Siapa saja)
// =========================================================================

var TABS = {
  USERS: 'Master_User_Guru',
  LOGS: 'Isian_Logbook',
  SCHOOL: 'Identitas_Sekolah',
  VALUES_HABITS: 'Master_Nilai_Habits',
  SETTINGS: 'Pengaturan_Sistem',
  ADMINS: 'Master_Admin'
};

function getOrCreateTab(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function readTabMatrix(ss, name) {
  var sheet = getOrCreateTab(ss, name);
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  var values = sheet.getDataRange().getValues();
  return values.map(function (row) {
    return row.map(function (cell) {
      if (cell instanceof Date) {
        if (cell.getHours() === 0 && cell.getMinutes() === 0 && cell.getSeconds() === 0) {
          return Utilities.formatDate(cell, tz, 'yyyy-MM-dd');
        }
        return Utilities.formatDate(cell, tz, 'yyyy-MM-dd HH:mm');
      }
      return cell;
    });
  });
}

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var payload = {
      success: true,
      users: readTabMatrix(ss, TABS.USERS),
      logs: readTabMatrix(ss, TABS.LOGS),
      school: readTabMatrix(ss, TABS.SCHOOL),
      valuesHabits: readTabMatrix(ss, TABS.VALUES_HABITS),
      settings: readTabMatrix(ss, TABS.SETTINGS),
      admins: readTabMatrix(ss, TABS.ADMINS),
      updatedAt: new Date().toISOString()
    };
    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function writeTabMatrix(ss, tabName, matrix) {
  if (!matrix || !matrix.length) return;
  var sheet = getOrCreateTab(ss, tabName);
  sheet.clearContents();
  var range = sheet.getRange(1, 1, matrix.length, matrix[0].length);
  range.setNumberFormat('@STRING@');
  range.setValues(matrix);
  sheet.setFrozenRows(1);
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'syncAll') {
      if (body.users) writeTabMatrix(ss, TABS.USERS, body.users);
      if (body.logs) writeTabMatrix(ss, TABS.LOGS, body.logs);
      if (body.school) writeTabMatrix(ss, TABS.SCHOOL, body.school);
      if (body.valuesHabits) writeTabMatrix(ss, TABS.VALUES_HABITS, body.valuesHabits);
      if (body.settings) writeTabMatrix(ss, TABS.SETTINGS, body.settings);
      if (body.admins) writeTabMatrix(ss, TABS.ADMINS, body.admins);
    }
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, message: 'Master Spreadsheet updated' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
}
