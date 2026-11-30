import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  LogOut,
  Mail,
  Shield,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import {
  googleSignIn,
  logoutGoogle,
  SUPER_ADMIN_EMAIL,
} from '../services/firebaseAuth';
import { verifyAdminEmailInFirestore } from '../services/firestoreDb';
import { AdminSession, RegisteredAdmin } from '../types';

interface AdminLoginModalProps {
  adminSession: AdminSession;
  registeredAdmins: RegisteredAdmin[];
  onLoginSuccess: (session: AdminSession) => Promise<void> | void;
  onLogout: () => void;
  onClose: () => void;
  onOpenManageAdmins?: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  adminSession,
  registeredAdmins,
  onLoginSuccess,
  onLogout,
  onClose,
  onOpenManageAdmins,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);

  const dummyAdmins = registeredAdmins.filter((a) => a.isDummy && a.isActive);

  /**
   * Verifies email against BOTH local/Spreadsheet synced registry AND Cloud Firestore registry.
   */
  const verifyEmailIsRegistered = async (
    rawEmail: string
  ): Promise<{
    allowed: boolean;
    matchedAdmin?: RegisteredAdmin;
    reason?: string;
  }> => {
    const normalized = rawEmail.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      return { allowed: false, reason: 'Masukkan alamat email yang valid.' };
    }

    // 1. Check in synced registeredAdmins list (populated from Firebase + Master Spreadsheet)
    const localMatch = registeredAdmins.find(
      (a) => a.email.trim().toLowerCase() === normalized
    );

    // 2. Also query Cloud Firestore directly via non-PII hash lookup
    const cloudCheck = await verifyAdminEmailInFirestore(normalized);

    if (normalized === SUPER_ADMIN_EMAIL) {
      return {
        allowed: true,
        matchedAdmin: localMatch || {
          id: 'zieridho13_gmail_com',
          email: SUPER_ADMIN_EMAIL,
          name: 'Admin Utama (@zieridho13)',
          role: 'Super Admin & Pengembang',
          isDummy: false,
          isActive: true,
          addedAt: new Date().toISOString().split('T')[0],
        },
      };
    }

    // If Cloud Firestore responded and found the hash:
    if (cloudCheck.checked && cloudCheck.found) {
      if (!cloudCheck.isActive) {
        return {
          allowed: false,
          reason: `Akun email ${normalized} berstatus NONAKTIF di database Firebase & Spreadsheet.`,
        };
      }
      return {
        allowed: true,
        matchedAdmin: localMatch || {
          id: normalized.replace(/[^a-z0-9_-]/g, '_'),
          email: normalized,
          name: cloudCheck.name || 'Admin Utama Terdaftar',
          role: cloudCheck.role || 'Admin Utama',
          isDummy: Boolean(cloudCheck.isDummy),
          isActive: true,
          addedAt: new Date().toISOString().split('T')[0],
        },
      };
    }

    // If Cloud Firestore is bootstrapped & reachable and confirms the email is NOT registered (e.g. deleted):
    if (cloudCheck.checked && cloudCheck.cloudBootstrapped && !cloudCheck.found) {
      return {
        allowed: false,
        reason: `Akses Ditolak: Email "${normalized}" tidak terdaftar atau sudah dihapus dari database Firebase & Master Google Spreadsheet.`,
      };
    }

    // Fallback to synced Spreadsheet/Local registry only if Firestore wasn't seeded yet or is offline
    if (localMatch) {
      if (!localMatch.isActive) {
        return {
          allowed: false,
          reason: `Akun email ${normalized} berstatus NONAKTIF di daftar Admin Spreadsheet.`,
        };
      }
      return { allowed: true, matchedAdmin: localMatch };
    }

    return {
      allowed: false,
      reason: `Akses Ditolak: Email "${normalized}" tidak terdaftar & tidak tercatat di database Firebase maupun Master Google Spreadsheet.`,
    };
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setErrorMsg(null);
    try {
      const result = await googleSignIn();
      if (result) {
        const googleEmail = (result.user.email || '').trim().toLowerCase();
        const check = await verifyEmailIsRegistered(googleEmail);

        if (!check.allowed || !check.matchedAdmin) {
          await logoutGoogle().catch(() => {});
          setErrorMsg(
            check.reason ||
              `Email ${googleEmail} belum didaftarkan sebagai Admin Utama.`
          );
          return;
        }

        const session: AdminSession = {
          isLoggedIn: true,
          adminName: result.user.displayName || check.matchedAdmin.name,
          adminEmail: googleEmail,
          authMethod: 'google',
          isDummySession: check.matchedAdmin.isDummy,
          loginTimestamp: new Date().toLocaleTimeString('id-ID'),
        };
        await onLoginSuccess(session);
        onClose();
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal login via Akun Google');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const loginWithRegisteredEmail = async (targetEmail: string) => {
    setIsEmailLoading(true);
    setErrorMsg(null);
    try {
      const check = await verifyEmailIsRegistered(targetEmail);
      if (!check.allowed || !check.matchedAdmin) {
        setErrorMsg(
          check.reason || 'Email tidak terdaftar di database Firebase & Spreadsheet.'
        );
        return;
      }

      const session: AdminSession = {
        isLoggedIn: true,
        adminName: check.matchedAdmin.name,
        adminEmail: check.matchedAdmin.email.trim().toLowerCase(),
        authMethod: 'registered_email',
        isDummySession: check.matchedAdmin.isDummy,
        loginTimestamp: new Date().toLocaleTimeString('id-ID'),
      };
      await onLoginSuccess(session);
      onClose();
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleRegisteredEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await loginWithRegisteredEmail(emailInput);
  };

  const handleSignOut = async () => {
    try {
      await logoutGoogle();
    } catch (e) {
      // ignore
    }
    onLogout();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Login Admin Utama
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Khusus email terdaftar di Firebase &amp; Google Spreadsheet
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

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {adminSession.isLoggedIn ? (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Masuk sebagai Admin Utama</span>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  Nama: <strong>{adminSession.adminName}</strong>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  Email Terdaftar:{' '}
                  <span className="font-mono text-slate-800 dark:text-slate-100 font-semibold">
                    {adminSession.adminEmail}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Metode:{' '}
                  {adminSession.authMethod === 'google'
                    ? 'Google Cloud SSO (Terverifikasi)'
                    : adminSession.isDummySession
                    ? 'Akun Dummy Terdaftar (Database Firebase & Spreadsheet)'
                    : 'Email Terdaftar'}{' '}
                  · {adminSession.loginTimestamp}
                </div>
              </div>

              {adminSession.authMethod !== 'google' && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-2.5">
                  <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                    Anda masuk menggunakan sesi email terdaftar/dummy. Untuk sinkronisasi tulis langsung ke Google Drive &amp; Cloud Firestore multi-browser, hubungkan via <strong>Sign in with Google</strong> menggunakan email terdaftar Anda.
                  </p>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isGoogleLoading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 transition-all"
                  >
                    <span>
                      {isGoogleLoading
                        ? 'Memverifikasi Akun Google...'
                        : 'Verifikasi via Google SSO'}
                    </span>
                  </button>
                </div>
              )}

              {onOpenManageAdmins && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenManageAdmins();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Kelola Email Admin &amp; Akun Dummy</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-bold transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar dari Sesi Admin</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Option 1: Official Google Sign-In validated against Firebase & Spreadsheet */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  Masuk dengan Akun Google Terdaftar:
                </label>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isGoogleLoading}
                  className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl shadow-xs text-xs font-semibold text-slate-700 dark:text-slate-100 transition-all hover:border-slate-400 dark:hover:border-slate-500 active:scale-[0.99]"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>
                    {isGoogleLoading
                      ? 'Memverifikasi ke Firebase & Spreadsheet...'
                      : 'Sign in with Google'}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-3 my-1">
                <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  atau verifikasi email terdaftar
                </span>
                <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
              </div>

              {/* Option 2: Registered Email Check (No PIN!) */}
              <form onSubmit={handleRegisteredEmailSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Admin Terdaftar (Database Firebase &amp; Spreadsheet):
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Masukkan Email Yang Sudah Terdaftar"
                      className="w-full text-xs pl-9 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono placeholder:font-sans"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isEmailLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {isEmailLoading
                      ? 'Memeriksa Database...'
                      : 'Masuk dengan Email Terdaftar'}
                  </span>
                </button>
              </form>

              {/* Quick Select Dummy Admin Accounts (Only shown when explicitly created by Admin Utama) */}
              {dummyAdmins.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-between">
                    <span>Akun Dummy (Dibuat oleh Admin Utama):</span>
                    <span className="text-slate-400 dark:text-slate-500 font-normal">
                      {dummyAdmins.length} akun
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                    {dummyAdmins.map((dummy) => (
                      <button
                        key={dummy.id}
                        type="button"
                        disabled={isEmailLoading}
                        onClick={() => loginWithRegisteredEmail(dummy.email)}
                        className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-emerald-300 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {dummy.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            {dummy.email}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                          Masuk
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
