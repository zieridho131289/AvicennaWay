import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AppreciationModal } from './components/AppreciationModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { BatchReminderModal } from './components/BatchReminderModal';
import { DailyLogInputModal } from './components/DailyLogInputModal';
import { EditTeacherModal } from './components/EditTeacherModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { HomeView } from './components/HomeView';
import { ManageAdminsModal } from './components/ManageAdminsModal';
import { ManageValuesAndHabitsModal } from './components/ManageValuesAndHabitsModal';
import { Navbar } from './components/Navbar';
import { PersonalReminderModal } from './components/PersonalReminderModal';
import { ReminderScheduleSettingsModal } from './components/ReminderScheduleSettingsModal';
import { SchoolIdentitySettingsModal } from './components/SchoolIdentitySettingsModal';
import { StaffDirectoryModal } from './components/StaffDirectoryModal';
import { StatsOverview } from './components/StatsOverview';
import { TeacherPersonalProgressView } from './components/TeacherPersonalProgressView';
import { WeeklyResumeView } from './components/WeeklyResumeView';
import { DUMMY_ADMIN_TEMPLATES } from './data/mockData';
import {
  getAccessToken,
  getCurrentFirebaseUser,
  initAuth,
  isVerifiedGoogleAdmin,
  testFirestoreConnection,
} from './services/firebaseAuth';
import {
  deleteTeacherCloud,
  saveScheduleSettingsCloud,
  saveSchoolIdentityCloud,
  saveSheetsConfigCloud,
  saveTeacherCloud,
  seedCloudDatabaseIfNeeded,
  subscribeToAdminPrivateTeacherData,
  subscribeToPublicCloudData,
  subscribeToRegisteredAdminsCloud,
  syncAllTeachersCloud,
  syncAvicennaValuesCloud,
  syncHabitsCloud,
  syncRegisteredAdminsCloud,
  updateTeacherLogDaysCloud,
} from './services/firestoreDb';
import {
  FullAppDatabasePayload,
  pullMasterFromAppsScript,
  pushMasterToAppsScript,
  syncFullMasterSpreadsheet,
} from './services/googleSheets';
import {
  getStoredAdminSession,
  getStoredAvicennaValues,
  getStoredHabits,
  getStoredRegisteredAdmins,
  getStoredSchoolIdentity,
  getStoredSettings,
  getStoredSheetsConfig,
  getStoredTeachers,
  getStoredTheme,
  getStoredWaGatewayToken,
  recordAppreciationSent,
  recordBatchRemindersSent,
  recordReminderSent,
  saveAdminSession,
  saveAvicennaValues,
  saveHabits,
  saveRegisteredAdmins,
  saveSchoolIdentity,
  saveSettings,
  saveSheetsConfig,
  saveTeachers,
  saveTheme,
  submitDailyLog,
} from './services/storage';
import {
  AdminSession,
  AvicennaValueItem,
  DatedDailyLogEntry,
  DayOfWeek,
  GoogleSheetsConfig,
  HabitItem,
  RegisteredAdmin,
  ReminderScheduleSettings,
  SchoolIdentity,
  TeacherStaff,
  ThemeMode,
} from './types';
import {
  formatCurrentHHMM,
  formatIndonesianDateFull,
  formatLocalDateISO,
  getActiveWorkWeekDates,
  isLogEntryFilled,
  isWorkingDayISO,
  normalizeDateToISO,
  toDayOfWeekOrNull,
} from './utils/calendarStats';
import {
  createWhatsAppUrl,
  dispatchWhatsAppViaGateway,
  generateAdminDailySummaryMessage,
  generateDailyUnfilledReminderMessage,
  getCompletionStats,
  getTeachersUnfilledOnDate,
  normalizeWhatsAppNumber,
} from './utils/whatsapp';
import { AppBackupDataPayload } from './utils/backup';

export default function App() {
  const [teachers, setTeachers] = useState<TeacherStaff[]>([]);
  const [settings, setSettings] = useState<ReminderScheduleSettings>(getStoredSettings());
  const [schoolIdentity, setSchoolIdentity] = useState<SchoolIdentity>(getStoredSchoolIdentity());
  const [avicennaValues, setAvicennaValues] = useState<AvicennaValueItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(getStoredSheetsConfig());
  const [registeredAdmins, setRegisteredAdmins] = useState<RegisteredAdmin[]>(getStoredRegisteredAdmins());
  const [adminSession, setAdminSession] = useState<AdminSession>(getStoredAdminSession());

  // Active view
  const [activeTab, setActiveTab] = useState<
    'home' | 'resume' | 'input' | 'personal' | 'staff' | 'schedule' | 'values' | 'sheets' | 'backup' | 'identity' | 'admins'
  >('home');

  // Sidebar pin preference (defaults to Auto-Hide)
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('avicenna_sidebar_pinned') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('avicenna_sidebar_pinned', String(sidebarPinned));
    } catch {
      // ignore storage errors
    }
  }, [sidebarPinned]);

  // Selected teacher for personal view
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');

  // Modals state
  const [appreciationTeacher, setAppreciationTeacher] = useState<TeacherStaff | null>(null);
  const [personalReminderTeacher, setPersonalReminderTeacher] = useState<TeacherStaff | null>(null);
  const [batchReminderOpen, setBatchReminderOpen] = useState<boolean>(false);
  const [dailyLogOpen, setDailyLogOpen] = useState<boolean>(false);
  const [quickLogTeacherId, setQuickLogTeacherId] = useState<string | undefined>(undefined);
  const [quickLogDate, setQuickLogDate] = useState<string | undefined>(undefined);
  const [staffModalOpen, setStaffModalOpen] = useState<boolean>(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [valuesModalOpen, setValuesModalOpen] = useState<boolean>(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState<boolean>(false);
  const [backupModalOpen, setBackupModalOpen] = useState<boolean>(false);
  const [identityModalOpen, setIdentityModalOpen] = useState<boolean>(false);
  const [adminsModalOpen, setAdminsModalOpen] = useState<boolean>(false);
  const [editingTeacherTarget, setEditingTeacherTarget] = useState<TeacherStaff | null>(null);

  // Theme state (Light / Dark)
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Cloud auth status
  const [isGoogleCloudAuthed, setIsGoogleCloudAuthed] = useState<boolean>(false);
  const privateTeacherMapRef = useRef<Record<string, { phoneNumber: string; email: string }>>({});
  const registeredAdminsRef = useRef<RegisteredAdmin[]>(registeredAdmins);
  registeredAdminsRef.current = registeredAdmins;
  const teachersRef = useRef<TeacherStaff[]>(teachers);
  teachersRef.current = teachers;
  const pendingSubmittedLogsRef = useRef<Record<string, Record<string, DatedDailyLogEntry>>>({});

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Helper: sync current snapshot to Master Google Spreadsheet (Apps Script + OAuth API)
  const syncMasterSpreadsheetSnapshot = async (
    payload: FullAppDatabasePayload,
    cfg: GoogleSheetsConfig = sheetsConfig
  ): Promise<boolean> => {
    let anySynced = false;
    if (cfg.appsScriptWebAppUrl) {
      const scriptRes = await pushMasterToAppsScript(cfg.appsScriptWebAppUrl, payload).catch((err) => {
        console.warn('Apps Script sync notice:', err);
        return { success: false };
      });
      if (scriptRes.success) {
        anySynced = true;
      }
    }
    if (cfg.connected && cfg.spreadsheetId && cfg.autoSyncOnSubmit) {
      const token = await getAccessToken();
      if (token) {
        const res = await syncFullMasterSpreadsheet(cfg.spreadsheetId, payload);
        if (res.success) {
          anySynced = true;
          const updatedCfg = {
            ...cfg,
            lastSyncedAt: new Date().toLocaleTimeString('id-ID'),
          };
          setSheetsConfig(updatedCfg);
          saveSheetsConfig(updatedCfg);
        }
      }
    }
    return anySynced;
  };

  // Helper: merge public teachers with admin PII + pending recent local log submissions
  const mergeTeachersWithPII = (
    publicList: TeacherStaff[],
    piiMap: Record<string, { phoneNumber: string; email: string }>,
    currentList: TeacherStaff[]
  ): TeacherStaff[] => {
    const currentById = new Map(currentList.map((t) => [t.id, t]));
    return publicList.map((pub) => {
      const pii = piiMap[pub.id];
      const existing = currentById.get(pub.id);
      const pendingForTeacher = pendingSubmittedLogsRef.current[pub.id];

      let mergedDailyLogs = pub.dailyLogs ? { ...pub.dailyLogs } : {};
      let mergedDays = pub.days ? { ...pub.days } : pub.days;

      if (pendingForTeacher) {
        Object.entries(pendingForTeacher).forEach(([dateKey, pendingEntry]) => {
          const incomingEntry = mergedDailyLogs[dateKey];
          if (incomingEntry && isLogEntryFilled(incomingEntry)) {
            // Cloud has caught up with this submission
            delete pendingForTeacher[dateKey];
          } else {
            mergedDailyLogs[dateKey] = pendingEntry;
            const dow = toDayOfWeekOrNull(dateKey);
            if (dow && mergedDays) {
              const activeSlot = getActiveWorkWeekDates().find((s) => s.day === dow);
              const slotDate = normalizeDateToISO(mergedDays[dow]?.date) || activeSlot?.date || dateKey;
              if (dateKey >= slotDate) {
                mergedDays[dow] = {
                  day: dow,
                  date: dateKey,
                  isFilled: true,
                  filledAt: pendingEntry.filledAt,
                  characterValue: pendingEntry.characterValue,
                  habitValue: pendingEntry.habitValue,
                  reflection: pendingEntry.reflection,
                  notes: pendingEntry.notes,
                };
              }
            }
          }
        });
      }

      return {
        ...pub,
        days: mergedDays,
        dailyLogs: mergedDailyLogs,
        phoneNumber: pii?.phoneNumber || pub.phoneNumber || existing?.phoneNumber || '',
        email: pii?.email || pub.email || existing?.email || '',
      };
    });
  };

  // Initial load + Real-time Cloud Firestore multi-browser listeners
  useEffect(() => {
    const loadedTeachers = getStoredTeachers();
    const loadedSettings = getStoredSettings();
    const loadedIdentity = getStoredSchoolIdentity();
    const loadedValues = getStoredAvicennaValues();
    const loadedHabits = getStoredHabits();
    const loadedSheets = getStoredSheetsConfig();
    const loadedAdmins = getStoredRegisteredAdmins();
    let loadedAdmin = getStoredAdminSession();

    // Invalidate legacy PIN or unregistered admin sessions
    if (
      loadedAdmin.isLoggedIn &&
      !loadedAdmins.some(
        (a) =>
          a.isActive &&
          a.email.trim().toLowerCase() === (loadedAdmin.adminEmail || '').trim().toLowerCase()
      )
    ) {
      loadedAdmin = {
        isLoggedIn: false,
        adminName: '',
        adminEmail: '',
        authMethod: 'google',
      };
      saveAdminSession(loadedAdmin);
    }

    setTeachers(loadedTeachers);
    if (loadedTeachers.length > 0) {
      setSelectedTeacherId(loadedTeachers[0].id);
    }
    setSettings(loadedSettings);
    setSchoolIdentity(loadedIdentity);
    setAvicennaValues(loadedValues);
    setHabits(loadedHabits);
    setSheetsConfig(loadedSheets);
    setRegisteredAdmins(loadedAdmins);
    setAdminSession(loadedAdmin);

    // 1. Warm up Firestore server connection on boot
    testFirestoreConnection().catch(() => {});

    // 2. Subscribe to real-time public cloud database across browsers
    const unsubPublic = subscribeToPublicCloudData({
      onSchoolIdentity: (cloudIdentity) => {
        setSchoolIdentity(cloudIdentity);
        saveSchoolIdentity(cloudIdentity);
      },
      onScheduleSettings: (cloudSettings) => {
        setSettings(cloudSettings);
        saveSettings(cloudSettings);
      },
      onSheetsConfig: (cloudSheets) => {
        setSheetsConfig(cloudSheets);
        saveSheetsConfig(cloudSheets);
        if (cloudSheets.appsScriptWebAppUrl) {
          pullMasterFromAppsScript(cloudSheets.appsScriptWebAppUrl, {
            teachers: getStoredTeachers(),
            schoolIdentity: getStoredSchoolIdentity(),
            avicennaValues: getStoredAvicennaValues(),
            habits: getStoredHabits(),
            settings: getStoredSettings(),
            registeredAdmins: getStoredRegisteredAdmins(),
          }).then((res) => {
            if (res.success && res.data) {
              if (res.data.teachers) {
                setTeachers((prev) => {
                  const merged = mergeTeachersWithPII(
                    res.data!.teachers!,
                    privateTeacherMapRef.current,
                    prev
                  );
                  saveTeachers(merged);
                  return merged;
                });
              }
              if (res.data.schoolIdentity) {
                setSchoolIdentity(res.data.schoolIdentity);
                saveSchoolIdentity(res.data.schoolIdentity);
              }
              if (res.data.avicennaValues) {
                setAvicennaValues(res.data.avicennaValues);
                saveAvicennaValues(res.data.avicennaValues);
              }
              if (res.data.habits) {
                setHabits(res.data.habits);
                saveHabits(res.data.habits);
              }
              if (res.data.settings) {
                setSettings(res.data.settings);
                saveSettings(res.data.settings);
              }
              if (res.data.registeredAdmins) {
                setRegisteredAdmins(res.data.registeredAdmins);
                saveRegisteredAdmins(res.data.registeredAdmins);
              }
            }
          });
        }
      },
      onAvicennaValues: (cloudValues) => {
        setAvicennaValues(cloudValues);
        saveAvicennaValues(cloudValues);
      },
      onHabits: (cloudHabits) => {
        setHabits(cloudHabits);
        saveHabits(cloudHabits);
      },
      onTeachersPublic: (cloudTeachers) => {
        setTeachers((prev) => {
          const merged = mergeTeachersWithPII(cloudTeachers, privateTeacherMapRef.current, prev);
          saveTeachers(merged);
          return merged;
        });
      },
    });

    // 3. Track Firebase Auth & Admin PII + Registered Admins listeners
    let unsubPrivate: (() => void) | null = null;
    let unsubAdmins: (() => void) | null = null;
    const unsubAuth = initAuth(
      async (user) => {
        const isCloudAdmin = isVerifiedGoogleAdmin(user, registeredAdminsRef.current);
        setIsGoogleCloudAuthed(isCloudAdmin);

        if (isCloudAdmin) {
          const googleSession: AdminSession = {
            isLoggedIn: true,
            adminName: user.displayName || 'Admin Utama Google',
            adminEmail: (user.email || '').trim().toLowerCase(),
            authMethod: 'google',
            loginTimestamp: new Date().toLocaleTimeString('id-ID'),
          };
          setAdminSession(googleSession);
          saveAdminSession(googleSession);

          // Seed Cloud Firestore (including all Dummy Admin & Dummy Guru accounts)
          await seedCloudDatabaseIfNeeded({
            schoolIdentity: getStoredSchoolIdentity(),
            scheduleSettings: getStoredSettings(),
            sheetsConfig: getStoredSheetsConfig(),
            avicennaValues: getStoredAvicennaValues(),
            habits: getStoredHabits(),
            teachers: getStoredTeachers(),
            registeredAdmins: getStoredRegisteredAdmins(),
          });

          if (!unsubPrivate) {
            unsubPrivate = subscribeToAdminPrivateTeacherData((piiMap) => {
              privateTeacherMapRef.current = piiMap;
              setTeachers((prev) => {
                const merged = mergeTeachersWithPII(prev, piiMap, prev);
                saveTeachers(merged);
                return merged;
              });
            });
          }

          if (!unsubAdmins) {
            unsubAdmins = subscribeToRegisteredAdminsCloud((cloudAdmins) => {
              setRegisteredAdmins(cloudAdmins);
              saveRegisteredAdmins(cloudAdmins);
            });
          }
        }
      },
      () => {
        setIsGoogleCloudAuthed(false);
        if (unsubPrivate) {
          unsubPrivate();
          unsubPrivate = null;
        }
        if (unsubAdmins) {
          unsubAdmins();
          unsubAdmins = null;
        }
      }
    );

    return () => {
      unsubPublic();
      unsubAuth();
      if (unsubPrivate) unsubPrivate();
      if (unsubAdmins) unsubAdmins();
    };
  }, []);

  const isAdmin = adminSession.isLoggedIn;
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const refreshClock = () => setLiveNow(new Date());
    const timer = window.setInterval(refreshClock, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshClock();
    };
    window.addEventListener('focus', refreshClock);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshClock);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const todayISO = formatLocalDateISO(liveNow);
  const currentHHMM = formatCurrentHHMM(liveNow);
  const unfilledToday = getTeachersUnfilledOnDate(teachers, todayISO);
  const [autoWaBannerDismissed, setAutoWaBannerDismissed] = useState<boolean>(false);
  const autoDispatchTriggeredRef = useRef<string>('');

  // Reset daily banner dismissal automatically when a new day starts
  useEffect(() => {
    setAutoWaBannerDismissed(false);
  }, [todayISO]);

  // Sync website favicon with uploaded school profile logo
  useEffect(() => {
    if (!schoolIdentity.logoUrl) return;
    let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = schoolIdentity.logoUrl;
  }, [schoolIdentity.logoUrl]);

  // Compute incomplete count (weekly + daily)
  const incompleteCount = teachers.filter((t) => !getCompletionStats(t).is100Percent).length;
  const adminWaNumber = normalizeWhatsAppNumber(
    settings.adminWhatsAppNumber || settings.coordinatorContact || ''
  );

  // Automatic Background WA Dispatch when Gateway URL is configured and scheduled daily time arrives
  useEffect(() => {
    if (!isAdmin || !settings.autoReminderDaily || teachers.length === 0) return;
    if (settings.lastAutoReminderDate === todayISO || autoDispatchTriggeredRef.current === todayISO) {
      return;
    }

    if (!isWorkingDayISO(todayISO)) return; // Senin - Jumat

    if (currentHHMM < (settings.dailyReminderTime || '16:00')) return;

    const gatewayUrl = (settings.whatsappGatewayUrl || '').trim();
    if (!gatewayUrl) return;

    autoDispatchTriggeredRef.current = todayISO;
    const gatewayToken = getStoredWaGatewayToken();

    (async () => {
      const sentTeacherIds: string[] = [];
      for (const teacher of unfilledToday) {
        const msg = generateDailyUnfilledReminderMessage(
          teacher,
          todayISO,
          settings.adminWhatsAppName || schoolIdentity.principalName,
          adminWaNumber,
          undefined,
          settings
        );
        const res = await dispatchWhatsAppViaGateway(
          gatewayUrl,
          gatewayToken,
          teacher.phoneNumber,
          msg,
          adminWaNumber
        );
        if (res.success) sentTeacherIds.push(teacher.id);
      }

      let nextTeachers = teachersRef.current;
      if (sentTeacherIds.length > 0) {
        nextTeachers = recordBatchRemindersSent(sentTeacherIds, teachersRef.current);
        teachersRef.current = nextTeachers;
        setTeachers(nextTeachers);
        if (isVerifiedGoogleAdmin(undefined, registeredAdminsRef.current)) {
          syncAllTeachersCloud(nextTeachers, false).catch((e) => console.warn(e));
        }
      }

      if (settings.autoSendAdminSummary && adminWaNumber) {
        const summary = generateAdminDailySummaryMessage(nextTeachers, todayISO, settings);
        await dispatchWhatsAppViaGateway(
          gatewayUrl,
          gatewayToken,
          adminWaNumber,
          summary,
          adminWaNumber
        );
      }

      const nextSettings: ReminderScheduleSettings = {
        ...settings,
        lastAutoReminderDate: todayISO,
      };
      setSettings(nextSettings);
      saveSettings(nextSettings);
      if (isVerifiedGoogleAdmin(undefined, registeredAdminsRef.current)) {
        saveScheduleSettingsCloud(nextSettings).catch((e) => console.warn(e));
      }
      syncMasterSpreadsheetSnapshot({
        teachers: nextTeachers,
        schoolIdentity,
        avicennaValues,
        habits,
        settings: nextSettings,
        registeredAdmins: registeredAdminsRef.current,
      });
      showToast(
        `WA Otomatis Hari Ini terkirim ke ${sentTeacherIds.length} guru yang belum mengisi${
          settings.autoSendAdminSummary && adminWaNumber ? ' & Admin WA!' : '!'
        }`
      );
    })();
  }, [
    isAdmin,
    settings,
    teachers,
    todayISO,
    currentHHMM,
    unfilledToday,
    adminWaNumber,
    schoolIdentity,
    avicennaValues,
    habits,
  ]);

  const handleReminderSent = async (teacherId: string) => {
    const updated = recordReminderSent(teacherId, teachersRef.current);
    teachersRef.current = updated;
    setTeachers(updated);
    const target = updated.find((t) => t.id === teacherId);
    if (target && isVerifiedGoogleAdmin(undefined, registeredAdminsRef.current)) {
      saveTeacherCloud(target, false).catch((e) => console.warn(e));
    }
    syncMasterSpreadsheetSnapshot({
      teachers: updated,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins: registeredAdminsRef.current,
    });
    showToast('Tautan WhatsApp berhasil dibuat & status reminder diperbarui');
  };

  const handleAppreciationSent = async (teacherId: string) => {
    const updated = recordAppreciationSent(teacherId, teachersRef.current);
    teachersRef.current = updated;
    setTeachers(updated);
    const target = updated.find((t) => t.id === teacherId);
    if (target && isVerifiedGoogleAdmin(undefined, registeredAdminsRef.current)) {
      saveTeacherCloud(target, false).catch((e) => console.warn(e));
    }
    syncMasterSpreadsheetSnapshot({
      teachers: updated,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins: registeredAdminsRef.current,
    });
    showToast('Pesan apresiasi resmi dikirim ke WhatsApp guru');
  };

  const handleSubmitDailyLog = async (
    teacherId: string,
    selectedDate: string,
    characterValue: string,
    habitValue: string,
    reflection: string,
    notes?: string
  ) => {
    const updated = submitDailyLog(
      teacherId,
      selectedDate,
      characterValue,
      habitValue,
      reflection,
      notes,
      teachers
    );
    const currentTeacher = updated.find((t) => t.id === teacherId);
    const normalizedTarget = normalizeDateToISO(selectedDate);
    if (currentTeacher && normalizedTarget && currentTeacher.dailyLogs?.[normalizedTarget]) {
      if (!pendingSubmittedLogsRef.current[teacherId]) {
        pendingSubmittedLogsRef.current[teacherId] = {};
      }
      pendingSubmittedLogsRef.current[teacherId][normalizedTarget] =
        currentTeacher.dailyLogs[normalizedTarget];
    }

    setTeachers(updated);
    setDailyLogOpen(false);
    setQuickLogDate(undefined);

    const hasVerifiedCloudUser = Boolean(
      isGoogleCloudAuthed || getCurrentFirebaseUser()?.emailVerified
    );

    // 1. Persist to Cloud Firestore (if signed in with verified Google account)
    if (currentTeacher && hasVerifiedCloudUser) {
      updateTeacherLogDaysCloud(currentTeacher).catch((e) =>
        console.warn('Firestore log update notice:', e)
      );
    }

    // 2. Sync to Master Google Spreadsheet (OAuth API + Apps Script Bridge)
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers: updated,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    // Check if teacher now reached 100%
    if (currentTeacher && getCompletionStats(currentTeacher).is100Percent) {
      showToast(`Luar biasa! ${currentTeacher.name} telah mencapai 100% Daily Log! 🎉`);
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#047857', '#d97706', '#10b981', '#fbbf24'],
        });
      } catch (e) {
        // fallback
      }
      setTimeout(() => {
        setAppreciationTeacher(currentTeacher);
      }, 500);
    } else if (!hasVerifiedCloudUser && !syncedSheet && !sheetsConfig.appsScriptWebAppUrl) {
      showToast('Log disimpan lokal & pengisian otomatis terkunci. Hubungkan Google/Apps Script untuk sinkron lintas browser.');
    } else {
      showToast('Daily log & 7 Habits tersimpan! Formulir tanggal ini otomatis terkunci.');
    }
  };

  const handleUpdateTeacher = async (updated: TeacherStaff) => {
    const newTeachers = teachers.map((t) => (t.id === updated.id ? updated : t));
    setTeachers(newTeachers);
    saveTeachers(newTeachers);

    if (isVerifiedGoogleAdmin(undefined, registeredAdmins)) {
      await saveTeacherCloud(updated, true).catch((e) =>
        console.warn('Firestore update teacher notice:', e)
      );
    }
    await syncMasterSpreadsheetSnapshot({
      teachers: newTeachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!isVerifiedGoogleAdmin(undefined, registeredAdmins) && !sheetsConfig.appsScriptWebAppUrl) {
      showToast(`Data ${updated.name} disimpan lokal. Login via Google untuk simpan permanen antar-browser.`);
    } else {
      showToast(`Data ${updated.name} tersimpan ke Cloud & Master Spreadsheet!`);
    }
  };

  const handleAddTeacher = async (newTeacher: TeacherStaff) => {
    const newTeachers = [newTeacher, ...teachers];
    setTeachers(newTeachers);
    saveTeachers(newTeachers);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await saveTeacherCloud(newTeacher, true).catch((e) =>
        console.warn('Firestore add teacher notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers: newTeachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast(`Guru ${newTeacher.name} disimpan lokal. Login Google SSO di Menu Admin agar tersimpan ke Firebase & Spreadsheet lintas browser.`);
    } else {
      showToast(`Guru baru ${newTeacher.name} tersimpan ke Firebase & Master Spreadsheet!`);
    }
  };

  const handleImportTeachers = async (
    importedTeachers: TeacherStaff[],
    mode: 'merge' | 'append'
  ) => {
    let nextTeachers: TeacherStaff[];
    if (mode === 'merge') {
      const byId = new Map(teachers.map((t) => [t.id, t]));
      importedTeachers.forEach((imp) => {
        byId.set(imp.id, imp);
      });
      nextTeachers = Array.from(byId.values());
    } else {
      nextTeachers = [...importedTeachers, ...teachers];
    }

    setTeachers(nextTeachers);
    saveTeachers(nextTeachers);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await syncAllTeachersCloud(nextTeachers, true).catch((e) =>
        console.warn('Firestore import teachers notice:', e)
      );
    }

    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers: nextTeachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast(
        `${importedTeachers.length} data guru diimport lokal. Login Google SSO agar tersimpan ke Firebase & Master Spreadsheet.`
      );
    } else {
      showToast(
        `${importedTeachers.length} data guru dari Excel tersimpan ke Firebase & Master Spreadsheet!`
      );
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    const newTeachers = teachers.filter((t) => t.id !== id);
    setTeachers(newTeachers);
    saveTeachers(newTeachers);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await deleteTeacherCloud(id).catch((e) =>
        console.warn('Firestore delete teacher notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers: newTeachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Guru dihapus lokal saja. Login Google SSO agar penghapusan tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Data guru dihapus permanen dari Firebase & Master Spreadsheet');
    }
  };

  const handleSaveSettings = async (newSettings: ReminderScheduleSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await saveScheduleSettingsCloud(newSettings).catch((e) =>
        console.warn('Firestore settings notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings: newSettings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Pengaturan disimpan lokal. Login Google SSO agar tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Pengaturan jadwal berhasil disimpan ke Firebase & Master Spreadsheet!');
    }
  };

  const handleSaveCutoffUnlock = async (durationMinutes: number | null) => {
    if (!isAdmin) return;

    const isUnlocking = typeof durationMinutes === 'number' && durationMinutes > 0;
    const clampedMinutes = isUnlocking ? Math.max(1, Math.min(1440, Math.round(durationMinutes))) : 0;
    const nextSettings: ReminderScheduleSettings = isUnlocking
      ? {
          ...settings,
          cutoffUnlockUntil: new Date(Date.now() + clampedMinutes * 60_000).toISOString(),
          cutoffUnlockDurationMinutes: clampedMinutes,
          cutoffUnlockBy: adminSession.adminName || adminSession.adminEmail || 'Admin Utama',
        }
      : {
          ...settings,
          cutoffUnlockUntil: '',
          cutoffUnlockDurationMinutes: settings.cutoffUnlockDurationMinutes || 120,
          cutoffUnlockBy: '',
        };

    setSettings(nextSettings);
    saveSettings(nextSettings);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await saveScheduleSettingsCloud(nextSettings).catch((e) =>
        console.warn('Firestore cutoff unlock notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings: nextSettings,
      registeredAdmins,
    });

    if (isUnlocking) {
      if (!hasCloud && !syncedSheet) {
        showToast(
          `Buka kunci ${clampedMinutes} menit disimpan lokal. Login Google SSO agar user di browser lain dapat langsung mengisi.`
        );
      } else {
        showToast(
          `Buka kunci pengisian disimpan selama ${clampedMinutes} menit! User kini dapat langsung mengisi kembali.`
        );
      }
    } else {
      showToast('Buka kunci pengisian melewati batas waktu telah dikunci kembali.');
    }
  };

  const handleSaveSchoolIdentity = async (newIdentity: SchoolIdentity) => {
    setSchoolIdentity(newIdentity);
    saveSchoolIdentity(newIdentity);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await saveSchoolIdentityCloud(newIdentity).catch((e) =>
        console.warn('Firestore identity notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity: newIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Identitas & foto sekolah tersimpan lokal. Login Google SSO agar tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Identitas & foto sekolah tersimpan ke Firebase & Master Spreadsheet!');
    }
  };

  const handleUpdateValues = async (newValues: AvicennaValueItem[]) => {
    setAvicennaValues(newValues);
    saveAvicennaValues(newValues);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await syncAvicennaValuesCloud(newValues).catch((e) =>
        console.warn('Firestore values notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues: newValues,
      habits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Nilai Avicenna disimpan lokal. Login Google SSO agar tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Daftar Nilai Utama Avicenna Way tersimpan ke Firebase & Master Spreadsheet!');
    }
  };

  const handleUpdateHabits = async (newHabits: HabitItem[]) => {
    setHabits(newHabits);
    saveHabits(newHabits);

    const hasCloud = isVerifiedGoogleAdmin(undefined, registeredAdmins);
    if (hasCloud) {
      await syncHabitsCloud(newHabits).catch((e) =>
        console.warn('Firestore habits notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues,
      habits: newHabits,
      settings,
      registeredAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Daftar 7 Habits disimpan lokal. Login Google SSO agar tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Daftar Nilai 7 Habits tersimpan ke Firebase & Master Spreadsheet!');
    }
  };

  const handleSaveSheetsConfig = async (newConfig: GoogleSheetsConfig) => {
    setSheetsConfig(newConfig);
    saveSheetsConfig(newConfig);

    if (isVerifiedGoogleAdmin(undefined, registeredAdmins)) {
      await saveSheetsConfigCloud(newConfig).catch((e) =>
        console.warn('Firestore sheets config notice:', e)
      );
    }

    showToast('Konfigurasi Master Google Spreadsheet tersimpan ke Cloud!');
  };

  const handleSaveRegisteredAdmins = async (newAdmins: RegisteredAdmin[]) => {
    setRegisteredAdmins(newAdmins);
    saveRegisteredAdmins(newAdmins);

    const hasCloud = isVerifiedGoogleAdmin(undefined, newAdmins);
    if (hasCloud) {
      await syncRegisteredAdminsCloud(newAdmins).catch((e) =>
        console.warn('Firestore registeredAdmins notice:', e)
      );
    }
    const syncedSheet = await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins: newAdmins,
    });

    if (!hasCloud && !syncedSheet) {
      showToast('Daftar admin diubah lokal. Login Google SSO agar tersimpan ke Firebase & Spreadsheet lintas browser.');
    } else {
      showToast('Daftar email Admin Utama diperbarui di Firebase & Master Spreadsheet!');
    }
  };

  const handleCreateDummyAdminAccounts = async () => {
    const existingAdminEmails = new Set(registeredAdmins.map((a) => a.email.trim().toLowerCase()));
    const nextAdmins = [
      ...registeredAdmins,
      ...DUMMY_ADMIN_TEMPLATES.filter(
        (d) => !existingAdminEmails.has(d.email.trim().toLowerCase())
      ),
    ];

    setRegisteredAdmins(nextAdmins);
    saveRegisteredAdmins(nextAdmins);

    if (isVerifiedGoogleAdmin(undefined, nextAdmins)) {
      await syncRegisteredAdminsCloud(nextAdmins).catch((e) =>
        console.warn('Dummy accounts sync notice:', e)
      );
    }

    await syncMasterSpreadsheetSnapshot({
      teachers,
      schoolIdentity,
      avicennaValues,
      habits,
      settings,
      registeredAdmins: nextAdmins,
    });

    showToast('Akun dummy Admin Utama berhasil dibuatkan & disinkronkan ke Firebase & Spreadsheet!');
  };

  const handlePushAllToCloud = async () => {
    if (isVerifiedGoogleAdmin(undefined, registeredAdmins)) {
      await Promise.all([
        syncAllTeachersCloud(teachers, true),
        saveSchoolIdentityCloud(schoolIdentity),
        syncAvicennaValuesCloud(avicennaValues),
        syncHabitsCloud(habits),
        saveScheduleSettingsCloud(settings),
        syncRegisteredAdminsCloud(registeredAdmins),
      ]).catch((e) => console.warn('Cloud push notice:', e));
    }
  };

  const handleApplyImportedData = async (imported: Partial<FullAppDatabasePayload>) => {
    const nextTeachers = imported.teachers !== undefined ? imported.teachers : teachers;
    const nextIdentity = imported.schoolIdentity || schoolIdentity;
    const nextValues = imported.avicennaValues !== undefined ? imported.avicennaValues : avicennaValues;
    const nextHabits = imported.habits !== undefined ? imported.habits : habits;
    const nextSettings = imported.settings || settings;
    const nextAdmins = imported.registeredAdmins !== undefined ? imported.registeredAdmins : registeredAdmins;

    setTeachers(nextTeachers);
    saveTeachers(nextTeachers);
    setSchoolIdentity(nextIdentity);
    saveSchoolIdentity(nextIdentity);
    setAvicennaValues(nextValues);
    saveAvicennaValues(nextValues);
    setHabits(nextHabits);
    saveHabits(nextHabits);
    setSettings(nextSettings);
    saveSettings(nextSettings);
    setRegisteredAdmins(nextAdmins);
    saveRegisteredAdmins(nextAdmins);

    if (isVerifiedGoogleAdmin(undefined, nextAdmins)) {
      await Promise.all([
        syncAllTeachersCloud(nextTeachers, true),
        saveSchoolIdentityCloud(nextIdentity),
        syncAvicennaValuesCloud(nextValues),
        syncHabitsCloud(nextHabits),
        saveScheduleSettingsCloud(nextSettings),
        syncRegisteredAdminsCloud(nextAdmins),
      ]).catch((e) => console.warn('Cloud push after sheet import notice:', e));
    }

    showToast('Seluruh data berhasil ditarik dari Master Google Spreadsheet & disimpan ke Cloud!');
  };

  const handleRestoreData = async (
    payload: AppBackupDataPayload,
    mode: 'replace' | 'merge_teachers',
    sourceLabel: string
  ) => {
    if (!isAdmin) {
      throw new Error('Akses ditolak: Restore database hanya dapat dilakukan oleh Admin Utama.');
    }

    let nextTeachers = teachers;
    if (payload.teachers !== undefined) {
      if (mode === 'merge_teachers') {
        const merged = new Map(teachers.map((t) => [t.id, t]));
        payload.teachers.forEach((incoming) => {
          merged.set(incoming.id, incoming);
        });
        nextTeachers = Array.from(merged.values());
      } else {
        nextTeachers = payload.teachers;
      }
    }

    const nextIdentity = payload.schoolIdentity || schoolIdentity;
    const nextValues = payload.avicennaValues !== undefined ? payload.avicennaValues : avicennaValues;
    const nextHabits = payload.habits !== undefined ? payload.habits : habits;
    const nextSettings = payload.settings || settings;
    const nextAdmins =
      payload.registeredAdmins !== undefined ? payload.registeredAdmins : registeredAdmins;
    const nextSheetsConfig = payload.sheetsConfig || sheetsConfig;

    pendingSubmittedLogsRef.current = {};

    setTeachers(nextTeachers);
    saveTeachers(nextTeachers);
    setSchoolIdentity(nextIdentity);
    saveSchoolIdentity(nextIdentity);
    setAvicennaValues(nextValues);
    saveAvicennaValues(nextValues);
    setHabits(nextHabits);
    saveHabits(nextHabits);
    setSettings(nextSettings);
    saveSettings(nextSettings);
    setRegisteredAdmins(nextAdmins);
    saveRegisteredAdmins(nextAdmins);
    if (payload.sheetsConfig) {
      setSheetsConfig(nextSheetsConfig);
      saveSheetsConfig(nextSheetsConfig);
    }

    const hasCloud = isVerifiedGoogleAdmin(undefined, nextAdmins);
    if (hasCloud) {
      const cloudTasks: Array<Promise<unknown>> = [
        syncAllTeachersCloud(nextTeachers, true),
        saveSchoolIdentityCloud(nextIdentity),
        syncAvicennaValuesCloud(nextValues),
        syncHabitsCloud(nextHabits),
        saveScheduleSettingsCloud(nextSettings),
        syncRegisteredAdminsCloud(nextAdmins),
      ];
      if (payload.sheetsConfig) {
        cloudTasks.push(saveSheetsConfigCloud(nextSheetsConfig));
      }
      await Promise.all(cloudTasks).catch((e) =>
        console.warn('Cloud push after restore notice:', e)
      );
    }

    if (sourceLabel !== 'Master Google Spreadsheet') {
      await syncMasterSpreadsheetSnapshot(
        {
          teachers: nextTeachers,
          schoolIdentity: nextIdentity,
          avicennaValues: nextValues,
          habits: nextHabits,
          settings: nextSettings,
          registeredAdmins: nextAdmins,
        },
        nextSheetsConfig
      );
    }

    showToast(
      `Restore dari ${sourceLabel} selesai (${nextTeachers.length} guru/staf, ${nextValues.length} nilai, ${nextHabits.length} habits)!`
    );
  };

  const handleLoginSuccess = async (session: AdminSession) => {
    setAdminSession(session);
    saveAdminSession(session);

    if (session.authMethod === 'google' && isVerifiedGoogleAdmin(undefined, registeredAdmins)) {
      setIsGoogleCloudAuthed(true);
      const wasFirstSeed = await seedCloudDatabaseIfNeeded({
        schoolIdentity,
        scheduleSettings: settings,
        sheetsConfig,
        avicennaValues,
        habits,
        teachers,
        registeredAdmins,
      });

      // Only push to Spreadsheet automatically when bootstrapping an empty cloud DB,
      // never overwrite an existing cloud/sheet database from a new browser's local state.
      if (wasFirstSeed) {
        await syncMasterSpreadsheetSnapshot({
          teachers,
          schoolIdentity,
          avicennaValues,
          habits,
          settings,
          registeredAdmins,
        });
      }
    }

    showToast(`Selamat datang, ${session.adminName}! Mode Admin Utama aktif.`);
  };

  const handleLogout = () => {
    const empty: AdminSession = {
      isLoggedIn: false,
      adminName: '',
      adminEmail: '',
      authMethod: 'google',
    };
    setAdminSession(empty);
    saveAdminSession(empty);
    setIsGoogleCloudAuthed(false);
    showToast('Kembali ke Tampilan Guru biasa.');
  };

  const handleOpenQuickLog = (teacherId?: string, dayOrDate?: DayOfWeek | string) => {
    setQuickLogTeacherId(teacherId || selectedTeacherId || teachers[0]?.id);
    setQuickLogDate(dayOrDate);
    setDailyLogOpen(true);
  };

  const handleTabNavigation = (
    tab:
      | 'home'
      | 'resume'
      | 'input'
      | 'personal'
      | 'staff'
      | 'schedule'
      | 'values'
      | 'sheets'
      | 'backup'
      | 'identity'
      | 'admins'
  ) => {
    if (tab === 'input') {
      handleOpenQuickLog();
    } else if (tab === 'identity') {
      if (isAdmin) {
        setIdentityModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'values') {
      if (isAdmin) {
        setValuesModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'sheets') {
      if (isAdmin) {
        setSheetsModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'backup') {
      if (isAdmin) {
        setBackupModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'staff') {
      if (isAdmin) {
        setStaffModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'schedule') {
      if (isAdmin) {
        setScheduleModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else if (tab === 'admins') {
      if (isAdmin) {
        setAdminsModalOpen(true);
      } else {
        setAdminModalOpen(true);
      }
    } else {
      setActiveTab(tab);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 dark:bg-slate-800 text-white text-xs px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-slate-600 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Left Auto-Hide Sidebar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabNavigation}
        onOpenBatchReminder={() => setBatchReminderOpen(true)}
        onOpenAdminModal={() => setAdminModalOpen(true)}
        adminSession={adminSession}
        schoolIdentity={schoolIdentity}
        incompleteCount={incompleteCount}
        isGoogleCloudAuthed={isGoogleCloudAuthed}
        theme={theme}
        onToggleTheme={toggleTheme}
        isSidebarPinned={sidebarPinned}
        onToggleSidebarPin={() => setSidebarPinned((prev) => !prev)}
      />

      {/* Right Content Wrapper offset by collapsed/pinned left sidebar */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-out ${
          sidebarPinned ? 'md:pl-[264px]' : 'md:pl-[68px]'
        }`}
      >
        {/* Main Content Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Daily Auto-WA Admin Alert Banner (Working Days Senin-Jumat Only) */}
        {isAdmin &&
          settings.autoReminderDaily &&
          !autoWaBannerDismissed &&
          isWorkingDayISO(todayISO) &&
          unfilledToday.length > 0 &&
          settings.lastAutoReminderDate !== todayISO && (
            <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="text-emerald-950 dark:text-emerald-100">
                <span className="font-bold">
                  Jadwal WA Otomatis ({settings.dailyReminderTime} WIB ·{' '}
                  {formatIndonesianDateFull(todayISO)}):
                </span>{' '}
                Terdeteksi{' '}
                <strong className="font-mono text-rose-700 dark:text-rose-400">{unfilledToday.length} guru/staf</strong>{' '}
                belum mengisi logbook hari ini.
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {adminWaNumber && (
                  <button
                    type="button"
                    onClick={() => {
                      const summary = generateAdminDailySummaryMessage(teachers, todayISO, settings);
                      window.open(createWhatsAppUrl(adminWaNumber, summary), '_blank', 'noopener,noreferrer');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-semibold transition-colors"
                  >
                    Kirim Info ke Admin WA
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBatchReminderOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold shadow-xs transition-colors"
                >
                  Kirim WA Hari Ini ({unfilledToday.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAutoWaBannerDismissed(true)}
                  className="px-2 py-1 text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white font-semibold"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

        {/* VIEW 1: HALAMAN UTAMA */}
        {activeTab === 'home' && (
          <HomeView
            schoolIdentity={schoolIdentity}
            teachers={teachers}
            avicennaValues={avicennaValues}
            habits={habits}
            isAdmin={isAdmin}
            onNavigateTab={(tab) => {
              if (tab === 'input') handleOpenQuickLog();
              else setActiveTab(tab);
            }}
            onOpenQuickLog={() => handleOpenQuickLog()}
            onOpenAdminLogin={() => setAdminModalOpen(true)}
          />
        )}

        {/* VIEW 2: RESUME MINGGUAN */}
        {activeTab === 'resume' && (
          <div className="space-y-6">
            <StatsOverview teachers={teachers} />
            <WeeklyResumeView
              teachers={teachers}
              settings={settings}
              onOpenAppreciation={(t) => setAppreciationTeacher(t)}
              onOpenPersonalReminder={(t) => setPersonalReminderTeacher(t)}
              onOpenQuickLog={(tId, dayOrDate) => handleOpenQuickLog(tId, dayOrDate)}
              onReminderSent={handleReminderSent}
              coordinatorName={schoolIdentity.principalName}
              schoolIdentity={schoolIdentity}
              isAdmin={isAdmin}
              onOpenEditIdentity={() => setIdentityModalOpen(true)}
              onEditTeacher={(t) => setEditingTeacherTarget(t)}
            />
          </div>
        )}

        {/* VIEW 3: PROGRESS PENGISIAN MASING-MASING USER GURU */}
        {activeTab === 'personal' && (
          <TeacherPersonalProgressView
            teachers={teachers}
            selectedTeacherId={selectedTeacherId}
            onSelectTeacherId={(id) => setSelectedTeacherId(id)}
            onOpenQuickLog={(tId, dayOrDate) => handleOpenQuickLog(tId, dayOrDate)}
            onOpenAppreciation={(t) => setAppreciationTeacher(t)}
            schoolName={schoolIdentity.name}
            isAdmin={isAdmin}
            onEditTeacher={(t) => setEditingTeacherTarget(t)}
          />
        )}
      </main>

      {/* Minimalist Footer: Nama Sekolah, Alamat, dan Copyright */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 py-5 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center sm:text-left">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{schoolIdentity.name}</span>
            {schoolIdentity.address && (
              <>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
                <span>{schoolIdentity.address}</span>
              </>
            )}
          </div>
          <span className="text-slate-500 dark:text-slate-400 font-medium">© 2026 @zieridho13</span>
        </div>
      </footer>
      </div>

      {/* MODALS */}
      {/* 1. 100% Appreciation Modal (Video & Gambar) */}
      {appreciationTeacher && (
        <AppreciationModal
          teacher={appreciationTeacher}
          onClose={() => setAppreciationTeacher(null)}
          onAppreciationSent={handleAppreciationSent}
          schoolIdentity={schoolIdentity}
          settings={settings}
        />
      )}

      {/* 2. Personal Reminder Modal */}
      {personalReminderTeacher && (
        <PersonalReminderModal
          teacher={personalReminderTeacher}
          onClose={() => setPersonalReminderTeacher(null)}
          onReminderSent={handleReminderSent}
          coordinatorName={settings.adminWhatsAppName || schoolIdentity.principalName}
          adminWhatsAppNumber={adminWaNumber}
          settings={settings}
        />
      )}

      {/* 3. Batch Reminder & Daily Auto-WA Modal */}
      {batchReminderOpen && (
        <BatchReminderModal
          teachers={teachers}
          settings={settings}
          onClose={() => setBatchReminderOpen(false)}
          onReminderSent={handleReminderSent}
          onAutoDispatchTodayCompleted={async (_count, dispatchedDate) => {
            const nextSettings: ReminderScheduleSettings = {
              ...settings,
              lastAutoReminderDate: dispatchedDate,
            };
            await handleSaveSettings(nextSettings);
          }}
          coordinatorName={schoolIdentity.principalName}
          initialMode="today"
        />
      )}

      {/* 4. Daily Log Input Modal */}
      {dailyLogOpen && (
        <DailyLogInputModal
          teachers={teachers}
          avicennaValues={avicennaValues}
          habits={habits}
          onClose={() => {
            setDailyLogOpen(false);
            setQuickLogDate(undefined);
          }}
          onSubmitLog={handleSubmitDailyLog}
          onSaveCutoffUnlock={handleSaveCutoffUnlock}
          initialTeacherId={quickLogTeacherId}
          initialDate={quickLogDate}
          isAdmin={isAdmin}
          settings={settings}
        />
      )}

      {/* 5. Setting Pengaturan Identitas Sekolah Modal */}
      {identityModalOpen && (
        <SchoolIdentitySettingsModal
          identity={schoolIdentity}
          onSave={handleSaveSchoolIdentity}
          onClose={() => setIdentityModalOpen(false)}
        />
      )}

      {/* 6. Staff Directory Modal */}
      {staffModalOpen && (
        <StaffDirectoryModal
          teachers={teachers}
          schoolName={schoolIdentity.name}
          onClose={() => setStaffModalOpen(false)}
          onUpdateTeacher={handleUpdateTeacher}
          onAddTeacher={handleAddTeacher}
          onImportTeachers={handleImportTeachers}
          onDeleteTeacher={handleDeleteTeacher}
        />
      )}

      {/* 7. Scheduler Settings & Admin WA Modal */}
      {scheduleModalOpen && (
        <ReminderScheduleSettingsModal
          settings={settings}
          teachers={teachers}
          onSave={handleSaveSettings}
          onOpenDailyAutoWa={() => setBatchReminderOpen(true)}
          onClose={() => setScheduleModalOpen(false)}
        />
      )}

      {/* 8. Manage Nilai Utama Avicenna & 7 Habits Modal */}
      {valuesModalOpen && (
        <ManageValuesAndHabitsModal
          avicennaValues={avicennaValues}
          habits={habits}
          onUpdateValues={handleUpdateValues}
          onUpdateHabits={handleUpdateHabits}
          onClose={() => setValuesModalOpen(false)}
        />
      )}

      {/* 9. Google Sheets & Cloud Hosting Modal */}
      {sheetsModalOpen && (
        <GoogleSheetsModal
          config={sheetsConfig}
          teachers={teachers}
          schoolIdentity={schoolIdentity}
          avicennaValues={avicennaValues}
          habits={habits}
          settings={settings}
          registeredAdmins={registeredAdmins}
          onSaveConfig={handleSaveSheetsConfig}
          onApplyImportedData={handleApplyImportedData}
          onPushAllToCloud={handlePushAllToCloud}
          onClose={() => setSheetsModalOpen(false)}
        />
      )}

      {/* 10. Admin Utama Login Modal */}
      {adminModalOpen && (
        <AdminLoginModal
          adminSession={adminSession}
          registeredAdmins={registeredAdmins}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onClose={() => setAdminModalOpen(false)}
          onOpenManageAdmins={() => setAdminsModalOpen(true)}
        />
      )}

      {/* 11. Edit Identitas Guru Lengkap Modal (Akses Admin) */}
      {editingTeacherTarget && (
        <EditTeacherModal
          teacher={editingTeacherTarget}
          onSave={(updated) => {
            handleUpdateTeacher(updated);
            setEditingTeacherTarget(null);
          }}
          onClose={() => setEditingTeacherTarget(null)}
        />
      )}

      {/* 12. Manage Registered Admin Emails & Dummy Accounts Modal */}
      {adminsModalOpen && (
        <ManageAdminsModal
          registeredAdmins={registeredAdmins}
          currentAdminEmail={adminSession.adminEmail}
          onSaveAdmins={handleSaveRegisteredAdmins}
          onCreateDummyAccounts={handleCreateDummyAdminAccounts}
          onClose={() => setAdminsModalOpen(false)}
        />
      )}

      {/* 13. Admin-Only Backup & Restore Modal (JSON & Google Spreadsheet) */}
      {backupModalOpen && isAdmin && (
        <BackupRestoreModal
          isAdmin={isAdmin}
          adminSession={adminSession}
          teachers={teachers}
          schoolIdentity={schoolIdentity}
          avicennaValues={avicennaValues}
          habits={habits}
          settings={settings}
          registeredAdmins={registeredAdmins}
          sheetsConfig={sheetsConfig}
          onRestoreData={handleRestoreData}
          onSaveSheetsConfig={handleSaveSheetsConfig}
          onOpenSheetsSettings={() => {
            setBackupModalOpen(false);
            setSheetsModalOpen(true);
          }}
          onClose={() => setBackupModalOpen(false)}
        />
      )}
    </div>
  );
}
