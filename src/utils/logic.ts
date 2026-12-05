import {
  AnnouncementItem,
  AquariumSyncPayload,
  Artwork,
  Character,
  CharacterNote,
  CharacterNoteTopic,
  CommentItem,
  IdeaSubmission,
  PartnerProfile,
  RoleplayScenario,
} from '../types';

export const ADMIN_DEFAULT_PASSWORD = '527';

export const DEFAULT_PARTNERS: PartnerProfile[] = [
  {
    id: 'partner-1',
    name: 'Partner 1',
    avatarUrl: '',
    facebookUrl: '',
    discordUrl: '',
  },
  {
    id: 'partner-2',
    name: 'Partner 2',
    avatarUrl: '',
    facebookUrl: '',
    discordUrl: '',
  },
  {
    id: 'partner-3',
    name: 'Partner 3',
    avatarUrl: '',
    facebookUrl: '',
    discordUrl: '',
  },
];

export function checkAdminPassword(input: string): boolean {
  if (!input) return false;
  return input.trim() === ADMIN_DEFAULT_PASSWORD;
}

export function toggleFavoriteId(favorites: string[], id: string): string[] {
  if (favorites.includes(id)) {
    return favorites.filter(favId => favId !== id);
  }
  return [...favorites, id];
}

export const LIKED_CHARACTERS_STORAGE_KEY = 'fb_liked_character_ids';
export const LIKED_IDEAS_STORAGE_KEY = 'fb_liked_idea_ids';

export function incrementCharacterLikes(char: Character): Character {
  return {
    ...char,
    likes: (char.likes || 0) + 1,
  };
}

export function applyCharacterLikeDelta(char: Character, delta: -1 | 0 | 1): Character {
  return {
    ...char,
    likes: Math.max(0, Math.floor(Number(char.likes) || 0) + delta),
  };
}

export function toggleSingleLikeId(
  likedIds: string[],
  targetId: string
): { nextLikedIds: string[]; nextLiked: boolean; delta: 1 | -1 } {
  const alreadyLiked = likedIds.includes(targetId);
  if (alreadyLiked) {
    return {
      nextLikedIds: likedIds.filter((id) => id !== targetId),
      nextLiked: false,
      delta: -1,
    };
  }
  return {
    nextLikedIds: [...likedIds, targetId],
    nextLiked: true,
    delta: 1,
  };
}

export function sanitizeVisitorId(raw?: string | null): string {
  if (typeof raw !== 'string') return 'anonymous_visitor';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return cleaned.length >= 4 ? cleaned : 'anonymous_visitor';
}

export function reconcileVisitorVote(
  voters: string[],
  visitorId: string,
  desiredLiked?: boolean
): { nextVoters: string[]; likedNow: boolean; delta: -1 | 0 | 1 } {
  const cleanVisitor = sanitizeVisitorId(visitorId);
  const currentList = Array.isArray(voters) ? voters : [];
  const wasLiked = currentList.includes(cleanVisitor);
  const targetLiked = typeof desiredLiked === 'boolean' ? desiredLiked : true;

  if (targetLiked && !wasLiked) {
    return {
      nextVoters: [...currentList, cleanVisitor],
      likedNow: true,
      delta: 1,
    };
  }
  if (!targetLiked && wasLiked) {
    return {
      nextVoters: currentList.filter((id) => id !== cleanVisitor),
      likedNow: false,
      delta: -1,
    };
  }
  return {
    nextVoters: currentList,
    likedNow: wasLiked,
    delta: 0,
  };
}

export function isValidHttpUrl(value?: string | null): boolean {
  if (!value || !value.trim()) return false;
  const trimmed = value.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export const ALLOWED_RASTER_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export function isAllowedRasterImageFile(file?: { type?: string; name?: string } | null): boolean {
  if (!file) return false;
  const mime = (file.type || '').trim().toLowerCase();
  if (mime === 'image/svg+xml') return false;
  if ((ALLOWED_RASTER_IMAGE_MIMES as readonly string[]).includes(mime)) return true;
  if (!mime && typeof file.name === 'string') {
    return /\.(jpe?g|png|webp|gif)$/i.test(file.name.trim());
  }
  return false;
}

export function isUploadedImageDataUrl(value?: string | null): boolean {
  if (!value || !value.trim()) return false;
  const trimmed = value.trim();
  if (/^data:image\/svg\+xml/i.test(trimmed)) return false;
  return trimmed.startsWith('data:image/');
}

export function isValidImageSource(value?: string | null): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  if (/^data:image\/svg\+xml/i.test(trimmed)) return false;
  return (
    trimmed.startsWith('data:image/') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

export function getNextBannerIndex(currentIndex: number, total: number): number {
  if (total <= 0) return 0;
  const safeCurrent = ((currentIndex % total) + total) % total;
  return (safeCurrent + 1) % total;
}

export interface SthAboutCharSummary {
  key: string;
  name: string;
  tags: string[];
  description?: string;
  notesCount: number;
  loreCount: number;
  dailyCount: number;
  funfactCount: number;
}

export function buildSthAboutCharSummaries(
  characters: Character[],
  notes: Array<{
    characterId: string;
    characterName: string;
    topic?: CharacterNoteTopic;
  }>
): SthAboutCharSummary[] {
  const map = new Map<string, SthAboutCharSummary>();

  characters.forEach((c) => {
    const cleanName = (c.name || '').trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: cleanName,
        tags: c.tags || [],
        description: c.description,
        notesCount: 0,
        loreCount: 0,
        dailyCount: 0,
        funfactCount: 0,
      });
    }
  });

  notes.forEach((n) => {
    const cleanName = (n.characterName || '').trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: cleanName,
        tags: [],
        notesCount: 0,
        loreCount: 0,
        dailyCount: 0,
        funfactCount: 0,
      });
    }
    const entry = map.get(key)!;
    entry.notesCount += 1;
    if (n.topic === 'lore') entry.loreCount += 1;
    else if (n.topic === 'daily') entry.dailyCount += 1;
    else if (n.topic === 'funfact') entry.funfactCount += 1;
  });

  return Array.from(map.values());
}

export function validateCharacterInput(
  name: string,
  storyOrUrl?: string,
  googleAiUrl?: string
): { valid: boolean; error?: string } {
  if (!name || !name.trim()) {
    return { valid: false, error: 'Tên nhân vật không được để trống' };
  }
  if (googleAiUrl && googleAiUrl.trim() && !isValidHttpUrl(googleAiUrl)) {
    return { valid: false, error: 'Link GG AI phải bắt đầu bằng http:// hoặc https://' };
  }
  if (storyOrUrl && storyOrUrl.trim().startsWith('www.')) {
    return { valid: false, error: 'Link cốt truyện phải bắt đầu bằng http:// hoặc https://' };
  }
  return { valid: true };
}

export function validateArtworkInput(
  characterName: string,
  artistName: string,
  imageDataUrl: string,
  deletePasscode?: string
): { valid: boolean; error?: string } {
  if (!characterName || !characterName.trim()) {
    return { valid: false, error: 'Tên nhân vật không được để trống' };
  }
  if (!artistName || !artistName.trim()) {
    return { valid: false, error: 'Tên họa nô (artist) không được để trống' };
  }
  const trimmedImg = (imageDataUrl || '').trim();
  const isValidImage =
    (!/^data:image\/svg\+xml/i.test(trimmedImg) && trimmedImg.startsWith('data:image/')) ||
    (trimmedImg.startsWith('/') && !trimmedImg.startsWith('//'));
  if (!isValidImage) {
    return {
      valid: false,
      error: 'Chỉ nhận tệp ảnh tải trực tiếp lên (JPG, PNG, WebP, GIF), không dùng SVG hay link ngoài.',
    };
  }
  if (deletePasscode !== undefined && !deletePasscode.trim()) {
    return { valid: false, error: 'Vui lòng nhập ký hiệu xóa tranh (mật mã / PIN cá nhân)' };
  }
  return { valid: true };
}

export function validateRoleplayScenarioInput(
  title: string,
  prompt: string
): { valid: boolean; error?: string } {
  if (!title || !title.trim()) {
    return { valid: false, error: 'Tiêu đề kịch bản không được để trống' };
  }
  if (!prompt || !prompt.trim()) {
    return { valid: false, error: 'Nội dung kịch bản roleplay không được để trống' };
  }
  return { valid: true };
}

export function validateCharacterNoteInput(
  characterName: string,
  title: string,
  content: string,
  imageUrl?: string
): { valid: boolean; error?: string } {
  if (!characterName || !characterName.trim()) {
    return { valid: false, error: 'Vui lòng chọn hoặc nhập tên nhân vật' };
  }
  if (!title || !title.trim()) {
    return { valid: false, error: 'Tiêu đề bài viết không được để trống' };
  }
  if (!content || !content.trim()) {
    return { valid: false, error: 'Nội dung bài viết không được để trống' };
  }
  if (imageUrl && imageUrl.trim() && !isValidImageSource(imageUrl)) {
    return {
      valid: false,
      error: 'Chỉ nhận tệp ảnh tải trực tiếp lên từ thiết bị, không dùng link ảnh ngoài.',
    };
  }
  return { valid: true };
}

export function validatePartnerProfile(
  name: string,
  avatarUrl?: string,
  facebookUrl?: string,
  discordUrl?: string
): { valid: boolean; error?: string } {
  if (!name || !name.trim()) {
    return { valid: false, error: 'Tên Partner không được để trống' };
  }
  if (avatarUrl && avatarUrl.trim() && !isValidImageSource(avatarUrl)) {
    return {
      valid: false,
      error: 'Avatar chỉ nhận tệp ảnh tải trực tiếp lên từ thiết bị, không dùng link ảnh ngoài.',
    };
  }
  if (facebookUrl && facebookUrl.trim() && !isValidHttpUrl(facebookUrl)) {
    return { valid: false, error: 'Link Facebook phải bắt đầu bằng http:// hoặc https://' };
  }
  if (discordUrl && discordUrl.trim() && !isValidHttpUrl(discordUrl)) {
    return { valid: false, error: 'Link Discord phải bắt đầu bằng http:// hoặc https://' };
  }
  return { valid: true };
}

export function normalizePartnersList(raw?: unknown): PartnerProfile[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_PARTNERS.map((p) => ({ ...p }));
  }
  return DEFAULT_PARTNERS.map((fallback, idx) => {
    const candidate = raw[idx];
    if (!candidate || typeof candidate !== 'object') {
      return { ...fallback };
    }
    const rec = candidate as Record<string, unknown>;
    const cleanName = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : fallback.name;
    const resolvedId = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : fallback.id;
    const supportsDiscord = idx !== 2 && resolvedId !== 'partner-3' && fallback.id !== 'partner-3';
    return {
      id: resolvedId,
      name: cleanName,
      avatarUrl: typeof rec.avatarUrl === 'string' ? rec.avatarUrl.trim() : '',
      facebookUrl: typeof rec.facebookUrl === 'string' ? rec.facebookUrl.trim() : '',
      discordUrl: supportsDiscord && typeof rec.discordUrl === 'string' ? rec.discordUrl.trim() : '',
    };
  });
}

export function normalizeTagsList(rawTags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  rawTags.forEach((raw) => {
    const clean = raw.trim().replace(/^#/, '');
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  });
  return result;
}

export function canDeleteArtwork(
  artwork: { artistName: string; deletePasscode?: string },
  enteredArtistName: string,
  enteredPasscode: string,
  isAdmin: boolean = false
): boolean {
  if (isAdmin) return true;
  if (!enteredArtistName || !enteredArtistName.trim()) return false;
  if (!enteredPasscode || !enteredPasscode.trim()) return false;
  const isArtistMatch =
    enteredArtistName.trim().toLowerCase() === artwork.artistName.trim().toLowerCase();
  if (!isArtistMatch) return false;
  if (artwork.deletePasscode && artwork.deletePasscode.trim()) {
    return enteredPasscode.trim() === artwork.deletePasscode.trim();
  }
  // When local passcode is absent (e.g. artwork loaded from Supabase), allow submission to server RPC
  // as long as the artist entered a non-empty PIN for server-side SHA-256 verification.
  return true;
}

export function validateIdeaInput(title: string, content: string): { valid: boolean; error?: string } {
  if (!title || !title.trim()) {
    return { valid: false, error: 'Tiêu đề ý tưởng không được để trống' };
  }
  if (!content || !content.trim()) {
    return { valid: false, error: 'Nội dung ý tưởng không được để trống' };
  }
  return { valid: true };
}

export function validateIdeaLetterContent(content: string): { valid: boolean; error?: string } {
  if (!content || !content.trim()) {
    return { valid: false, error: 'Hãy viết nội dung idea lên lá thư trước khi gửi nhé!' };
  }
  if (content.trim().length > 5000) {
    return { valid: false, error: 'Nội dung idea tối đa 5000 ký tự.' };
  }
  return { valid: true };
}

export function deriveIdeaTitle(content: string): string {
  const firstLine = content
    .trim()
    .split(/\r?\n/)[0]
    ?.trim();
  if (!firstLine) return 'Idea';
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
}

export function mergeIdeasLists<T extends { id: string; createdAt: number }>(
  primary: T[],
  secondary: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of secondary) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  for (const item of primary) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function calculateNextSongIndex(currentIndex: number, totalSongs: number, loop: boolean = true): number {
  if (totalSongs <= 0) return 0;
  const next = currentIndex + 1;
  if (next >= totalSongs) {
    return loop ? 0 : currentIndex;
  }
  return next;
}

export function getSpotifyEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:spotify\.com(?:\/intl-[a-z]+)?\/(track|album|playlist|episode)\/|spotify:(track|album|playlist|episode):)([a-zA-Z0-9]+)/
  );
  if (match) {
    const type = match[1] || match[2];
    const id = match[3];
    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
  }
  return null;
}

export function isSpotifyUrl(url?: string | null): boolean {
  return !!getSpotifyEmbedUrl(url);
}

export async function fetchSpotifyMetadata(url: string): Promise<{ title?: string; artist?: string } | null> {
  if (!isSpotifyUrl(url)) return null;
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url.trim())}`);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: data.title || undefined,
      artist: data.author_name || undefined,
    };
  } catch {
    return null;
  }
}

export function hasValidPreview(song?: { previewUrl?: string | null } | null): boolean {
  return !!(song && song.previewUrl && song.previewUrl.trim().length > 0);
}

export function preserveResolvedSongPreviews<
  T extends { id: string; url?: string; title?: string; previewUrl?: string | null }
>(nextSongs: T[], prevSongs: T[]): T[] {
  if (!Array.isArray(nextSongs) || nextSongs.length === 0 || !Array.isArray(prevSongs) || prevSongs.length === 0) {
    return nextSongs;
  }
  const byId = new Map<string, string>();
  const byUrl = new Map<string, string>();
  for (const prev of prevSongs) {
    if (hasValidPreview(prev)) {
      const preview = prev.previewUrl!.trim();
      if (prev.id) byId.set(prev.id, preview);
      if (prev.url && prev.url.trim()) byUrl.set(prev.url.trim(), preview);
    }
  }
  return nextSongs.map((song) => {
    if (hasValidPreview(song)) return song;
    const matched =
      (song.id && byId.get(song.id)) ||
      (song.url && byUrl.get(song.url.trim())) ||
      undefined;
    return matched ? { ...song, previewUrl: matched } : song;
  });
}

export function getDirectAudioUrl(
  song?: { url?: string | null; previewUrl?: string | null } | null
): string {
  if (!song) return '';
  if (song.previewUrl && song.previewUrl.trim()) {
    return song.previewUrl.trim();
  }
  const rawUrl = (song.url || '').trim();
  if (!rawUrl) return '';
  if (isSpotifyUrl(rawUrl) || rawUrl.includes('open.spotify.com')) {
    return '';
  }
  return rawUrl;
}

export function calculatePrevSongIndex(currentIndex: number, totalSongs: number, loop: boolean = true): number {
  if (totalSongs <= 0) return 0;
  const prev = currentIndex - 1;
  if (prev < 0) {
    return loop ? totalSongs - 1 : 0;
  }
  return prev;
}

export function findNextAvailablePreviewIndex(
  currentIndex: number,
  playlist: Array<{ previewUrl?: string | null }>,
  direction: 'next' | 'prev' = 'next'
): number {
  if (!playlist || playlist.length === 0) return 0;
  const total = playlist.length;
  const step = direction === 'next' ? 1 : -1;

  for (let i = 1; i <= total; i++) {
    const candidateIdx = (currentIndex + step * i + total * 10) % total;
    if (hasValidPreview(playlist[candidateIdx])) {
      return candidateIdx;
    }
  }

  return currentIndex;
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function calculateScaledDimensions(
  width: number,
  height: number,
  maxDimension: number = 1200
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1 };
  }
  if (maxDimension <= 0 || (width <= maxDimension && height <= maxDimension)) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  if (width >= height) {
    return {
      width: maxDimension,
      height: Math.max(1, Math.round((height * maxDimension) / width)),
    };
  }
  return {
    width: Math.max(1, Math.round((width * maxDimension) / height)),
    height: maxDimension,
  };
}

export function sortCharactersByLikes(characters: Character[]): Character[] {
  return [...characters].sort((a, b) => {
    const likesDiff = (b.likes || 0) - (a.likes || 0);
    if (likesDiff !== 0) return likesDiff;
    return (a.name || '').localeCompare(b.name || '', 'vi');
  });
}

export function splitLeaderboardPodium(characters: Character[]): {
  top3: Character[];
  rest: Character[];
} {
  const sorted = sortCharactersByLikes(characters);
  return {
    top3: sorted.slice(0, 3),
    rest: sorted.slice(3),
  };
}

export function splitMostLovedRows(characters: Character[]): {
  topRow: Character[];
  bottomRow: Character[];
  extra: Character[];
} {
  const sorted = sortCharactersByLikes(characters);
  return {
    topRow: sorted.slice(0, 3),
    bottomRow: sorted.slice(3, 7),
    extra: sorted.slice(7),
  };
}

export function incrementIdeaLikes(idea: IdeaSubmission): IdeaSubmission {
  return {
    ...idea,
    likes: Math.max(0, Math.floor(Number(idea.likes) || 0)) + 1,
  };
}

export function applyIdeaLikeDelta(idea: IdeaSubmission, delta: -1 | 0 | 1): IdeaSubmission {
  return {
    ...idea,
    likes: Math.max(0, Math.floor(Number(idea.likes) || 0) + delta),
  };
}

export function validateAdminIdeaComment(content: string): { valid: boolean; error?: string } {
  const trimmed = (content || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Vui lòng nhập nội dung bình luận trước khi lưu.' };
  }
  if (trimmed.length > 2000) {
    return { valid: false, error: 'Bình luận tối đa 2000 ký tự.' };
  }
  return { valid: true };
}

export function appendAdminCommentToIdea(
  idea: IdeaSubmission,
  author: string,
  content: string,
  createdAt: number = Date.now()
): IdeaSubmission {
  const existingComments = Array.isArray(idea.adminComments) ? idea.adminComments : [];
  const nextComment: CommentItem = {
    id: `icmt_${createdAt}_${Math.random().toString(36).slice(2, 6)}`,
    author: author.trim() || 'Chủ Web',
    content: content.trim(),
    createdAt,
  };
  return {
    ...idea,
    adminComments: [...existingComments, nextComment],
  };
}

export function normalizeCharacterDescription(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 2000);
}

export function normalizeCharacterAdminNote(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 300);
}

export function updateCharacterAdminNoteInList(
  characters: Character[],
  charId: string,
  rawNote: string
): Character[] {
  const cleanNote = normalizeCharacterAdminNote(rawNote);
  return characters.map((char) =>
    char.id === charId
      ? {
          ...char,
          adminNote: cleanNote || undefined,
        }
      : char
  );
}

export function updateCharacterCopyInList(
  characters: Character[],
  charId: string,
  rawDescription: string,
  rawNote: string
): Character[] {
  const cleanDesc = normalizeCharacterDescription(rawDescription);
  const cleanNote = normalizeCharacterAdminNote(rawNote);
  return characters.map((char) =>
    char.id === charId
      ? {
          ...char,
          description: cleanDesc || undefined,
          adminNote: cleanNote || undefined,
        }
      : char
  );
}

export const MAX_SAVED_ANNOUNCEMENTS = 50;

export function normalizeAnnouncementHistory(raw: unknown): AnnouncementItem[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, AnnouncementItem>();
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const content = typeof rec.content === 'string' ? rec.content.trim().slice(0, 2000) : '';
    if (!content) continue;
    const rawId = typeof rec.id === 'string' ? rec.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) : '';
    const id = rawId || `ann_${i}_${Date.now()}`;
    const createdAt =
      typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt) && rec.createdAt >= 0
        ? Math.floor(rec.createdAt)
        : Date.now();
    const existing = map.get(id);
    if (!existing || createdAt >= existing.createdAt) {
      map.set(id, { id, content, createdAt });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_SAVED_ANNOUNCEMENTS);
}

export function addSavedAnnouncement(
  history: AnnouncementItem[],
  rawContent: string,
  now: number = Date.now()
): AnnouncementItem[] {
  const cleanContent = typeof rawContent === 'string' ? rawContent.trim().slice(0, 2000) : '';
  if (!cleanContent) return history;

  const safeNow = Number.isFinite(now) && now >= 0 ? Math.floor(now) : Date.now();
  const existingIdx = history.findIndex((item) => item.content.trim() === cleanContent);

  if (existingIdx !== -1) {
    const updatedItem: AnnouncementItem = {
      ...history[existingIdx],
      content: cleanContent,
      createdAt: safeNow,
    };
    return [updatedItem, ...history.filter((_, idx) => idx !== existingIdx)].slice(
      0,
      MAX_SAVED_ANNOUNCEMENTS
    );
  }

  const newItem: AnnouncementItem = {
    id: `ann_${safeNow}_${Math.random().toString(36).slice(2, 6)}`,
    content: cleanContent,
    createdAt: safeNow,
  };
  return [newItem, ...history].slice(0, MAX_SAVED_ANNOUNCEMENTS);
}

export function removeSavedAnnouncement(
  history: AnnouncementItem[],
  id: string
): AnnouncementItem[] {
  return history.filter((item) => item.id !== id);
}

export function getMostLovedNameSizeClass(name: string, isTopRow: boolean): string {
  const len = typeof name === 'string' ? name.trim().length : 0;
  if (len <= 12) {
    return isTopRow ? 'text-[10.5px] sm:text-[15.5px]' : 'text-[9.2px] sm:text-[14px]';
  }
  if (len <= 24) {
    return isTopRow ? 'text-[9.5px] sm:text-[13px]' : 'text-[8.5px] sm:text-[11.5px]';
  }
  if (len <= 42) {
    return isTopRow ? 'text-[8.5px] sm:text-[11px]' : 'text-[7.8px] sm:text-[9.8px]';
  }
  return isTopRow ? 'text-[7.8px] sm:text-[9.8px]' : 'text-[7.2px] sm:text-[8.8px]';
}

export function getMostLovedExtraNameSizeClass(name: string): string {
  const len = typeof name === 'string' ? name.trim().length : 0;
  if (len <= 24) return 'text-[11px] sm:text-xs';
  if (len <= 48) return 'text-[10px] sm:text-[11px]';
  return 'text-[9.5px] sm:text-[10.5px]';
}

export const PENDING_SYNC_STORAGE_KEY = 'fb_pending_firestore_sync_v1';

export type PendingConfigKey =
  | 'announcement'
  | 'announcementHistory'
  | 'defaultTags'
  | 'connectLinks'
  | 'partners'
  | 'siteTitles';

export interface PendingSyncState {
  characterIds: string[];
  deletedCharacterIds: string[];
  scenarioIds: string[];
  deletedScenarioIds: string[];
  noteIds: string[];
  deletedNoteIds: string[];
  artworkIds: string[];
  deletedArtworkIds: string[];
  ideaIds: string[];
  deletedIdeaIds: string[];
  dirtyConfigKeys: PendingConfigKey[];
  playlistDirty: boolean;
}

export function createEmptyPendingSyncState(): PendingSyncState {
  return {
    characterIds: [],
    deletedCharacterIds: [],
    scenarioIds: [],
    deletedScenarioIds: [],
    noteIds: [],
    deletedNoteIds: [],
    artworkIds: [],
    deletedArtworkIds: [],
    ideaIds: [],
    deletedIdeaIds: [],
    dirtyConfigKeys: [],
    playlistDirty: false,
  };
}

function uniqueStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

const VALID_CONFIG_KEYS = new Set<PendingConfigKey>([
  'announcement',
  'announcementHistory',
  'defaultTags',
  'connectLinks',
  'partners',
  'siteTitles',
]);

export function normalizePendingSyncState(raw: unknown): PendingSyncState {
  if (!raw || typeof raw !== 'object') return createEmptyPendingSyncState();
  const rec = raw as Record<string, unknown>;
  return {
    characterIds: uniqueStringArray(rec.characterIds),
    deletedCharacterIds: uniqueStringArray(rec.deletedCharacterIds),
    scenarioIds: uniqueStringArray(rec.scenarioIds),
    deletedScenarioIds: uniqueStringArray(rec.deletedScenarioIds),
    noteIds: uniqueStringArray(rec.noteIds),
    deletedNoteIds: uniqueStringArray(rec.deletedNoteIds),
    artworkIds: uniqueStringArray(rec.artworkIds),
    deletedArtworkIds: uniqueStringArray(rec.deletedArtworkIds),
    ideaIds: uniqueStringArray(rec.ideaIds),
    deletedIdeaIds: uniqueStringArray(rec.deletedIdeaIds),
    dirtyConfigKeys: uniqueStringArray(rec.dirtyConfigKeys).filter((k): k is PendingConfigKey =>
      VALID_CONFIG_KEYS.has(k as PendingConfigKey)
    ),
    playlistDirty: Boolean(rec.playlistDirty),
  };
}

export function hasAnyPendingSync(pending: PendingSyncState): boolean {
  return (
    pending.characterIds.length > 0 ||
    pending.deletedCharacterIds.length > 0 ||
    pending.scenarioIds.length > 0 ||
    pending.deletedScenarioIds.length > 0 ||
    pending.noteIds.length > 0 ||
    pending.deletedNoteIds.length > 0 ||
    pending.artworkIds.length > 0 ||
    pending.deletedArtworkIds.length > 0 ||
    pending.ideaIds.length > 0 ||
    pending.deletedIdeaIds.length > 0 ||
    pending.dirtyConfigKeys.length > 0 ||
    pending.playlistDirty
  );
}

export function countPendingSyncItems(pending: PendingSyncState): number {
  return (
    pending.characterIds.length +
    pending.deletedCharacterIds.length +
    pending.scenarioIds.length +
    pending.deletedScenarioIds.length +
    pending.noteIds.length +
    pending.deletedNoteIds.length +
    pending.artworkIds.length +
    pending.deletedArtworkIds.length +
    pending.ideaIds.length +
    pending.deletedIdeaIds.length +
    pending.dirtyConfigKeys.length +
    (pending.playlistDirty ? 1 : 0)
  );
}

export function subtractPendingSyncState(
  current: PendingSyncState,
  flushed: PendingSyncState,
  options?: { keepPlaylistDirty?: boolean }
): PendingSyncState {
  const removeFrom = (list: string[], removeList: string[]): string[] => {
    if (removeList.length === 0) return list;
    const removeSet = new Set(removeList);
    return list.filter((item) => !removeSet.has(item));
  };
  const removeKeys = new Set(flushed.dirtyConfigKeys);

  return normalizePendingSyncState({
    characterIds: removeFrom(current.characterIds, flushed.characterIds),
    deletedCharacterIds: removeFrom(current.deletedCharacterIds, flushed.deletedCharacterIds),
    scenarioIds: removeFrom(current.scenarioIds, flushed.scenarioIds),
    deletedScenarioIds: removeFrom(current.deletedScenarioIds, flushed.deletedScenarioIds),
    noteIds: removeFrom(current.noteIds, flushed.noteIds),
    deletedNoteIds: removeFrom(current.deletedNoteIds, flushed.deletedNoteIds),
    artworkIds: removeFrom(current.artworkIds, flushed.artworkIds),
    deletedArtworkIds: removeFrom(current.deletedArtworkIds, flushed.deletedArtworkIds),
    ideaIds: removeFrom(current.ideaIds, flushed.ideaIds),
    deletedIdeaIds: removeFrom(current.deletedIdeaIds, flushed.deletedIdeaIds),
    dirtyConfigKeys: current.dirtyConfigKeys.filter((k) => !removeKeys.has(k)),
    playlistDirty: options?.keepPlaylistDirty
      ? current.playlistDirty
      : current.playlistDirty && !flushed.playlistDirty,
  });
}

export function bootstrapUnsyncedLocalPending(
  currentPending: PendingSyncState,
  localPayload: Pick<
    AquariumSyncPayload,
    'characters' | 'roleplayScenarios' | 'characterNotes' | 'artworks'
  >,
  lastSyncedAt: number
): PendingSyncState {
  if (lastSyncedAt > 0 || hasAnyPendingSync(currentPending)) {
    return currentPending;
  }
  const hasLocalItems =
    localPayload.characters.length > 0 ||
    localPayload.roleplayScenarios.length > 0 ||
    localPayload.characterNotes.length > 0 ||
    localPayload.artworks.length > 0;
  if (!hasLocalItems) {
    return currentPending;
  }
  return normalizePendingSyncState({
    ...currentPending,
    characterIds: localPayload.characters.map((c) => c.id),
    scenarioIds: localPayload.roleplayScenarios.map((s) => s.id),
    noteIds: localPayload.characterNotes.map((n) => n.id),
    artworkIds: localPayload.artworks.map((a) => a.id),
  });
}

export function mergeCommentsById(
  primary: CommentItem[] = [],
  secondary: CommentItem[] = []
): CommentItem[] {
  const map = new Map<string, CommentItem>();
  for (const item of [...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])]) {
    if (!item || typeof item !== 'object' || !item.id) continue;
    map.set(item.id, item);
  }
  return Array.from(map.values())
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
    .slice(-100);
}

export function mergeCollectionWithPending<T extends { id: string; createdAt?: number }>(
  remoteList: T[],
  localList: T[],
  pendingUpsertIds: string[] = [],
  pendingDeleteIds: string[] = [],
  mergeItem?: (remoteItem: T, localItem: T) => T
): T[] {
  const deletedSet = new Set(pendingDeleteIds);
  const upsertSet = new Set(pendingUpsertIds);
  const map = new Map<string, T>();

  for (const remoteItem of remoteList) {
    if (!remoteItem?.id || deletedSet.has(remoteItem.id)) continue;
    map.set(remoteItem.id, remoteItem);
  }

  for (const localItem of localList) {
    if (!localItem?.id || deletedSet.has(localItem.id)) continue;
    if (!upsertSet.has(localItem.id)) continue;
    const existingRemote = map.get(localItem.id);
    if (existingRemote && mergeItem) {
      map.set(localItem.id, mergeItem(existingRemote, localItem));
    } else {
      map.set(localItem.id, localItem);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );
}

export function mergeCharactersForSync(
  remoteChars: Character[],
  localChars: Character[],
  pendingUpsertIds: string[] = [],
  pendingDeleteIds: string[] = []
): Character[] {
  return mergeCollectionWithPending(
    remoteChars,
    localChars,
    pendingUpsertIds,
    pendingDeleteIds,
    (remoteChar, localChar) => ({
      ...localChar,
      likes: Math.max(
        Math.max(0, Math.floor(Number(remoteChar.likes) || 0)),
        Math.max(0, Math.floor(Number(localChar.likes) || 0))
      ),
      comments: mergeCommentsById(remoteChar.comments, localChar.comments),
      createdAt: Math.min(remoteChar.createdAt || Date.now(), localChar.createdAt || Date.now()),
    })
  );
}

export function mergeAquariumPayloadWithRemote(
  remote: AquariumSyncPayload,
  local: AquariumSyncPayload,
  pending: PendingSyncState
): AquariumSyncPayload {
  const dirtyConfig = new Set(pending.dirtyConfigKeys);

  const mergedCharacters = mergeCharactersForSync(
    remote.characters,
    local.characters,
    pending.characterIds,
    pending.deletedCharacterIds
  );

  const mergedScenarios = mergeCollectionWithPending<RoleplayScenario>(
    remote.roleplayScenarios,
    local.roleplayScenarios,
    pending.scenarioIds,
    pending.deletedScenarioIds
  );

  const mergedNotes = mergeCollectionWithPending<CharacterNote>(
    remote.characterNotes,
    local.characterNotes,
    pending.noteIds,
    pending.deletedNoteIds
  );

  const mergedArtworks = mergeCollectionWithPending<Artwork>(
    remote.artworks,
    local.artworks,
    pending.artworkIds,
    pending.deletedArtworkIds
  );

  const deletedIdeas = new Set(pending.deletedIdeaIds);
  const mergedIdeas = mergeCollectionWithPending<IdeaSubmission>(
    remote.submittedIdeas,
    local.submittedIdeas,
    pending.ideaIds,
    pending.deletedIdeaIds,
    (remoteIdea, localIdea) => ({
      ...remoteIdea,
      ...localIdea,
      likes: Math.max(remoteIdea.likes || 0, localIdea.likes || 0),
      adminComments: mergeCommentsById(remoteIdea.adminComments, localIdea.adminComments),
    })
  ).filter((item) => !deletedIdeas.has(item.id));

  return {
    characters: mergedCharacters,
    roleplayScenarios: mergedScenarios,
    characterNotes: mergedNotes,
    artworks: mergedArtworks,
    submittedIdeas: mergedIdeas,
    defaultTags: dirtyConfig.has('defaultTags') ? local.defaultTags : remote.defaultTags,
    connectLinks: dirtyConfig.has('connectLinks') ? local.connectLinks : remote.connectLinks,
    partners: normalizePartnersList(dirtyConfig.has('partners') ? local.partners : remote.partners),
    siteTitles: dirtyConfig.has('siteTitles') ? local.siteTitles : remote.siteTitles,
    announcement: dirtyConfig.has('announcement') ? local.announcement : remote.announcement,
    announcementHistory: dirtyConfig.has('announcementHistory')
      ? normalizeAnnouncementHistory(local.announcementHistory)
      : normalizeAnnouncementHistory(remote.announcementHistory),
    webMusic: pending.playlistDirty ? local.webMusic : remote.webMusic,
  };
}


