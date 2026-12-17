import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

export interface SignInResult {
  ok: boolean;
  needsExternalBrowser?: boolean;
  standaloneUrl?: string;
  error?: string;
}

export function getStandaloneUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export async function signInWithGooglePopup(): Promise<SignInResult> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { ok: false };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    return { ok: true };
  } catch (err: any) {
    const code = err?.code || '';
    const isPopupBlocked =
      window.self !== window.top ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';

    return {
      ok: false,
      needsExternalBrowser: isPopupBlocked,
      standaloneUrl: standaloneUrl.toString(),
      error:
        code === 'auth/popup-closed-by-user'
          ? 'Cerraste la ventana de inicio de sesión.'
          : err?.message || 'No se pudo iniciar sesión con Google.',
    };
  }
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function getIdTokenOrNull(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}
