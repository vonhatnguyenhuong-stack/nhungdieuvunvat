import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  Query,
  query,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseAdminUser,
  OperationType,
} from '../firebase';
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

function timestampToMillis(val: unknown, fallback?: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0) {
    return fallback;
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val;
  }
  return Date.now();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(input)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

function isPermissionDeniedError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return msg.includes('missing or insufficient permissions') || msg.includes('permission_denied') || msg.includes('permission-denied');
}

async function getDocPreferServer(
  ref: DocumentReference<DocumentData>
): Promise<DocumentSnapshot<DocumentData>> {
  try {
    return await getDocFromServer(ref);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw error;
    }
    return await getDoc(ref);
  }
}

async function getDocsPreferServer(
  q: Query<DocumentData>
): Promise<QuerySnapshot<DocumentData>> {
  try {
    return await getDocsFromServer(q);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      throw error;
    }
    return await getDocs(q);
  }
}

function sanitizeSongsForFirestore(songs: PlaylistItem[]): PlaylistItem[] {
  return songs.slice(0, 500).map((s, idx) =>
    stripUndefined({
      id: toValidDocId(s.id, `song_${idx + 1}`),
      title: clampStr(s.title, 200) || `Bài hát ${idx + 1}`,
      artist: s.artist ? clampStr(s.artist, 120) : undefined,
      url: clampStr(s.url, 600),
      lyrics: s.lyrics ? clampStr(s.lyrics, 8000) : undefined,
      previewUrl: s.previewUrl ? clampStr(s.previewUrl, 600) : s.previewUrl === null ? null : undefined,
    })
  );
}

function sanitizePartnersForFirestore(partners: PartnerProfile[] | undefined): PartnerProfile[] {
  return normalizePartnersList(partners)
    .slice(0, 10)
    .map((p, idx) =>
      stripUndefined({
        id: toValidDocId(p.id, `partner_${idx + 1}`),
        name: clampStr(p.name, 120) || `Partner ${idx + 1}`,
        avatarUrl: clampStr(p.avatarUrl, 400000),
        facebookUrl: clampStr(p.facebookUrl, 500),
        discordUrl: clampStr(p.discordUrl, 500),
      })
    );
}

function sanitizeConnectLinksForFirestore(links: ConnectLinks): ConnectLinks {
  return {
    facebook: clampStr(links?.facebook, 500),
    discord: clampStr(links?.discord, 500),
    forms: clampStr(links?.forms, 500),
    ngl: clampStr(links?.ngl, 500),
  };
}

function sanitizeSiteTitlesForFirestore(titles: Record<string, string>): Record<string, string> {
  const merged = mergeSiteTitles(titles);
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(merged)) {
    out[key] = clampStr(val, 500);
  }
  return out;
}

function sanitizeAnnouncementHistoryForFirestore(items?: AnnouncementItem[]): AnnouncementItem[] {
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

function sanitizeCommentsForFirestore(comments: CommentItem[]): CommentItem[] {
  return (Array.isArray(comments) ? comments : []).slice(-100).map((c, idx) => ({
    id: toValidDocId(c.id, `cmt_${idx}`),
    author: clampStr(c.author, 100) || 'Khách',
    content: clampStr(c.content, 2000) || '...',
    createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
  }));
}

export async function checkFirestoreAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isFirebaseAdminUser(user)) return true;
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDocPreferServer(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export async function ensureFirebaseUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = clampStr(user.displayName || user.email.split('@')[0], 120) || 'Member';
    const photoURL = user.photoURL ? clampStr(user.photoURL, 600) : undefined;
    if (!snap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          uid: toValidDocId(user.uid, 'uid'),
          displayName,
          email: clampStr(user.email, 200),
          photoURL,
          role: 'member',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          displayName,
          photoURL: photoURL ?? '',
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapDocToCharacter(data: Record<string, unknown>, docId: string): Character {
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    name: String(data.name || ''),
    tags: Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string') : [],
    description:
      typeof data.description === 'string' && data.description.trim() ? data.description : undefined,
    adminNote:
      typeof data.adminNote === 'string' && data.adminNote.trim() ? data.adminNote.trim() : undefined,
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    googleAiUrl: typeof data.googleAiUrl === 'string' && data.googleAiUrl ? data.googleAiUrl : undefined,
    storyUrl: typeof data.storyUrl === 'string' && data.storyUrl ? data.storyUrl : undefined,
    story: String(data.story || ''),
    likes: typeof data.likes === 'number' ? Math.max(0, Math.floor(data.likes)) : 0,
    comments: Array.isArray(data.comments) ? (data.comments as CommentItem[]) : [],
    playlist: Array.isArray(data.playlist) && data.playlist.length > 0 ? sanitizeSongsForFirestore(data.playlist as PlaylistItem[]) : undefined,
    createdAt: timestampToMillis(data.createdAt, data.clientCreatedAt),
  };
}

function mapDocToScenario(data: Record<string, unknown>, docId: string): RoleplayScenario {
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    title: String(data.title || ''),
    prompt: String(data.prompt || ''),
    mood: typeof data.mood === 'string' && data.mood.trim() ? data.mood : undefined,
    createdAt: timestampToMillis(data.createdAt, data.clientCreatedAt),
  };
}

function mapDocToNote(data: Record<string, unknown>, docId: string): CharacterNote {
  const topic = data.topic;
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    characterId: String(data.characterId || ''),
    characterName: String(data.characterName || ''),
    topic: topic === 'lore' || topic === 'daily' || topic === 'funfact' ? topic : undefined,
    title: String(data.title || ''),
    content: String(data.content || ''),
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    createdAt: timestampToMillis(data.createdAt, data.clientCreatedAt),
    updatedAt: timestampToMillis(data.updatedAt, data.clientCreatedAt),
  };
}

function mapDocToArtwork(data: Record<string, unknown>, docId: string): Artwork {
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    characterName: String(data.characterName || ''),
    artistName: String(data.artistName || ''),
    imageDataUrl: String(data.imageDataUrl || ''),
    note: typeof data.note === 'string' && data.note.trim() ? data.note : undefined,
    tags: Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string') : [],
    status: data.status === 'pending' ? 'pending' : 'approved',
    createdAt: timestampToMillis(data.createdAt, data.clientCreatedAt),
  };
}

function mapDocToIdea(data: Record<string, unknown>, docId: string): IdeaSubmission {
  const style = data.postcardStyle;
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    title: String(data.title || ''),
    content: String(data.content || ''),
    author: typeof data.author === 'string' && data.author.trim() ? data.author : undefined,
    postcardStyle:
      style === 'classic' || style === 'botanical' || style === 'starlight' ? style : undefined,
    likes: typeof data.likes === 'number' ? Math.max(0, Math.floor(data.likes)) : 0,
    adminComments: Array.isArray(data.adminComments) ? (data.adminComments as CommentItem[]) : [],
    createdAt: timestampToMillis(data.createdAt, data.clientCreatedAt),
  };
}

export async function pullAquariumFromFirestore(
  isAdminAuth: boolean,
  currentUser: User | null
): Promise<{
  reachable: boolean;
  hasRemoteData: boolean;
  updatedAt: number;
  payload: AquariumSyncPayload;
}> {
  let hasRemoteData = false;
  let maxUpdatedAt = 0;
  const canListAll = isAdminAuth && isFirebaseAdminUser(currentUser);

  let announcement = FALLBACK_ANNOUNCEMENT;
  let announcementHistory: AnnouncementItem[] = [];
  let defaultTags: string[] = ['fantasy', 'hiện đại', 'GL', 'Âu cổ'];
  let connectLinks: ConnectLinks = { facebook: '', discord: '', forms: '', ngl: '' };
  let partners: PartnerProfile[] = DEFAULT_PARTNERS;
  let siteTitles = DEFAULT_SITE_TITLES;
  let webMusic = createDefaultWebMusic();

  // 1. Singleton Config (server-first!)
  try {
    const cfgSnap = await getDocPreferServer(doc(db, 'aquariumConfig', 'main'));
    if (cfgSnap.exists()) {
      hasRemoteData = true;
      const d = cfgSnap.data() as Record<string, unknown>;
      if (typeof d.announcement === 'string' && d.announcement.trim()) {
        announcement = d.announcement;
      }
      if ('announcementHistory' in d) {
        announcementHistory = normalizeAnnouncementHistory(d.announcementHistory);
      }
      if (Array.isArray(d.defaultTags)) {
        defaultTags = d.defaultTags.filter((t): t is string => typeof t === 'string');
      }
      if (d.connectLinks && typeof d.connectLinks === 'object') {
        connectLinks = sanitizeConnectLinksForFirestore(d.connectLinks as ConnectLinks);
      }
      if (d.partners) {
        partners = normalizePartnersList(d.partners);
      }
      if (d.siteTitles && typeof d.siteTitles === 'object') {
        siteTitles = mergeSiteTitles(d.siteTitles as Record<string, string>);
      }
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'aquariumConfig/main');
  }

  // 2. Singleton Playlist (server-first!)
  try {
    const plSnap = await getDocPreferServer(doc(db, 'playlists', 'webMusic'));
    if (plSnap.exists()) {
      hasRemoteData = true;
      const d = plSnap.data() as Record<string, unknown>;
      if (Array.isArray(d.songs) && d.songs.length > 0) {
        webMusic = hydrateDefaultPreviews(d.songs as PlaylistItem[]);
      }
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'playlists/webMusic');
  }

  // 3. Characters (server-first!)
  const characters: Character[] = [];
  try {
    const charQuery = canListAll
      ? collection(db, 'characters')
      : query(collection(db, 'characters'), where('isPublic', '==', true));
    const charSnap = await getDocsPreferServer(charQuery);
    if (!charSnap.empty) hasRemoteData = true;
    charSnap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
      characters.push(mapDocToCharacter(d, docSnap.id));
    });
    characters.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'characters');
  }

  // 4. Roleplay Scenarios (server-first!)
  const roleplayScenarios: RoleplayScenario[] = [];
  try {
    const rpQuery = canListAll
      ? collection(db, 'roleplayScenarios')
      : query(collection(db, 'roleplayScenarios'), where('isPublic', '==', true));
    const rpSnap = await getDocsPreferServer(rpQuery);
    if (!rpSnap.empty) hasRemoteData = true;
    rpSnap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
      roleplayScenarios.push(mapDocToScenario(d, docSnap.id));
    });
    roleplayScenarios.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roleplayScenarios');
  }

  // 5. Character Notes (server-first!)
  const characterNotes: CharacterNote[] = [];
  try {
    const noteQuery = canListAll
      ? collection(db, 'characterNotes')
      : query(collection(db, 'characterNotes'), where('isPublic', '==', true));
    const noteSnap = await getDocsPreferServer(noteQuery);
    if (!noteSnap.empty) hasRemoteData = true;
    noteSnap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
      characterNotes.push(mapDocToNote(d, docSnap.id));
    });
    characterNotes.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'characterNotes');
  }

  // 6. Artworks (server-first!)
  const artworks: Artwork[] = [];
  try {
    const artQuery = canListAll
      ? collection(db, 'artworks')
      : query(collection(db, 'artworks'), where('status', '==', 'approved'));
    const artSnap = await getDocsPreferServer(artQuery);
    if (!artSnap.empty) hasRemoteData = true;
    artSnap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      maxUpdatedAt = Math.max(maxUpdatedAt, timestampToMillis(d.updatedAt));
      artworks.push(mapDocToArtwork(d, docSnap.id));
    });
    artworks.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'artworks');
  }

  // 7. Submitted Ideas (server-first!)
  const submittedIdeas: IdeaSubmission[] = [];
  try {
    const ideaQuery = canListAll
      ? collection(db, 'submittedIdeas')
      : query(collection(db, 'submittedIdeas'), where('isPublic', '==', true));
    const ideaSnap = await getDocsPreferServer(ideaQuery);
    if (!ideaSnap.empty) hasRemoteData = true;
    ideaSnap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      maxUpdatedAt = Math.max(
        maxUpdatedAt,
        timestampToMillis(d.createdAt),
        timestampToMillis(d.updatedAt, 0)
      );
      submittedIdeas.push(mapDocToIdea(d, docSnap.id));
    });
    submittedIdeas.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'submittedIdeas');
  }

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

export function subscribeAquariumRealtime(
  currentUser: User | null,
  isAdminAuth: boolean,
  onPatch: (patch: Partial<AquariumSyncPayload>, updatedAt: number) => void,
  onError?: (error: unknown) => void
): () => void {
  const unsubs: Array<() => void> = [];
  let hasServerConfigDoc = false;
  const canListAll = isAdminAuth && isFirebaseAdminUser(currentUser);

  const reportSnapshotError = (error: unknown, operationType: OperationType, path: string) => {
    try {
      handleFirestoreError(error, operationType, path);
    } catch (wrapped) {
      if (onError) {
        onError(wrapped);
      } else {
        throw wrapped;
      }
    }
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'aquariumConfig', 'main'),
      (snap) => {
        if (!snap.exists()) {
          hasServerConfigDoc = false;
          return;
        }
        if (!snap.metadata.fromCache) {
          hasServerConfigDoc = true;
        }
        if (snap.metadata.fromCache && !hasServerConfigDoc) {
          // Allow cached render immediately if non-empty, server event will follow
        }
        const d = snap.data() as Record<string, unknown>;
        const ts = timestampToMillis(d.updatedAt);
        onPatch(
          {
            announcement:
              typeof d.announcement === 'string' && d.announcement.trim()
                ? d.announcement
                : FALLBACK_ANNOUNCEMENT,
            ...('announcementHistory' in d
              ? { announcementHistory: normalizeAnnouncementHistory(d.announcementHistory) }
              : {}),
            defaultTags: Array.isArray(d.defaultTags)
              ? d.defaultTags.filter((t): t is string => typeof t === 'string')
              : [],
            connectLinks:
              d.connectLinks && typeof d.connectLinks === 'object'
                ? sanitizeConnectLinksForFirestore(d.connectLinks as ConnectLinks)
                : { facebook: '', discord: '', forms: '', ngl: '' },
            partners: normalizePartnersList(d.partners),
            siteTitles:
              d.siteTitles && typeof d.siteTitles === 'object'
                ? mergeSiteTitles(d.siteTitles as Record<string, string>)
                : DEFAULT_SITE_TITLES,
          },
          ts
        );
      },
      (error) => {
        reportSnapshotError(error, OperationType.GET, 'aquariumConfig/main');
      }
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'playlists', 'webMusic'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data() as Record<string, unknown>;
        if (!Array.isArray(d.songs) || d.songs.length === 0) return;
        const songs = hydrateDefaultPreviews(d.songs as PlaylistItem[]);
        onPatch({ webMusic: songs }, timestampToMillis(d.updatedAt));
      },
      (error) => {
        reportSnapshotError(error, OperationType.GET, 'playlists/webMusic');
      }
    )
  );

  const charQuery = canListAll
    ? collection(db, 'characters')
    : query(collection(db, 'characters'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      charQuery,
      (snap) => {
        // Ignore empty offline cache before server confirms (unless server truly says empty)
        if (snap.empty && snap.metadata.fromCache) return;
        const items: Character[] = [];
        let ts = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          ts = Math.max(ts, timestampToMillis(d.updatedAt));
          items.push(mapDocToCharacter(d, docSnap.id));
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        onPatch({ characters: items }, ts || Date.now());
      },
      (error) => {
        reportSnapshotError(error, OperationType.LIST, 'characters');
      }
    )
  );

  const rpQuery = canListAll
    ? collection(db, 'roleplayScenarios')
    : query(collection(db, 'roleplayScenarios'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      rpQuery,
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        const items: RoleplayScenario[] = [];
        let ts = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          ts = Math.max(ts, timestampToMillis(d.updatedAt));
          items.push(mapDocToScenario(d, docSnap.id));
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        onPatch({ roleplayScenarios: items }, ts || Date.now());
      },
      (error) => {
        reportSnapshotError(error, OperationType.LIST, 'roleplayScenarios');
      }
    )
  );

  const noteQuery = canListAll
    ? collection(db, 'characterNotes')
    : query(collection(db, 'characterNotes'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      noteQuery,
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        const items: CharacterNote[] = [];
        let ts = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          ts = Math.max(ts, timestampToMillis(d.updatedAt));
          items.push(mapDocToNote(d, docSnap.id));
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        onPatch({ characterNotes: items }, ts || Date.now());
      },
      (error) => {
        reportSnapshotError(error, OperationType.LIST, 'characterNotes');
      }
    )
  );

  const artQuery = canListAll
    ? collection(db, 'artworks')
    : query(collection(db, 'artworks'), where('status', '==', 'approved'));
  unsubs.push(
    onSnapshot(
      artQuery,
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        const items: Artwork[] = [];
        let ts = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          ts = Math.max(ts, timestampToMillis(d.updatedAt));
          items.push(mapDocToArtwork(d, docSnap.id));
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        onPatch({ artworks: items }, ts || Date.now());
      },
      (error) => {
        reportSnapshotError(error, OperationType.LIST, 'artworks');
      }
    )
  );

  const ideaQuery = canListAll
    ? collection(db, 'submittedIdeas')
    : query(collection(db, 'submittedIdeas'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      ideaQuery,
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        const items: IdeaSubmission[] = [];
        let ts = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          ts = Math.max(
            ts,
            timestampToMillis(d.createdAt),
            timestampToMillis(d.updatedAt, 0)
          );
          items.push(mapDocToIdea(d, docSnap.id));
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        onPatch({ submittedIdeas: items }, ts || Date.now());
      },
      (error) => {
        reportSnapshotError(error, OperationType.LIST, 'submittedIdeas');
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export interface AquariumConfigPartial {
  announcement?: string;
  announcementHistory?: AnnouncementItem[];
  defaultTags?: string[];
  connectLinks?: ConnectLinks;
  partners?: PartnerProfile[];
  siteTitles?: SiteTitles;
}

/**
 * Granularly update ONLY the changed fields of aquariumConfig/main after reading latest server doc.
 */
export async function saveAquariumConfigInFirestore(
  partial: AquariumConfigPartial,
  user: User,
  fallbackFull?: Partial<AquariumSyncPayload>
): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const cfgPath = 'aquariumConfig/main';
  const cfgRef = doc(db, 'aquariumConfig', 'main');

  try {
    const existingSnap = await getDocPreferServer(cfgRef);

    const patchFields: Record<string, unknown> = {
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    };

    if (partial.announcement !== undefined) {
      patchFields.announcement = clampStr(partial.announcement, 2000).trim() || FALLBACK_ANNOUNCEMENT;
    }
    if (partial.announcementHistory !== undefined) {
      patchFields.announcementHistory = sanitizeAnnouncementHistoryForFirestore(
        partial.announcementHistory
      );
    }
    if (partial.defaultTags !== undefined) {
      patchFields.defaultTags = (partial.defaultTags || [])
        .filter((t): t is string => typeof t === 'string')
        .slice(0, 40)
        .map((t) => clampStr(t, 100));
    }
    if (partial.connectLinks !== undefined) {
      patchFields.connectLinks = sanitizeConnectLinksForFirestore(partial.connectLinks);
    }
    if (partial.partners !== undefined) {
      patchFields.partners = sanitizePartnersForFirestore(partial.partners);
    }
    if (partial.siteTitles !== undefined) {
      patchFields.siteTitles = sanitizeSiteTitlesForFirestore(
        partial.siteTitles as unknown as Record<string, string>
      );
    }

    if (!existingSnap.exists()) {
      const fullCreate = stripUndefined({
        announcement:
          clampStr(partial.announcement ?? fallbackFull?.announcement, 2000).trim() ||
          FALLBACK_ANNOUNCEMENT,
        announcementHistory: sanitizeAnnouncementHistoryForFirestore(
          partial.announcementHistory ?? fallbackFull?.announcementHistory
        ),
        defaultTags: (partial.defaultTags ?? fallbackFull?.defaultTags ?? ['fantasy', 'hiện đại', 'GL', 'Âu cổ'])
          .filter((t): t is string => typeof t === 'string')
          .slice(0, 40)
          .map((t) => clampStr(t, 100)),
        connectLinks: sanitizeConnectLinksForFirestore(
          partial.connectLinks ??
            fallbackFull?.connectLinks ?? { facebook: '', discord: '', forms: '', ngl: '' }
        ),
        partners: sanitizePartnersForFirestore(partial.partners ?? fallbackFull?.partners),
        siteTitles: sanitizeSiteTitlesForFirestore(
          ((partial.siteTitles ?? fallbackFull?.siteTitles ?? DEFAULT_SITE_TITLES) as unknown) as Record<
            string,
            string
          >
        ),
        updatedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(cfgRef, fullCreate);
    } else {
      await updateDoc(cfgRef, stripUndefined(patchFields));
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, cfgPath);
  }
}

export async function savePlaylistInFirestore(songs: PlaylistItem[], user: User): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const plPath = 'playlists/webMusic';
  const plRef = doc(db, 'playlists', 'webMusic');
  try {
    const existingSnap = await getDocPreferServer(plRef);
    const mutablePl = {
      songs: sanitizeSongsForFirestore(songs),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    };
    if (!existingSnap.exists()) {
      await setDoc(plRef, { ...mutablePl, createdAt: serverTimestamp() });
    } else {
      await updateDoc(plRef, mutablePl);
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, plPath);
  }
}

/**
 * Directly upsert a single Character document after reading latest server state first
 * so server likes and visitor comments are NEVER overwritten by stale client memory.
 */
export async function upsertCharacterInFirestore(char: Character, user: User): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const docId = toValidDocId(char.id, 'char');
  const path = `characters/${docId}`;
  const ref = doc(db, 'characters', docId);

  try {
    const existingSnap = await getDocPreferServer(ref);
    if (!existingSnap.exists()) {
      const createPayload = stripUndefined({
        id: docId,
        name: clampStr(char.name, 120) || 'Nhân vật',
        tags: (char.tags || []).slice(0, 20).map((t) => clampStr(t, 100)),
        description: char.description ? clampStr(char.description, 2000) : undefined,
        adminNote: char.adminNote ? clampStr(char.adminNote, 300) : undefined,
        imageUrl: char.imageUrl ? clampStr(char.imageUrl, 600000) : undefined,
        googleAiUrl: char.googleAiUrl ? clampStr(char.googleAiUrl, 1000) : undefined,
        storyUrl: char.storyUrl ? clampStr(char.storyUrl, 1000) : undefined,
        story: clampStr(char.story, 40000),
        likes: Math.max(0, Math.floor(Number(char.likes) || 0)),
        comments: sanitizeCommentsForFirestore(char.comments),
        ...(char.playlist && char.playlist.length > 0 ? { playlist: sanitizeSongsForFirestore(char.playlist) } : {}),
        isPublic: true,
        authorUid: uid,
        clientCreatedAt: typeof char.createdAt === 'number' ? char.createdAt : Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(ref, createPayload);
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const serverLikes =
        typeof existingData.likes === 'number' ? Math.max(0, Math.floor(existingData.likes)) : 0;
      const serverComments = Array.isArray(existingData.comments)
        ? (existingData.comments as CommentItem[])
        : [];
      const mergedComments = sanitizeCommentsForFirestore(
        mergeCommentsById(serverComments, char.comments || [])
      );
      const updatePayload = stripUndefined({
        name: clampStr(char.name, 120) || 'Nhân vật',
        tags: (char.tags || []).slice(0, 20).map((t) => clampStr(t, 100)),
        description: clampStr(char.description || '', 2000),
        adminNote: clampStr(char.adminNote || '', 300),
        imageUrl: clampStr(char.imageUrl || '', 600000),
        googleAiUrl: clampStr(char.googleAiUrl || '', 1000),
        storyUrl: clampStr(char.storyUrl || '', 1000),
        story: clampStr(char.story, 40000),
        likes: Math.max(serverLikes, Math.max(0, Math.floor(Number(char.likes) || 0))),
        comments: mergedComments,
        ...(char.playlist !== undefined ? { playlist: sanitizeSongsForFirestore(char.playlist) } : {}),
        isPublic: true,
        clientCreatedAt: typeof char.createdAt === 'number' ? char.createdAt : Date.now(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(ref, updatePayload);
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCharacterInFirestore(charId: string): Promise<void> {
  const docId = toValidDocId(charId, 'char');
  const path = `characters/${docId}`;
  try {
    await deleteDoc(doc(db, 'characters', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertScenarioInFirestore(
  scenario: RoleplayScenario,
  user: User
): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const docId = toValidDocId(scenario.id, 'rp');
  const path = `roleplayScenarios/${docId}`;
  const ref = doc(db, 'roleplayScenarios', docId);
  try {
    const existingSnap = await getDocPreferServer(ref);
    if (!existingSnap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          id: docId,
          title: clampStr(scenario.title, 200) || 'Kịch bản',
          prompt: clampStr(scenario.prompt, 5000) || '...',
          mood: scenario.mood ? clampStr(scenario.mood, 120) : undefined,
          isPublic: true,
          authorUid: uid,
          clientCreatedAt: typeof scenario.createdAt === 'number' ? scenario.createdAt : Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(ref, {
        title: clampStr(scenario.title, 200) || 'Kịch bản',
        prompt: clampStr(scenario.prompt, 5000) || '...',
        mood: clampStr(scenario.mood || '', 120),
        isPublic: true,
        clientCreatedAt: typeof scenario.createdAt === 'number' ? scenario.createdAt : Date.now(),
        updatedAt: serverTimestamp(),
      });
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteScenarioFromFirestore(id: string): Promise<void> {
  const docId = toValidDocId(id, 'rp');
  const path = `roleplayScenarios/${docId}`;
  try {
    await deleteDoc(doc(db, 'roleplayScenarios', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCharacterNoteInFirestore(
  note: CharacterNote,
  user: User
): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const docId = toValidDocId(note.id, 'note');
  const path = `characterNotes/${docId}`;
  const ref = doc(db, 'characterNotes', docId);
  try {
    const existingSnap = await getDocPreferServer(ref);
    const safeTopic =
      note.topic === 'lore' || note.topic === 'daily' || note.topic === 'funfact'
        ? note.topic
        : undefined;
    if (!existingSnap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          id: docId,
          characterId: toValidDocId(note.characterId, 'char'),
          characterName: clampStr(note.characterName, 120) || 'Nhân vật',
          topic: safeTopic,
          title: clampStr(note.title, 200) || 'Ghi chú',
          content: clampStr(note.content, 15000) || '...',
          imageUrl: note.imageUrl ? clampStr(note.imageUrl, 600000) : undefined,
          isPublic: true,
          authorUid: uid,
          clientCreatedAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          characterId: toValidDocId(note.characterId, 'char'),
          characterName: clampStr(note.characterName, 120) || 'Nhân vật',
          topic: safeTopic,
          title: clampStr(note.title, 200) || 'Ghi chú',
          content: clampStr(note.content, 15000) || '...',
          imageUrl: clampStr(note.imageUrl || '', 600000),
          isPublic: true,
          clientCreatedAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
          updatedAt: serverTimestamp(),
        })
      );
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCharacterNoteFromFirestore(id: string): Promise<void> {
  const docId = toValidDocId(id, 'note');
  const path = `characterNotes/${docId}`;
  try {
    await deleteDoc(doc(db, 'characterNotes', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertArtworkInFirestore(art: Artwork, user: User): Promise<number> {
  const uid = toValidDocId(user.uid, 'admin');
  const docId = toValidDocId(art.id, 'art');
  const path = `artworks/${docId}`;
  const ref = doc(db, 'artworks', docId);
  try {
    const existingSnap = await getDocPreferServer(ref);
    if (!existingSnap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          id: docId,
          characterName: clampStr(art.characterName, 120) || 'Nhân vật',
          artistName: clampStr(art.artistName, 120) || 'Họa sĩ',
          imageDataUrl: clampStr(art.imageDataUrl, 700000) || 'about:blank',
          note: art.note ? clampStr(art.note, 1000) : undefined,
          tags: (art.tags || []).slice(0, 15).map((t) => clampStr(t, 100)),
          status: art.status === 'pending' ? 'pending' : 'approved',
          authorUid: uid,
          clientCreatedAt: typeof art.createdAt === 'number' ? art.createdAt : Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(ref, {
        characterName: clampStr(art.characterName, 120) || 'Nhân vật',
        artistName: clampStr(art.artistName, 120) || 'Họa sĩ',
        imageDataUrl: clampStr(art.imageDataUrl, 700000) || 'about:blank',
        note: clampStr(art.note || '', 1000),
        tags: (art.tags || []).slice(0, 15).map((t) => clampStr(t, 100)),
        status: art.status === 'pending' ? 'pending' : 'approved',
        clientCreatedAt: typeof art.createdAt === 'number' ? art.createdAt : Date.now(),
        updatedAt: serverTimestamp(),
      });
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteArtworkFromFirestore(id: string): Promise<void> {
  const docId = toValidDocId(id, 'art');
  const path = `artworks/${docId}`;
  try {
    await deleteDoc(doc(db, 'artworks', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Flush ONLY pending offline/local changes & deletions to Firestore without touching
 * or deleting any other documents added by other devices.
 */
export async function flushPendingSyncToFirestore(
  payload: AquariumSyncPayload,
  pending: PendingSyncState,
  user: User
): Promise<number> {
  // 1. Config fields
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
    await saveAquariumConfigInFirestore(partial, user, payload);
  }

  // 2. Playlist
  if (pending.playlistDirty && payload.webMusic.length > 0) {
    await savePlaylistInFirestore(payload.webMusic, user);
  }

  // 3. Pending Characters (upsert) & Deleted Characters
  const charMap = new Map(payload.characters.map((c) => [c.id, c]));
  for (const id of pending.characterIds) {
    const c = charMap.get(id);
    if (c) await upsertCharacterInFirestore(c, user);
  }
  for (const id of pending.deletedCharacterIds) {
    await deleteCharacterInFirestore(id);
  }

  // 4. Scenarios
  const rpMap = new Map(payload.roleplayScenarios.map((s) => [s.id, s]));
  for (const id of pending.scenarioIds) {
    const s = rpMap.get(id);
    if (s) await upsertScenarioInFirestore(s, user);
  }
  for (const id of pending.deletedScenarioIds) {
    await deleteScenarioFromFirestore(id);
  }

  // 5. Character Notes
  const noteMap = new Map(payload.characterNotes.map((n) => [n.id, n]));
  for (const id of pending.noteIds) {
    const n = noteMap.get(id);
    if (n) await upsertCharacterNoteInFirestore(n, user);
  }
  for (const id of pending.deletedNoteIds) {
    await deleteCharacterNoteFromFirestore(id);
  }

  // 6. Artworks
  const artMap = new Map(payload.artworks.map((a) => [a.id, a]));
  for (const id of pending.artworkIds) {
    const a = artMap.get(id);
    if (a) await upsertArtworkInFirestore(a, user);
  }
  for (const id of pending.deletedArtworkIds) {
    await deleteArtworkFromFirestore(id);
  }

  // 7. Ideas (deleted or new)
  for (const id of pending.deletedIdeaIds) {
    await deleteIdeaFromFirestore(id, true);
  }

  return Date.now();
}

/**
 * Non-destructive full push: upserts local config, playlist & items after reading latest
 * Firestore state first, WITHOUT deleting any documents on Firestore created on other devices.
 */
export async function pushAquariumToFirestore(
  payload: AquariumSyncPayload,
  user: User
): Promise<number> {
  await saveAquariumConfigInFirestore(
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

  if (payload.webMusic.length > 0) {
    await savePlaylistInFirestore(payload.webMusic, user);
  }

  for (const char of payload.characters) {
    await upsertCharacterInFirestore(char, user);
  }

  for (const scenario of payload.roleplayScenarios) {
    await upsertScenarioInFirestore(scenario, user);
  }

  for (const note of payload.characterNotes) {
    await upsertCharacterNoteInFirestore(note, user);
  }

  for (const art of payload.artworks) {
    await upsertArtworkInFirestore(art, user);
  }

  const uid = toValidDocId(user.uid, 'admin');
  const ideasColPath = 'submittedIdeas';
  try {
    for (const idea of payload.submittedIdeas) {
      const docId = toValidDocId(idea.id, 'idea');
      const ref = doc(db, ideasColPath, docId);
      const existingSnap = await getDocPreferServer(ref);
      const safeLikes = Math.max(0, Math.floor(Number(idea.likes) || 0));
      if (!existingSnap.exists()) {
        const safeComments = sanitizeCommentsForFirestore(idea.adminComments || []);
        await setDoc(
          ref,
          stripUndefined({
            id: docId,
            title: clampStr(idea.title, 200) || 'Ý tưởng',
            content: clampStr(idea.content, 5000) || '...',
            author: idea.author !== undefined ? clampStr(idea.author, 120) : undefined,
            likes: safeLikes,
            adminComments: safeComments,
            isPublic: true,
            authorUid: uid,
            clientCreatedAt: typeof idea.createdAt === 'number' ? idea.createdAt : Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        const existingData = existingSnap.data() as Record<string, unknown>;
        const serverLikes =
          typeof existingData.likes === 'number' ? Math.max(0, Math.floor(existingData.likes)) : 0;
        const serverComments = Array.isArray(existingData.adminComments)
          ? (existingData.adminComments as CommentItem[])
          : [];
        const mergedComments = sanitizeCommentsForFirestore(
          mergeCommentsById(serverComments, idea.adminComments || [])
        );
        await updateDoc(ref, {
          likes: Math.max(serverLikes, safeLikes),
          adminComments: mergedComments,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ideasColPath);
  }

  return Date.now();
}

export interface FirestoreLikeResult {
  ok: boolean;
  liked: boolean;
  likes?: number;
}

export async function fetchIdeasFromFirestore(
  isAdminAuth: boolean,
  currentUser: User | null
): Promise<IdeaSubmission[] | null> {
  const canListAll = isAdminAuth && isFirebaseAdminUser(currentUser);
  const ideas: IdeaSubmission[] = [];
  try {
    const ideaQuery = canListAll
      ? collection(db, 'submittedIdeas')
      : query(collection(db, 'submittedIdeas'), where('isPublic', '==', true));
    const ideaSnap = await getDocsPreferServer(ideaQuery);
    ideaSnap.forEach((docSnap) => {
      ideas.push(mapDocToIdea(docSnap.data() as Record<string, unknown>, docSnap.id));
    });
    ideas.sort((a, b) => b.createdAt - a.createdAt);
    return ideas;
  } catch {
    return null;
  }
}

export async function fetchUserLikedCharacterIdsFromFirestore(
  characters: Character[],
  user: User | null
): Promise<string[]> {
  if (!user || !user.emailVerified || characters.length === 0) return [];
  const uid = toValidDocId(user.uid, 'user');
  const likedIds: string[] = [];
  await Promise.all(
    characters.slice(0, 60).map(async (char) => {
      const docId = toValidDocId(char.id, 'char');
      const receiptRef = doc(db, 'characters', docId, 'likes', uid);
      try {
        const snap = await getDocPreferServer(receiptRef);
        if (snap.exists()) {
          likedIds.push(char.id);
        }
      } catch {
        // Skip unreadable or unsynced documents safely
      }
    })
  );
  return likedIds;
}

export async function fetchUserLikedIdeaIdsFromFirestore(
  ideas: IdeaSubmission[],
  user: User | null
): Promise<string[]> {
  if (!user || !user.emailVerified || ideas.length === 0) return [];
  const uid = toValidDocId(user.uid, 'user');
  const likedIds: string[] = [];
  await Promise.all(
    ideas.slice(0, 60).map(async (idea) => {
      const docId = toValidDocId(idea.id, 'idea');
      const receiptRef = doc(db, 'submittedIdeas', docId, 'likes', uid);
      try {
        const snap = await getDocPreferServer(receiptRef);
        if (snap.exists()) {
          likedIds.push(idea.id);
        }
      } catch {
        // Skip unreadable or unsynced documents safely
      }
    })
  );
  return likedIds;
}

export async function likeCharacterInFirestore(
  character: Character,
  desiredLiked: boolean = true
): Promise<FirestoreLikeResult> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return { ok: false, liked: desiredLiked };
  const docId = toValidDocId(character.id, 'char');
  const uid = toValidDocId(user.uid, 'user');
  const charRef = doc(db, 'characters', docId);
  const receiptRef = doc(db, 'characters', docId, 'likes', uid);
  const path = `characters/${docId}`;
  try {
    const [charSnap, receiptSnap] = await Promise.all([
      getDocPreferServer(charRef),
      getDocPreferServer(receiptRef),
    ]);
    if (!charSnap.exists()) return { ok: false, liked: desiredLiked };
    const currentLikes = Math.max(0, Math.floor(Number(charSnap.data()?.likes) || 0));
    const hasReceipt = receiptSnap.exists();

    if (desiredLiked && !hasReceipt) {
      const nextLikes = currentLikes + 1;
      const batch = writeBatch(db);
      batch.set(receiptRef, { uid, createdAt: serverTimestamp() });
      batch.update(charRef, { likes: nextLikes, updatedAt: serverTimestamp() });
      await batch.commit();
      return { ok: true, liked: true, likes: nextLikes };
    }

    if (!desiredLiked && hasReceipt && currentLikes >= 1) {
      const nextLikes = currentLikes - 1;
      const batch = writeBatch(db);
      batch.delete(receiptRef);
      batch.update(charRef, { likes: nextLikes, updatedAt: serverTimestamp() });
      await batch.commit();
      return { ok: true, liked: false, likes: nextLikes };
    }

    return { ok: true, liked: hasReceipt, likes: currentLikes };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function commentCharacterInFirestore(
  character: Character,
  newComment: CommentItem
): Promise<CommentItem[] | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const docId = toValidDocId(character.id, 'char');
  const path = `characters/${docId}`;
  const charRef = doc(db, 'characters', docId);
  try {
    const snap = await getDocPreferServer(charRef);
    const serverComments =
      snap.exists() && Array.isArray(snap.data()?.comments)
        ? (snap.data()?.comments as CommentItem[])
        : character.comments || [];
    const updatedComments = sanitizeCommentsForFirestore(
      mergeCommentsById(serverComments, [newComment])
    );
    await updateDoc(charRef, {
      comments: updatedComments,
      updatedAt: serverTimestamp(),
    });
    return updatedComments;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCharacterAdminNoteInFirestore(
  charId: string,
  adminNote: string,
  fallbackChar?: Character,
  isAdminAuthorized?: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (!isAdminAuthorized && !isFirebaseAdminUser(user))) return;
  const docId = toValidDocId(charId, 'char');
  const path = `characters/${docId}`;
  const ref = doc(db, 'characters', docId);
  try {
    const snap = await getDocPreferServer(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        adminNote: clampStr(adminNote.trim(), 300),
        updatedAt: serverTimestamp(),
      });
    } else if (fallbackChar) {
      await upsertCharacterInFirestore({ ...fallbackChar, adminNote: adminNote.trim() }, user);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCharacterCopyInFirestore(
  charId: string,
  description: string,
  adminNote: string,
  fallbackChar?: Character,
  isAdminAuthorized?: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (!isAdminAuthorized && !isFirebaseAdminUser(user))) return;
  const docId = toValidDocId(charId, 'char');
  const path = `characters/${docId}`;
  const ref = doc(db, 'characters', docId);
  try {
    const snap = await getDocPreferServer(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        description: clampStr(description.trim(), 2000),
        adminNote: clampStr(adminNote.trim(), 300),
        updatedAt: serverTimestamp(),
      });
    } else if (fallbackChar) {
      await upsertCharacterInFirestore(
        { ...fallbackChar, description: description.trim(), adminNote: adminNote.trim() },
        user
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitArtworkToFirestore(art: Artwork): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const docId = toValidDocId(art.id, 'art');
  const path = `artworks/${docId}`;
  const uid = toValidDocId(user.uid, 'user');
  try {
    await setDoc(
      doc(db, 'artworks', docId),
      stripUndefined({
        id: docId,
        characterName: clampStr(art.characterName, 120) || 'Nhân vật',
        artistName: clampStr(art.artistName, 120) || 'Họa sĩ',
        imageDataUrl: clampStr(art.imageDataUrl, 700000),
        note: art.note !== undefined ? clampStr(art.note, 1000) : undefined,
        tags: (art.tags || []).slice(0, 15).map((t) => clampStr(t, 100)),
        status: isFirebaseAdminUser(user) && art.status === 'approved' ? 'approved' : 'pending',
        authorUid: uid,
        clientCreatedAt: art.createdAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitIdeaToFirestore(idea: IdeaSubmission): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const docId = toValidDocId(idea.id, 'idea');
  const path = `submittedIdeas/${docId}`;
  const uid = toValidDocId(user.uid, 'user');
  try {
    await setDoc(
      doc(db, 'submittedIdeas', docId),
      stripUndefined({
        id: docId,
        title: clampStr(idea.title, 200) || 'Ý tưởng',
        content: clampStr(idea.content, 5000) || '...',
        author: idea.author !== undefined ? clampStr(idea.author, 120) : undefined,
        postcardStyle: idea.postcardStyle,
        likes: 0,
        adminComments: [],
        isPublic: true,
        authorUid: uid,
        clientCreatedAt: idea.createdAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function likeIdeaInFirestore(
  idea: IdeaSubmission,
  desiredLiked: boolean = true
): Promise<FirestoreLikeResult> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return { ok: false, liked: desiredLiked };
  const docId = toValidDocId(idea.id, 'idea');
  const uid = toValidDocId(user.uid, 'user');
  const ideaRef = doc(db, 'submittedIdeas', docId);
  const receiptRef = doc(db, 'submittedIdeas', docId, 'likes', uid);
  const path = `submittedIdeas/${docId}`;
  try {
    const [ideaSnap, receiptSnap] = await Promise.all([
      getDocPreferServer(ideaRef),
      getDocPreferServer(receiptRef),
    ]);
    if (!ideaSnap.exists()) return { ok: false, liked: desiredLiked };
    const currentLikes = Math.max(0, Math.floor(Number(ideaSnap.data()?.likes) || 0));
    const hasReceipt = receiptSnap.exists();

    if (desiredLiked && !hasReceipt) {
      const nextLikes = currentLikes + 1;
      const batch = writeBatch(db);
      batch.set(receiptRef, { uid, createdAt: serverTimestamp() });
      batch.update(ideaRef, { likes: nextLikes, updatedAt: serverTimestamp() });
      await batch.commit();
      return { ok: true, liked: true, likes: nextLikes };
    }

    if (!desiredLiked && hasReceipt && currentLikes >= 1) {
      const nextLikes = currentLikes - 1;
      const batch = writeBatch(db);
      batch.delete(receiptRef);
      batch.update(ideaRef, { likes: nextLikes, updatedAt: serverTimestamp() });
      await batch.commit();
      return { ok: true, liked: false, likes: nextLikes };
    }

    return { ok: true, liked: hasReceipt, likes: currentLikes };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function commentIdeaInFirestore(
  idea: IdeaSubmission,
  newComment: CommentItem,
  isAdminAuthorized?: boolean
): Promise<CommentItem[] | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (!isAdminAuthorized && !isFirebaseAdminUser(user))) return null;
  const docId = toValidDocId(idea.id, 'idea');
  const path = `submittedIdeas/${docId}`;
  const ref = doc(db, 'submittedIdeas', docId);
  try {
    const snap = await getDocPreferServer(ref);
    if (!snap.exists()) {
      const uid = toValidDocId(user.uid, 'admin');
      const initialComments = sanitizeCommentsForFirestore(
        mergeCommentsById(idea.adminComments || [], [newComment])
      );
      await setDoc(
        ref,
        stripUndefined({
          id: docId,
          title: clampStr(idea.title, 200) || 'Ý tưởng',
          content: clampStr(idea.content, 5000) || '...',
          author: idea.author ? clampStr(idea.author, 120) : undefined,
          postcardStyle: idea.postcardStyle,
          likes: Math.max(0, Math.floor(Number(idea.likes) || 0)),
          adminComments: initialComments,
          isPublic: true,
          authorUid: uid,
          clientCreatedAt: idea.createdAt || Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      return initialComments;
    }
    const serverComments = Array.isArray(snap.data()?.adminComments)
      ? (snap.data()?.adminComments as CommentItem[])
      : idea.adminComments || [];
    const updatedComments = sanitizeCommentsForFirestore(
      mergeCommentsById(serverComments, [newComment])
    );
    await updateDoc(ref, {
      adminComments: updatedComments,
      updatedAt: serverTimestamp(),
    });
    return updatedComments;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIdeaFromFirestore(
  id: string,
  isAdminAuthorized?: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || (!isAdminAuthorized && !isFirebaseAdminUser(user))) return;
  const docId = toValidDocId(id, 'idea');
  const path = `submittedIdeas/${docId}`;
  try {
    await deleteDoc(doc(db, 'submittedIdeas', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
