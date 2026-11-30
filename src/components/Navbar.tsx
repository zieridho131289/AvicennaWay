import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  Lock,
  LogOut,
  Moon,
  School,
  ShieldCheck,
  Sliders,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminSession, SchoolIdentity, ThemeMode } from '../types';

export type NavTab =
  | 'home'
  | 'resume'
  | 'input'
  | 'personal'
  | 'staff'
  | 'schedule'
  | 'values'
  | 'sheets'
  | 'identity'
  | 'admins';

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenBatchReminder: () => void;
  onOpenAdminModal: () => void;
  adminSession: AdminSession;
  schoolIdentity: SchoolIdentity;
  incompleteCount: number;
  isGoogleCloudAuthed?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenBatchReminder,
  onOpenAdminModal,
  adminSession,
  schoolIdentity,
  incompleteCount,
  isGoogleCloudAuthed,
  theme,
  onToggleTheme,
}) => {
  const isAdmin = adminSession.isLoggedIn;
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAdminMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinkClass = (isActive: boolean) =>
    `text-sm transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      isActive
        ? 'border-emerald-700 dark:border-emerald-400 text-slate-900 dark:text-white font-semibold'
        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 sm:gap-8 h-14">
          {/* Zone 1: Single-line School Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 shrink-0 text-left group focus:outline-none"
          >
            {schoolIdentity.logoUrl ? (
              <img
                src={schoolIdentity.logoUrl}
                alt={schoolIdentity.name || 'Logo Sekolah'}
                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
                {schoolIdentity.logoInitial || 'AW'}
              </span>
            )}
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate max-w-[160px] sm:max-w-[260px]">
              {schoolIdentity.name || 'Avicenna Way'}
            </span>
          </button>

          {/* Zone 2: Minimalist 4-Link Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={navLinkClass(activeTab === 'home')}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('resume')}
              className={navLinkClass(activeTab === 'resume')}
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('input')}
              className={navLinkClass(activeTab === 'input')}
            >
              Isi Logbook
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('personal')}
              className={navLinkClass(activeTab === 'personal')}
            >
              Progress Guru
            </button>
          </nav>

          {/* Zone 3: Theme Switch & Admin Control */}
          <div className="relative flex items-center gap-2 shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              title={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setAdminMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Menu Admin</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 transition-transform ${
                      adminMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {adminMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg py-1.5 z-50 text-xs">
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {adminSession.adminName || 'Admin Utama'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isGoogleCloudAuthed
                          ? 'Cloud & Spreadsheet Aktif'
                          : 'Terhubung Database Admin'}
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('identity');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <School className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Identitas &amp; Foto Sekolah</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('staff');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Data &amp; Kontak WA Guru</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('values');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Sliders className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Nilai Avicenna &amp; 7 Habits</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('sheets');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>Master Google Spreadsheet</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('admins');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>Email Admin &amp; Akun Dummy</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          setActiveTab('schedule');
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Jadwal WA Otomatis &amp; No. Admin</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          onOpenBatchReminder();
                        }}
                        className="w-full px-3.5 py-2 text-left text-emerald-800 dark:text-emerald-300 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2.5">
                          <BellRing className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>WA Otomatis Harian &amp; Massal</span>
                        </span>
                        {incompleteCount > 0 && (
                          <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {incompleteCount}
                          </span>
                        )}
                      </button>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminMenuOpen(false);
                          onOpenAdminModal();
                        }}
                        className="w-full px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <LogOut className="w-3.5 h-3.5 text-slate-400" />
                        <span>Akun &amp; Sesi Admin</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Login Admin</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Minimalist Mobile Nav Bar */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-500 dark:text-slate-400">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`px-2.5 py-1 whitespace-nowrap ${
            activeTab === 'home' ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : ''
          }`}
        >
          Beranda
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('resume')}
          className={`px-2.5 py-1 whitespace-nowrap ${
            activeTab === 'resume' ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : ''
          }`}
        >
          Resume
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('input')}
          className={`px-2.5 py-1 whitespace-nowrap ${
            activeTab === 'input' ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : ''
          }`}
        >
          Isi Logbook
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('personal')}
          className={`px-2.5 py-1 whitespace-nowrap ${
            activeTab === 'personal' ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : ''
          }`}
        >
          Progress
        </button>
      </div>
    </header>
  );
};
