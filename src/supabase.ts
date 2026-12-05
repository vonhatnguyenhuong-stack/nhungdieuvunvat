import { createClient, type AuthChangeEvent, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';

function readClientEnv(key: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  if (metaEnv && typeof metaEnv[key] === 'string') {
    return metaEnv[key].trim();
  }
  return '';
}

const rawUrl = readClientEnv('VITE_SUPABASE_URL');
const rawPublishableKey =
  readClientEnv('VITE_SUPABASE_PUBLISHABLE_KEY') || readClientEnv('VITE_SUPABASE_ANON_KEY');

export const SUPABASE_URL = rawUrl;
export const SUPABASE_PUBLISHABLE_KEY = rawPublishableKey;
export const SUPABASE_ADMIN_EMAIL = (
  readClientEnv('VITE_ADMIN_EMAIL') || 'vonhatnguyenhuong@gmail.com'
).toLowerCase();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'seally_supabase_auth',
      },
    })
  : null;

export function isSupabaseAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  const emailConfirmed = Boolean(user.email_confirmed_at || user.confirmed_at);
  return emailConfirmed && user.email.trim().toLowerCase() === SUPABASE_ADMIN_EMAIL;
}

export async function signInAdminWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      'Chưa cấu hình VITE_SUPABASE_URL hoặc VITE_SUPABASE_PUBLISHABLE_KEY trong biến môi trường.'
    );
  }
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Vui lòng nhập đầy đủ Email và Mật khẩu Admin.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Không nhận được thông tin phiên đăng nhập Supabase.');
  }
  return data.user;
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out errors if session already cleared
  }
}

export function subscribeSupabaseAuthChanges(
  callback: (user: User | null) => void
): () => void {
  if (!supabase) {
    callback(null);
    return () => {};
  }

  let active = true;
  let initialResolved = false;

  void supabase.auth
    .getSession()
    .then(({ data, error }) => {
      if (!active || initialResolved) return;
      initialResolved = true;
      if (error) {
        callback(null);
        return;
      }
      callback(data.session?.user ?? null);
    })
    .catch(() => {
      if (!active || initialResolved) return;
      initialResolved = true;
      callback(null);
    });

  const { data: authListener } = supabase.auth.onAuthStateChange(
    (event: AuthChangeEvent, session: Session | null) => {
      if (!active) return;
      if (event === 'INITIAL_SESSION' && initialResolved) return;
      initialResolved = true;
      callback(session?.user ?? null);
    }
  );

  return () => {
    active = false;
    authListener?.subscription?.unsubscribe();
  };
}

export function parseSupabaseErrorMessage(error: unknown): {
  rawMessage: string;
  isPermissionDenied: boolean;
  isRateLimited: boolean;
  isOfflineOrNetwork: boolean;
  isNotConfigured: boolean;
  isSchemaMissing: boolean;
} {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error || '');

  const lower = rawMessage.toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code).toLowerCase()
      : '';

  const isPermissionDenied =
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    lower.includes('insufficient_privilege') ||
    code === '42501' ||
    code === 'pgrst301';

  const isRateLimited =
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    code === '429';

  const isOfflineOrNetwork =
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('networkerror') ||
    lower.includes('err_internet_disconnected');

  const isNotConfigured =
    !isSupabaseConfigured || lower.includes('vite_supabase_url');

  const isSchemaMissing =
    lower.includes('does not exist') ||
    lower.includes('could not find the table') ||
    code === '42p01' ||
    code === 'pgrst205';

  return {
    rawMessage,
    isPermissionDenied,
    isRateLimited,
    isOfflineOrNetwork,
    isNotConfigured,
    isSchemaMissing,
  };
}

export function formatSupabaseAuthErrorVi(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error || '');
  const lower = raw.toLowerCase();

  if (lower.includes('vite_supabase_url')) {
    return 'Chưa cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY trong .env / Vercel.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu Supabase chưa chính xác.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tài khoản email chưa được xác nhận (Email not confirmed) trong Supabase Authentication -> Users.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Bạn thử đăng nhập quá nhiều lần liên tiếp. Vui lòng đợi một lát rồi thử lại.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Không thể kết nối tới Supabase lúc này. Vui lòng kiểm tra kết nối mạng hoặc URL dự án.';
  }
  return raw || 'Đăng nhập Supabase chưa thành công. Vui lòng kiểm tra lại tài khoản Admin.';
}
