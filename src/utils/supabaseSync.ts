import type { User } from '@supabase/supabase-js';
import {
  isSupabaseAdminUser,
  isSupabaseConfigured,
  parseSupabaseErrorMessage,
  supabase,
} from '../supabase';
import {
  AnnouncementItem,
  AquariumSyncPayload,
  Artwork,
  Character,
  CharacterNote,
  CommentItem,
  ConnectLinks,
  IdeaSubmission,
  PartnerProfile,
  PlaylistItem,
  RoleplayScenario,
  SiteTitles,
} from '../types';
import {
  DEFAULT_PARTNERS,
  mergeCommentsById,
  normalizeAnnouncementHistory,
  normalizePartnersList,
  PendingConfigKey,
  PendingSyncState,
} from './logic';
import { createDefaultWebMusic, hydrateDefaultPreviews } from './defaultPlaylist';
import { DEFAULT_SITE_TITLES, mergeSiteTitles } from './titles';

const FALLBACK_ANNOUNCEMENT =
  'Chào mừng bạn đến với cửa tiệm cá cảnh của em Seally 🐚 Khám phá các tệp pastel bên dưới nhé!';

function toValidDocId(rawId: string, prefix: string): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned || `${prefix}_${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

export function isoOrNumberToMillis(val: unknown, fallback?: unknown): number {
  if (typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0) {
    return Math.floor(fallback);
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return Math.floor(val);
  }
  if (typeof val === 'string' && val.trim()) {
    const parsedNum = Number(val);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      return Math.floor(parsedNum);
    }
    const parsedDate = Date.parse(val);
    if (Number.isFinite(parsedDate) && parsedDate > 0) {
      return Math.floor(parsedDate);
    }
  }
  return Date.now();
}

function sanitizeSongsForSupabase(songs: PlaylistItem[]): PlaylistItem[] {
  return songs.slice(0, 500).map((s, idx) => {
    const out: PlaylistItem = {
      id: toValidDocId(s.id, `song_${idx + 1}`),
      title: clampStr(s.title, 200) || `Bài hát ${idx + 1}`,
      url: clampStr(s.url, 600),
    };
    if (s.artist) out.artist = clampStr(s.artist, 120);
    if (s.lyrics) out.lyrics = clampStr(s.lyrics, 8000);
    if (s.previewUrl !== undefined) {
      out.previewUrl = s.previewUrl ? clampStr(s.previewUrl, 600) : null;
    }
    return out;
  });
}

function sanitizeCharacterPlaylistForSupabase(playlist?: PlaylistItem[]): PlaylistItem[] {
  if (!Array.isArray(playlist) || playlist.length === 0) return [];
  return sanitizeSongsForSupabase(playlist.slice(0, 50));
}

const VALID_RASTER_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon|tiff|heic|heif|apng);base64,[A-Za-z0-9+/=\r\n]+$/i;

function validateSafeImageValue(
  rawUrl: unknown,
  maxLen: number,
  fieldLabel: string
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:')) {
    if (!VALID_RASTER_DATA_URL_REGEX.test(trimmed)) {
      throw new Error(
        `Định dạng ảnh "${fieldLabel}" không hợp lệ (chỉ hỗ trợ JPG, PNG, WebP, GIF).`
      );
    }
    if (trimmed.length > maxLen) {
      throw new Error(
        `Ảnh "${fieldLabel}" vượt quá dung lượng cho phép (${Math.round(maxLen / 1000)}KB). Vui lòng nén hoặc chọn ảnh nhỏ hơn.`
      );
    }
    return trimmed;
  }

  if (
    /^https?:\/\/\S+$/i.test(trimmed) ||
    trimmed === 'about:blank' ||
    (/^\/[A-Za-z0-9_./-]+$/.test(trimmed) && !trimmed.startsWith('//') && !trimmed.includes('..'))
  ) {
    if (trimmed.length > maxLen) {
      throw new Error(`Đường dẫn ảnh "${fieldLabel}" quá dài.`);
    }
    return trimmed;
  }

  throw new Error(`Nguồn ảnh "${fieldLabel}" không hợp lệ.`);
}

function sanitizePartnersForSupabase(partners: PartnerProfile[] | undefined): PartnerProfile[] {
  return normalizePartnersList(partners)
    .slice(0, 10)
    .map((p, idx) => ({
      id: toValidDocId(p.id, `partner_${idx + 1}`),
      name: clampStr(p.name, 120) || `Partner ${idx + 1}`,
      avatarUrl: validateSafeImageValue(p.avatarUrl, 400000, p.name || `Partner ${idx + 1}`) || '',
      facebookUrl: clampStr(p.facebookUrl, 500),
      discordUrl: clampStr(p.discordUrl, 500),
    }));
}

function sanitizeConnectLinksForSupabase(links: ConnectLinks): ConnectLinks {
  return {
    facebook: clampStr(links?.facebook, 500),
    discord: clampStr(links?.discord, 500),
    forms: clampStr(links?.forms, 500),
    ngl: clampStr(links?.ngl, 500),
  };
}

function sanitizeSiteTitlesForSupabase(titles: Record<string, string>): Record<string, string> {
  const merged = mergeSiteTitles(titles);
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(merged)) {
    out[key] = clampStr(val, 500);
  }
  return out;
}

function sanitizeAnnouncementHistoryForSupabase(items?: AnnouncementItem[]): AnnouncementItem[] {
  return normalizeAnnouncementHistory(items)
    .slice(0, 50)
    .map((item, idx) => ({
      id: toValidDocId(item.id, `ann_${idx + 1}`),
      content: clampStr(item.content, 2000).trim() || FALLBACK_ANNOUNCEMENT,
      createdAt:
        typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) && item.createdAt >= 0
          ? Math.floor(item.createdAt)
          : Date.now(),
    }));
}

function sanitizeCommentsForSupabase(comments: CommentItem[]): CommentItem[] {
  return (Array.isArray(comments) ? comments : []).slice(-100).map((c, idx) => ({
    id: toValidDocId(c.id, `cmt_${idx}`),
    author: clampStr(c.author, 100) || 'Khách',
    content: clampStr(c.content, 2000) || '...',
    createdAt: typeof c.createdAt === 'number' ? Math.floor(c.createdAt) : Date.now(),
  }));
}

// ----------------------------------------------------------------------
// ROW MAPPERS (exported for unit testing)
// ----------------------------------------------------------------------

export function mapRowToCharacter(row: Record<string, unknown>): Character {
  const id = String(row.id || '');
  const playlist = Array.isArray(row.playlist)
    ? sanitizeCharacterPlaylistForSupabase(row.playlist as PlaylistItem[])
    : [];
  return {
    id,
    name: String(row.name || ''),
    tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [],
    description:
      typeof row.description === 'string' && row.description.trim() ? row.description : undefined,
    adminNote:
      typeof row.admin_note === 'string' && row.admin_note.trim()
        ? row.admin_note.trim()
        : undefined,
    imageUrl: typeof row.image_url === 'string' && row.image_url ? row.image_url : undefined,
    googleAiUrl:
      typeof row.google_ai_url === 'string' && row.google_ai_url ? row.google_ai_url : undefined,
    storyUrl: typeof row.story_url === 'string' && row.story_url ? row.story_url : undefined,
    story: String(row.story || ''),
    likes: typeof row.likes === 'number' ? Math.max(0, Math.floor(row.likes)) : 0,
    comments: Array.isArray(row.comments) ? (row.comments as CommentItem[]) : [],
    playlist: playlist.length > 0 ? playlist : undefined,
    createdAt: isoOrNumberToMillis(row.created_at, row.client_created_at),
  };
}

export function mapCharacterToRow(char: Character, authorId?: string | null) {
  const docId = toValidDocId(char.id, 'char');
  return {
    id: docId,
    name: clampStr((char.name || '').trim(), 120) || 'Nhân vật',
    tags: (char.tags || []).slice(0, 20).map((t) => clampStr(t, 100)),
    description: char.description ? clampStr(char.description, 2000) : null,
    admin_note: char.adminNote ? clampStr(char.adminNote, 300) : null,
    image_url: validateSafeImageValue(char.imageUrl, 600000, char.name || 'Nhân vật'),
    google_ai_url: char.googleAiUrl ? clampStr(char.googleAiUrl, 1000) : null,
    story_url: char.storyUrl ? clampStr(char.storyUrl, 1000) : null,
    story: clampStr(char.story, 40000),
    likes: Math.max(0, Math.floor(Number(char.likes) || 0)),
    comments: sanitizeCommentsForSupabase(char.comments),
    playlist: sanitizeCharacterPlaylistForSupabase(char.playlist),
    is_public: true,
    ...(authorId ? { author_id: authorId } : {}),
    client_created_at:
      typeof char.createdAt === 'number' && Number.isFinite(char.createdAt)
        ? Math.floor(char.createdAt)
        : Date.now(),
    updated_at: new Date().toISOString(),
  };
}

export function mapRowToScenario(row: Record<string, unknown>): RoleplayScenario {
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    prompt: String(row.prompt || ''),
    mood: typeof row.mood === 'string' && row.mood.trim() ? row.mood : undefined,
    createdAt: isoOrNumberToMillis(row.created_at, row.client_created_at),
  };
}

export function mapScenarioToRow(scenario: RoleplayScenario, authorId?: string | null) {
  return {
    id: toValidDocId(scenario.id, 'rp'),
    title: clampStr(scenario.title, 200) || 'Kịch bản',
    prompt: clampStr(scenario.prompt, 5000) || '...',
    mood: scenario.mood ? clampStr(scenario.mood, 120) : null,
    is_public: true,
    ...(authorId ? { author_id: authorId } : {}),
    client_created_at:
      typeof scenario.createdAt === 'number' && Number.isFinite(scenario.createdAt)
        ? Math.floor(scenario.createdAt)
        : Date.now(),
    updated_at: new Date().toISOString(),
  };
}

export function mapRowToNote(row: Record<string, unknown>): CharacterNote {
  const topic = row.topic;
  return {
    id: String(row.id || ''),
    characterId: String(row.character_id || ''),
    characterName: String(row.character_name || ''),
    topic: topic === 'lore' || topic === 'daily' || topic === 'funfact' ? topic : undefined,
    title: String(row.title || ''),
    content: String(row.content || ''),
    imageUrl: typeof row.image_url === 'string' && row.image_url ? row.image_url : undefined,
    createdAt: isoOrNumberToMillis(row.created_at, row.client_created_at),
    updatedAt: isoOrNumberToMillis(row.updated_at, row.client_created_at),
  };
}

export function mapNoteToRow(note: CharacterNote, authorId?: string | null) {
  const safeTopic =
    note.topic === 'lore' || note.topic === 'daily' || note.topic === 'funfact'
      ? note.topic
      : null;
  return {
    id: toValidDocId(note.id, 'note'),
    character_id: toValidDocId(note.characterId, 'char'),
    character_name: clampStr(note.characterName, 120) || 'Nhân vật',
    topic: safeTopic,
    title: clampStr(note.title, 200) || 'Ghi chú',
    content: clampStr(note.content, 15000) || '...',
    image_url: validateSafeImageValue(note.imageUrl, 600000, note.title || 'Ghi chú'),
    is_public: true,
    ...(authorId ? { author_id: authorId } : {}),
    client_created_at:
      typeof note.createdAt === 'number' && Number.isFinite(note.createdAt)
        ? Math.floor(note.createdAt)
        : Date.now(),
    updated_at: new Date().toISOString(),
  };
}

export function mapRowToArtwork(row: Record<string, unknown>): Artwork {
  return {
    id: String(row.id || ''),
    characterName: String(row.character_name || ''),
    artistName: String(row.artist_name || ''),
    imageDataUrl: String(row.image_data_url || ''),
    note: typeof row.note === 'string' && row.note.trim() ? row.note : undefined,
    tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [],
    status: row.status === 'pending' ? 'pending' : 'approved',
    createdAt: isoOrNumberToMillis(row.created_at, row.client_created_at),
  };
}

export function mapArtworkToRow(art: Artwork, authorId?: string | null) {
  const safeImage =
    validateSafeImageValue(art.imageDataUrl, 900000, art.characterName || 'Tranh') || 'about:blank';
  return {
    id: toValidDocId(art.id, 'art'),
    character_name: clampStr(art.characterName, 120) || 'Nhân vật',
    artist_name: clampStr(art.artistName, 120) || 'Họa sĩ',
    image_data_url: safeImage,
    note: art.note ? clampStr(art.note, 1000) : null,
    tags: (art.tags || []).slice(0, 15).map((t) => clampStr(t, 100)),
    status: art.status === 'pending' ? 'pending' : 'approved',
    ...(authorId ? { author_id: authorId } : {}),
    client_created_at:
      typeof art.createdAt === 'number' && Number.isFinite(art.createdAt)
        ? Math.floor(art.createdAt)
        : Date.now(),
    updated_at: new Date().toISOString(),
  };
}

export function mapRowToIdea(row: Record<string, unknown>): IdeaSubmission {
  const style = row.postcard_style;
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    content: String(row.content || ''),
    author: typeof row.author === 'string' && row.author.trim() ? row.author : undefined,
    postcardStyle:
      style === 'classic' || style === 'botanical' || style === 'starlight' ? style : undefined,
    likes: typeof row.likes === 'number' ? Math.max(0, Math.floor(row.likes)) : 0,
    adminComments: Array.isArray(row.admin_comments)
      ? (row.admin_comments as CommentItem[])
      : [],
    createdAt: isoOrNumberToMillis(row.created_at, row.client_created_at),
  };
}

export function mapConfigRowToPatch(row: Record<string, unknown>): {
  patch: Partial<AquariumSyncPayload>;
  updatedAt: number;
} {
  const announcement =
    typeof row.announcement === 'string' && row.announcement.trim()
      ? row.announcement
      : FALLBACK_ANNOUNCEMENT;
  const announcementHistory = normalizeAnnouncementHistory(row.announcement_history);
  const defaultTags = Array.isArray(row.default_tags)
    ? row.default_tags.filter((t): t is string => typeof t === 'string')
    : ['fantasy', 'hiện đại', 'GL', 'Âu cổ'];
  const connectLinks =
    row.connect_links && typeof row.connect_links === 'object'
      ? sanitizeConnectLinksForSupabase(row.connect_links as ConnectLinks)
      : { facebook: '', discord: '', forms: '', ngl: '' };
  const partners = normalizePartnersList(row.partners);
  const siteTitles =
    row.site_titles && typeof row.site_titles === 'object'
      ? mergeSiteTitles(row.site_titles as Record<string, string>)
      : DEFAULT_SITE_TITLES;

  return {
    patch: {
      announcement,
      announcementHistory,
      defaultTags,
      connectLinks,
      partners,
      siteTitles,
    },
    updatedAt: isoOrNumberToMillis(row.updated_at),
  };
}

// ----------------------------------------------------------------------
// ADMIN ACCESS CHECK
// ----------------------------------------------------------------------

export async function checkSupabaseAdminAccess(user: User | null): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured || !user) return false;
  if (isSupabaseAdminUser(user)) return true;
  try {
    const { data, error } = await supabase.rpc('check_is_admin');
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

// ----------------------------------------------------------------------
// PULL FULL STATE
// ----------------------------------------------------------------------

export async function pullAquariumFromSupabase(isAdminAuth: boolean): Promise<{
  reachable: boolean;
  hasRemoteData: boolean;
  updatedAt: number;
  payload: AquariumSyncPayload;
}> {
  const fallbackPayload: AquariumSyncPayload = {
    characters: [],
    defaultTags: ['fantasy', 'hiện đại', 'GL', 'Âu cổ'],
    roleplayScenarios: [],
    characterNotes: [],
    partners: DEFAULT_PARTNERS,
    connectLinks: { facebook: '', discord: '', forms: '', ngl: '' },
    webMusic: createDefaultWebMusic(),
    artworks: [],
    submittedIdeas: [],
    siteTitles: DEFAULT_SITE_TITLES,
    announcement: FALLBACK_ANNOUNCEMENT,
    announcementHistory: [],
  };

  if (!supabase || !isSupabaseConfigured) {
    return {
      reachable: false,
      hasRemoteData: false,
      updatedAt: Date.now(),
      payload: fallbackPayload,
    };
  }

  let charQuery = supabase.from('characters').select('*');
  if (!isAdminAuth) charQuery = charQuery.eq('is_public', true);

  let rpQuery = supabase.from('roleplay_scenarios').select('*');
  if (!isAdminAuth) rpQuery = rpQuery.eq('is_public', true);

  let noteQuery = supabase.from('character_notes').select('*');
  if (!isAdminAuth) noteQuery = noteQuery.eq('is_public', true);

  let artQuery = supabase.from('artworks').select('*');
  if (!isAdminAuth) artQuery = artQuery.eq('status', 'approved');

  let ideaQuery = supabase.from('submitted_ideas').select('*');
  if (!isAdminAuth) ideaQuery = ideaQuery.eq('is_public', true);

  const [cfgRes, plRes, charRes, rpRes, noteRes, artRes, ideaRes] = await Promise.all([
    supabase.from('aquarium_config').select('*').eq('id', 'main').maybeSingle(),
    supabase.from('playlists').select('*').eq('id', 'webMusic').maybeSingle(),
    charQuery,
    rpQuery,
    noteQuery,
    artQuery,
    ideaQuery,
  ]);

  const firstError =
    cfgRes.error ||
    plRes.error ||
    charRes.error ||
    rpRes.error ||
    noteRes.error ||
    artRes.error ||
    ideaRes.error;

  if (firstError) {
    throw firstError;
  }

  let hasRemoteData = false;
  let maxUpdatedAt = 0;

  let announcement = FALLBACK_ANNOUNCEMENT;
  let announcementHistory: AnnouncementItem[] = [];
  let defaultTags = fallbackPayload.defaultTags;
  let connectLinks = fallbackPayload.connectLinks;
  let partners = DEFAULT_PARTNERS;
  let siteTitles = DEFAULT_SITE_TITLES;
  let webMusic = fallbackPayload.webMusic;

  if (cfgRes.data) {
    hasRemoteData = true;
    const mappedCfg = mapConfigRowToPatch(cfgRes.data as Record<string, unknown>);
    if (mappedCfg.patch.announcement) announcement = mappedCfg.patch.announcement;
    if (mappedCfg.patch.announcementHistory) {
      announcementHistory = mappedCfg.patch.announcementHistory;
    }
    if (mappedCfg.patch.defaultTags) defaultTags = mappedCfg.patch.defaultTags;
    if (mappedCfg.patch.connectLinks) connectLinks = mappedCfg.patch.connectLinks;
    if (mappedCfg.patch.partners) partners = mappedCfg.patch.partners;
    if (mappedCfg.patch.siteTitles) siteTitles = mappedCfg.patch.siteTitles;
    maxUpdatedAt = Math.max(maxUpdatedAt, mappedCfg.updatedAt);
  }

  if (plRes.data) {
    hasRemoteData = true;
    const d = plRes.data as Record<string, unknown>;
    if (Array.isArray(d.songs)) {
      webMusic = d.songs.length > 0 ? hydrateDefaultPreviews(d.songs as PlaylistItem[]) : [];
    }
    maxUpdatedAt = Math.max(maxUpdatedAt, isoOrNumberToMillis(d.updated_at));
  }

  const characters = ((charRes.data || []) as Record<string, unknown>[]).map((row) => {
    hasRemoteData = true;
    maxUpdatedAt = Math.max(maxUpdatedAt, isoOrNumberToMillis(row.updated_at));
    return mapRowToCharacter(row);
  });
  characters.sort((a, b) => b.createdAt - a.createdAt);

  const roleplayScenarios = ((rpRes.data || []) as Record<string, unknown>[]).map((row) => {
    hasRemoteData = true;
    maxUpdatedAt = Math.max(maxUpdatedAt, isoOrNumberToMillis(row.updated_at));
    return mapRowToScenario(row);
  });
  roleplayScenarios.sort((a, b) => b.createdAt - a.createdAt);

  const characterNotes = ((noteRes.data || []) as Record<string, unknown>[]).map((row) => {
    hasRemoteData = true;
    maxUpdatedAt = Math.max(maxUpdatedAt, isoOrNumberToMillis(row.updated_at));
    return mapRowToNote(row);
  });
  characterNotes.sort((a, b) => b.createdAt - a.createdAt);

  const artworks = ((artRes.data || []) as Record<string, unknown>[]).map((row) => {
    hasRemoteData = true;
    maxUpdatedAt = Math.max(maxUpdatedAt, isoOrNumberToMillis(row.updated_at));
    return mapRowToArtwork(row);
  });
  artworks.sort((a, b) => b.createdAt - a.createdAt);

  const submittedIdeas = ((ideaRes.data || []) as Record<string, unknown>[]).map((row) => {
    hasRemoteData = true;
    maxUpdatedAt = Math.max(
      maxUpdatedAt,
      isoOrNumberToMillis(row.created_at),
      isoOrNumberToMillis(row.updated_at, 0)
    );
    return mapRowToIdea(row);
  });
  submittedIdeas.sort((a, b) => b.createdAt - a.createdAt);

  return {
    reachable: true,
    hasRemoteData,
    updatedAt: maxUpdatedAt || Date.now(),
    payload: {
      characters,
      defaultTags,
      roleplayScenarios,
      characterNotes,
      partners,
      connectLinks,
      webMusic,
      artworks,
      submittedIdeas,
      siteTitles,
      announcement,
      announcementHistory,
    },
  };
}

// ----------------------------------------------------------------------
// REALTIME SUBSCRIPTION (postgres_changes across all 7 tables)
// ----------------------------------------------------------------------

type SyncedTableName =
  | 'aquarium_config'
  | 'site_stats'
  | 'playlists'
  | 'characters'
  | 'roleplay_scenarios'
  | 'character_notes'
  | 'artworks'
  | 'submitted_ideas';

export function subscribeAquariumRealtime(
  isAdminAuth: boolean,
  onPatch: (patch: Partial<AquariumSyncPayload>, updatedAt: number, fetchStartedAt?: number) => void,
  onError?: (error: unknown) => void,
  onVisitorCount?: (count: number) => void
): () => void {
  if (!supabase || !isSupabaseConfigured) {
    return () => {};
  }

  let disposed = false;
  const timers = new Map<SyncedTableName, number>();

  const refreshTable = async (table: SyncedTableName) => {
    if (disposed || !supabase) return;
    const fetchStartedAt = Date.now();
    try {
      if (table === 'aquarium_config') {
        const { data, error } = await supabase
          .from('aquarium_config')
          .select('*')
          .eq('id', 'main')
          .maybeSingle();
        if (error) throw error;
        if (data && !disposed) {
          const { patch, updatedAt } = mapConfigRowToPatch(data as Record<string, unknown>);
          onPatch(patch, updatedAt, fetchStartedAt);
        }
        return;
      }

      if (table === 'site_stats') {
        const { data, error } = await supabase
          .from('site_stats')
          .select('visitor_count')
          .eq('id', 'main')
          .maybeSingle();
        if (error) throw error;
        if (data && !disposed && onVisitorCount) {
          const count = Number((data as { visitor_count?: number | string }).visitor_count);
          if (Number.isFinite(count) && count >= 0) {
            onVisitorCount(Math.floor(count));
          }
        }
        return;
      }

      if (table === 'playlists') {
        const { data, error } = await supabase
          .from('playlists')
          .select('*')
          .eq('id', 'webMusic')
          .maybeSingle();
        if (error) throw error;
        if (data && !disposed) {
          const d = data as Record<string, unknown>;
          if (Array.isArray(d.songs)) {
            onPatch(
              {
                webMusic:
                  d.songs.length > 0 ? hydrateDefaultPreviews(d.songs as PlaylistItem[]) : [],
              },
              isoOrNumberToMillis(d.updated_at),
              fetchStartedAt
            );
          }
        }
        return;
      }

      if (table === 'characters') {
        let q = supabase.from('characters').select('*');
        if (!isAdminAuth) q = q.eq('is_public', true);
        const { data, error } = await q;
        if (error) throw error;
        if (!disposed) {
          let ts = 0;
          const items = ((data || []) as Record<string, unknown>[]).map((r) => {
            ts = Math.max(ts, isoOrNumberToMillis(r.updated_at));
            return mapRowToCharacter(r);
          });
          items.sort((a, b) => b.createdAt - a.createdAt);
          onPatch({ characters: items }, ts || Date.now(), fetchStartedAt);
        }
        return;
      }

      if (table === 'roleplay_scenarios') {
        let q = supabase.from('roleplay_scenarios').select('*');
        if (!isAdminAuth) q = q.eq('is_public', true);
        const { data, error } = await q;
        if (error) throw error;
        if (!disposed) {
          let ts = 0;
          const items = ((data || []) as Record<string, unknown>[]).map((r) => {
            ts = Math.max(ts, isoOrNumberToMillis(r.updated_at));
            return mapRowToScenario(r);
          });
          items.sort((a, b) => b.createdAt - a.createdAt);
          onPatch({ roleplayScenarios: items }, ts || Date.now(), fetchStartedAt);
        }
        return;
      }

      if (table === 'character_notes') {
        let q = supabase.from('character_notes').select('*');
        if (!isAdminAuth) q = q.eq('is_public', true);
        const { data, error } = await q;
        if (error) throw error;
        if (!disposed) {
          let ts = 0;
          const items = ((data || []) as Record<string, unknown>[]).map((r) => {
            ts = Math.max(ts, isoOrNumberToMillis(r.updated_at));
            return mapRowToNote(r);
          });
          items.sort((a, b) => b.createdAt - a.createdAt);
          onPatch({ characterNotes: items }, ts || Date.now(), fetchStartedAt);
        }
        return;
      }

      if (table === 'artworks') {
        let q = supabase.from('artworks').select('*');
        if (!isAdminAuth) q = q.eq('status', 'approved');
        const { data, error } = await q;
        if (error) throw error;
        if (!disposed) {
          let ts = 0;
          const items = ((data || []) as Record<string, unknown>[]).map((r) => {
            ts = Math.max(ts, isoOrNumberToMillis(r.updated_at));
            return mapRowToArtwork(r);
          });
          items.sort((a, b) => b.createdAt - a.createdAt);
          onPatch({ artworks: items }, ts || Date.now(), fetchStartedAt);
        }
        return;
      }

      if (table === 'submitted_ideas') {
        let q = supabase.from('submitted_ideas').select('*');
        if (!isAdminAuth) q = q.eq('is_public', true);
        const { data, error } = await q;
        if (error) throw error;
        if (!disposed) {
          let ts = 0;
          const items = ((data || []) as Record<string, unknown>[]).map((r) => {
            ts = Math.max(ts, isoOrNumberToMillis(r.created_at), isoOrNumberToMillis(r.updated_at, 0));
            return mapRowToIdea(r);
          });
          items.sort((a, b) => b.createdAt - a.createdAt);
          onPatch({ submittedIdeas: items }, ts || Date.now(), fetchStartedAt);
        }
      }
    } catch (err) {
      if (onError) onError(err);
    }
  };

  const scheduleTableRefresh = (table: SyncedTableName) => {
    if (disposed) return;
    const prevTimer = timers.get(table);
    if (prevTimer !== undefined) window.clearTimeout(prevTimer);
    const nextTimer = window.setTimeout(() => {
      timers.delete(table);
      void refreshTable(table);
    }, 120);
    timers.set(table, nextTimer);
  };

  const tables: SyncedTableName[] = [
    'aquarium_config',
    'site_stats',
    'playlists',
    'characters',
    'roleplay_scenarios',
    'character_notes',
    'artworks',
    'submitted_ideas',
  ];

  const channelName = `seally-realtime-${isAdminAuth ? 'admin' : 'public'}-${Date.now()}`;
  const channel = supabase.channel(channelName);

  for (const tbl of tables) {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: tbl },
      () => scheduleTableRefresh(tbl)
    );
  }

  channel.subscribe((status, err) => {
    if (status === 'CHANNEL_ERROR' && err && onError) {
      onError(err);
    }
  });

  return () => {
    disposed = true;
    timers.forEach((timerId) => window.clearTimeout(timerId));
    timers.clear();
    if (supabase) {
      void supabase.removeChannel(channel);
    }
  };
}

// ----------------------------------------------------------------------
// GRANULAR ADMIN WRITES (Authenticated & Authorized Admin Only via RLS)
// ----------------------------------------------------------------------

export interface AquariumConfigPartial {
  announcement?: string;
  announcementHistory?: AnnouncementItem[];
  defaultTags?: string[];
  connectLinks?: ConnectLinks;
  partners?: PartnerProfile[];
  siteTitles?: SiteTitles;
}

function assertSupabaseReady(): NonNullable<typeof supabase> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      'Chưa cấu hình VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  return supabase;
}

export async function saveAquariumConfigInSupabase(
  partial: AquariumConfigPartial,
  user: User,
  fallbackFull?: Partial<AquariumSyncPayload>
): Promise<number> {
  const client = assertSupabaseReady();
  const { data: existing, error: readErr } = await client
    .from('aquarium_config')
    .select('*')
    .eq('id', 'main')
    .maybeSingle();

  if (readErr) throw readErr;

  const existingRec = (existing || {}) as Record<string, unknown>;

  const nextRow = {
    id: 'main',
    announcement:
      partial.announcement !== undefined
        ? clampStr(partial.announcement, 2000).trim() || FALLBACK_ANNOUNCEMENT
        : typeof existingRec.announcement === 'string' && existingRec.announcement.trim()
        ? existingRec.announcement
        : clampStr(fallbackFull?.announcement, 2000).trim() || FALLBACK_ANNOUNCEMENT,
    announcement_history:
      partial.announcementHistory !== undefined
        ? sanitizeAnnouncementHistoryForSupabase(partial.announcementHistory)
        : existingRec.announcement_history !== undefined
        ? sanitizeAnnouncementHistoryForSupabase(existingRec.announcement_history as AnnouncementItem[])
        : sanitizeAnnouncementHistoryForSupabase(fallbackFull?.announcementHistory),
    default_tags:
      partial.defaultTags !== undefined
        ? (partial.defaultTags || [])
            .filter((t): t is string => typeof t === 'string')
            .slice(0, 40)
            .map((t) => clampStr(t, 100))
        : Array.isArray(existingRec.default_tags)
        ? existingRec.default_tags
        : fallbackFull?.defaultTags ?? ['fantasy', 'hiện đại', 'GL', 'Âu cổ'],
    connect_links:
      partial.connectLinks !== undefined
        ? sanitizeConnectLinksForSupabase(partial.connectLinks)
        : existingRec.connect_links && typeof existingRec.connect_links === 'object'
        ? sanitizeConnectLinksForSupabase(existingRec.connect_links as ConnectLinks)
        : sanitizeConnectLinksForSupabase(
            fallbackFull?.connectLinks ?? { facebook: '', discord: '', forms: '', ngl: '' }
          ),
    partners:
      partial.partners !== undefined
        ? sanitizePartnersForSupabase(partial.partners)
        : Array.isArray(existingRec.partners)
        ? sanitizePartnersForSupabase(existingRec.partners as PartnerProfile[])
        : sanitizePartnersForSupabase(fallbackFull?.partners),
    site_titles:
      partial.siteTitles !== undefined
        ? sanitizeSiteTitlesForSupabase(partial.siteTitles as unknown as Record<string, string>)
        : existingRec.site_titles && typeof existingRec.site_titles === 'object'
        ? sanitizeSiteTitlesForSupabase(existingRec.site_titles as Record<string, string>)
        : sanitizeSiteTitlesForSupabase(
            (fallbackFull?.siteTitles ?? DEFAULT_SITE_TITLES) as unknown as Record<string, string>
          ),
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  };

  const { error: writeErr } = await client
    .from('aquarium_config')
    .upsert(nextRow, { onConflict: 'id' });

  if (writeErr) throw writeErr;
  return Date.now();
}

export async function savePlaylistInSupabase(songs: PlaylistItem[], user: User): Promise<number> {
  const client = assertSupabaseReady();
  const { error } = await client.from('playlists').upsert(
    {
      id: 'webMusic',
      songs: sanitizeSongsForSupabase(songs),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) throw error;
  return Date.now();
}

export async function upsertCharacterInSupabase(char: Character, user: User): Promise<number> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(char.id, 'char');
  const { data: existing, error: readErr } = await client
    .from('characters')
    .select('likes, comments')
    .eq('id', docId)
    .maybeSingle();

  if (readErr) throw readErr;

  const row = mapCharacterToRow(char, user.id);
  if (existing) {
    const serverLikes =
      typeof existing.likes === 'number' ? Math.max(0, Math.floor(existing.likes)) : 0;
    const serverComments = Array.isArray(existing.comments)
      ? (existing.comments as CommentItem[])
      : [];
    row.likes = Math.max(serverLikes, row.likes);
    row.comments = sanitizeCommentsForSupabase(mergeCommentsById(serverComments, row.comments));
  }

  const { error: writeErr } = await client.from('characters').upsert(row, { onConflict: 'id' });
  if (writeErr) throw writeErr;
  return Date.now();
}

export async function deleteCharacterInSupabase(charId: string): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(charId, 'char');
  const { error } = await client.from('characters').delete().eq('id', docId);
  if (error) throw error;
}

export async function upsertScenarioInSupabase(
  scenario: RoleplayScenario,
  user: User
): Promise<number> {
  const client = assertSupabaseReady();
  const row = mapScenarioToRow(scenario, user.id);
  const { error } = await client.from('roleplay_scenarios').upsert(row, { onConflict: 'id' });
  if (error) throw error;
  return Date.now();
}

export async function deleteScenarioFromSupabase(id: string): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(id, 'rp');
  const { error } = await client.from('roleplay_scenarios').delete().eq('id', docId);
  if (error) throw error;
}

export async function upsertCharacterNoteInSupabase(
  note: CharacterNote,
  user: User
): Promise<number> {
  const client = assertSupabaseReady();
  const row = mapNoteToRow(note, user.id);
  const { error } = await client.from('character_notes').upsert(row, { onConflict: 'id' });
  if (error) throw error;
  return Date.now();
}

export async function deleteCharacterNoteFromSupabase(id: string): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(id, 'note');
  const { error } = await client.from('character_notes').delete().eq('id', docId);
  if (error) throw error;
}

export async function setArtworkDeletePinInSupabase(
  artworkId: string,
  passcode: string
): Promise<{ ok: boolean; error?: string }> {
  const client = assertSupabaseReady();
  const cleanPin = passcode.trim();
  if (!cleanPin) return { ok: true };
  const { data, error } = await client.rpc('set_artwork_delete_pin', {
    p_artwork_id: toValidDocId(artworkId, 'art'),
    p_passcode: clampStr(cleanPin, 100),
  });
  if (error) {
    return { ok: false, error: formatSupabaseWriteErrorVi(error) };
  }
  const res = data as { ok?: boolean; error?: string } | null;
  if (!res?.ok) {
    return { ok: false, error: res?.error || 'Không thể lưu mã PIN xóa tranh.' };
  }
  return { ok: true };
}

export async function upsertArtworkInSupabase(art: Artwork, user: User): Promise<number> {
  const client = assertSupabaseReady();
  const row = mapArtworkToRow(art, user.id);
  const { error } = await client.from('artworks').upsert(row, { onConflict: 'id' });
  if (error) throw error;
  if (art.deletePasscode && art.deletePasscode.trim()) {
    const pinRes = await setArtworkDeletePinInSupabase(row.id, art.deletePasscode);
    if (!pinRes.ok) {
      throw new Error(pinRes.error || 'Không thể lưu mã PIN bảo mật của tranh.');
    }
  }
  return Date.now();
}

export async function deleteArtworkFromSupabase(id: string): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(id, 'art');
  const { error } = await client.from('artworks').delete().eq('id', docId);
  if (error) throw error;
}

export async function updateCharacterAdminNoteInSupabase(
  charId: string,
  adminNote: string,
  fallbackChar: Character | undefined,
  user: User
): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(charId, 'char');
  const { data: existing, error: readErr } = await client
    .from('characters')
    .select('id')
    .eq('id', docId)
    .maybeSingle();
  if (readErr) throw readErr;

  if (existing) {
    const { error } = await client
      .from('characters')
      .update({
        admin_note: clampStr(adminNote.trim(), 300) || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', docId);
    if (error) throw error;
  } else if (fallbackChar) {
    await upsertCharacterInSupabase({ ...fallbackChar, adminNote: adminNote.trim() }, user);
  }
}

export async function updateCharacterCopyInSupabase(
  charId: string,
  description: string,
  adminNote: string,
  fallbackChar: Character | undefined,
  user: User
): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(charId, 'char');
  const { data: existing, error: readErr } = await client
    .from('characters')
    .select('id')
    .eq('id', docId)
    .maybeSingle();
  if (readErr) throw readErr;

  if (existing) {
    const { error } = await client
      .from('characters')
      .update({
        description: clampStr(description.trim(), 2000) || null,
        admin_note: clampStr(adminNote.trim(), 300) || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', docId);
    if (error) throw error;
  } else if (fallbackChar) {
    await upsertCharacterInSupabase(
      { ...fallbackChar, description: description.trim(), adminNote: adminNote.trim() },
      user
    );
  }
}

export async function commentIdeaInSupabase(
  idea: IdeaSubmission,
  newComment: CommentItem,
  user: User
): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(idea.id, 'idea');
  const { data: existing, error: readErr } = await client
    .from('submitted_ideas')
    .select('admin_comments')
    .eq('id', docId)
    .maybeSingle();
  if (readErr) throw readErr;

  if (!existing) {
    const { error } = await client.from('submitted_ideas').upsert(
      {
        id: docId,
        title: clampStr(idea.title, 200) || 'Ý tưởng',
        content: clampStr(idea.content, 5000) || '...',
        author: idea.author ? clampStr(idea.author, 120) : null,
        postcard_style: idea.postcardStyle || null,
        likes: Math.max(0, Math.floor(Number(idea.likes) || 0)),
        admin_comments: sanitizeCommentsForSupabase(
          mergeCommentsById(idea.adminComments || [], [newComment])
        ),
        is_public: true,
        author_id: user.id,
        client_created_at: idea.createdAt || Date.now(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
    return;
  }

  const serverComments = Array.isArray(existing.admin_comments)
    ? (existing.admin_comments as CommentItem[])
    : idea.adminComments || [];

  const merged = sanitizeCommentsForSupabase(mergeCommentsById(serverComments, [newComment]));
  const { error } = await client
    .from('submitted_ideas')
    .update({
      admin_comments: merged,
      updated_at: new Date().toISOString(),
    })
    .eq('id', docId);
  if (error) throw error;
}

export async function commentIdeaRpcInSupabase(
  idea: IdeaSubmission,
  newComment: CommentItem,
  user: User
): Promise<CommentItem[] | undefined> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(idea.id, 'idea');
  const { data, error } = await client.rpc('add_idea_admin_comment', {
    p_idea_id: docId,
    p_comment_id: toValidDocId(newComment.id, 'icmt'),
    p_author: clampStr(newComment.author, 100) || 'Chủ Web',
    p_content: clampStr(newComment.content, 2000) || '...',
    p_created_at: Math.floor(newComment.createdAt || Date.now()),
  });

  if (!error && data && typeof data === 'object') {
    const res = data as { ok?: boolean; adminComments?: CommentItem[]; error?: string };
    if (res.ok) {
      return Array.isArray(res.adminComments) ? res.adminComments : undefined;
    }
    if (res.error === 'Idea not found') {
      await commentIdeaInSupabase(idea, newComment, user);
      return mergeCommentsById(idea.adminComments || [], [newComment]);
    }
    throw new Error(res.error || 'Không thể lưu phản hồi lên Supabase.');
  }

  // Fallback for databases where 002 RPC hasn't been deployed yet, using authenticated RLS table policy
  if (error && parseSupabaseErrorMessage(error).isSchemaMissing) {
    await commentIdeaInSupabase(idea, newComment, user);
    return mergeCommentsById(idea.adminComments || [], [newComment]);
  }
  if (error) throw error;
  return undefined;
}

export async function upsertIdeaInSupabase(idea: IdeaSubmission, user: User): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(idea.id, 'idea');
  const { data: existing, error: readErr } = await client
    .from('submitted_ideas')
    .select('likes, admin_comments')
    .eq('id', docId)
    .maybeSingle();
  if (readErr) throw readErr;

  const safeLikes = Math.max(0, Math.floor(Number(idea.likes) || 0));
  const serverLikes =
    existing && typeof existing.likes === 'number'
      ? Math.max(0, Math.floor(existing.likes))
      : 0;
  const serverComments =
    existing && Array.isArray(existing.admin_comments)
      ? (existing.admin_comments as CommentItem[])
      : [];
  const mergedComments = sanitizeCommentsForSupabase(
    mergeCommentsById(serverComments, idea.adminComments || [])
  );

  const { error } = await client.from('submitted_ideas').upsert(
    {
      id: docId,
      title: clampStr(idea.title, 200) || 'Ý tưởng',
      content: clampStr(idea.content, 5000) || '...',
      author: idea.author ? clampStr(idea.author, 120) : null,
      postcard_style: idea.postcardStyle || null,
      likes: Math.max(serverLikes, safeLikes),
      admin_comments: mergedComments,
      is_public: true,
      author_id: user.id,
      client_created_at:
        typeof idea.createdAt === 'number' && Number.isFinite(idea.createdAt)
          ? Math.floor(idea.createdAt)
          : Date.now(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

export async function deleteIdeaFromSupabase(id: string): Promise<void> {
  const client = assertSupabaseReady();
  const docId = toValidDocId(id, 'idea');
  const { error } = await client.from('submitted_ideas').delete().eq('id', docId);
  if (error) throw error;
}

// ----------------------------------------------------------------------
// FLUSH PENDING & NON-DESTRUCTIVE PUSH
// ----------------------------------------------------------------------

export async function flushPendingSyncToSupabase(
  payload: AquariumSyncPayload,
  pending: PendingSyncState,
  user: User
): Promise<number> {
  if (pending.dirtyConfigKeys.length > 0) {
    const partial: AquariumConfigPartial = {};
    for (const key of pending.dirtyConfigKeys as PendingConfigKey[]) {
      if (key === 'announcement') partial.announcement = payload.announcement;
      else if (key === 'announcementHistory') partial.announcementHistory = payload.announcementHistory;
      else if (key === 'defaultTags') partial.defaultTags = payload.defaultTags;
      else if (key === 'connectLinks') partial.connectLinks = payload.connectLinks;
      else if (key === 'partners') partial.partners = payload.partners;
      else if (key === 'siteTitles') partial.siteTitles = payload.siteTitles;
    }
    await saveAquariumConfigInSupabase(partial, user, payload);
  }

  if (pending.playlistDirty) {
    await savePlaylistInSupabase(payload.webMusic, user);
  }

  const charMap = new Map(payload.characters.map((c) => [c.id, c]));
  for (const id of pending.characterIds) {
    const c = charMap.get(id);
    if (c) await upsertCharacterInSupabase(c, user);
  }
  for (const id of pending.deletedCharacterIds) {
    await deleteCharacterInSupabase(id);
  }

  const rpMap = new Map(payload.roleplayScenarios.map((s) => [s.id, s]));
  for (const id of pending.scenarioIds) {
    const s = rpMap.get(id);
    if (s) await upsertScenarioInSupabase(s, user);
  }
  for (const id of pending.deletedScenarioIds) {
    await deleteScenarioFromSupabase(id);
  }

  const noteMap = new Map(payload.characterNotes.map((n) => [n.id, n]));
  for (const id of pending.noteIds) {
    const n = noteMap.get(id);
    if (n) await upsertCharacterNoteInSupabase(n, user);
  }
  for (const id of pending.deletedNoteIds) {
    await deleteCharacterNoteFromSupabase(id);
  }

  const artMap = new Map(payload.artworks.map((a) => [a.id, a]));
  for (const id of pending.artworkIds) {
    const a = artMap.get(id);
    if (a) await upsertArtworkInSupabase(a, user);
  }
  for (const id of pending.deletedArtworkIds) {
    await deleteArtworkFromSupabase(id);
  }

  const ideaMap = new Map(payload.submittedIdeas.map((i) => [i.id, i]));
  for (const id of pending.ideaIds) {
    const idea = ideaMap.get(id);
    if (idea) await upsertIdeaInSupabase(idea, user);
  }
  for (const id of pending.deletedIdeaIds) {
    await deleteIdeaFromSupabase(id);
  }

  return Date.now();
}

export async function pushAquariumToSupabase(
  payload: AquariumSyncPayload,
  user: User
): Promise<number> {
  await saveAquariumConfigInSupabase(
    {
      announcement: payload.announcement,
      announcementHistory: payload.announcementHistory,
      defaultTags: payload.defaultTags,
      connectLinks: payload.connectLinks,
      partners: payload.partners,
      siteTitles: payload.siteTitles,
    },
    user,
    payload
  );

  await savePlaylistInSupabase(payload.webMusic, user);

  for (const char of payload.characters) {
    await upsertCharacterInSupabase(char, user);
  }

  for (const scenario of payload.roleplayScenarios) {
    await upsertScenarioInSupabase(scenario, user);
  }

  for (const note of payload.characterNotes) {
    await upsertCharacterNoteInSupabase(note, user);
  }

  for (const art of payload.artworks) {
    await upsertArtworkInSupabase(art, user);
  }

  for (const idea of payload.submittedIdeas) {
    await upsertIdeaInSupabase(idea, user);
  }

  return Date.now();
}

// ----------------------------------------------------------------------
// PUBLIC VISITOR RPCs (Atomic, Validated, No Login Required)
// ----------------------------------------------------------------------

export interface SupabaseLikeResult {
  ok: boolean;
  liked: boolean;
  likes?: number;
}

export interface SupabaseActionResult {
  ok: boolean;
  error?: string;
}

export async function fetchGlobalVisitorCountFromSupabase(): Promise<number | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('site_stats')
      .select('visitor_count')
      .eq('id', 'main')
      .maybeSingle();
    if (error || !data) return null;
    const parsed = Number((data as { visitor_count?: number | string }).visitor_count);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
}

export async function incrementGlobalVisitorCountInSupabase(): Promise<number | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.rpc('increment_visitor_count');
    if (error || !data || typeof data !== 'object') {
      return await fetchGlobalVisitorCountFromSupabase();
    }
    const res = data as { ok?: boolean; visitor_count?: number | string };
    const parsed = Number(res.visitor_count);
    if (res.ok && Number.isFinite(parsed) && parsed >= 0) {
      return Math.floor(parsed);
    }
    return await fetchGlobalVisitorCountFromSupabase();
  } catch {
    return null;
  }
}

export async function fetchIdeasFromSupabase(
  isAdminAuth: boolean
): Promise<IdeaSubmission[] | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  try {
    let q = supabase.from('submitted_ideas').select('*');
    if (!isAdminAuth) q = q.eq('is_public', true);
    const { data, error } = await q;
    if (error || !Array.isArray(data)) return null;
    const ideas = (data as Record<string, unknown>[]).map((row) => mapRowToIdea(row));
    ideas.sort((a, b) => b.createdAt - a.createdAt);
    return ideas;
  } catch {
    return null;
  }
}

export async function fetchUserLikedCharacterIdsFromSupabase(
  voterKey: string
): Promise<string[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const cleanVoter = toValidDocId(voterKey, 'vis');
  try {
    const { data, error } = await supabase.rpc('get_voter_liked_character_ids', {
      p_voter_key: cleanVoter,
    });
    if (error || !Array.isArray(data)) return [];
    return data.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export async function fetchUserLikedIdeaIdsFromSupabase(voterKey: string): Promise<string[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const cleanVoter = toValidDocId(voterKey, 'vis');
  try {
    const { data, error } = await supabase.rpc('get_voter_liked_idea_ids', {
      p_voter_key: cleanVoter,
    });
    if (error || !Array.isArray(data)) return [];
    return data.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export async function likeCharacterInSupabase(
  characterId: string,
  voterKey: string,
  desiredLiked: boolean = true
): Promise<SupabaseLikeResult> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, liked: desiredLiked };
  }
  try {
    const { data, error } = await supabase.rpc('toggle_character_like', {
      p_character_id: toValidDocId(characterId, 'char'),
      p_voter_key: toValidDocId(voterKey, 'vis'),
      p_desired_liked: desiredLiked,
    });
    if (error || !data || typeof data !== 'object') {
      return { ok: false, liked: desiredLiked };
    }
    const res = data as { ok?: boolean; liked?: boolean; likes?: number };
    return {
      ok: Boolean(res.ok),
      liked: typeof res.liked === 'boolean' ? res.liked : desiredLiked,
      likes: typeof res.likes === 'number' ? Math.max(0, Math.floor(res.likes)) : undefined,
    };
  } catch {
    return { ok: false, liked: desiredLiked };
  }
}

export async function commentCharacterInSupabase(
  characterId: string,
  newComment: CommentItem
): Promise<{ ok: boolean; comments?: CommentItem[]; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Chưa cấu hình Supabase.' };
  }
  try {
    const { data, error } = await supabase.rpc('add_character_comment', {
      p_character_id: toValidDocId(characterId, 'char'),
      p_comment_id: toValidDocId(newComment.id, 'cmt'),
      p_author: clampStr(newComment.author, 100) || 'Khách',
      p_content: clampStr(newComment.content, 2000) || '...',
      p_created_at: Math.floor(newComment.createdAt || Date.now()),
    });
    if (error) {
      return { ok: false, error: formatSupabaseWriteErrorVi(error) };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Không nhận được phản hồi từ Supabase.' };
    }
    const res = data as { ok?: boolean; comments?: CommentItem[]; error?: string };
    return {
      ok: Boolean(res.ok),
      comments: Array.isArray(res.comments) ? res.comments : undefined,
      error: res.ok ? undefined : res.error || 'Không thể lưu bình luận.',
    };
  } catch (err) {
    return { ok: false, error: formatSupabaseWriteErrorVi(err) };
  }
}

export async function submitArtworkToSupabase(art: Artwork): Promise<SupabaseActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Chưa cấu hình Supabase.' };
  }
  try {
    const safeImage = validateSafeImageValue(
      art.imageDataUrl,
      900000,
      art.characterName || 'Tranh'
    );
    if (!safeImage) {
      return { ok: false, error: 'Thiếu dữ liệu ảnh hợp lệ.' };
    }
    const cleanPin = art.deletePasscode ? clampStr(art.deletePasscode.trim(), 100) : null;
    const { data, error } = await supabase.rpc('submit_pending_artwork', {
      p_id: toValidDocId(art.id, 'art'),
      p_character_name: clampStr(art.characterName, 120) || 'Nhân vật',
      p_artist_name: clampStr(art.artistName, 120) || 'Họa sĩ',
      p_image_data_url: safeImage,
      p_note: art.note ? clampStr(art.note, 1000) : null,
      p_tags: (art.tags || []).slice(0, 15).map((t) => clampStr(t, 100)),
      p_client_created_at: Math.floor(art.createdAt || Date.now()),
      p_delete_passcode: cleanPin || null,
    });
    if (error) {
      return { ok: false, error: formatSupabaseWriteErrorVi(error) };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Không nhận được phản hồi từ Supabase.' };
    }
    const res = data as { ok?: boolean; error?: string };
    return res.ok
      ? { ok: true }
      : { ok: false, error: res.error || 'Không thể gửi tranh lên Supabase.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : formatSupabaseWriteErrorVi(err),
    };
  }
}

export async function deleteOwnArtworkInSupabase(
  artworkId: string,
  artistName: string,
  passcode: string
): Promise<SupabaseActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Chưa cấu hình Supabase.' };
  }
  try {
    const { data, error } = await supabase.rpc('delete_own_artwork', {
      p_artwork_id: toValidDocId(artworkId, 'art'),
      p_artist_name: clampStr(artistName.trim(), 120),
      p_passcode: clampStr(passcode.trim(), 100),
    });
    if (error) {
      return { ok: false, error: formatSupabaseWriteErrorVi(error) };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Không nhận được phản hồi từ máy chủ.' };
    }
    const res = data as { ok?: boolean; error?: string };
    if (res.ok) return { ok: true };

    const msg = (res.error || '').toLowerCase();
    if (msg.includes('incorrect pin')) {
      return { ok: false, error: 'Mã PIN xóa tranh không chính xác!' };
    }
    if (msg.includes('artist name does not match')) {
      return { ok: false, error: 'Tên Artist không trùng với tác giả bức tranh!' };
    }
    if (msg.includes('pin not configured')) {
      return { ok: false, error: 'Tranh này chưa có mã PIN trên máy chủ — chỉ Chủ tiệm mới có thể gỡ.' };
    }
    if (msg.includes('artwork not found')) {
      return { ok: false, error: 'Tranh không còn tồn tại trên máy chủ.' };
    }
    return { ok: false, error: res.error || 'Không thể xóa tranh.' };
  } catch (err) {
    return { ok: false, error: formatSupabaseWriteErrorVi(err) };
  }
}

export async function submitIdeaToSupabase(idea: IdeaSubmission): Promise<SupabaseActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Chưa cấu hình Supabase.' };
  }
  try {
    const { data, error } = await supabase.rpc('submit_public_idea', {
      p_id: toValidDocId(idea.id, 'idea'),
      p_title: clampStr(idea.title, 200) || 'Ý tưởng',
      p_content: clampStr(idea.content, 5000) || '...',
      p_author: idea.author ? clampStr(idea.author, 120) : null,
      p_postcard_style: idea.postcardStyle || 'classic',
      p_client_created_at: Math.floor(idea.createdAt || Date.now()),
    });
    if (error) {
      return { ok: false, error: formatSupabaseWriteErrorVi(error) };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Không nhận được phản hồi từ Supabase.' };
    }
    const res = data as { ok?: boolean; error?: string };
    return res.ok
      ? { ok: true }
      : { ok: false, error: res.error || 'Không thể gửi idea lên Supabase.' };
  } catch (err) {
    return { ok: false, error: formatSupabaseWriteErrorVi(err) };
  }
}

export async function likeIdeaInSupabase(
  ideaId: string,
  voterKey: string,
  desiredLiked: boolean = true
): Promise<SupabaseLikeResult> {
  if (!supabase || !isSupabaseConfigured) return { ok: false, liked: desiredLiked };
  try {
    const { data, error } = await supabase.rpc('toggle_idea_like', {
      p_idea_id: toValidDocId(ideaId, 'idea'),
      p_voter_key: toValidDocId(voterKey, 'vis'),
      p_desired_liked: desiredLiked,
    });
    if (error || !data || typeof data !== 'object') {
      return { ok: false, liked: desiredLiked };
    }
    const res = data as { ok?: boolean; liked?: boolean; likes?: number };
    return {
      ok: Boolean(res.ok),
      liked: typeof res.liked === 'boolean' ? res.liked : desiredLiked,
      likes: typeof res.likes === 'number' ? Math.max(0, Math.floor(res.likes)) : undefined,
    };
  } catch {
    return { ok: false, liked: desiredLiked };
  }
}

export function formatSupabaseWriteErrorVi(err: unknown): string {
  const parsed = parseSupabaseErrorMessage(err);
  if (parsed.isNotConfigured) {
    return 'Chưa cấu hình VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY — dữ liệu đang lưu cục bộ.';
  }
  if (parsed.isSchemaMissing) {
    return 'Chưa chạy SQL schema (001_initial_schema.sql) trong Supabase SQL Editor — dữ liệu đang lưu cục bộ.';
  }
  if (parsed.isRateLimited) {
    return 'Supabase đang giới hạn tần suất (Rate limit) — dữ liệu vẫn giữ an toàn trên máy.';
  }
  if (parsed.isPermissionDenied) {
    return 'Thiếu quyền ghi Supabase (RLS) — hãy kiểm tra tài khoản Email Admin đã xác nhận chưa.';
  }
  if (parsed.isOfflineOrNetwork) {
    return 'Đang mất kết nối mạng — thay đổi được giữ an toàn trên máy để đồng bộ lại.';
  }
  return 'Lưu lên Supabase chưa thành công — toàn bộ thay đổi đang được giữ an toàn trong localStorage.';
}
