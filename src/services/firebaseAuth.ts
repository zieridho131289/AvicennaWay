import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.setCustomParameters({
  prompt: 'select_account',
});

const OAUTH_TOKEN_KEY = 'avicenna_google_oauth_token_v1';
const OAUTH_EXPIRY_KEY = 'avicenna_google_oauth_exp_v1';

let isSigningIn = false;
let cachedAccessToken: string | null = (() => {
  try {
    const tok = sessionStorage.getItem(OAUTH_TOKEN_KEY);
    const exp = Number(sessionStorage.getItem(OAUTH_EXPIRY_KEY) || '0');
    if (tok && exp > Date.now()) {
      return tok;
    }
    sessionStorage.removeItem(OAUTH_TOKEN_KEY);
    sessionStorage.removeItem(OAUTH_EXPIRY_KEY);
  } catch {
    // ignore storage restrictions
  }
  return null;
})();

function storeAccessToken(token: string | null): void {
  cachedAccessToken = token;
  try {
    if (token) {
      sessionStorage.setItem(OAUTH_TOKEN_KEY, token);
      // Google OAuth access tokens last ~3600s; cache safely for 50 minutes
      sessionStorage.setItem(OAUTH_EXPIRY_KEY, String(Date.now() + 50 * 60 * 1000));
    } else {
      sessionStorage.removeItem(OAUTH_TOKEN_KEY);
      sessionStorage.removeItem(OAUTH_EXPIRY_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearAccessToken(): void {
  storeAccessToken(null);
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore connection failed: client is offline. Check Firebase config.');
    }
    return false;
  }
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn) {
      storeAccessToken(null);
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses Google Sheets dari Firebase Auth');
    }
    storeAccessToken(credential.accessToken);
    return { user: result.user, accessToken: credential.accessToken };
  } catch (error: any) {
    console.error('Google Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  try {
    const exp = Number(sessionStorage.getItem(OAUTH_EXPIRY_KEY) || '0');
    if (cachedAccessToken && exp > 0 && Date.now() >= exp) {
      storeAccessToken(null);
      return null;
    }
  } catch {
    // ignore
  }
  return cachedAccessToken;
};

export const getCurrentFirebaseUser = (): User | null => {
  return auth.currentUser;
};

import { RegisteredAdmin } from '../types';

export const SUPER_ADMIN_EMAIL = 'zieridho13@gmail.com';

export const isVerifiedGoogleAdmin = (
  user?: User | null,
  registeredAdmins?: RegisteredAdmin[]
): boolean => {
  const target = user ?? auth.currentUser;
  if (!target || !target.emailVerified || !target.email) return false;
  const normalized = target.email.trim().toLowerCase();
  if (normalized === SUPER_ADMIN_EMAIL) return true;
  if (registeredAdmins && registeredAdmins.length > 0) {
    return registeredAdmins.some(
      (a) => a.isActive && a.email.trim().toLowerCase() === normalized
    );
  }
  return false;
};

export const logoutGoogle = async () => {
  await signOut(auth);
  storeAccessToken(null);
};
