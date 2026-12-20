import React, { useState } from 'react';
import {
  BarChart3,
  BellRing,
  BookOpenCheck,
  ChevronRight,
  Clock,
  DatabaseBackup,
  FileSpreadsheet,
  Home,
  Lock,
  LogOut,
  Menu,
  Moon,
  Pin,
  PinOff,
  School,
  ShieldCheck,
  Sliders,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  X,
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
  | 'backup'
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
  isSidebarPinned?: boolean;
  onToggleSidebarPin?: () => void;
}

interface SidebarNavItem {
  id: NavTab | 'batch_wa';
  label: string;
  icon: React.FC<{ className?: string }>;
  accentClass?: string;
  badgeCount?: number;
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
  isSidebarPinned = false,
  onToggleSidebarPin,
}) => {
  const isAdmin = adminSession.isLoggedIn;
  const [isHovered, setIsHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isExpanded = isSidebarPinned || isHovered;

  const mainNavItems: SidebarNavItem[] = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'resume', label: 'Resume', icon: BarChart3 },
    { id: 'input', label: 'Isi Logbook', icon: BookOpenCheck },
    { id: 'personal', label: 'Progress Guru', icon: TrendingUp },
  ];

  const adminNavItems: SidebarNavItem[] = [
    { id: 'identity', label: 'Identitas & Foto Sekolah', icon: School },
    { id: 'staff', label: 'Data & Kontak WA Guru', icon: Users },
    { id: 'values', label: 'Nilai Avicenna & 7 Habits', icon: Sliders },
    {
      id: 'sheets',
      label: 'Master Google Spreadsheet',
      icon: FileSpreadsheet,
      accentClass: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      id: 'backup',
      label: 'Backup & Restore',
      icon: DatabaseBackup,
      accentClass: 'text-indigo-700 dark:text-indigo-400',
    },
    {
      id: 'admins',
      label: 'Email Admin & Akun Dummy',
      icon: UserCheck,
      accentClass: 'text-emerald-700 dark:text-emerald-400',
    },
    { id: 'schedule', label: 'Jadwal WA & No. Admin', icon: Clock },
    {
      id: 'batch_wa',
      label: 'WA Otomatis & Massal',
      icon: BellRing,
      accentClass: 'text-emerald-700 dark:text-emerald-400',
      badgeCount: incompleteCount > 0 ? incompleteCount : undefined,
    },
  ];

  const handleSelectItem = (item: SidebarNavItem) => {
    if (item.id === 'batch_wa') {
      onOpenBatchReminder();
    } else {
      setActiveTab(item.id);
    }
    setMobileOpen(false);
  };

  const renderMenuButton = (item: SidebarNavItem, forceExpanded: boolean) => {
    const Icon = item.icon;
    const isActive = item.id !== 'batch_wa' && activeTab === item.id;
    const showLabel = forceExpanded;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelectItem(item)}
        title={!showLabel ? item.label : undefined}
        className={`group/nav relative flex items-center rounded-xl text-left transition-all duration-200 ease-out origin-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
          showLabel
            ? 'w-full gap-3 px-3 py-2.5 hover:scale-[1.06] hover:translate-x-1 hover:shadow-md hover:z-10'
            : 'w-11 h-11 mx-auto justify-center hover:scale-115 hover:shadow-md hover:z-10'
        } ${
          isActive
            ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-600'
            : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-800 hover:text-emerald-900 dark:hover:text-emerald-200'
        }`}
      >
        <Icon
          className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ease-out group-hover/nav:scale-125 ${
            isActive ? 'text-white' : item.accentClass || 'text-slate-500 dark:text-slate-400 group-hover/nav:text-emerald-700 dark:group-hover/nav:text-emerald-300'
          }`}
        />

        {showLabel && (
          <span className="flex-1 text-xs font-semibold whitespace-nowrap truncate transition-transform duration-200 group-hover/nav:translate-x-0.5">
            {item.label}
          </span>
        )}

        {showLabel && item.badgeCount !== undefined && (
          <span
            className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold tabular-nums shrink-0 ${
              isActive
                ? 'bg-white/20 text-white'
                : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {item.badgeCount}
          </span>
        )}

        {!showLabel && item.badgeCount !== undefined && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
            {item.badgeCount > 9 ? '9+' : item.badgeCount}
          </span>
        )}
      </button>
    );
  };

  const renderSidebarBody = (forceExpanded: boolean, isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800">
      {/* Top Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-200/80 dark:border-slate-800 shrink-0 ${
          forceExpanded ? 'px-3.5 justify-between gap-2' : 'px-2 justify-center'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab('home');
            setMobileOpen(false);
          }}
          className="group/brand flex items-center gap-2.5 min-w-0 text-left focus:outline-none transition-transform duration-200 hover:scale-[1.03] origin-left"
          title={schoolIdentity.name || 'Avicenna Way'}
        >
          {schoolIdentity.logoUrl ? (
            <img
              src={schoolIdentity.logoUrl}
              alt={schoolIdentity.name || 'Logo Sekolah'}
              className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0 transition-transform duration-200 group-hover/brand:scale-110"
            />
          ) : (
            <span className="w-9 h-9 rounded-xl bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center font-bold text-xs tracking-tight shrink-0 shadow-xs transition-transform duration-200 group-hover/brand:scale-110">
              {schoolIdentity.logoInitial || 'AW'}
            </span>
          )}
          {forceExpanded && (
            <div className="min-w-0">
              <div className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-slate-100 truncate leading-tight">
                {schoolIdentity.name || 'Avicenna Way'}
              </div>
              <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                Daily Log &amp; 7 Habits
              </div>
            </div>
          )}
        </button>

        {forceExpanded && isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup Menu"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {forceExpanded && !isMobileDrawer && onToggleSidebarPin && (
          <button
            type="button"
            onClick={onToggleSidebarPin}
            title={
              isSidebarPinned
                ? 'Aktifkan Auto-Hide (Sembunyikan Otomatis)'
                : 'Sematkan Sidebar agar Tetap Terbuka'
            }
            aria-label={isSidebarPinned ? 'Aktifkan Auto-Hide' : 'Sematkan Sidebar'}
            className={`p-1.5 rounded-lg border transition-all duration-200 hover:scale-110 shrink-0 ${
              isSidebarPinned
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            {isSidebarPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Scrollable Navigation Links */}
      <nav className="flex-1 overflow-y-auto overflow-x-visible py-4 px-2.5 space-y-5">
        {/* Main Menu Section */}
        <div className="space-y-1.5">
          {forceExpanded ? (
            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Menu Utama
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="w-6 h-0.5 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>
          )}
          <div className="space-y-1">
            {mainNavItems.map((item) => renderMenuButton(item, forceExpanded))}
          </div>
        </div>

        {/* Admin Menu Section (Strictly Admin Only) */}
        {isAdmin && (
          <div className="space-y-1.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
            {forceExpanded ? (
              <div className="px-3 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Menu Admin</span>
                </span>
                <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500">
                  {isGoogleCloudAuthed ? 'Cloud' : 'Aktif'}
                </span>
              </div>
            ) : (
              <div className="flex justify-center" title="Menu Admin">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              </div>
            )}

            <div className="space-y-1">
              {adminNavItems.map((item) => renderMenuButton(item, forceExpanded))}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Footer Controls: Theme Toggle & Admin Login/Session */}
      <div className="border-t border-slate-200/80 dark:border-slate-800 p-2.5 space-y-2 shrink-0">
        {isAdmin && forceExpanded && (
          <div className="px-2.5 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px]">
            <div className="font-bold text-emerald-950 dark:text-emerald-200 truncate">
              {adminSession.adminName || 'Admin Utama'}
            </div>
            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate">
              {isGoogleCloudAuthed ? 'Cloud & Spreadsheet Aktif' : 'Terhubung Database Admin'}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
          className={`group/nav flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-200 ease-out origin-left ${
            forceExpanded
              ? 'w-full gap-3 px-3 py-2 text-xs font-semibold hover:scale-[1.05] hover:translate-x-1 hover:shadow-sm'
              : 'w-11 h-10 mx-auto justify-center hover:scale-115 hover:shadow-sm'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/nav:scale-125" />
          ) : (
            <Moon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/nav:scale-125" />
          )}
          {forceExpanded && (
            <span className="whitespace-nowrap">
              {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onOpenAdminModal();
          }}
          title={isAdmin ? 'Akun & Sesi Admin' : 'Login Admin'}
          className={`group/nav flex items-center rounded-xl border transition-all duration-200 ease-out origin-left ${
            isAdmin
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          } ${
            forceExpanded
              ? 'w-full gap-3 px-3 py-2 text-xs font-semibold hover:scale-[1.05] hover:translate-x-1 hover:shadow-sm'
              : 'w-11 h-10 mx-auto justify-center hover:scale-115 hover:shadow-sm'
          }`}
        >
          {isAdmin ? (
            <LogOut className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400 transition-transform duration-200 group-hover/nav:scale-125" />
          ) : (
            <Lock className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 group-hover/nav:scale-125" />
          )}
          {forceExpanded && (
            <span className="whitespace-nowrap truncate">
              {isAdmin ? 'Akun & Sesi Admin' : 'Login Admin'}
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Auto-Hide Left Sidebar */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label="Menu Navigasi Samping"
        className={`hidden md:block fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ease-out no-print ${
          isExpanded ? 'w-[264px] shadow-2xl shadow-slate-900/15 dark:shadow-black/40' : 'w-[68px]'
        }`}
      >
        {renderSidebarBody(isExpanded, false)}

        {/* Subtle Auto-Hide Handle Pill on right edge when collapsed */}
        {!isExpanded && (
          <div
            aria-hidden="true"
            className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-10 rounded-r-lg bg-white dark:bg-slate-900 border border-l-0 border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center text-slate-400 dark:text-slate-500 pointer-events-none"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        )}
      </aside>

      {/* Mobile Compact Header Trigger */}
      <header className="md:hidden sticky top-0 z-40 h-14 px-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka Menu Navigasi"
            className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 min-w-0 text-left"
          >
            {schoolIdentity.logoUrl ? (
              <img
                src={schoolIdentity.logoUrl}
                alt={schoolIdentity.name || 'Logo Sekolah'}
                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                {schoolIdentity.logoInitial || 'AW'}
              </span>
            )}
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {schoolIdentity.name || 'Avicenna Way'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Ganti Tema"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-amber-300 flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenAdminModal}
            aria-label={isAdmin ? 'Akun Admin' : 'Login Admin'}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
              isAdmin
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Left Drawer */}
      <div
        className={`md:hidden fixed inset-0 z-50 transition-opacity duration-300 no-print ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
        />
        <aside
          className={`absolute left-0 top-0 bottom-0 w-[272px] max-w-[85vw] shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderSidebarBody(true, true)}
        </aside>
      </div>
    </>
  );
};
