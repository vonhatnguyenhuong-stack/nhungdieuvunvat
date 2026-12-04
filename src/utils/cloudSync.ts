import { AquariumSyncPayload, AquariumSyncSnapshot, IdeaSubmission, PlaylistItem } from '../types';
import { mergeSiteTitles } from './titles';
import { ADMIN_DEFAULT_PASSWORD, normalizeAnnouncementHistory, normalizePartnersList } from './logic';
import { createDefaultWebMusic, hydrateDefaultPreviews } from './defaultPlaylist';

export const SYNC_ENDPOINT_STORAGE_KEY = 'fb_cloud_sync_endpoint';
export const SYNC_LAST_UPDATED_KEY = 'fb_cloud_sync_updated_at';
export const SYNC_DEVICE_ID_KEY = 'fb_sync_device_id';
export const VISITOR_ID_STORAGE_KEY = 'fb_visitor_id';
export const DEFAULT_SYNC_ENDPOINT = '/api/sync';

export interface CloudSyncStatus {
  state: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  lastSyncedAt: number;
  endpoint: string;
  message?: string;
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function getSyncStatusLabel(status: CloudSyncStatus): string {
  if (status.state === 'syncing') return 'Đang đồng bộ...';
  if (status.state === 'synced') return 'Đã đồng bộ Cloud';
  if (status.state === 'offline') return 'Ngoại tuyến · Lưu localStorage';
  if (status.state === 'error') return 'Đã lưu cục bộ (localStorage)';
  return 'Đã lưu cục bộ (localStorage)';
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(SYNC_DEVICE_ID_KEY);
    if (existing) return existing;
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    localStorage.setItem(SYNC_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return 'web_device';
  }
}

export function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_STORAGE_KEY)?.trim();
    if (existing && existing.length >= 4) return existing;
    const generated = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'vis_browser_default';
  }
}

export function getConfiguredSyncEndpoint(): string {
  try {
    const saved = localStorage.getItem(SYNC_ENDPOINT_STORAGE_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_SYNC_ENDPOINT;
}

export function saveConfiguredSyncEndpoint(endpoint: string): string {
  const cleaned = endpoint.trim();
  try {
    if (cleaned) {
      localStorage.setItem(SYNC_ENDPOINT_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(SYNC_ENDPOINT_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  return cleaned || DEFAULT_SYNC_ENDPOINT;
}

export function getLastLocalSyncTimestamp(): number {
  try {
    const raw = localStorage.getItem(SYNC_LAST_UPDATED_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setLastLocalSyncTimestamp(ts: number): void {
  try {
    localStorage.setItem(SYNC_LAST_UPDATED_KEY, String(ts));
  } catch {
    // ignore
  }
}

export function sanitizeSyncPayload(raw: unknown): AquariumSyncPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.characters) || !Array.isArray(obj.webMusic)) {
    return null;
  }

  const rawWebMusic = obj.webMusic as PlaylistItem[];
  const hydratedWebMusic =
    rawWebMusic.length === 0 ? createDefaultWebMusic() : hydrateDefaultPreviews(rawWebMusic);

  return {
    characters: obj.characters,
    defaultTags: Array.isArray(obj.defaultTags) ? obj.defaultTags.filter((t) => typeof t === 'string') : [],
    roleplayScenarios: Array.isArray(obj.roleplayScenarios) ? obj.roleplayScenarios : [],
    characterNotes: Array.isArray(obj.characterNotes) ? obj.characterNotes : [],
    partners: normalizePartnersList(obj.partners),
    connectLinks:
      obj.connectLinks && typeof obj.connectLinks === 'object'
        ? {
            facebook: String((obj.connectLinks as Record<string, unknown>).facebook || ''),
            discord: String((obj.connectLinks as Record<string, unknown>).discord || ''),
            forms: String((obj.connectLinks as Record<string, unknown>).forms || ''),
            ngl: String((obj.connectLinks as Record<string, unknown>).ngl || ''),
          }
        : { facebook: '', discord: '', forms: '', ngl: '' },
    webMusic: hydratedWebMusic,
    artworks: Array.isArray(obj.artworks) ? obj.artworks : [],
    submittedIdeas: Array.isArray(obj.submittedIdeas) ? obj.submittedIdeas : [],
    siteTitles: mergeSiteTitles(
      obj.siteTitles && typeof obj.siteTitles === 'object'
        ? (obj.siteTitles as Record<string, string>)
        : null
    ),
    announcement:
      typeof obj.announcement === 'string' && obj.announcement.trim().length > 0
        ? obj.announcement
        : 'Chào mừng bạn đến với cửa tiệm cá cảnh của em Seally 🐚 Khám phá các tệp pastel bên dưới nhé!',
    announcementHistory: normalizeAnnouncementHistory(obj.announcementHistory),
  };
}

export function shouldAcceptRemoteSnapshot(
  localUpdatedAt: number,
  remote: AquariumSyncSnapshot | null
): boolean {
  if (!remote || typeof remote.updatedAt !== 'number' || remote.updatedAt <= 0) {
    return false;
  }
  const sanitized = sanitizeSyncPayload(remote.data);
  if (!sanitized) return false;
  return remote.updatedAt > localUpdatedAt;
}

export async function pullCloudSnapshot(
  customEndpoint?: string
): Promise<{
  ok: boolean;
  status?: number;
  offline?: boolean;
  snapshot: AquariumSyncSnapshot | null;
  error?: string;
}> {
  const endpoint = (customEndpoint || getConfiguredSyncEndpoint()).trim() || DEFAULT_SYNC_ENDPOINT;
  if (!isBrowserOnline()) {
    return { ok: false, offline: true, snapshot: null, error: 'Offline' };
  }
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) {
      return { ok: false, status: res.status, snapshot: null, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { snapshot?: unknown; updatedAt?: number; data?: unknown };
    const candidate =
      json && typeof json === 'object' && 'snapshot' in json
        ? (json.snapshot as AquariumSyncSnapshot | null)
        : (json as AquariumSyncSnapshot | null);

    if (!candidate) {
      return { ok: true, status: res.status, snapshot: null };
    }

    const sanitized = sanitizeSyncPayload(candidate.data);
    if (!sanitized) {
      return { ok: true, status: res.status, snapshot: null };
    }

    const validSnapshot: AquariumSyncSnapshot = {
      version: typeof candidate.version === 'number' ? candidate.version : 1,
      updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now(),
      updatedBy: typeof candidate.updatedBy === 'string' ? candidate.updatedBy : 'cloud',
      data: sanitized,
    };

    return { ok: true, status: res.status, snapshot: validSnapshot };
  } catch (err) {
    return {
      ok: false,
      offline: !isBrowserOnline(),
      snapshot: null,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function pushCloudSnapshot(
  payload: AquariumSyncPayload,
  adminPasscode: string = ADMIN_DEFAULT_PASSWORD,
  customEndpoint?: string,
  options?: { keepalive?: boolean }
): Promise<{
  ok: boolean;
  status?: number;
  offline?: boolean;
  snapshot?: AquariumSyncSnapshot;
  error?: string;
}> {
  const endpoint = (customEndpoint || getConfiguredSyncEndpoint()).trim() || DEFAULT_SYNC_ENDPOINT;
  if (!isBrowserOnline()) {
    return { ok: false, offline: true, error: 'Offline' };
  }
  const snapshot: AquariumSyncSnapshot = {
    version: 1,
    updatedAt: Date.now(),
    updatedBy: getOrCreateDeviceId(),
    data: payload,
  };

  try {
    const bodyText = JSON.stringify(snapshot);
    const useKeepalive = Boolean(options?.keepalive && bodyText.length < 60000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-code': adminPasscode,
      },
      body: bodyText,
      ...(useKeepalive ? { keepalive: true } : {}),
    });

    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }

    const json = (await res.json()) as { snapshot?: AquariumSyncSnapshot };
    const savedSnapshot = json.snapshot || snapshot;
    setLastLocalSyncTimestamp(savedSnapshot.updatedAt);
    return { ok: true, status: res.status, snapshot: savedSnapshot };
  } catch (err) {
    return {
      ok: false,
      offline: !isBrowserOnline(),
      error: err instanceof Error ? err.message : 'Offline',
    };
  }
}

export async function checkCloudApiHealth(): Promise<boolean> {
  if (!isBrowserOnline()) return false;
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return Boolean(json?.ok);
  } catch {
    return false;
  }
}

export function subscribeCloudSyncStream(
  onSnapshot: (snapshot: AquariumSyncSnapshot) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  let cancelled = false;
  let es: EventSource | null = null;
  const handleEvent = (rawEvent: Event) => {
    const msg = rawEvent as MessageEvent<string>;
    if (!msg.data) return;
    try {
      const parsed = JSON.parse(msg.data) as {
        updatedAt?: number;
        updatedBy?: string;
        snapshot?: AquariumSyncSnapshot | null;
      };
      const candidate = parsed?.snapshot;
      if (!candidate || typeof candidate !== 'object') return;
      const sanitized = sanitizeSyncPayload(candidate.data);
      if (!sanitized) return;
      onSnapshot({
        version: typeof candidate.version === 'number' ? candidate.version : 1,
        updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now(),
        updatedBy: typeof candidate.updatedBy === 'string' ? candidate.updatedBy : 'cloud',
        data: sanitized,
      });
    } catch {
      // ignore malformed SSE payloads
    }
  };

  void checkCloudApiHealth().then((available) => {
    if (cancelled || !available) return;
    es = new EventSource('/api/sync/stream');
    es.addEventListener('sync', handleEvent);
    es.addEventListener('connected', handleEvent);
  });

  return () => {
    cancelled = true;
    if (es) {
      es.removeEventListener('sync', handleEvent);
      es.removeEventListener('connected', handleEvent);
      es.close();
    }
  };
}

export async function pushGuestEventToCloud(
  event:
    | { type: 'artwork'; item: Record<string, unknown> }
    | { type: 'idea'; item: Record<string, unknown> }
    | { type: 'like'; characterId: string; desiredLiked?: boolean; visitorId?: string }
    | { type: 'comment'; characterId: string; comment: Record<string, unknown> }
): Promise<boolean> {
  if (!isBrowserOnline()) return false;
  const endpoint = getConfiguredSyncEndpoint();
  // Guest event endpoint is supported natively when using same-origin /api/sync
  if (endpoint !== DEFAULT_SYNC_ENDPOINT) return false;
  try {
    const res = await fetch('/api/sync/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { ok?: boolean; updatedAt?: number };
    if (json.updatedAt) setLastLocalSyncTimestamp(json.updatedAt);
    return Boolean(json.ok);
  } catch {
    return false;
  }
}

export async function toggleCharacterLikeInCloud(
  characterId: string,
  desiredLiked: boolean
): Promise<{ ok: boolean; liked?: boolean; likes?: number }> {
  if (!isBrowserOnline()) return { ok: false };
  const endpoint = getConfiguredSyncEndpoint();
  if (endpoint !== DEFAULT_SYNC_ENDPOINT) return { ok: false };
  try {
    const res = await fetch('/api/sync/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'toggle-character-like',
        characterId,
        desiredLiked,
        visitorId: getOrCreateVisitorId(),
      }),
    });
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as {
      ok?: boolean;
      liked?: boolean;
      likes?: number;
      updatedAt?: number;
    };
    if (json.updatedAt) setLastLocalSyncTimestamp(json.updatedAt);
    return { ok: Boolean(json.ok), liked: json.liked, likes: json.likes };
  } catch {
    return { ok: false };
  }
}

export async function fetchIdeasFromCloud(): Promise<IdeaSubmission[] | null> {
  if (!isBrowserOnline()) return null;
  try {
    const res = await fetch('/api/ideas', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; ideas?: IdeaSubmission[] };
    if (!json.ok || !Array.isArray(json.ideas)) return null;
    return json.ideas;
  } catch {
    return null;
  }
}

export async function postIdeaToCloud(idea: IdeaSubmission): Promise<boolean> {
  if (!isBrowserOnline()) return false;
  try {
    const res = await fetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(idea),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { ok?: boolean };
    return Boolean(json.ok);
  } catch {
    return false;
  }
}

export async function deleteIdeaFromCloud(
  id: string,
  adminPasscode: string = ADMIN_DEFAULT_PASSWORD
): Promise<boolean> {
  if (!isBrowserOnline()) return false;
  try {
    const res = await fetch(`/api/ideas/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'x-admin-code': adminPasscode },
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { ok?: boolean };
    return Boolean(json.ok);
  } catch {
    return false;
  }
}

export async function likeIdeaInCloud(
  id: string,
  fallbackIdea?: IdeaSubmission,
  desiredLiked: boolean = true
): Promise<IdeaSubmission | null> {
  if (!isBrowserOnline()) return null;
  try {
    const res = await fetch(`/api/ideas/${encodeURIComponent(id)}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: getOrCreateVisitorId(),
        desiredLiked,
        ...(fallbackIdea ? { fallbackIdea } : {}),
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; idea?: IdeaSubmission };
    return json.ok && json.idea ? json.idea : null;
  } catch {
    return null;
  }
}

export async function commentIdeaInCloud(
  id: string,
  author: string,
  content: string,
  adminPasscode: string = ADMIN_DEFAULT_PASSWORD,
  fallbackIdea?: IdeaSubmission
): Promise<{ ok: boolean; idea?: IdeaSubmission; error?: string }> {
  if (!isBrowserOnline()) return { ok: false, error: 'Offline' };
  try {
    const res = await fetch(`/api/ideas/${encodeURIComponent(id)}/comment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-code': adminPasscode,
      },
      body: JSON.stringify({
        author,
        content,
        ...(fallbackIdea ? { fallbackIdea } : {}),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      idea?: IdeaSubmission;
      error?: string;
    };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.error || `HTTP ${res.status}` };
    }
    return { ok: true, idea: json.idea };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

