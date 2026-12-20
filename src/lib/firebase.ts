import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Some privacy modes restrict local persistence; Firebase will fall back automatically.
});
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getFriendlyAuthError(error: unknown): { code: string; message: string } {
  const err = error as { code?: string; message?: string };
  const code = typeof err?.code === 'string' ? err.code : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/invalid-email':
      return { code, message: 'Please enter a valid email address.' };
    case 'auth/missing-password':
      return { code, message: 'Please enter your password.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'That email and password did not match an account. Double-check them or create a new account.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        message: 'An account already exists with this email. Switch to Sign In or reset your password.',
      };
    case 'auth/weak-password':
      return { code, message: 'Please choose a password with at least 6 characters.' };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many attempts right now. Please wait a minute and try again.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error. Please check your internet connection and try again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Email/Password sign-in is not turned on in your Firebase project yet. Enable it under Firebase Console → Authentication → Sign-in method.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: host
          ? `This domain (${host}) is not authorized in Firebase Auth yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
          : 'This domain is not authorized for sign-in in your Firebase project settings.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'Your browser blocked the Google sign-in popup. Allow popups for this site or sign in with email and password below.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { code, message: '' };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'An account with this email already exists using a different sign-in method.',
      };
    case 'auth/user-disabled':
      return { code, message: 'This account has been disabled.' };
    default:
      return {
        code,
        message:
          code
            ? `Could not sign in right now (${code}). Please try again.`
            : 'Could not sign in right now. Please try again.',
      };
  }
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}
