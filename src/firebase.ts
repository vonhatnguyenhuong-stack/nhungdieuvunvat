import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_ADMIN_EMAIL = 'vonhatnguyenhuong@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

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

export function isFirebaseQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}

export function parseFirestoreErrorMessage(error: unknown): {
  isPermissionDenied: boolean;
  isQuotaExceeded: boolean;
  isOfflineOrNetwork: boolean;
  rawError: string;
  path: string | null;
} {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  let innerError = rawMessage;
  let path: string | null = null;
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as Partial<FirestoreErrorInfo>;
      if (typeof parsed.error === 'string') innerError = parsed.error;
      if (typeof parsed.path === 'string') path = parsed.path;
    } catch {
      // Fallback to raw message
    }
  }
  const lower = `${rawMessage} ${innerError}`.toLowerCase();
  return {
    isPermissionDenied:
      lower.includes('missing or insufficient permissions') ||
      lower.includes('permission_denied') ||
      lower.includes('permission-denied'),
    isQuotaExceeded: lower.includes('quota exceeded') || lower.includes('resource-exhausted'),
    isOfflineOrNetwork:
      lower.includes('client is offline') ||
      lower.includes('failed to get document because the client is offline') ||
      lower.includes('network'),
    rawError: innerError,
    path,
  };
}

export function formatFirebaseAuthErrorVi(error: unknown, currentHostname?: string): string {
  const errObj = error as { code?: string; message?: string } | null;
  const code = typeof errObj?.code === 'string' ? errObj.code : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const lower = `${code} ${msg}`.toLowerCase();
  const host =
    currentHostname ||
    (typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : '');

  if (lower.includes('auth/unauthorized-domain')) {
    return host
      ? `Tên miền "${host}" chưa được thêm vào Authorized domains trong Firebase Authentication. Hãy vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm "${host}".`
      : 'Tên miền hiện tại chưa được cấp phép trong Firebase Authentication (Authorized domains).';
  }
  if (lower.includes('auth/popup-blocked')) {
    return 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng bật cho phép Pop-up cho trang web này rồi thử lại.';
  }
  if (lower.includes('auth/popup-closed-by-user') || lower.includes('auth/cancelled-popup-request')) {
    return 'Cửa sổ đăng nhập Google đã bị đóng trước khi hoàn tất.';
  }
  if (lower.includes('auth/network-request-failed')) {
    return 'Lỗi kết nối mạng khi đăng nhập Google. Vui lòng kiểm tra Wi-Fi/4G và thử lại.';
  }
  return msg || 'Không thể đăng nhập Google.';
}

export function isFirebaseAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === FIREBASE_ADMIN_EMAIL;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthChanges(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
