import { DayOfWeek, ReminderScheduleSettings, ReminderTone, TeacherStaff } from '../types';
import { formatIndonesianDateFull, getTeacherAllLogs } from './calendarStats';

/**
 * Normalizes phone number into international WhatsApp standard (e.g. 628123456789)
 */
export function normalizeWhatsAppNumber(rawNumber: string): string {
  if (!rawNumber) return '';
  let cleaned = rawNumber.replace(/[^0-9]/g, '');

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
export function formatDisplayPhoneNumber(rawNumber: string): string {
  const normalized = normalizeWhatsAppNumber(rawNumber);
  if (!normalized) return '-';
  if (normalized.startsWith('62')) {
    const rest = normalized.slice(2);
    if (rest.length >= 8) {
      return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
    }
    return `+62 ${rest}`;
  }
  return rawNumber;
}

/**
 * Lists the days of the week that the teacher hasn't filled yet
 */
export function getMissedDays(teacher: TeacherStaff): DayOfWeek[] {
  const weekDays: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  return weekDays.filter((day) => !teacher.days[day]?.isFilled);
}

/**
 * Calculates filling percentage for active week
 */
export function getCompletionStats(teacher: TeacherStaff): {
  filledCount: number;
  totalDays: number;
  percentage: number;
  is100Percent: boolean;
  missedDays: DayOfWeek[];
} {
  const weekDays: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const filledCount = weekDays.filter((day) => teacher.days[day]?.isFilled).length;
  const totalDays = weekDays.length;
  const percentage = Math.round((filledCount / totalDays) * 100);
  const missedDays = getMissedDays(teacher);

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
 * Generates personal reminder text for WhatsApp
 */
export function generatePersonalReminderMessage(
  teacher: TeacherStaff,
  coordinatorName: string = 'Tim Kurikulum Avicenna',
  tone: ReminderTone = 'friendly',
  customNote?: string,
  adminWhatsAppNumber?: string
): string {
  const missedDays = getMissedDays(teacher);
  const missedDaysStr = missedDays.length > 0 ? missedDays.join(', ') : 'beberapa hari';
  const { percentage, filledCount } = getCompletionStats(teacher);
  const adminWaInfo = adminWhatsAppNumber
    ? `\n📞 Kontak Admin WA: wa.me/${normalizeWhatsAppNumber(adminWhatsAppNumber)}`
    : '';

  if (tone === 'formal') {
    return `*Pemberitahuan Resume Mingguan Daily Log Avicenna Way*

Yth. Bapak/Ibu *${teacher.name}*
${teacher.role} - ${teacher.unit}

Berdasarkan hasil rekapitulasi sistem Daily Log Avicenna Way minggu ini:
• Progres Pengisian: *${percentage}%* (${filledCount} dari 5 hari)
• Hari yang belum terisi: *${missedDaysStr}*

Mohon kesediaan Bapak/Ibu untuk melengkapi pengisian daily log sebelum penutupan sistem pada hari Jumat pukul 17.00 WIB melalui portal:
🔗 https://avicenna.sch.id/daily-log
${adminWaInfo}
${customNote ? `\n_Catatan Tambahan:_ ${customNote}\n` : ''}
Atas perhatian dan dedikasi Bapak/Ibu dalam menginternalisasi nilai-nilai Avicenna Way, kami ucapkan terima kasih.

Salam hormat,
*${coordinatorName}*
Sekolah Avicenna Leadership`;
  }

  if (tone === 'encouraging') {
    return `✨ *Semangat Menginspirasi, Bapak/Ibu ${teacher.name}!* ✨

Halo Bapak/Ibu ${teacher.name} (${teacher.unit}),
Refleksi dan pembiasaan nilai Avicenna Way Bapak/Ibu sangat berarti bagi perkembangan karakter peserta didik kita.

Catatan pengisian minggu ini:
📊 Progres Anda: *${percentage}%*
📝 Yuk lengkapi hari: *${missedDaysStr}*

Sedikit lagi mencapai 100% dan meraih Penghargaan Bintang Avicenna Way Mingguan! 🌟
Silakan isi di sini:
🔗 https://avicenna.sch.id/daily-log
${adminWaInfo}
${customNote ? `\n💡 _Pesan:_ ${customNote}\n` : ''}
Semoga senantiasa dilimpahkan kelancaran dalam bertugas.

Salam hangat,
*${coordinatorName}*`;
  }

  return `Halo Bapak/Ibu *${teacher.name}* (${teacher.unit}) 👋

Semoga harinya menyenangkan! Mengingatkan kembali untuk kelengkapan *Daily Log Avicenna Way* minggu ini:

Saat ini progres Bapak/Ibu berada di *${percentage}%* (${filledCount}/5 hari).
👉 Belum terisi untuk hari: *${missedDaysStr}*

Yuk sempatkan 2 menit untuk mengisi refleksi harian hari ini:
🔗 https://avicenna.sch.id/daily-log
${adminWaInfo}
${customNote ? `\n📌 _Catatan:_ ${customNote}\n` : ''}
Terima kasih banyak atas keteladanan Bapak/Ibu dalam menerapkan nilai-nilai luhur Avicenna Way! 🙏✨

Salam,
*${coordinatorName}*`;
}

/**
 * Generates automatic daily WhatsApp reminder for teachers who haven't filled today
 */
export function generateDailyUnfilledReminderMessage(
  teacher: TeacherStaff,
  dateISO: string,
  coordinatorName: string = 'Admin Avicenna Way',
  adminWhatsAppNumber?: string,
  customNote?: string
): string {
  const dateLabel = formatIndonesianDateFull(dateISO);
  const adminWaLine = adminWhatsAppNumber
    ? `\n💬 Info / konfirmasi kendala ke Admin WA: wa.me/${normalizeWhatsAppNumber(adminWhatsAppNumber)}`
    : '';

  return `Assalamu'alaikum / Salam hangat Bapak/Ibu *${teacher.name}* (${teacher.unit}) 🙏

*Pengingat Harian Daily Log Avicenna Way & 7 Habits*
📅 Hari/Tanggal: *${dateLabel}*

Sistem mendeteksi Bapak/Ibu *belum mengisi Daily Log untuk hari ini (${dateLabel})*.
Yuk sempatkan 2 menit untuk memilih tanggal hari ini pada kalender logbook dan mencatat refleksi karakter serta 7 Habits:
🔗 https://avicenna.sch.id/daily-log
${adminWaLine}
${customNote ? `\n📌 _Info Admin:_ ${customNote}\n` : ''}
Terima kasih atas keteladanan dan komitmen Bapak/Ibu setiap hari! ✨

Salam,
*${coordinatorName}*`;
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
⏰ Jadwal Otomatis: ${settings.dailyReminderTime} WIB

📊 *Ringkasan Pengisian Hari Ini:*
• Total Guru/Staf Terdaftar: *${teachers.length}*
• Sudah Mengisi Hari Ini: *${filledToday.length}*
• Belum Mengisi Hari Ini: *${unfilledToday.length}*
• Tuntas 100% Pekan Berjalan: *${completedWeekCount}*
${customBroadcastInfo ? `\n📝 *Info Tambahan:*\n${customBroadcastInfo}\n` : ''}
📋 *Daftar Belum Mengisi Hari Ini (${dateLabel}):*
${unfilledPreview}

Dikirim otomatis oleh Sistem Portal Daily Log Avicenna Way.`;
}

/**
 * Generates WhatsApp appreciation message for 100% completion
 */
export function generateAppreciationMessage(
  teacher: TeacherStaff,
  coordinatorName: string = 'Manajemen Sekolah Avicenna'
): string {
  return `🎉 *SELAMAT! APRESIASI RESMI BINTANG AVICENNA WAY* 🌟

Yth. Bapak/Ibu *${teacher.name}*
${teacher.role} - ${teacher.unit}

Selamat! Bapak/Ibu telah mencapai *100% KELENGKAPAN DAILY LOG AVICENNA WAY* minggu ini secara konsisten dan berintegritas.

Komitmen Bapak/Ibu dalam mencatat refleksi harian serta mengamalkan 7 Karakter Avicenna Way merupakan keteladanan luar biasa bagi seluruh keluarga besar Sekolah Avicenna.

🏆 *Lencana & Sertifikat Apresiasi Digital* Bapak/Ibu telah terbit dan dapat dilihat di:
🔗 https://avicenna.sch.id/apresiasi/bintang-avicenna?id=${teacher.id}

Terima kasih atas dedikasi dan inspirasi yang selalu Bapak/Ibu berikan setiap hari! ✨

Salam hormat & bangga,
*${coordinatorName}*
Sekolah Avicenna Leadership`;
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
