import { DayOfWeek, ReminderScheduleSettings, ReminderTone, TeacherStaff } from '../types';
import {
  formatIndonesianDateFull,
  getActiveWeekRangeLabel,
  getTeacherActiveWeekDays,
  getTeacherAllLogs,
  getTodayDateISO,
} from './calendarStats';

export const DEFAULT_CERTIFICATE_TITLE = 'BINTANG AVICENNA WAY';

export const DEFAULT_CERTIFICATE_BODY =
  'Atas keteladanan, konsistensi, dan integritas mencapai 100% kelengkapan Daily Log Avicenna Way & 7 Habits pekan ini, menunjukkan dedikasi nyata dalam pengamalan nilai karakter.';

export const DEFAULT_WA_REMINDER_TEMPLATE = `Halo Bapak/Ibu *{nama}* ({unit}) 👋

Semoga harinya menyenangkan! Mengingatkan kembali untuk kelengkapan *Daily Log Avicenna Way* pekan aktif ({pekan_aktif}):

Saat ini progres Bapak/Ibu berada di *{progres}%* ({hari_terisi}/5 hari).
👉 Belum terisi untuk hari: *{hari_kosong}*

Yuk sempatkan 2 menit untuk mengisi refleksi harian hari ini:
🔗 {link}
{admin_wa}
{catatan}
Terima kasih banyak atas keteladanan Bapak/Ibu dalam menerapkan nilai-nilai luhur Avicenna Way! 🙏✨

Salam,
*{koordinator}*`;

export const DEFAULT_WA_DAILY_REMINDER_TEMPLATE = `Assalamu'alaikum / Salam hangat Bapak/Ibu *{nama}* ({unit}) 🙏

*Pengingat Harian Daily Log Avicenna Way & 7 Habits*
📅 Hari/Tanggal: *{tanggal}*

Sistem mendeteksi Bapak/Ibu *belum mengisi Daily Log untuk hari ini ({tanggal})*.
Yuk sempatkan 2 menit untuk memilih tanggal hari ini pada kalender logbook dan mencatat refleksi karakter serta 7 Habits:
🔗 {link}
{admin_wa}
{catatan}
Terima kasih atas keteladanan dan komitmen Bapak/Ibu setiap hari! ✨

Salam,
*{koordinator}*`;

export const DEFAULT_WA_APPRECIATION_TEMPLATE = `🎉 *SELAMAT! APRESIASI RESMI {judul_sertifikat}* 🌟

Yth. Bapak/Ibu *{nama}*
{jabatan} - {unit}

Selamat! Bapak/Ibu telah mencapai *100% KELENGKAPAN DAILY LOG AVICENNA WAY* pada pekan aktif *{pekan_aktif}* secara konsisten dan berintegritas.

"{kalimat_sertifikat}"

🏆 *Lencana & Sertifikat Apresiasi Digital* Bapak/Ibu telah terbit dan dapat dilihat di:
🔗 {link}

Terima kasih atas dedikasi dan inspirasi yang selalu Bapak/Ibu berikan setiap hari! ✨

Salam hormat & bangga,
*{koordinator}*
{sekolah}`;

export function renderWhatsAppTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let rendered = template;
  Object.entries(variables).forEach(([key, value]) => {
    rendered = rendered.split(`{${key}}`).join(value);
  });
  return rendered.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Normalizes phone number into international WhatsApp standard (e.g. 628123456789)
 */
export function normalizeWhatsAppNumber(rawNumber: unknown): string {
  if (rawNumber === null || rawNumber === undefined || rawNumber === '') return '';
  let cleaned = String(rawNumber).replace(/[^0-9]/g, '');

  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  return cleaned;
}

/**
 * Formats WhatsApp number for pretty display (e.g. +62 812-3456-7890)
 */
export function formatDisplayPhoneNumber(rawNumber: unknown): string {
  const rawStr = rawNumber === null || rawNumber === undefined ? '' : String(rawNumber).trim();
  const normalized = normalizeWhatsAppNumber(rawStr);
  if (!normalized) return '-';
  if (normalized.startsWith('62')) {
    const rest = normalized.slice(2);
    if (rest.length >= 8) {
      return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
    }
    return `+62 ${rest}`;
  }
  return rawStr;
}

/**
 * Lists the days of the real active calendar week that the teacher hasn't filled yet
 */
export function getMissedDays(teacher: TeacherStaff): DayOfWeek[] {
  const weekDays: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const activeWeekDays = getTeacherActiveWeekDays(teacher);
  return weekDays.filter((day) => !activeWeekDays[day]?.isFilled);
}

/**
 * Calculates filling percentage strictly for the real active calendar week (Senin - Jumat)
 */
export function getCompletionStats(teacher: TeacherStaff): {
  filledCount: number;
  totalDays: number;
  percentage: number;
  is100Percent: boolean;
  missedDays: DayOfWeek[];
} {
  const weekDays: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const activeWeekDays = getTeacherActiveWeekDays(teacher);
  const filledCount = weekDays.filter((day) => activeWeekDays[day]?.isFilled).length;
  const totalDays = weekDays.length;
  const percentage = Math.round((filledCount / totalDays) * 100);
  const missedDays = weekDays.filter((day) => !activeWeekDays[day]?.isFilled);

  return {
    filledCount,
    totalDays,
    percentage,
    is100Percent: percentage === 100,
    missedDays,
  };
}

/**
 * Checks whether a teacher has filled the logbook for a specific calendar date (YYYY-MM-DD)
 */
export function isTeacherFilledOnDate(teacher: TeacherStaff, dateISO: string): boolean {
  const allLogs = getTeacherAllLogs(teacher);
  return Boolean(allLogs[dateISO]?.isFilled);
}

export function getTeachersUnfilledOnDate(
  teachers: TeacherStaff[],
  dateISO: string
): TeacherStaff[] {
  return teachers.filter((t) => !isTeacherFilledOnDate(t, dateISO));
}

export function getTeachersFilledOnDate(
  teachers: TeacherStaff[],
  dateISO: string
): TeacherStaff[] {
  return teachers.filter((t) => isTeacherFilledOnDate(t, dateISO));
}

/**
 * Generates personal reminder text for WhatsApp (supports custom admin template)
 */
export function generatePersonalReminderMessage(
  teacher: TeacherStaff,
  coordinatorName: string = 'Tim Kurikulum Avicenna',
  tone: ReminderTone = 'friendly',
  customNote?: string,
  adminWhatsAppNumber?: string,
  settings?: ReminderScheduleSettings
): string {
  const missedDays = getMissedDays(teacher);
  const missedDaysStr = missedDays.length > 0 ? missedDays.join(', ') : 'beberapa hari';
  const { percentage, filledCount } = getCompletionStats(teacher);
  const activeWeekLabel = getActiveWeekRangeLabel();
  const todayLabel = formatIndonesianDateFull(getTodayDateISO());
  const normalizedAdminWa = normalizeWhatsAppNumber(
    adminWhatsAppNumber || settings?.adminWhatsAppNumber || settings?.coordinatorContact || ''
  );
  const adminWaInfo = normalizedAdminWa
    ? `📞 Kontak Admin WA: wa.me/${normalizedAdminWa}`
    : '';
  const schoolName = settings?.schoolName || 'Sekolah Avicenna Leadership';
  const portalUrl = 'https://avicenna.sch.id/daily-log';

  if (tone === 'friendly' && settings?.waReminderTemplate?.trim()) {
    return renderWhatsAppTemplate(settings.waReminderTemplate, {
      nama: teacher.name,
      unit: teacher.unit,
      jabatan: teacher.role || 'Guru',
      nip: teacher.nip || '-',
      progres: String(percentage),
      hari_terisi: String(filledCount),
      hari_kosong: missedDaysStr,
      pekan_aktif: activeWeekLabel,
      tanggal: todayLabel,
      koordinator: coordinatorName,
      sekolah: schoolName,
      admin_wa: adminWaInfo,
      catatan: customNote ? `📌 _Catatan:_ ${customNote}` : '',
      link: portalUrl,
    });
  }

  const adminWaBlock = adminWaInfo ? `\n${adminWaInfo}` : '';

  if (tone === 'formal') {
    return `*Pemberitahuan Resume Mingguan Daily Log Avicenna Way*
Pekan Aktif: *${activeWeekLabel}*

Yth. Bapak/Ibu *${teacher.name}*
${teacher.role} - ${teacher.unit}

Berdasarkan hasil rekapitulasi sistem Daily Log Avicenna Way pekan ini:
• Progres Pengisian: *${percentage}%* (${filledCount} dari 5 hari)
• Hari yang belum terisi: *${missedDaysStr}*

Mohon kesediaan Bapak/Ibu untuk melengkapi pengisian daily log sebelum penutupan sistem pada hari Jumat pukul 17.00 WIB melalui portal:
🔗 ${portalUrl}
${adminWaBlock}
${customNote ? `\n_Catatan Tambahan:_ ${customNote}\n` : ''}
Atas perhatian dan dedikasi Bapak/Ibu dalam menginternalisasi nilai-nilai Avicenna Way, kami ucapkan terima kasih.

Salam hormat,
*${coordinatorName}*
${schoolName}`;
  }

  if (tone === 'encouraging') {
    return `✨ *Semangat Menginspirasi, Bapak/Ibu ${teacher.name}!* ✨

Halo Bapak/Ibu ${teacher.name} (${teacher.unit}),
Refleksi dan pembiasaan nilai Avicenna Way Bapak/Ibu sangat berarti bagi perkembangan karakter peserta didik kita.

Catatan pengisian pekan aktif (${activeWeekLabel}):
📊 Progres Anda: *${percentage}%* (${filledCount}/5 hari)
📝 Yuk lengkapi hari: *${missedDaysStr}*

Sedikit lagi mencapai 100% dan meraih Penghargaan Bintang Avicenna Way Mingguan! 🌟
Silakan isi di sini:
🔗 ${portalUrl}
${adminWaBlock}
${customNote ? `\n💡 _Pesan:_ ${customNote}\n` : ''}
Semoga senantiasa dilimpahkan kelancaran dalam bertugas.

Salam hangat,
*${coordinatorName}*`;
  }

  return renderWhatsAppTemplate(DEFAULT_WA_REMINDER_TEMPLATE, {
    nama: teacher.name,
    unit: teacher.unit,
    jabatan: teacher.role || 'Guru',
    nip: teacher.nip || '-',
    progres: String(percentage),
    hari_terisi: String(filledCount),
    hari_kosong: missedDaysStr,
    pekan_aktif: activeWeekLabel,
    tanggal: todayLabel,
    koordinator: coordinatorName,
    sekolah: schoolName,
    admin_wa: adminWaInfo,
    catatan: customNote ? `📌 _Catatan:_ ${customNote}` : '',
    link: portalUrl,
  });
}

/**
 * Generates automatic daily WhatsApp reminder for teachers who haven't filled today
 */
export function generateDailyUnfilledReminderMessage(
  teacher: TeacherStaff,
  dateISO: string,
  coordinatorName: string = 'Admin Avicenna Way',
  adminWhatsAppNumber?: string,
  customNote?: string,
  settings?: ReminderScheduleSettings
): string {
  const dateLabel = formatIndonesianDateFull(dateISO);
  const { percentage, filledCount } = getCompletionStats(teacher);
  const missedDays = getMissedDays(teacher);
  const normalizedAdminWa = normalizeWhatsAppNumber(
    adminWhatsAppNumber || settings?.adminWhatsAppNumber || settings?.coordinatorContact || ''
  );
  const adminWaLine = normalizedAdminWa
    ? `💬 Info / konfirmasi kendala ke Admin WA: wa.me/${normalizedAdminWa}`
    : '';
  const template = settings?.waDailyReminderTemplate?.trim() || DEFAULT_WA_DAILY_REMINDER_TEMPLATE;

  return renderWhatsAppTemplate(template, {
    nama: teacher.name,
    unit: teacher.unit,
    jabatan: teacher.role || 'Guru',
    nip: teacher.nip || '-',
    progres: String(percentage),
    hari_terisi: String(filledCount),
    hari_kosong: missedDays.length > 0 ? missedDays.join(', ') : '-',
    pekan_aktif: getActiveWeekRangeLabel(),
    tanggal: dateLabel,
    koordinator: coordinatorName,
    sekolah: settings?.schoolName || 'Sekolah Avicenna Leadership',
    admin_wa: adminWaLine,
    catatan: customNote ? `📌 _Info Admin:_ ${customNote}` : '',
    link: 'https://avicenna.sch.id/daily-log',
  });
}

/**
 * Generates automated daily summary & info report sent to Admin WhatsApp Number
 */
export function generateAdminDailySummaryMessage(
  teachers: TeacherStaff[],
  dateISO: string,
  settings: ReminderScheduleSettings,
  customBroadcastInfo?: string
): string {
  const dateLabel = formatIndonesianDateFull(dateISO);
  const activeWeekLabel = getActiveWeekRangeLabel();
  const filledToday = getTeachersFilledOnDate(teachers, dateISO);
  const unfilledToday = getTeachersUnfilledOnDate(teachers, dateISO);
  const completedWeekCount = teachers.filter((t) => getCompletionStats(t).is100Percent).length;
  const adminName = settings.adminWhatsAppName || settings.schoolCoordinatorName || 'Admin Utama';

  const unfilledPreview =
    unfilledToday.length === 0
      ? '✅ Semua guru/staf sudah mengisi logbook hari ini!'
      : unfilledToday
          .slice(0, 20)
          .map((t, i) => `${i + 1}. ${t.name} (${t.unit})`)
          .join('\n') +
        (unfilledToday.length > 20
          ? `\n...dan ${unfilledToday.length - 20} guru/staf lainnya.`
          : '');

  return `📢 *INFO & REKAP HARIAN OTOMATIS ADMIN*
*${settings.schoolName || 'Sekolah Avicenna Leadership'}*
Kepada Yth: *${adminName}*
📅 Tanggal: *${dateLabel}*
🗓️ Pekan Aktif: *${activeWeekLabel}*
⏰ Jadwal Otomatis: ${settings.dailyReminderTime} WIB

📊 *Ringkasan Pengisian Hari Ini:*
• Total Guru/Staf Terdaftar: *${teachers.length}*
• Sudah Mengisi Hari Ini: *${filledToday.length}*
• Belum Mengisi Hari Ini: *${unfilledToday.length}*
• Tuntas 100% Pekan Aktif: *${completedWeekCount}*
${customBroadcastInfo ? `\n📝 *Info Tambahan:*\n${customBroadcastInfo}\n` : ''}
📋 *Daftar Belum Mengisi Hari Ini (${dateLabel}):*
${unfilledPreview}

Dikirim otomatis oleh Sistem Portal Daily Log Avicenna Way.`;
}

/**
 * Generates WhatsApp appreciation & certificate message for 100% completion
 */
export function generateAppreciationMessage(
  teacher: TeacherStaff,
  coordinatorName: string = 'Manajemen Sekolah Avicenna',
  settings?: ReminderScheduleSettings
): string {
  const certTitle = settings?.certificateTitle?.trim() || DEFAULT_CERTIFICATE_TITLE;
  const certBody = settings?.certificateBodyText?.trim() || DEFAULT_CERTIFICATE_BODY;
  const activeWeekLabel = getActiveWeekRangeLabel();
  const template = settings?.waAppreciationTemplate?.trim() || DEFAULT_WA_APPRECIATION_TEMPLATE;
  const normalizedAdminWa = normalizeWhatsAppNumber(
    settings?.adminWhatsAppNumber || settings?.coordinatorContact || ''
  );

  return renderWhatsAppTemplate(template, {
    nama: teacher.name,
    unit: teacher.unit,
    jabatan: teacher.role || 'Guru',
    nip: teacher.nip || '-',
    progres: '100',
    hari_terisi: '5',
    hari_kosong: '-',
    pekan_aktif: activeWeekLabel,
    tanggal: formatIndonesianDateFull(getTodayDateISO()),
    koordinator: settings?.adminWhatsAppName || settings?.schoolCoordinatorName || coordinatorName,
    sekolah: settings?.schoolName || 'Sekolah Avicenna Leadership',
    admin_wa: normalizedAdminWa ? `📞 Admin WA: wa.me/${normalizedAdminWa}` : '',
    catatan: '',
    judul_sertifikat: certTitle,
    kalimat_sertifikat: certBody,
    link: `https://avicenna.sch.id/apresiasi/bintang-avicenna?id=${teacher.id}`,
  });
}

/**
 * Creates direct WhatsApp deep link
 */
export function createWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phoneNumber);
  const encodedMsg = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encodedMsg}`;
}

/**
 * Optional HTTP Gateway/Webhook Dispatcher (e.g., Fonnte, Wablas, n8n, or custom WA API)
 */
export async function dispatchWhatsAppViaGateway(
  gatewayUrl: string,
  gatewayToken: string,
  targetPhone: string,
  message: string,
  senderAdminWa?: string
): Promise<{ success: boolean; message: string }> {
  const cleanUrl = gatewayUrl.trim();
  if (!cleanUrl) {
    return { success: false, message: 'URL Gateway WA belum dikonfigurasi' };
  }
  const normalizedTarget = normalizeWhatsAppNumber(targetPhone);
  if (!normalizedTarget) {
    return { success: false, message: 'Nomor WhatsApp tujuan tidak valid' };
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (gatewayToken.trim()) {
      headers['Authorization'] = gatewayToken.trim();
    }

    const res = await fetch(cleanUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        target: normalizedTarget,
        phone: normalizedTarget,
        to: normalizedTarget,
        message,
        senderAdminWa: senderAdminWa ? normalizeWhatsAppNumber(senderAdminWa) : undefined,
        sentAt: new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return {
      success: true,
      message: `Terkirim otomatis ke ${formatDisplayPhoneNumber(normalizedTarget)}`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi Gateway WA';
    return {
      success: false,
      message: msg,
    };
  }
}
