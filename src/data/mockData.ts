import {
  AvicennaValueItem,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
} from '../types';

export const DEFAULT_SCHOOL_IDENTITY: SchoolIdentity = {
  name: 'Sekolah Avicenna Leadership',
  tagline: 'Membangun Karakter Unggul & Jiwa Kepemimpinan Berintegritas',
  logoInitial: 'AW',
  academicYear: 'Tahun Ajaran 2026/2027',
  address: 'Jl. R.S. Fatmawati No. 8, Cilandak, Jakarta Selatan',
  phone: '021-75908899',
  website: 'https://avicenna.sch.id',
  principalName: 'Dr. Irwan Syahputra, M.Pd.',
  principalNip: '19780512 200212 1 003',
  principalTitle: 'Koordinator Avicenna Way & Kepala Lembaga',
  heroImageUrl: '/src/assets/images/avicenna_school_campus_1794464193346.jpg',
  logoUrl: '',
};

export const DEFAULT_AVICENNA_VALUES: AvicennaValueItem[] = [
  {
    id: 'val-01',
    name: 'Leadership (Kepemimpinan)',
    description: 'Menjadi teladan dalam inisiatif, membimbing siswa dengan penuh integritas dan visi.',
    color: 'emerald',
  },
  {
    id: 'val-02',
    name: 'Integrity (Integritas)',
    description: 'Menjunjung kejujuran, komitmen, dan keselarasan antara perkataan dan perbuatan.',
    color: 'blue',
  },
  {
    id: 'val-03',
    name: 'Creativity & Innovation',
    description: 'Mengembangkan metode belajar interaktif dan pemecahan masalah yang solutif.',
    color: 'amber',
  },
  {
    id: 'val-04',
    name: 'Collaboration & Caring (Empati)',
    description: 'Bekerja sama secara sinergis, peduli pada rekan sejawat dan kebutuhan murid.',
    color: 'teal',
  },
  {
    id: 'val-05',
    name: 'Discipline & Excellence',
    description: 'Menjalankan rutinitas tepat waktu, evaluasi berkelanjutan, dan standar kualitas tinggi.',
    color: 'indigo',
  },
];

export const DEFAULT_7_HABITS: HabitItem[] = [
  {
    id: 'hbt-01',
    habitNumber: 1,
    name: 'Habit 1: Be Proactive (Jadilah Proaktif)',
    description: 'Mengambil inisiatif dan bertanggung jawab atas pilihan sikap serta respon.',
  },
  {
    id: 'hbt-02',
    habitNumber: 2,
    name: 'Habit 2: Begin with the End in Mind (Mulai dengan Tujuan Akhir)',
    description: 'Menetapkan visi, target pembelajaran, dan tujuan jelas sebelum bertindak.',
  },
  {
    id: 'hbt-03',
    habitNumber: 3,
    name: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
    description: 'Memprioritaskan tugas yang penting di atas hal yang mendesak namun tidak penting.',
  },
  {
    id: 'hbt-04',
    habitNumber: 4,
    name: 'Habit 4: Think Win-Win (Berpikir Menang-Menang)',
    description: 'Mencari solusi yang saling menguntungkan dan menghargai semua pihak.',
  },
  {
    id: 'hbt-05',
    habitNumber: 5,
    name: 'Habit 5: Seek First to Understand, Then to Be Understood',
    description: 'Mendengarkan dengan empati sebelum memberikan tanggapan atau evaluasi.',
  },
  {
    id: 'hbt-06',
    habitNumber: 6,
    name: 'Habit 6: Synergize (Wujudkan Sinergi)',
    description: 'Menggabungkan kekuatan dan perspektif beragam untuk hasil terbaik.',
  },
  {
    id: 'hbt-07',
    habitNumber: 7,
    name: 'Habit 7: Sharpen the Saw (Asah Gergaji / Pembaruan Diri)',
    description: 'Menjaga keseimbangan fisik, mental, spiritual, dan sosial-emosional.',
  },
];

export const DEFAULT_SHEETS_CONFIG: GoogleSheetsConfig = {
  connected: false,
  spreadsheetId: '',
  spreadsheetUrl: '',
  sheetName: 'Master_User_Guru',
  autoSyncOnSubmit: true,
  appsScriptWebAppUrl: '',
};

export const INITIAL_TEACHERS: TeacherStaff[] = [
  {
    id: 'tch-01',
    name: 'Ahmad Fauzi, M.Pd.',
    nip: 'AV-2018-091',
    role: 'Guru IPA & Wali Kelas 9A',
    unit: 'SMP Avicenna',
    phoneNumber: '081287654321',
    email: 'fauzi.ahmad@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 15:42',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Memandu sesi eksperimen fisika gravitasi, melatih siswa memimpin kelompok praktikum.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 16:10',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Memberikan umpan balik objektif pada kuis harian, menekankan kejujuran akademik.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 15:20',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Menggunakan simulasi digital interaktif untuk materi tata surya, siswa sangat antusias.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 16:05',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 5: Seek First to Understand, Then to Be Understood',
        reflection: 'Konsultasi bimbingan belajar dengan orang tua murid yang membutuhkan pendampingan.',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: true,
        filledAt: '2026-11-13 14:30',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 7: Sharpen the Saw (Asah Gergaji / Pembaruan Diri)',
        reflection: 'Evaluasi mingguan kelas binaan, mengarsipkan portofolio belajar tepat waktu.',
      },
    },
    lastAppreciationSentAt: '2026-11-11 17:00',
  },
  {
    id: 'tch-02',
    name: 'Siti Nurhaliza, S.Pd.',
    nip: 'AV-2020-112',
    role: 'Guru Tematik Kelas 3',
    unit: 'SD Avicenna',
    phoneNumber: '081398765432',
    email: 'siti.nurhaliza@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 16:00',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 4: Think Win-Win (Berpikir Menang-Menang)',
        reflection: 'Mendengarkan cerita liburan murid dan menumbuhkan rasa saling menyayangi di kelas.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 15:55',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 2: Begin with the End in Mind (Mulai dengan Tujuan Akhir)',
        reflection: 'Belajar berhitung menggunakan daun dan batu di taman sekolah (outdoor learning).',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 16:15',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Memberikan giliran ketua regu harian kepada murid yang pemalu agar lebih percaya diri.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 15:40',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Menerapkan budaya merapikan alat tulis sendiri sebelum pulang.',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: true,
        filledAt: '2026-11-13 15:10',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 7: Sharpen the Saw (Asah Gergaji / Pembaruan Diri)',
        reflection: 'Pojok literasi Jumat dan refleksi doa bersama peserta didik.',
      },
    },
    lastAppreciationSentAt: '2026-11-11 17:05',
  },
  {
    id: 'tch-03',
    name: 'Rahmat Hidayat, M.Kom.',
    nip: 'AV-2017-045',
    role: 'Guru Informatika & Robotika',
    unit: 'SMA Avicenna',
    phoneNumber: '081912345678',
    email: 'rahmat.hidayat@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 17:00',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 2: Begin with the End in Mind (Mulai dengan Tujuan Akhir)',
        reflection: 'Pembelajaran algoritma python dengan studi kasus pemecahan masalah lingkungan.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 16:45',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Pair-programming coding workshop, saling review kode antar siswa.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 16:30',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Standarisasi dokumentasi proyek robotik siswa kelas 11.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: false,
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: false,
      },
    },
  },
  {
    id: 'tch-04',
    name: 'Dewi Anggraini, S.Pd.',
    nip: 'AV-2021-134',
    role: 'Guru Bahasa Inggris & Public Speaking',
    unit: 'SMP Avicenna',
    phoneNumber: '085712349876',
    email: 'dewi.anggraini@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 15:30',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Model United Nations debate session simulation in classroom.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 15:45',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Podcast recording by students discussing character building.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: false,
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 16:20',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 4: Think Win-Win (Berpikir Menang-Menang)',
        reflection: 'Peer feedback on essay writing with ethical citations.',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: false,
      },
    },
    lastReminderSentAt: '2026-11-11 18:00',
  },
  {
    id: 'tch-05',
    name: 'Budi Santoso, S.Si.',
    nip: 'AV-2016-022',
    role: 'Guru Matematika Peminatan',
    unit: 'SMA Avicenna',
    phoneNumber: '082145678901',
    email: 'budi.santoso@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 16:30',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Penyelesaian soal kalkulus dengan penekanan pada ketelitian langkah dan logika.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: false,
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: false,
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: false,
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: false,
      },
    },
  },
  {
    id: 'tch-06',
    name: 'drh. Dian Kusuma, M.Si.',
    nip: 'AV-2019-078',
    role: 'Guru Biologi & Pembina KIR',
    unit: 'SMA Avicenna',
    phoneNumber: '081323456789',
    email: 'dian.kusuma@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 15:15',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 2: Begin with the End in Mind (Mulai dengan Tujuan Akhir)',
        reflection: 'Pengamatan mikroorganisme air kolam sekolah, menyalakan rasa ingin tahu sains.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 16:00',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 5: Seek First to Understand, Then to Be Understood',
        reflection: 'Menanam bibit pohon herbal di kebun sekolah bersama tim KIR Avicenna.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 15:50',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Pencatatan data pengamatan ilmiah yang akurat dan tanpa manipulasi.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 16:30',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Membimbing presentasi hasil riset bioplastik siswa di depan dewan guru.',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: true,
        filledAt: '2026-11-13 14:50',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 7: Sharpen the Saw (Asah Gergaji / Pembaruan Diri)',
        reflection: 'Perawatan laboratorium sains dan audit inventaris mikroskop.',
      },
    },
    lastAppreciationSentAt: '2026-11-11 17:10',
  },
  {
    id: 'tch-07',
    name: 'Hendra Wijaya, S.E.',
    nip: 'AV-2022-167',
    role: 'Kepala Tata Usaha & Logistik',
    unit: 'Staf & Operasional',
    phoneNumber: '081778901234',
    email: 'hendra.wijaya@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 16:15',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Penyusunan laporan administrasi perlengkapan ujian semester genap.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 16:05',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Verifikasi faktur pengadaan sarana IT dengan tim audit yayasan.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 16:00',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 4: Think Win-Win (Berpikir Menang-Menang)',
        reflection: 'Koordinasi perbaikan fasilitas kelas inklusi bersama tim teknisi.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 16:40',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Briefing tim kebersihan sekolah untuk persiapan open house akhir pekan.',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: false,
      },
    },
  },
  {
    id: 'tch-08',
    name: 'Nurul Izzah, S.Pd.I.',
    nip: 'AV-2021-140',
    role: 'Guru PAI & Karakter Avicenna Way',
    unit: 'SD Avicenna',
    phoneNumber: '085298761234',
    email: 'nurul.izzah@avicenna.sch.id',
    days: {
      Senin: {
        day: 'Senin',
        date: '2026-11-09',
        isFilled: true,
        filledAt: '2026-11-09 15:45',
        characterValue: 'Leadership (Kepemimpinan)',
        habitValue: 'Habit 1: Be Proactive (Jadilah Proaktif)',
        reflection: 'Bimbingan kultum pagi oleh murid kelas 5 saat tadarus awal pekan.',
      },
      Selasa: {
        day: 'Selasa',
        date: '2026-11-10',
        isFilled: true,
        filledAt: '2026-11-10 15:50',
        characterValue: 'Collaboration & Caring (Empati)',
        habitValue: 'Habit 5: Seek First to Understand, Then to Be Understood',
        reflection: 'Infaq barokah dan aksi peduli sesama dengan mengumpulkan paket sembako.',
      },
      Rabu: {
        day: 'Rabu',
        date: '2026-11-11',
        isFilled: true,
        filledAt: '2026-11-11 16:00',
        characterValue: 'Integrity (Integritas)',
        habitValue: 'Habit 3: Put First Things First (Dahulukan yang Utama)',
        reflection: 'Pembiasaan adab berjanji dan bertutur kata santun di lingkungan sekolah.',
      },
      Kamis: {
        day: 'Kamis',
        date: '2026-11-12',
        isFilled: true,
        filledAt: '2026-11-12 15:40',
        characterValue: 'Creativity & Innovation',
        habitValue: 'Habit 6: Synergize (Wujudkan Sinergi)',
        reflection: 'Kuis interaktif kisah keteladanan ilmuwan Islam Ibnu Sina (Avicenna).',
      },
      Jumat: {
        day: 'Jumat',
        date: '2026-11-13',
        isFilled: true,
        filledAt: '2026-11-13 14:15',
        characterValue: 'Discipline & Excellence',
        habitValue: 'Habit 7: Sharpen the Saw (Asah Gergaji / Pembaruan Diri)',
        reflection: 'Sholat Jumat berjamaah tertib dan evaluasi pekan kebaikan siswa.',
      },
    },
    lastAppreciationSentAt: '2026-11-11 17:15',
  },
];

export const INITIAL_SCHEDULE_SETTINGS: ReminderScheduleSettings = {
  autoReminderDaily: true,
  dailyReminderTime: '16:00',
  autoWeeklyResume: true,
  weeklyResumeDay: 'Jumat',
  weeklyResumeTime: '15:30',
  schoolName: 'Sekolah Avicenna Leadership',
  schoolCoordinatorName: 'Dr. Irwan Syahputra (Koordinator Avicenna Way)',
  coordinatorContact: '081211223344',
  adminWhatsAppNumber: '081211223344',
  adminWhatsAppName: 'Admin Utama Avicenna',
  autoSendAdminSummary: true,
  waReminderTemplate: `Halo Bapak/Ibu *{nama}* ({unit}) 👋

Semoga harinya menyenangkan! Mengingatkan kembali untuk kelengkapan *Daily Log Avicenna Way* pekan aktif ({pekan_aktif}):

Saat ini progres Bapak/Ibu berada di *{progres}%* ({hari_terisi}/5 hari).
👉 Belum terisi untuk hari: *{hari_kosong}*

Yuk sempatkan 2 menit untuk mengisi refleksi harian hari ini:
🔗 {link}
{admin_wa}
{catatan}
Terima kasih banyak atas keteladanan Bapak/Ibu dalam menerapkan nilai-nilai luhur Avicenna Way! 🙏✨

Salam,
*{koordinator}*`,
  waDailyReminderTemplate: `Assalamu'alaikum / Salam hangat Bapak/Ibu *{nama}* ({unit}) 🙏

*Pengingat Harian Daily Log Avicenna Way & 7 Habits*
📅 Hari/Tanggal: *{tanggal}*

Sistem mendeteksi Bapak/Ibu *belum mengisi Daily Log untuk hari ini ({tanggal})*.
Yuk sempatkan 2 menit untuk memilih tanggal hari ini pada kalender logbook dan mencatat refleksi karakter serta 7 Habits:
🔗 {link}
{admin_wa}
{catatan}
Terima kasih atas keteladanan dan komitmen Bapak/Ibu setiap hari! ✨

Salam,
*{koordinator}*`,
  waAppreciationTemplate: `🎉 *SELAMAT! APRESIASI RESMI {judul_sertifikat}* 🌟

Yth. Bapak/Ibu *{nama}*
{jabatan} - {unit}

Selamat! Bapak/Ibu telah mencapai *100% KELENGKAPAN DAILY LOG AVICENNA WAY* pada pekan aktif *{pekan_aktif}* secara konsisten dan berintegritas.

"{kalimat_sertifikat}"

🏆 *Lencana & Sertifikat Apresiasi Digital* Bapak/Ibu telah terbit dan dapat dilihat di:
🔗 {link}

Terima kasih atas dedikasi dan inspirasi yang selalu Bapak/Ibu berikan setiap hari! ✨

Salam hormat & bangga,
*{koordinator}*
{sekolah}`,
  certificateTitle: 'BINTANG AVICENNA WAY',
  certificateBodyText:
    'Atas keteladanan, konsistensi, dan integritas mencapai 100% kelengkapan Daily Log Avicenna Way & 7 Habits pekan ini, menunjukkan dedikasi nyata dalam pengamalan nilai karakter.',
  autoLockFilledLog: true,
  autoCloseAtCutoff: true,
};

export const INITIAL_REGISTERED_ADMINS: RegisteredAdmin[] = [
  {
    id: 'zieridho13_gmail_com',
    email: 'zieridho13@gmail.com',
    name: 'Admin Utama (@zieridho13)',
    role: 'Super Admin & Pengembang',
    isDummy: false,
    isActive: true,
    addedAt: '2026-11-12',
    addedBy: 'system',
  },
];

export const DUMMY_ADMIN_TEMPLATES: RegisteredAdmin[] = [
  {
    id: 'admin_utama_avicenna_sch_id',
    email: 'admin.utama@avicenna.sch.id',
    name: 'Admin Utama Sekolah (Dummy)',
    role: 'Admin Utama Operasional',
    isDummy: true,
    isActive: true,
    addedAt: '2026-11-12',
    addedBy: 'zieridho13@gmail.com',
  },
  {
    id: 'kepsek_dummy_avicenna_sch_id',
    email: 'kepsek.dummy@avicenna.sch.id',
    name: 'Dr. Irwan Syahputra, M.Pd. (Dummy)',
    role: 'Kepala Sekolah & Koordinator',
    isDummy: true,
    isActive: true,
    addedAt: '2026-11-12',
    addedBy: 'zieridho13@gmail.com',
  },
  {
    id: 'koordinator_dummy_avicenna_sch_id',
    email: 'koordinator.dummy@avicenna.sch.id',
    name: 'Koordinator Avicenna Way (Dummy)',
    role: 'Koordinator Karakter & 7 Habits',
    isDummy: true,
    isActive: true,
    addedAt: '2026-11-12',
    addedBy: 'zieridho13@gmail.com',
  },
  {
    id: 'operator_dummy_avicenna_sch_id',
    email: 'operator.dummy@avicenna.sch.id',
    name: 'Operator Database Sekolah (Dummy)',
    role: 'Admin Operator Spreadsheet',
    isDummy: true,
    isActive: true,
    addedAt: '2026-11-12',
    addedBy: 'zieridho13@gmail.com',
  },
];
