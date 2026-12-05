import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  onIdTokenChanged,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isClientFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function getClientAuth(): Auth | null {
  if (!isClientFirebaseConfigured) return null;
  if (!app) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
  return auth;
}

export async function getFreshFirebaseToken(): Promise<string | null> {
  const clientAuth = getClientAuth();
  if (!clientAuth?.currentUser) return null;
  return clientAuth.currentUser.getIdToken();
}

export function subscribeFirebaseToken(
  callback: (user: User | null, token: string | null) => void
): () => void {
  const clientAuth = getClientAuth();
  if (!clientAuth) {
    callback(null, null);
    return () => {};
  }

  // Process any pending mobile Google redirect result
  getRedirectResult(clientAuth).catch(() => {});

  return onIdTokenChanged(clientAuth, async (fbUser) => {
    if (!fbUser) {
      callback(null, null);
      return;
    }
    try {
      const token = await fbUser.getIdToken();
      callback(fbUser, token);
    } catch {
      callback(fbUser, null);
    }
  });
}

export async function firebaseGoogleSignIn(useRedirect = false): Promise<string | null> {
  const clientAuth = getClientAuth();
  if (!clientAuth) throw new Error('Firebase Auth is not configured.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (useRedirect) {
    await signInWithRedirect(clientAuth, provider);
    return null;
  }

  try {
    const cred = await signInWithPopup(clientAuth, provider);
    return cred.user.getIdToken();
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    // Fall back to full-page redirect when mobile browsers block popups
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(clientAuth, provider);
      return null;
    }
    throw err;
  }
}

export async function firebaseEmailSignIn(
  email: string,
  password: string
): Promise<string> {
  const clientAuth = getClientAuth();
  if (!clientAuth) throw new Error('Firebase Auth is not configured.');
  const cred = await signInWithEmailAndPassword(clientAuth, email, password);
  return cred.user.getIdToken();
}

export async function firebaseEmailSignUp(
  name: string,
  email: string,
  password: string
): Promise<string> {
  const clientAuth = getClientAuth();
  if (!clientAuth) throw new Error('Firebase Auth is not configured.');
  const cred = await createUserWithEmailAndPassword(clientAuth, email, password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim() });
  }
  return cred.user.getIdToken(true);
}

export async function firebasePasswordReset(email: string): Promise<void> {
  const clientAuth = getClientAuth();
  if (!clientAuth) throw new Error('Firebase Auth is not configured.');
  await sendPasswordResetEmail(clientAuth, email);
}

export async function firebaseSignOut(): Promise<void> {
  const clientAuth = getClientAuth();
  if (clientAuth) {
    await signOut(clientAuth);
  }
}
