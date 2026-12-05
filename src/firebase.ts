import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import rawFirebaseConfig from '../firebase-applet-config.json';

interface FirebaseAppletConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

const firebaseConfig = rawFirebaseConfig as FirebaseAppletConfig;
const customDatabaseId =
  typeof firebaseConfig.firestoreDatabaseId === 'string' &&
  firebaseConfig.firestoreDatabaseId.trim() &&
  firebaseConfig.firestoreDatabaseId.trim() !== '(default)'
    ? firebaseConfig.firestoreDatabaseId.trim()
    : undefined;

const app = initializeApp({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
  ...(firebaseConfig.measurementId ? { measurementId: firebaseConfig.measurementId } : {}),
});

export const db = customDatabaseId ? getFirestore(app, customDatabaseId) : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function readEnvAdminEmail(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  const raw = metaEnv && typeof metaEnv.VITE_ADMIN_EMAIL === 'string' ? metaEnv.VITE_ADMIN_EMAIL.trim() : '';
  return (raw || 'vonhatnguyenhuong@gmail.com').toLowerCase();
}

export const FIREBASE_ADMIN_EMAIL = readEnvAdminEmail();
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = customDatabaseId || '(default)';
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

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
  isServiceDisabled: boolean;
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
  const isServiceDisabled =
    lower.includes('permission denied on the service') ||
    lower.includes('cloud firestore api has not been used') ||
    lower.includes('database (default) does not exist');
  return {
    isPermissionDenied:
      isServiceDisabled ||
      lower.includes('missing or insufficient permissions') ||
      lower.includes('permission_denied') ||
      lower.includes('permission-denied'),
    isServiceDisabled,
    isQuotaExceeded: lower.includes('quota exceeded') || lower.includes('resource-exhausted'),
    isOfflineOrNetwork:
      !isServiceDisabled &&
      (lower.includes('client is offline') ||
        lower.includes('failed to get document because the client is offline') ||
        lower.includes('failed to get documents from server') ||
        lower.includes('network')),
    rawError: innerError,
    path,
  };
}

export function formatFirestoreWriteErrorVi(error: unknown): string {
  const parsed = parseFirestoreErrorMessage(error);
  if (parsed.isServiceDisabled) {
    return 'Cloud Firestore chưa được bật hoặc API key chưa được cấp quyền Cloud Firestore API trên Firebase Console.';
  }
  if (parsed.isPermissionDenied) {
    return 'Thiếu quyền ghi Cloud Firestore (Firestore Rules chưa được publish hoặc tài khoản chưa xác minh email).';
  }
  if (parsed.isQuotaExceeded) {
    return 'Firebase Firestore đang tạm vượt giới hạn hạn mức (Quota exceeded).';
  }
  if (parsed.isOfflineOrNetwork) {
    return 'Không thể kết nối tới Cloud Firestore lúc này — thay đổi đã được giữ trên máy.';
  }
  return parsed.rawError || 'Không thể lưu lên Cloud Firestore lúc này.';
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
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found') ||
    lower.includes('auth/invalid-login-credentials')
  ) {
    return 'Email hoặc mật khẩu Firebase chưa chính xác.';
  }
  if (lower.includes('auth/invalid-email')) {
    return 'Định dạng Email không hợp lệ.';
  }
  if (lower.includes('auth/user-disabled')) {
    return 'Tài khoản Firebase này đã bị vô hiệu hóa.';
  }
  if (lower.includes('auth/operation-not-allowed') || lower.includes('auth/configuration-not-found')) {
    return 'Phương thức đăng nhập Email/Password chưa được bật trong Firebase Console -> Authentication -> Sign-in method.';
  }
  if (lower.includes('auth/too-many-requests')) {
    return 'Bạn đã thử đăng nhập quá nhiều lần liên tiếp. Vui lòng đợi một lát rồi thử lại.';
  }
  if (lower.includes('auth/popup-blocked')) {
    return 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng bật cho phép Pop-up cho trang web này rồi thử lại.';
  }
  if (lower.includes('auth/popup-closed-by-user') || lower.includes('auth/cancelled-popup-request')) {
    return 'Cửa sổ đăng nhập Google đã bị đóng trước khi hoàn tất.';
  }
  if (lower.includes('auth/network-request-failed')) {
    return 'Lỗi kết nối mạng khi đăng nhập Firebase. Vui lòng kiểm tra Wi-Fi/4G và thử lại.';
  }
  return msg || 'Không thể đăng nhập Firebase.';
}

export function isFirebaseAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === FIREBASE_ADMIN_EMAIL;
}

export async function signInFirebaseWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Vui lòng nhập đầy đủ Email và Mật khẩu Firebase.');
  }
  const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return result.user;
}

export async function sendAdminEmailVerification(user: User): Promise<boolean> {
  try {
    await sendEmailVerification(user);
    return true;
  } catch {
    return false;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore if already signed out
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOutFirebase();
}

export function subscribeAuthChanges(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function testConnection(): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline') || msg.toLowerCase().includes('permission')) {
      console.warn('Firebase Firestore connection check:', msg);
    }
    return { ok: false, error: msg };
  }
}

void testConnection();
