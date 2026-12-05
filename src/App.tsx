import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  ListMusic,
  ArrowLeft,
  Megaphone,
  Edit3,
  Check,
  X,
  Music,
  ExternalLink,
  FileText,
  HelpCircle,
  Heart,
  Candy,
  Sparkles,
  Type,
  History,
  RefreshCw,
} from 'lucide-react';
import { CoverScreen } from './components/CoverScreen';
import { CharacterList } from './components/CharacterList';
import { CharacterDetailModal } from './components/CharacterDetailModal';
import { StoryReaderModal } from './components/StoryReaderModal';
import { ArtGalleryView } from './components/ArtGalleryView';
import { PlaylistModal } from './components/PlaylistModal';
import { RandomRoleplayModal } from './components/RandomRoleplayModal';
import { IdeaModal } from './components/IdeaModal';
import { AdminModal, AdminDashboardTab } from './components/AdminModal';
import { AddCharacterModal } from './components/AddCharacterModal';
import { AddMusicModal } from './components/AddMusicModal';
import { ParticleBurst } from './components/ParticleBurst';
import { StarsBackground } from './components/StarsBackground';
import { KawaiiFolderIcon, FolderPatternType } from './components/KawaiiFolderIcon';
import { SthAboutCharPanel } from './components/SthAboutCharPanel';
import { PartnersPanel } from './components/PartnersPanel';
import { EditableTitle } from './components/EditableTitle';
import { CharacterLeaderboard } from './components/CharacterLeaderboard';
import { AnnouncementHistoryModal } from './components/AnnouncementHistoryModal';
import {
  InlinePlaylistPanel,
  InlineRoleplayPanel,
  InlineGalleryPanel,
  InlineHoaNoPanel,
  InlineIdeaPanel,
  InlineReviewArtPanel,
} from './components/CarrdInlineViews';
import {
  Character,
  CustomPlaylist,
  PlaylistItem,
  Artwork,
  IdeaSubmission,
  RoleplayScenario,
  ConnectLinks,
  CharacterNote,
  PartnerProfile,
  SiteTitles,
  AquariumSyncPayload,
  CommentItem,
  AnnouncementItem,
} from './types';
import {
  ADMIN_DEFAULT_PASSWORD,
  LIKED_CHARACTERS_STORAGE_KEY,
  LIKED_IDEAS_STORAGE_KEY,
  toggleFavoriteId,
  toggleSingleLikeId,
  applyCharacterLikeDelta,
  applyIdeaLikeDelta,
  validateAdminIdeaComment,
  findNextAvailablePreviewIndex,
  hasValidPreview,
  getDirectAudioUrl,
  formatTime,
  getNextBannerIndex,
  DEFAULT_PARTNERS,
  normalizePartnersList,
  mergeIdeasLists,
  normalizeCharacterDescription,
  normalizeCharacterAdminNote,
  updateCharacterAdminNoteInList,
  updateCharacterCopyInList,
  normalizeAnnouncementHistory,
  addSavedAnnouncement,
  removeSavedAnnouncement,
  canDeleteArtwork,
  PENDING_SYNC_STORAGE_KEY,
  PendingConfigKey,
  PendingSyncState,
  createEmptyPendingSyncState,
  normalizePendingSyncState,
  hasAnyPendingSync,
  countPendingSyncItems,
  subtractPendingSyncState,
  bootstrapUnsyncedLocalPending,
  mergeCharactersForSync,
  mergeCollectionWithPending,
  mergeAquariumPayloadWithRemote,
  mergeCommentsById,
  preserveResolvedSongPreviews,
} from './utils/logic';
import {
  DEFAULT_WEB_MUSIC,
  DEFAULT_PLAYLIST_VERSION,
  DEFAULT_PLAYLIST_VERSION_KEY,
  DEFAULT_PLAYLIST_ADMIN_EDITED_KEY,
  createDefaultWebMusic,
  resolveInitialWebMusic,
} from './utils/defaultPlaylist';
import {
  DEFAULT_SITE_TITLES,
  loadSiteTitles,
  saveSiteTitles,
  formatCountText,
  formatTemplate,
} from './utils/titles';
import {
  CloudSyncStatus,
  DEFAULT_SYNC_ENDPOINT,
  getConfiguredSyncEndpoint,
  saveConfiguredSyncEndpoint,
  getLastLocalSyncTimestamp,
  setLastLocalSyncTimestamp,
  getOrCreateDeviceId,
  sanitizeSyncPayload,
  shouldAcceptRemoteSnapshot,
  pullCloudSnapshot,
  pushCloudSnapshot,
  subscribeCloudSyncStream,
  pushGuestEventToCloud,
  toggleCharacterLikeInCloud,
  fetchIdeasFromCloud,
  postIdeaToCloud,
  deleteIdeaFromCloud,
  likeIdeaInCloud,
  commentIdeaInCloud,
  isBrowserOnline,
  getSyncStatusLabel,
} from './utils/cloudSync';
import {
  FIREBASE_ADMIN_EMAIL,
  formatFirebaseAuthErrorVi,
  formatFirestoreWriteErrorVi,
  isFirebaseConfigured,
  parseFirestoreErrorMessage,
  sendAdminEmailVerification,
  signInFirebaseWithEmailPassword,
  signOutFirebase,
  subscribeAuthChanges,
} from './firebase';
import type { User } from 'firebase/auth';
import {
  checkFirestoreAdminAccess,
  commentCharacterInFirestore,
  commentIdeaInFirestore,
  deleteArtworkFromFirestore,
  deleteCharacterInFirestore,
  deleteCharacterNoteFromFirestore,
  deleteIdeaFromFirestore,
  deleteScenarioFromFirestore,
  ensureFirebaseUserProfile,
  fetchIdeasFromFirestore,
  fetchUserLikedCharacterIdsFromFirestore,
  fetchUserLikedIdeaIdsFromFirestore,
  flushPendingSyncToFirestore,
  likeCharacterInFirestore,
  likeIdeaInFirestore,
  pullAquariumFromFirestore,
  pushAquariumToFirestore,
  saveAquariumConfigInFirestore,
  savePlaylistInFirestore,
  submitArtworkToFirestore,
  submitIdeaToFirestore,
  subscribeAquariumRealtime,
  updateCharacterAdminNoteInFirestore,
  updateCharacterCopyInFirestore,
  upsertArtworkInFirestore,
  upsertCharacterInFirestore,
  upsertCharacterNoteInFirestore,
  upsertScenarioInFirestore,
} from './utils/firebaseSync';
import { saveArtworkToDB, getAllArtworksFromDB, deleteArtworkFromDB } from './utils/db';

type FolderId =
  | 'characters'
  | 'roleplay'
  | 'hoano'
  | 'khoanh'
  | 'idea'
  | 'notes'
  | 'partners'
  | 'duyettranh'
  | 'playlist';

interface FolderMeta {
  id: FolderId;
  title: string;
  subtitle: string;
  pattern: FolderPatternType;
  tabColor: string;
  sticker: string;
}

const PRESET_DEFAULT_TAGS = ['fantasy', 'hiện đại', 'GL', 'Âu cổ'];
const EMPTY_CONNECT_LINKS: ConnectLinks = { facebook: '', discord: '', forms: '', ngl: '' };

const CHIIKAWA_BANNERS = [
  {
    id: 'rakko',
    character: 'Rakko',
    quote: 'Fight for what I Believe',
    src: '/assets/aistudio/IMG_0071_98389b13.jpeg',
    alt: 'Rakko — Fight for what I Believe',
  },
  {
    id: 'momonga',
    character: 'Momonga',
    quote: 'Work Harder than the people I HATE',
    src: '/assets/aistudio/IMG_0070_0d250436.jpeg',
    alt: 'Momonga — Work Harder than the people I HATE',
  },
  {
    id: 'usagi',
    character: 'Usagi',
    quote: 'I am Evolving for the Better',
    src: '/assets/aistudio/IMG_0069_5156c174.jpeg',
    alt: 'Usagi — I am Evolving for the Better',
  },
  {
    id: 'kani',
    character: 'Furuhonya / Kani',
    quote: 'I will Rise to the Top',
    src: '/assets/aistudio/IMG_0068_32d9a405.jpeg',
    alt: 'Furuhonya / Kani — I will Rise to the Top',
  },
  {
    id: 'hachiware',
    character: 'Hachiware',
    quote: 'Be Proud of my Progress',
    src: '/assets/aistudio/IMG_0067_0e1ca66d.jpeg',
    alt: 'Hachiware — Be Proud of my Progress',
  },
  {
    id: 'chiikawa',
    character: 'Chiikawa',
    quote: 'Make the Most of what I can Do',
    src: '/assets/aistudio/IMG_0066_30364dfa.jpeg',
    alt: 'Chiikawa — Make the Most of what I can Do',
  },
] as const;

export default function App() {
  // Navigation & Cover Page state (supports ?autostart=1 for direct desktop entry)
  const [inCoverView, setInCoverView] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') !== '1';
    } catch {
      return true;
    }
  });

  // Rotating 6-image Chiikawa banner index (rotates when opening any folder or re-entering from cover screen)
  const [bannerIndex, setBannerIndex] = useState<number>(0);
  const exitedToCoverRef = useRef<boolean>(false);

  // Single Light Mode enforcement (Dark Mode completely removed)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('fb_theme');
  }, []);

  // Folder Grid & Open/Close Zoom Animation state
  const [activeFolder, setActiveFolder] = useState<FolderId | null>(null);
  const [openingFolder, setOpeningFolder] = useState<FolderId | null>(null);
  const [isClosingFolder, setIsClosingFolder] = useState<boolean>(false);
  const [folderGridVersion, setFolderGridVersion] = useState<number>(0);
  const folderTimerRef = useRef<number | null>(null);
  const folderSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (folderTimerRef.current) window.clearTimeout(folderTimerRef.current);
    };
  }, []);

  const handleOpenFolder = (folderId: FolderId) => {
    if (folderTimerRef.current) {
      window.clearTimeout(folderTimerRef.current);
      folderTimerRef.current = null;
    }

    // Rotate Chiikawa motivational banner each time user clicks into a folder
    setBannerIndex((prev) => getNextBannerIndex(prev, CHIIKAWA_BANNERS.length));

    // Direct switch when already inside an open folder
    if (activeFolder !== null) {
      setOpeningFolder(null);
      setIsClosingFolder(false);
      setActiveFolder(folderId);
      return;
    }

    // Play cute folder hop/pop animation first, then zoom into opened view
    setIsClosingFolder(false);
    setOpeningFolder(folderId);
    folderTimerRef.current = window.setTimeout(() => {
      folderTimerRef.current = null;
      setOpeningFolder(null);
      setIsClosingFolder(false);
      setActiveFolder(folderId);
    }, 180);
  };

  const handleCloseFolder = () => {
    if (folderTimerRef.current) {
      window.clearTimeout(folderTimerRef.current);
      folderTimerRef.current = null;
    }
    setOpeningFolder(null);
    if (activeFolder === null) {
      setIsClosingFolder(false);
      return;
    }
    setIsClosingFolder(true);
    folderTimerRef.current = window.setTimeout(() => {
      folderTimerRef.current = null;
      setActiveFolder(null);
      setOpeningFolder(null);
      setIsClosingFolder(false);
      setFolderGridVersion((v) => v + 1);
      window.requestAnimationFrame(() => {
        folderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 150);
  };

  // Visitor Counter (persistent per-device visit counter in localStorage)
  const [visitorCount, setVisitorCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('fb_visitor_count');
      const count = saved ? parseInt(saved, 10) : 0;
      const safeCount = Number.isFinite(count) && count >= 0 ? count : 0;
      const nextCount = safeCount + 1;
      localStorage.setItem('fb_visitor_count', nextCount.toString());
      return nextCount;
    } catch {
      return 1;
    }
  });

  // Admin session & Editable Titles state
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminDashboardTab>('music');
  const [connectNotice, setConnectNotice] = useState<string | null>(null);

  const [siteTitles, setSiteTitles] = useState<SiteTitles>(() => loadSiteTitles());

  useEffect(() => {
    saveSiteTitles(siteTitles);
  }, [siteTitles]);

  // Persistent site announcement & inline edit state
  const [announcement, setAnnouncement] = useState<string>(() => {
    return (
      localStorage.getItem('fb_site_announcement') ||
      'Chào mừng bạn đến với cửa tiệm cá cảnh của em Seally 🐚 Khám phá các tệp pastel bên dưới nhé!'
    );
  });
  const [announcementHistory, setAnnouncementHistory] = useState<AnnouncementItem[]>(() => {
    try {
      const saved = localStorage.getItem('fb_site_announcement_history');
      if (!saved) return [];
      return normalizeAnnouncementHistory(JSON.parse(saved));
    } catch {
      return [];
    }
  });
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(announcement);
  const [saveNoticeToHistory, setSaveNoticeToHistory] = useState(false);
  const [savePrevNoticeToHistory, setSavePrevNoticeToHistory] = useState(false);
  const [isAnnouncementHistoryOpen, setIsAnnouncementHistoryOpen] = useState(false);

  // Core Data: Characters, Default Tags, Roleplay Scenarios, Character Notes (Tệp 6), Connect Links
  const [characters, setCharacters] = useState<Character[]>(() => {
    try {
      const saved = localStorage.getItem('fb_characters');
      if (saved === null) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [defaultTags, setDefaultTags] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fb_default_tags');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return PRESET_DEFAULT_TAGS;
    } catch {
      return PRESET_DEFAULT_TAGS;
    }
  });

  const [roleplayScenarios, setRoleplayScenarios] = useState<RoleplayScenario[]>(() => {
    try {
      const saved = localStorage.getItem('fb_roleplay_scenarios');
      if (saved === null) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [characterNotes, setCharacterNotes] = useState<CharacterNote[]>(() => {
    try {
      const saved = localStorage.getItem('fb_character_notes');
      if (saved === null) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [partners, setPartners] = useState<PartnerProfile[]>(() => {
    try {
      const saved = localStorage.getItem('fb_partners');
      if (saved === null) return DEFAULT_PARTNERS;
      return normalizePartnersList(JSON.parse(saved));
    } catch {
      return DEFAULT_PARTNERS;
    }
  });

  const [connectLinks, setConnectLinks] = useState<ConnectLinks>(() => {
    try {
      const saved = localStorage.getItem('fb_connect_links');
      if (saved) {
        return { ...EMPTY_CONNECT_LINKS, ...JSON.parse(saved) };
      }
      return EMPTY_CONNECT_LINKS;
    } catch {
      return EMPTY_CONNECT_LINKS;
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fb_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [likedCharacterIds, setLikedCharacterIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LIKED_CHARACTERS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const [likedIdeaIds, setLikedIdeaIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LIKED_IDEAS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const [artworks, setArtworks] = useState<Artwork[]>(() => {
    try {
      const saved = localStorage.getItem('fb_artworks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [playlists] = useState<CustomPlaylist[]>(() => {
    try {
      const saved = localStorage.getItem('fb_playlists');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Full-page Kho Ảnh state
  const [isKhoAnhOpen, setIsKhoAnhOpen] = useState(false);
  const [khoAnhInitialUpload, setKhoAnhInitialUpload] = useState<boolean>(false);

  const approvedArtworkCount = useMemo(
    () => artworks.filter((a) => a.status === 'approved').length,
    [artworks]
  );

  const pendingArtworks = useMemo(
    () => artworks.filter((a) => a.status === 'pending'),
    [artworks]
  );

  const uniqueArtistCount = useMemo(() => {
    const set = new Set<string>();
    artworks.forEach((a) => {
      if (a.status === 'approved' && a.artistName?.trim()) {
        set.add(a.artistName.trim());
      }
    });
    return set.size;
  }, [artworks]);

  const handleOpenFullKhoAnh = (openUpload: boolean = false) => {
    setKhoAnhInitialUpload(openUpload);
    setIsKhoAnhOpen(true);
  };

  // Load artworks from IndexedDB on startup
  useEffect(() => {
    getAllArtworksFromDB().then((dbArtworks) => {
      if (dbArtworks && dbArtworks.length > 0) {
        setArtworks((prev) => {
          const map = new Map<string, Artwork>();
          prev.forEach((a) => map.set(a.id, a));
          dbArtworks.forEach((a) => map.set(a.id, a));
          return Array.from(map.values());
        });
      }
    });
  }, []);

  // Web music library (88 hardcoded default songs + auto-restore when empty/legacy)
  const [webMusic, setWebMusic] = useState<PlaylistItem[]>(() => {
    try {
      const saved = localStorage.getItem('fb_web_music');
      const savedVersion = localStorage.getItem(DEFAULT_PLAYLIST_VERSION_KEY);
      const adminEdited = localStorage.getItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY);
      const resolution = resolveInitialWebMusic(saved, savedVersion, adminEdited);
      if (resolution.shouldPersistSongs) {
        localStorage.setItem('fb_web_music', JSON.stringify(resolution.songs));
      }
      if (resolution.shouldMarkVersion) {
        localStorage.setItem(DEFAULT_PLAYLIST_VERSION_KEY, DEFAULT_PLAYLIST_VERSION);
      }
      if (resolution.shouldClearAdminEdited) {
        localStorage.removeItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY);
      }
      return resolution.songs;
    } catch {
      return createDefaultWebMusic();
    }
  });

  const [submittedIdeas, setSubmittedIdeas] = useState<IdeaSubmission[]>(() => {
    try {
      const saved = localStorage.getItem('fb_submitted_ideas');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isRefreshingIdeas, setIsRefreshingIdeas] = useState(false);

  // Web BGM preview-based playback state (HTML5 Audio Player)
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
  const [playerNotice, setPlayerNotice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const triedPreviewLookupRef = useRef<Set<string>>(new Set());

  // Active Modals
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [isCharDetailOpen, setIsCharDetailOpen] = useState(false);
  const [isStoryReaderOpen, setIsStoryReaderOpen] = useState(false);
  const [storyReadingChar, setStoryReadingChar] = useState<Character | null>(null);

  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [isRandomRoleplayOpen, setIsRandomRoleplayOpen] = useState(false);
  const [isIdeaModalOpen, setIsIdeaModalOpen] = useState(false);
  const [isAddCharModalOpen, setIsAddCharModalOpen] = useState(false);
  const [isAddMusicModalOpen, setIsAddMusicModalOpen] = useState(false);

  // Persistence effects
  useEffect(() => {
    localStorage.setItem('fb_site_announcement', announcement);
  }, [announcement]);

  useEffect(() => {
    try {
      localStorage.setItem('fb_site_announcement_history', JSON.stringify(announcementHistory));
    } catch (e) {
      console.warn('Could not persist announcement history', e);
    }
  }, [announcementHistory]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [inCoverView, isKhoAnhOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('fb_characters', JSON.stringify(characters));
    } catch (e) {
      console.warn('Storage quota exceeded for characters', e);
    }
  }, [characters]);

  useEffect(() => {
    localStorage.setItem('fb_default_tags', JSON.stringify(defaultTags));
  }, [defaultTags]);

  useEffect(() => {
    localStorage.setItem('fb_roleplay_scenarios', JSON.stringify(roleplayScenarios));
  }, [roleplayScenarios]);

  useEffect(() => {
    localStorage.setItem('fb_character_notes', JSON.stringify(characterNotes));
  }, [characterNotes]);

  useEffect(() => {
    try {
      localStorage.setItem('fb_partners', JSON.stringify(partners));
    } catch (e) {
      console.warn('Storage quota exceeded for partners', e);
    }
  }, [partners]);

  useEffect(() => {
    localStorage.setItem('fb_connect_links', JSON.stringify(connectLinks));
  }, [connectLinks]);

  useEffect(() => {
    localStorage.setItem('fb_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LIKED_CHARACTERS_STORAGE_KEY, JSON.stringify(likedCharacterIds));
    } catch {
      // ignore storage errors
    }
  }, [likedCharacterIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LIKED_IDEAS_STORAGE_KEY, JSON.stringify(likedIdeaIds));
    } catch {
      // ignore storage errors
    }
  }, [likedIdeaIds]);

  useEffect(() => {
    try {
      localStorage.setItem('fb_artworks', JSON.stringify(artworks));
    } catch (e) {
      console.warn('Storage quota exceeded for artworks', e);
    }
  }, [artworks]);

  useEffect(() => {
    localStorage.setItem('fb_playlists', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem('fb_web_music', JSON.stringify(webMusic));
  }, [webMusic]);

  useEffect(() => {
    localStorage.setItem('fb_submitted_ideas', JSON.stringify(submittedIdeas));
  }, [submittedIdeas]);

  // ------------------------------------------------------------------
  // MULTI-DEVICE CLOUD SYNC (Built-in /api/sync + configurable REST + localStorage)
  // ------------------------------------------------------------------
  const [customSyncEndpoint, setCustomSyncEndpoint] = useState<string>(() =>
    getConfiguredSyncEndpoint()
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(() => ({
    state: isBrowserOnline() ? 'idle' : 'offline',
    lastSyncedAt: getLastLocalSyncTimestamp(),
    endpoint: getConfiguredSyncEndpoint(),
  }));

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [firebaseAuthError, setFirebaseAuthError] = useState<string | null>(null);

  const [pendingSync, setPendingSync] = useState<PendingSyncState>(() => {
    try {
      const saved = localStorage.getItem(PENDING_SYNC_STORAGE_KEY);
      const parsed = saved
        ? normalizePendingSyncState(JSON.parse(saved))
        : createEmptyPendingSyncState();
      const bootstrapped = bootstrapUnsyncedLocalPending(
        parsed,
        {
          characters,
          roleplayScenarios,
          characterNotes,
          artworks,
        },
        getLastLocalSyncTimestamp()
      );
      if (hasAnyPendingSync(bootstrapped)) {
        localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(bootstrapped));
      }
      return bootstrapped;
    } catch {
      return createEmptyPendingSyncState();
    }
  });
  const pendingSyncRef = useRef<PendingSyncState>(pendingSync);
  const mutationEpochRef = useRef<number>(0);
  const lastDirectMutationFinishedAtRef = useRef<number>(0);
  const syncQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const isExpressApiAvailableRef = useRef<boolean | null>(null);

  const runSerializedSync = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = syncQueueRef.current.then(task, task);
    syncQueueRef.current = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }, []);

  const [syncBannerNotice, setSyncBannerNotice] = useState<{
    type: 'syncing' | 'synced' | 'error';
    text: string;
  } | null>(null);
  const syncBannerTimerRef = useRef<number | null>(null);

  const showSyncToast = useCallback(
    (type: 'syncing' | 'synced' | 'error', text: string, autoHideMs: number = 0) => {
      if (syncBannerTimerRef.current) {
        window.clearTimeout(syncBannerTimerRef.current);
        syncBannerTimerRef.current = null;
      }
      setSyncBannerNotice({ type, text });
      if (autoHideMs > 0) {
        syncBannerTimerRef.current = window.setTimeout(() => {
          syncBannerTimerRef.current = null;
          setSyncBannerNotice(null);
        }, autoHideMs);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (syncBannerTimerRef.current) {
        window.clearTimeout(syncBannerTimerRef.current);
      }
    };
  }, []);

  const commitPendingSync = useCallback(
    (updater: (prev: PendingSyncState) => PendingSyncState) => {
      mutationEpochRef.current += 1;
      const next = normalizePendingSyncState(updater(pendingSyncRef.current));
      pendingSyncRef.current = next;
      setPendingSync(next);
      try {
        localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const clearFlushedPendingSync = useCallback(
    (flushed: PendingSyncState) => {
      if (!hasAnyPendingSync(flushed)) return;
      const next = subtractPendingSyncState(pendingSyncRef.current, flushed);
      pendingSyncRef.current = next;
      setPendingSync(next);
      try {
        if (hasAnyPendingSync(next)) {
          localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(next));
        } else {
          localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }
    },
    []
  );

  const markItemPendingUpsert = useCallback(
    (
      kind: 'character' | 'scenario' | 'note' | 'artwork' | 'idea',
      id: string
    ) => {
      commitPendingSync((prev) => {
        if (kind === 'character') {
          return {
            ...prev,
            characterIds: [...prev.characterIds, id],
            deletedCharacterIds: prev.deletedCharacterIds.filter((x) => x !== id),
          };
        }
        if (kind === 'scenario') {
          return {
            ...prev,
            scenarioIds: [...prev.scenarioIds, id],
            deletedScenarioIds: prev.deletedScenarioIds.filter((x) => x !== id),
          };
        }
        if (kind === 'note') {
          return {
            ...prev,
            noteIds: [...prev.noteIds, id],
            deletedNoteIds: prev.deletedNoteIds.filter((x) => x !== id),
          };
        }
        if (kind === 'artwork') {
          return {
            ...prev,
            artworkIds: [...prev.artworkIds, id],
            deletedArtworkIds: prev.deletedArtworkIds.filter((x) => x !== id),
          };
        }
        return {
          ...prev,
          ideaIds: [...prev.ideaIds, id],
          deletedIdeaIds: prev.deletedIdeaIds.filter((x) => x !== id),
        };
      });
    },
    [commitPendingSync]
  );

  const clearItemPendingUpsert = useCallback(
    (
      kind: 'character' | 'scenario' | 'note' | 'artwork' | 'idea',
      id: string
    ) => {
      commitPendingSync((prev) => {
        if (kind === 'character') {
          return { ...prev, characterIds: prev.characterIds.filter((x) => x !== id) };
        }
        if (kind === 'scenario') {
          return { ...prev, scenarioIds: prev.scenarioIds.filter((x) => x !== id) };
        }
        if (kind === 'note') {
          return { ...prev, noteIds: prev.noteIds.filter((x) => x !== id) };
        }
        if (kind === 'artwork') {
          return { ...prev, artworkIds: prev.artworkIds.filter((x) => x !== id) };
        }
        return { ...prev, ideaIds: prev.ideaIds.filter((x) => x !== id) };
      });
    },
    [commitPendingSync]
  );

  const markItemPendingDelete = useCallback(
    (
      kind: 'character' | 'scenario' | 'note' | 'artwork' | 'idea',
      id: string
    ) => {
      commitPendingSync((prev) => {
        if (kind === 'character') {
          return {
            ...prev,
            characterIds: prev.characterIds.filter((x) => x !== id),
            deletedCharacterIds: [...prev.deletedCharacterIds, id],
          };
        }
        if (kind === 'scenario') {
          return {
            ...prev,
            scenarioIds: prev.scenarioIds.filter((x) => x !== id),
            deletedScenarioIds: [...prev.deletedScenarioIds, id],
          };
        }
        if (kind === 'note') {
          return {
            ...prev,
            noteIds: prev.noteIds.filter((x) => x !== id),
            deletedNoteIds: [...prev.deletedNoteIds, id],
          };
        }
        if (kind === 'artwork') {
          return {
            ...prev,
            artworkIds: prev.artworkIds.filter((x) => x !== id),
            deletedArtworkIds: [...prev.deletedArtworkIds, id],
          };
        }
        return {
          ...prev,
          ideaIds: prev.ideaIds.filter((x) => x !== id),
          deletedIdeaIds: [...prev.deletedIdeaIds, id],
        };
      });
    },
    [commitPendingSync]
  );

  const clearItemPendingDelete = useCallback(
    (
      kind: 'character' | 'scenario' | 'note' | 'artwork' | 'idea',
      id: string
    ) => {
      commitPendingSync((prev) => {
        if (kind === 'character') {
          return { ...prev, deletedCharacterIds: prev.deletedCharacterIds.filter((x) => x !== id) };
        }
        if (kind === 'scenario') {
          return { ...prev, deletedScenarioIds: prev.deletedScenarioIds.filter((x) => x !== id) };
        }
        if (kind === 'note') {
          return { ...prev, deletedNoteIds: prev.deletedNoteIds.filter((x) => x !== id) };
        }
        if (kind === 'artwork') {
          return { ...prev, deletedArtworkIds: prev.deletedArtworkIds.filter((x) => x !== id) };
        }
        return { ...prev, deletedIdeaIds: prev.deletedIdeaIds.filter((x) => x !== id) };
      });
    },
    [commitPendingSync]
  );

  const markConfigKeysDirty = useCallback(
    (keys: PendingConfigKey[]) => {
      commitPendingSync((prev) => ({
        ...prev,
        dirtyConfigKeys: [...prev.dirtyConfigKeys, ...keys],
      }));
    },
    [commitPendingSync]
  );

  const clearConfigKeysDirty = useCallback(
    (keys: PendingConfigKey[]) => {
      const removeSet = new Set(keys);
      commitPendingSync((prev) => ({
        ...prev,
        dirtyConfigKeys: prev.dirtyConfigKeys.filter((k) => !removeSet.has(k)),
      }));
    },
    [commitPendingSync]
  );

  const markPlaylistDirty = useCallback(
    (dirty: boolean) => {
      commitPendingSync((prev) => ({ ...prev, playlistDirty: dirty }));
    },
    [commitPendingSync]
  );

  const remoteVersionRef = useRef<number>(0);
  const isPushingRef = useRef<boolean>(false);
  const mirrorTimerRef = useRef<number | null>(null);
  const latestPayloadRef = useRef<AquariumSyncPayload>({
    characters: [],
    defaultTags: PRESET_DEFAULT_TAGS,
    roleplayScenarios: [],
    characterNotes: [],
    partners: DEFAULT_PARTNERS,
    connectLinks: EMPTY_CONNECT_LINKS,
    webMusic: createDefaultWebMusic(),
    artworks: [],
    submittedIdeas: [],
    siteTitles: DEFAULT_SITE_TITLES,
    announcement: '',
    announcementHistory: [],
  });

  const buildCurrentSyncPayload = useCallback(
    (): AquariumSyncPayload => ({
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
    }),
    [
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
    ]
  );

  latestPayloadRef.current = buildCurrentSyncPayload();

  const reconcileArtworkIndexedDb = useCallback(
    (nextArtworks: Artwork[]) => {
      const activeIds = new Set(nextArtworks.map((a) => a.id));
      const pendingUpserts = new Set(pendingSyncRef.current.artworkIds);
      void getAllArtworksFromDB()
        .then((dbArts) => {
          for (const dbArt of dbArts) {
            if (
              !activeIds.has(dbArt.id) &&
              !pendingUpserts.has(dbArt.id) &&
              (dbArt.status === 'approved' || isFirebaseAdmin)
            ) {
              void deleteArtworkFromDB(dbArt.id);
            }
          }
        })
        .catch(() => {
          // Ignore IndexedDB reconciliation failures
        });
    },
    [isFirebaseAdmin]
  );

  const applySyncedPayload = useCallback(
    (payload: AquariumSyncPayload, updatedAt: number) => {
      remoteVersionRef.current += 1;
      const preservedMusic = preserveResolvedSongPreviews(
        payload.webMusic,
        latestPayloadRef.current.webMusic
      );
      const nextPayload: AquariumSyncPayload =
        preservedMusic === payload.webMusic
          ? payload
          : { ...payload, webMusic: preservedMusic };
      latestPayloadRef.current = nextPayload;
      setCharacters(nextPayload.characters);
      setDefaultTags(nextPayload.defaultTags);
      setRoleplayScenarios(nextPayload.roleplayScenarios);
      setCharacterNotes(nextPayload.characterNotes);
      setPartners(normalizePartnersList(nextPayload.partners));
      setConnectLinks(nextPayload.connectLinks);
      setWebMusic(nextPayload.webMusic);
      setArtworks(nextPayload.artworks);
      reconcileArtworkIndexedDb(nextPayload.artworks);
      setSubmittedIdeas(nextPayload.submittedIdeas);
      setSiteTitles(nextPayload.siteTitles);
      setAnnouncement(nextPayload.announcement);
      setAnnouncementHistory(normalizeAnnouncementHistory(nextPayload.announcementHistory));
      setNoticeDraft(nextPayload.announcement);
      setSelectedChar((prev) =>
        prev ? nextPayload.characters.find((c) => c.id === prev.id) || null : null
      );
      setStoryReadingChar((prev) =>
        prev ? nextPayload.characters.find((c) => c.id === prev.id) || null : null
      );
      setLastLocalSyncTimestamp(updatedAt);
    },
    [reconcileArtworkIndexedDb]
  );

  const applyRemotePatch = useCallback(
    (patch: Partial<AquariumSyncPayload>, updatedAt: number) => {
      remoteVersionRef.current += 1;
      const pending = pendingSyncRef.current;
      const dirtyConfig = new Set(pending.dirtyConfigKeys);
      const localSnapshot = latestPayloadRef.current;
      const nextSnapshot: AquariumSyncPayload = { ...localSnapshot };

      if (patch.characters) {
        const mergedChars = mergeCharactersForSync(
          patch.characters,
          localSnapshot.characters,
          pending.characterIds,
          pending.deletedCharacterIds
        );
        nextSnapshot.characters = mergedChars;
        setCharacters(mergedChars);
        setSelectedChar((prev) =>
          prev ? mergedChars.find((c) => c.id === prev.id) || null : null
        );
        setStoryReadingChar((prev) =>
          prev ? mergedChars.find((c) => c.id === prev.id) || null : null
        );
      }

      if (patch.defaultTags && !dirtyConfig.has('defaultTags')) {
        nextSnapshot.defaultTags = patch.defaultTags;
        setDefaultTags(patch.defaultTags);
      }

      if (patch.roleplayScenarios) {
        const mergedScenarios = mergeCollectionWithPending<RoleplayScenario>(
          patch.roleplayScenarios,
          localSnapshot.roleplayScenarios,
          pending.scenarioIds,
          pending.deletedScenarioIds
        );
        nextSnapshot.roleplayScenarios = mergedScenarios;
        setRoleplayScenarios(mergedScenarios);
      }

      if (patch.characterNotes) {
        const mergedNotes = mergeCollectionWithPending<CharacterNote>(
          patch.characterNotes,
          localSnapshot.characterNotes,
          pending.noteIds,
          pending.deletedNoteIds
        );
        nextSnapshot.characterNotes = mergedNotes;
        setCharacterNotes(mergedNotes);
      }

      if (patch.partners && !dirtyConfig.has('partners')) {
        const normalizedPartners = normalizePartnersList(patch.partners);
        nextSnapshot.partners = normalizedPartners;
        setPartners(normalizedPartners);
      }

      if (patch.connectLinks && !dirtyConfig.has('connectLinks')) {
        nextSnapshot.connectLinks = patch.connectLinks;
        setConnectLinks(patch.connectLinks);
      }

      if (patch.webMusic !== undefined && !pending.playlistDirty) {
        const preservedMusic = preserveResolvedSongPreviews(
          patch.webMusic,
          localSnapshot.webMusic
        );
        nextSnapshot.webMusic = preservedMusic;
        setWebMusic(preservedMusic);
      }

      if (patch.artworks) {
        const mergedArtworks = mergeCollectionWithPending<Artwork>(
          patch.artworks,
          localSnapshot.artworks,
          pending.artworkIds,
          pending.deletedArtworkIds
        );
        nextSnapshot.artworks = mergedArtworks;
        setArtworks(mergedArtworks);
        reconcileArtworkIndexedDb(mergedArtworks);
      }

      if (patch.submittedIdeas) {
        const deletedIdeas = new Set(pending.deletedIdeaIds);
        const mergedIdeas = mergeCollectionWithPending<IdeaSubmission>(
          patch.submittedIdeas,
          localSnapshot.submittedIdeas,
          pending.ideaIds,
          pending.deletedIdeaIds,
          (remoteIdea, localIdea) => ({
            ...remoteIdea,
            ...localIdea,
            likes: Math.max(remoteIdea.likes || 0, localIdea.likes || 0),
            adminComments: mergeCommentsById(remoteIdea.adminComments, localIdea.adminComments),
          })
        ).filter((item) => !deletedIdeas.has(item.id));
        nextSnapshot.submittedIdeas = mergedIdeas;
        setSubmittedIdeas(mergedIdeas);
      }

      if (patch.siteTitles && !dirtyConfig.has('siteTitles')) {
        nextSnapshot.siteTitles = patch.siteTitles;
        setSiteTitles(patch.siteTitles);
      }

      if (patch.announcement && !dirtyConfig.has('announcement')) {
        nextSnapshot.announcement = patch.announcement;
        setAnnouncement(patch.announcement);
        setNoticeDraft(patch.announcement);
      }

      if (patch.announcementHistory !== undefined && !dirtyConfig.has('announcementHistory')) {
        const normalizedHist = normalizeAnnouncementHistory(patch.announcementHistory);
        nextSnapshot.announcementHistory = normalizedHist;
        setAnnouncementHistory(normalizedHist);
      }

      latestPayloadRef.current = nextSnapshot;
      const currentTs = getLastLocalSyncTimestamp();
      setLastLocalSyncTimestamp(Math.max(updatedAt, currentTs));
    },
    [reconcileArtworkIndexedDb]
  );

  const scheduleExpressSyncMirror = useCallback(
    (overridePayload?: AquariumSyncPayload, immediate: boolean = false) => {
      if (!isAdminLoggedIn || !isBrowserOnline()) return;
      if (
        customSyncEndpoint === DEFAULT_SYNC_ENDPOINT &&
        isExpressApiAvailableRef.current === false
      ) {
        return;
      }
      if (mirrorTimerRef.current) {
        window.clearTimeout(mirrorTimerRef.current);
        mirrorTimerRef.current = null;
      }
      const runMirror = () => {
        const payload = overridePayload ?? latestPayloadRef.current;
        void pushCloudSnapshot(payload, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint).then((res) => {
          if (customSyncEndpoint === DEFAULT_SYNC_ENDPOINT) {
            if (res.status === 404) {
              isExpressApiAvailableRef.current = false;
            } else if (res.ok) {
              isExpressApiAvailableRef.current = true;
            }
          }
        });
      };
      if (immediate) {
        runMirror();
      } else {
        mirrorTimerRef.current = window.setTimeout(() => {
          mirrorTimerRef.current = null;
          runMirror();
        }, 180);
      }
    },
    [customSyncEndpoint, isAdminLoggedIn]
  );

  const runDirectCloudMutation = useCallback(
    async (
      task: (user: User) => Promise<void>,
      options?: {
        mirrorPayload?: AquariumSyncPayload;
        successMessage?: string;
        onSuccess?: () => void;
      }
    ): Promise<boolean> => {
      if (options?.mirrorPayload) {
        scheduleExpressSyncMirror(options.mirrorPayload);
      } else if (isAdminLoggedIn) {
        scheduleExpressSyncMirror();
      }

      if (!isFirebaseConfigured) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'idle',
          endpoint: 'localStorage (Chưa cấu hình Firebase)',
          message: 'Đã lưu cục bộ — cần cấu hình Firebase để đồng bộ đa thiết bị',
        }));
        return false;
      }

      if (!firebaseUser || !isFirebaseAdmin) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'idle',
          endpoint: 'localStorage (Chưa đăng nhập Admin Firebase)',
          message: 'Đã lưu trên máy — cần Đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ Cloud',
        }));
        showSyncToast(
          'error',
          'Đã lưu trên máy này, nhưng CHƯA lên Cloud! Hãy mở Trái tim Vàng -> Đăng nhập Admin Firebase để đồng bộ sang mọi thiết bị.',
          6500
        );
        return false;
      }

      if (!isBrowserOnline()) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'offline',
          message: 'Ngoại tuyến · Đã giữ chờ đồng bộ',
        }));
        showSyncToast(
          'error',
          'Đang mất mạng — thay đổi đã được lưu tạm trên máy và sẽ tự đồng bộ lại khi có mạng.',
          4500
        );
        return false;
      }

      return runSerializedSync(async () => {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'syncing',
          endpoint: 'Firebase Cloud Firestore',
          message: 'Đang đồng bộ...',
        }));

        try {
          await task(firebaseUser);
          options?.onSuccess?.();
          const ts = Date.now();
          lastDirectMutationFinishedAtRef.current = ts;
          setLastLocalSyncTimestamp(ts);
          setSyncStatus({
            state: 'synced',
            lastSyncedAt: ts,
            endpoint: 'Firebase Cloud Firestore',
            message: options?.successMessage || 'Đã đồng bộ thành công',
          });
          if (options?.successMessage) {
            showSyncToast('synced', options.successMessage, 2800);
          }
          return true;
        } catch (err) {
          const friendlyError = formatFirestoreWriteErrorVi(err);
          setSyncStatus((prev) => ({
            ...prev,
            state: isBrowserOnline() ? 'error' : 'offline',
            endpoint: 'Firebase Cloud Firestore',
            message: friendlyError,
          }));
          showSyncToast('error', friendlyError, 6000);
          return false;
        }
      });
    },
    [
      firebaseUser,
      isAdminLoggedIn,
      isFirebaseAdmin,
      runSerializedSync,
      scheduleExpressSyncMirror,
      showSyncToast,
    ]
  );

  const handleUpdateTitle = useCallback(
    <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => {
      const next = { ...latestPayloadRef.current.siteTitles, [key]: value };
      setSiteTitles(next);
      latestPayloadRef.current = { ...latestPayloadRef.current, siteTitles: next };
      const mirrorPayload = { ...latestPayloadRef.current, siteTitles: next };
      markConfigKeysDirty(['siteTitles']);
      void runDirectCloudMutation(
        async (user) => {
          await saveAquariumConfigInFirestore({ siteTitles: next }, user, mirrorPayload);
        },
        {
          mirrorPayload,
          successMessage: 'Đã lưu tiêu đề lên Firebase Cloud Firestore',
          onSuccess: () => clearConfigKeysDirty(['siteTitles']),
        }
      );
    },
    [clearConfigKeysDirty, markConfigKeysDirty, runDirectCloudMutation]
  );

  const handleUpdateSiteTitles = useCallback(
    (nextTitles: SiteTitles) => {
      setSiteTitles(nextTitles);
      const mirrorPayload = { ...latestPayloadRef.current, siteTitles: nextTitles };
      latestPayloadRef.current = mirrorPayload;
      markConfigKeysDirty(['siteTitles']);
      void runDirectCloudMutation(
        async (user) => {
          await saveAquariumConfigInFirestore({ siteTitles: nextTitles }, user, mirrorPayload);
        },
        {
          mirrorPayload,
          successMessage: 'Đã lưu toàn bộ tiêu đề lên Firebase Cloud Firestore',
          onSuccess: () => clearConfigKeysDirty(['siteTitles']),
        }
      );
    },
    [clearConfigKeysDirty, markConfigKeysDirty, runDirectCloudMutation]
  );

  const handleResetSiteTitles = useCallback(() => {
    const reset = { ...DEFAULT_SITE_TITLES };
    setSiteTitles(reset);
    const mirrorPayload = { ...latestPayloadRef.current, siteTitles: reset };
    latestPayloadRef.current = mirrorPayload;
    markConfigKeysDirty(['siteTitles']);
    void runDirectCloudMutation(
      async (user) => {
        await saveAquariumConfigInFirestore({ siteTitles: reset }, user, mirrorPayload);
      },
      {
        mirrorPayload,
        successMessage: 'Đã khôi phục tiêu đề mặc định lên Firebase Cloud Firestore',
        onSuccess: () => clearConfigKeysDirty(['siteTitles']),
      }
    );
  }, [clearConfigKeysDirty, markConfigKeysDirty, runDirectCloudMutation]);

  const refreshIdeas = useCallback(async () => {
    if (!isBrowserOnline()) return;
    setIsRefreshingIdeas(true);
    try {
      const fbIdeas = isFirebaseConfigured
        ? await fetchIdeasFromFirestore(isFirebaseAdmin, firebaseUser)
        : null;
      if (fbIdeas !== null) {
        const pending = pendingSyncRef.current;
        const deletedIdeas = new Set(pending.deletedIdeaIds);
        setSubmittedIdeas((prev) => {
          const merged = mergeCollectionWithPending<IdeaSubmission>(
            fbIdeas,
            prev,
            pending.ideaIds,
            pending.deletedIdeaIds,
            (remoteIdea, localIdea) => ({
              ...remoteIdea,
              ...localIdea,
              likes: Math.max(remoteIdea.likes || 0, localIdea.likes || 0),
              adminComments: mergeCommentsById(remoteIdea.adminComments, localIdea.adminComments),
            })
          ).filter((item) => !deletedIdeas.has(item.id));
          latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: merged };
          return merged;
        });
        return;
      }

      if (isExpressApiAvailableRef.current !== false) {
        const cloudIdeas = await fetchIdeasFromCloud();
        if (cloudIdeas) {
          const deletedIdeas = new Set(pendingSyncRef.current.deletedIdeaIds);
          setSubmittedIdeas((prev) => {
            const merged = mergeIdeasLists(cloudIdeas, prev).filter(
              (item) => !deletedIdeas.has(item.id)
            );
            latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: merged };
            return merged;
          });
        }
      }
    } finally {
      setIsRefreshingIdeas(false);
    }
  }, [firebaseUser, isFirebaseAdmin]);

  useEffect(() => {
    if (activeFolder === 'idea') {
      void refreshIdeas();
    }
  }, [activeFolder, refreshIdeas]);

  const handlePullFromCloud = useCallback(
    async (showUserFeedback: boolean = false): Promise<boolean> => {
      if (!isBrowserOnline()) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'offline',
          message: 'Ngoại tuyến · Lưu localStorage',
        }));
        if (showUserFeedback) {
          showSyncToast('error', 'Đang ngoại tuyến · Đang dùng dữ liệu cục bộ', 3500);
        }
        return false;
      }

      return runSerializedSync(async () => {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'syncing',
          message: 'Đang đồng bộ...',
        }));
        if (showUserFeedback) {
          showSyncToast('syncing', 'Đang đồng bộ...');
        }

        let firebaseReachable = false;
        let firebasePulled = false;
        let firebaseErrorMsg: string | null = null;
        let latestRemoteTs = getLastLocalSyncTimestamp();
        let mergedRemotePayload: AquariumSyncPayload | null = null;

        // 1. ALWAYS pull server-first from Firebase Cloud Firestore BEFORE any write or /api/sync fallback
        if (isFirebaseConfigured) {
          try {
            const pullStartEpoch = mutationEpochRef.current;
            const fbRes = await pullAquariumFromFirestore(isFirebaseAdmin, firebaseUser);
            firebaseReachable = fbRes.reachable;
            if (fbRes.hasRemoteData && mutationEpochRef.current === pullStartEpoch) {
              const merged = mergeAquariumPayloadWithRemote(
                fbRes.payload,
                latestPayloadRef.current,
                pendingSyncRef.current
              );
              mergedRemotePayload = merged;
              latestRemoteTs = Math.max(fbRes.updatedAt, Date.now());
              applySyncedPayload(merged, fbRes.updatedAt);
              firebasePulled = true;
            }

            // Flush ONLY locally queued pending changes safely without deleting remote items
            if (firebaseUser && isFirebaseAdmin && hasAnyPendingSync(pendingSyncRef.current)) {
              const pendingSnapshot = pendingSyncRef.current;
              const flushedPayload = mergedRemotePayload ?? latestPayloadRef.current;
              const flushedTs = await flushPendingSyncToFirestore(
                flushedPayload,
                pendingSnapshot,
                firebaseUser
              );
              clearFlushedPendingSync(pendingSnapshot);
              latestRemoteTs = Math.max(latestRemoteTs, flushedTs);
              setLastLocalSyncTimestamp(latestRemoteTs);
              firebasePulled = true;
              scheduleExpressSyncMirror(flushedPayload, true);
            }
          } catch (fbErr) {
            const parsed = parseFirestoreErrorMessage(fbErr);
            if (parsed.isServiceDisabled) {
              firebaseErrorMsg =
                'Cloud Firestore chưa được bật hoặc API key chưa được cấp quyền Cloud Firestore API trong Firebase/Google Cloud Console.';
            } else if (parsed.isQuotaExceeded) {
              firebaseErrorMsg = 'Firebase Firestore đang tạm vượt giới hạn hạn mức (Quota exceeded).';
            } else if (parsed.isPermissionDenied) {
              firebaseErrorMsg = 'Thiếu quyền truy cập Cloud Firestore (Firestore Rules).';
            } else if (!parsed.isOfflineOrNetwork) {
              firebaseErrorMsg = 'Không thể kết nối Cloud Firestore lúc này.';
            }
          }
        }

        // 2. Fallback to /api/sync ONLY when Firestore has no data & Express API is available
        let res: Awaited<ReturnType<typeof pullCloudSnapshot>> = {
          ok: true,
          snapshot: null,
        };
        const shouldSkipMissingExpress =
          customSyncEndpoint === DEFAULT_SYNC_ENDPOINT &&
          isExpressApiAvailableRef.current === false;
        if (!firebasePulled && !shouldSkipMissingExpress) {
          res = await pullCloudSnapshot(customSyncEndpoint);
          if (customSyncEndpoint === DEFAULT_SYNC_ENDPOINT) {
            if (res.status === 404) {
              isExpressApiAvailableRef.current = false;
            } else if (res.ok) {
              isExpressApiAvailableRef.current = true;
            }
          }
          if (
            res.ok &&
            res.snapshot &&
            sanitizeSyncPayload(res.snapshot.data) &&
            (showUserFeedback || shouldAcceptRemoteSnapshot(latestRemoteTs, res.snapshot))
          ) {
            const mergedFromCloud = mergeAquariumPayloadWithRemote(
              res.snapshot.data,
              latestPayloadRef.current,
              pendingSyncRef.current
            );
            mergedRemotePayload = mergedFromCloud;
            latestRemoteTs = res.snapshot.updatedAt;
            applySyncedPayload(mergedFromCloud, res.snapshot.updatedAt);
          }
        }

        if (!firebasePulled && isExpressApiAvailableRef.current !== false) {
          await refreshIdeas();
        }

        const pendingCountNow = countPendingSyncItems(pendingSyncRef.current);

        if (firebaseErrorMsg) {
          setSyncStatus((prev) => ({
            ...prev,
            state: 'error',
            endpoint: 'Firebase Cloud Firestore',
            message: firebaseErrorMsg,
          }));
          if (showUserFeedback) {
            showSyncToast('error', firebaseErrorMsg, 5000);
          }
          return false;
        }

        if (firebasePulled || firebaseReachable) {
          const finalTs = latestRemoteTs || Date.now();
          if (isAdminLoggedIn && !isFirebaseAdmin && pendingCountNow > 0) {
            const msg = `Đang có ${pendingCountNow} thay đổi trên máy chưa lên Cloud — hãy Đăng nhập Admin Firebase!`;
            setSyncStatus({
              state: 'idle',
              lastSyncedAt: finalTs,
              endpoint: 'Firebase Cloud Firestore',
              message: msg,
            });
            if (showUserFeedback) {
              showSyncToast('error', msg, 5500);
            }
            return true;
          }
          setSyncStatus({
            state: 'synced',
            lastSyncedAt: finalTs,
            endpoint: 'Firebase Cloud Firestore',
            message: 'Đã đồng bộ thành công',
          });
          if (showUserFeedback) {
            showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
          }
          return true;
        }

        if (mergedRemotePayload && res.snapshot) {
          setSyncStatus({
            state: 'synced',
            lastSyncedAt: res.snapshot.updatedAt,
            endpoint: customSyncEndpoint,
            message: 'Đã đồng bộ thành công',
          });
          if (showUserFeedback) {
            showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
          }
          return true;
        }

        if (!res.ok) {
          setSyncStatus((prev) => ({
            ...prev,
            state: res.offline ? 'offline' : 'error',
            message: res.offline
              ? 'Ngoại tuyến · Lưu localStorage'
              : 'Đã lưu cục bộ (localStorage)',
          }));
          if (showUserFeedback) {
            showSyncToast('error', 'Không thể đồng bộ lúc này, đã giữ dữ liệu cục bộ', 3500);
          }
          return false;
        }

        setSyncStatus((prev) => ({
          ...prev,
          state: 'synced',
          lastSyncedAt: prev.lastSyncedAt || Date.now(),
          endpoint: customSyncEndpoint,
          message: 'Đã đồng bộ thành công',
        }));
        if (showUserFeedback) {
          showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
        }
        return true;
      });
    },
    [
      applySyncedPayload,
      clearFlushedPendingSync,
      customSyncEndpoint,
      firebaseUser,
      isAdminLoggedIn,
      isFirebaseAdmin,
      refreshIdeas,
      runSerializedSync,
      scheduleExpressSyncMirror,
      showSyncToast,
    ]
  );

  const pushLatestSnapshotNow = useCallback(
    async (
      overridePayload?: AquariumSyncPayload,
      options?: { keepalive?: boolean; showToast?: boolean }
    ): Promise<boolean> => {
      const localDraft = overridePayload ?? latestPayloadRef.current;
      if (!isBrowserOnline()) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'offline',
          message: 'Ngoại tuyến · Lưu localStorage',
        }));
        if (options?.showToast) {
          showSyncToast('error', 'Đang ngoại tuyến · Đã lưu cục bộ', 3500);
        }
        return false;
      }

      if (isPushingRef.current) {
        if (options?.keepalive) {
          void pushCloudSnapshot(localDraft, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint, {
            keepalive: true,
          });
        }
        return true;
      }

      return runSerializedSync(async () => {
        isPushingRef.current = true;
        setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'Đang đồng bộ...' }));
        if (options?.showToast) {
          showSyncToast('syncing', 'Đang đồng bộ...');
        }

        try {
          let finalPayload = localDraft;
          let firebaseSaved = false;

          if (isFirebaseConfigured && firebaseUser && isFirebaseAdmin) {
            const pendingSnapshot = pendingSyncRef.current;
            const currentDraft = overridePayload ?? latestPayloadRef.current;
            // ALWAYS read latest server state first and merge safely before non-destructive push
            const fbRes = await pullAquariumFromFirestore(true, firebaseUser);
            if (fbRes.hasRemoteData) {
              finalPayload = mergeAquariumPayloadWithRemote(
                fbRes.payload,
                currentDraft,
                pendingSnapshot
              );
              applySyncedPayload(finalPayload, Math.max(fbRes.updatedAt, Date.now()));
            } else {
              finalPayload = currentDraft;
            }
            const fbTs = await pushAquariumToFirestore(finalPayload, firebaseUser);
            for (const id of pendingSnapshot.deletedCharacterIds) {
              await deleteCharacterInFirestore(id);
            }
            for (const id of pendingSnapshot.deletedScenarioIds) {
              await deleteScenarioFromFirestore(id);
            }
            for (const id of pendingSnapshot.deletedNoteIds) {
              await deleteCharacterNoteFromFirestore(id);
            }
            for (const id of pendingSnapshot.deletedArtworkIds) {
              await deleteArtworkFromFirestore(id);
            }
            for (const id of pendingSnapshot.deletedIdeaIds) {
              await deleteIdeaFromFirestore(id, true);
            }
            clearFlushedPendingSync(pendingSnapshot);
            setLastLocalSyncTimestamp(fbTs);
            firebaseSaved = true;
          }

          let res: Awaited<ReturnType<typeof pushCloudSnapshot>> = { ok: false };
          const shouldSkipMissingExpress =
            customSyncEndpoint === DEFAULT_SYNC_ENDPOINT &&
            isExpressApiAvailableRef.current === false;
          if (!shouldSkipMissingExpress) {
            res = await pushCloudSnapshot(
              finalPayload,
              ADMIN_DEFAULT_PASSWORD,
              customSyncEndpoint,
              options
            );
            if (customSyncEndpoint === DEFAULT_SYNC_ENDPOINT) {
              if (res.status === 404) {
                isExpressApiAvailableRef.current = false;
              } else if (res.ok) {
                isExpressApiAvailableRef.current = true;
              }
            }
          }

          if (firebaseSaved || (res.ok && res.snapshot)) {
            const ts = (firebaseSaved ? getLastLocalSyncTimestamp() : res.snapshot?.updatedAt) || Date.now();
            setLastLocalSyncTimestamp(ts);
            setSyncStatus({
              state: 'synced',
              lastSyncedAt: ts,
              endpoint: firebaseSaved ? 'Firebase Cloud Firestore' : customSyncEndpoint,
              message: 'Đã đồng bộ thành công',
            });
            if (options?.showToast) {
              showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
            }
            return true;
          }

          const needsAuthMsg =
            !isFirebaseConfigured
              ? 'Chưa cấu hình Firebase — dữ liệu đang lưu cục bộ.'
              : !firebaseUser || !isFirebaseAdmin
              ? 'Cần Đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ lên Cloud giữa các thiết bị!'
              : 'Lưu Cloud chưa thành công, đã giữ bản cục bộ';

          setSyncStatus((prev) => ({
            ...prev,
            state: res.offline ? 'offline' : 'error',
            message: res.offline ? 'Ngoại tuyến · Lưu localStorage' : needsAuthMsg,
          }));
          if (options?.showToast) {
            showSyncToast('error', needsAuthMsg, 5500);
          }
          return false;
        } catch (err) {
          const errMsg = formatFirestoreWriteErrorVi(err);
          setSyncStatus((prev) => ({
            ...prev,
            state: 'error',
            endpoint: 'Firebase Cloud Firestore',
            message: errMsg,
          }));
          if (options?.showToast) {
            showSyncToast('error', errMsg, 5500);
          }
          return false;
        } finally {
          isPushingRef.current = false;
        }
      });
    },
    [
      applySyncedPayload,
      clearFlushedPendingSync,
      customSyncEndpoint,
      firebaseUser,
      isFirebaseAdmin,
      runSerializedSync,
      showSyncToast,
    ]
  );

  const handlePushToCloud = useCallback(async (): Promise<boolean> => {
    return pushLatestSnapshotNow(latestPayloadRef.current, { showToast: true });
  }, [pushLatestSnapshotNow]);

  const handleSaveAndSyncNow = useCallback(async (): Promise<boolean> => {
    return pushLatestSnapshotNow(latestPayloadRef.current, { showToast: true });
  }, [pushLatestSnapshotNow]);

  const handleAdminLogout = useCallback(() => {
    if (mirrorTimerRef.current) {
      window.clearTimeout(mirrorTimerRef.current);
      mirrorTimerRef.current = null;
    }
    const snapshotBeforeLogout = latestPayloadRef.current;
    const pendingBeforeLogout = pendingSyncRef.current;
    const currentFirebaseUser = firebaseUser;
    const currentIsFirebaseAdmin = isFirebaseAdmin;
    setIsAdminLoggedIn(false);
    setIsEditMode(false);
    setFirebaseAuthError(null);

    if (isFirebaseConfigured && currentFirebaseUser && currentIsFirebaseAdmin) {
      void runSerializedSync(async () => {
        if (hasAnyPendingSync(pendingBeforeLogout)) {
          try {
            const fbRes = await pullAquariumFromFirestore(true, currentFirebaseUser);
            const merged = fbRes.hasRemoteData
              ? mergeAquariumPayloadWithRemote(fbRes.payload, snapshotBeforeLogout, pendingBeforeLogout)
              : snapshotBeforeLogout;
            await flushPendingSyncToFirestore(merged, pendingBeforeLogout, currentFirebaseUser);
            clearFlushedPendingSync(pendingBeforeLogout);
          } catch {
            // Keep pending in localStorage for next login
          }
        }
        await signOutFirebase();
        setFirebaseUser(null);
        setIsFirebaseAdmin(false);
      });
    } else if (currentFirebaseUser) {
      void signOutFirebase();
      setFirebaseUser(null);
      setIsFirebaseAdmin(false);
    }

    if (isExpressApiAvailableRef.current !== false || customSyncEndpoint !== DEFAULT_SYNC_ENDPOINT) {
      void pushCloudSnapshot(snapshotBeforeLogout, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint);
    }
  }, [clearFlushedPendingSync, customSyncEndpoint, firebaseUser, isFirebaseAdmin, runSerializedSync]);

  const handleUpdateSyncEndpoint = useCallback((nextEndpoint: string) => {
    const saved = saveConfiguredSyncEndpoint(nextEndpoint);
    setCustomSyncEndpoint(saved);
    setSyncStatus((prev) => ({ ...prev, endpoint: saved }));
  }, []);

  const handleExportBackup = useCallback(() => {
    const snapshot = {
      version: 1,
      updatedAt: Date.now(),
      data: latestPayloadRef.current,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seally-aquarium-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleImportBackup = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as { data?: unknown; updatedAt?: number };
        const rawData = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
        const sanitized = sanitizeSyncPayload(rawData);
        if (!sanitized) {
          return { ok: false, error: 'Cấu trúc file JSON không đúng định dạng tiệm cá.' };
        }
        const ts = typeof parsed.updatedAt === 'number' && parsed.updatedAt > 0 ? parsed.updatedAt : Date.now();
        localStorage.setItem(DEFAULT_PLAYLIST_VERSION_KEY, DEFAULT_PLAYLIST_VERSION);
        if (sanitized.webMusic.length < DEFAULT_WEB_MUSIC.length) {
          localStorage.setItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY, '1');
        } else {
          localStorage.removeItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY);
        }
        setCurrentSongIndex(0);
        applySyncedPayload(sanitized, ts);
        commitPendingSync((prev) => ({
          ...prev,
          characterIds: sanitized.characters.map((c) => c.id),
          scenarioIds: sanitized.roleplayScenarios.map((s) => s.id),
          noteIds: sanitized.characterNotes.map((n) => n.id),
          artworkIds: sanitized.artworks.map((a) => a.id),
          ideaIds: sanitized.submittedIdeas.map((i) => i.id),
          dirtyConfigKeys: [
            'announcement',
            'announcementHistory',
            'defaultTags',
            'connectLinks',
            'partners',
            'siteTitles',
          ],
          playlistDirty: true,
        }));
        if (isAdminLoggedIn) {
          void pushLatestSnapshotNow(sanitized, { showToast: true });
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Không thể đọc file JSON.' };
      }
    },
    [applySyncedPayload, commitPendingSync, isAdminLoggedIn, pushLatestSnapshotNow]
  );

  const handleFirebaseSignIn = useCallback(
    async (email: string, password: string) => {
      setFirebaseAuthError(null);
      showSyncToast('syncing', 'Đang đăng nhập & đồng bộ Firebase...');
      try {
        const user = await signInFirebaseWithEmailPassword(email, password);
        if (!user.emailVerified) {
          const sent = await sendAdminEmailVerification(user);
          await signOutFirebase();
          setFirebaseUser(null);
          setIsFirebaseAdmin(false);
          const verifyMsg = sent
            ? `Tài khoản ${user.email || ''} đã đăng nhập nhưng email chưa được xác minh. Hệ thống vừa gửi link xác minh vào hộp thư của bạn — vui lòng mở email xác minh rồi đăng nhập lại!`
            : `Tài khoản ${user.email || ''} chưa xác minh email (emailVerified = false). Vui lòng xác minh email rồi đăng nhập lại.`;
          setFirebaseAuthError(verifyMsg);
          showSyncToast('error', verifyMsg, 6500);
          return;
        }

        const adminOk = await checkFirestoreAdminAccess(user);
        if (!adminOk) {
          await signOutFirebase();
          setFirebaseUser(null);
          setIsFirebaseAdmin(false);
          const deniedMsg = `Tài khoản ${user.email || ''} không có quyền Admin Firebase (chỉ cho phép ${FIREBASE_ADMIN_EMAIL} hoặc UID trong collection admins).`;
          setFirebaseAuthError(deniedMsg);
          showSyncToast('error', deniedMsg, 5500);
          return;
        }

        try {
          await ensureFirebaseUserProfile(user);
        } catch {
          // Non-fatal profile metadata sync
        }

        setFirebaseUser(user);
        setIsFirebaseAdmin(true);
        setIsAdminLoggedIn(true);
        setIsEditMode(true);

        await runSerializedSync(async () => {
          // ALWAYS read server state from Firestore first, then merge safely with local pending changes
          const fbRes = await pullAquariumFromFirestore(true, user);
          const pendingSnapshot = pendingSyncRef.current;
          const localDraft = latestPayloadRef.current;

          if (!fbRes.hasRemoteData) {
            const ts = await pushAquariumToFirestore(localDraft, user);
            clearFlushedPendingSync(pendingSnapshot);
            setLastLocalSyncTimestamp(ts);
            setSyncStatus({
              state: 'synced',
              lastSyncedAt: ts,
              endpoint: 'Firebase Cloud Firestore',
              message: 'Đã đồng bộ thành công',
            });
            showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
          } else {
            const merged = mergeAquariumPayloadWithRemote(
              fbRes.payload,
              localDraft,
              pendingSnapshot
            );
            applySyncedPayload(merged, fbRes.updatedAt);
            let finalTs = fbRes.updatedAt;
            if (hasAnyPendingSync(pendingSnapshot)) {
              const flushedTs = await flushPendingSyncToFirestore(
                merged,
                pendingSnapshot,
                user
              );
              clearFlushedPendingSync(pendingSnapshot);
              finalTs = Math.max(finalTs, flushedTs);
              setLastLocalSyncTimestamp(finalTs);
            }
            if (isExpressApiAvailableRef.current !== false || customSyncEndpoint !== DEFAULT_SYNC_ENDPOINT) {
              void pushCloudSnapshot(merged, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint);
            }
            setSyncStatus({
              state: 'synced',
              lastSyncedAt: Math.max(finalTs, Date.now()),
              endpoint: 'Firebase Cloud Firestore',
              message: 'Đã đồng bộ thành công',
            });
            showSyncToast('synced', 'Đã đồng bộ thành công!', 3500);
          }
        });
      } catch (err) {
        const parsed = parseFirestoreErrorMessage(err);
        const friendlyMsg =
          parsed.isServiceDisabled || parsed.isPermissionDenied || parsed.isQuotaExceeded
            ? formatFirestoreWriteErrorVi(err)
            : formatFirebaseAuthErrorVi(err);
        setFirebaseAuthError(friendlyMsg);
        showSyncToast('error', friendlyMsg, 5500);
      }
    },
    [applySyncedPayload, clearFlushedPendingSync, customSyncEndpoint, runSerializedSync, showSyncToast]
  );

  const handleFirebaseSignOut = useCallback(async () => {
    await signOutFirebase();
    setFirebaseUser(null);
    setIsFirebaseAdmin(false);
    setFirebaseAuthError(null);
  }, []);

  // Subscribe to Firebase Auth changes; when Admin auth is restored, pull+merge+flush pending changes safely
  useEffect(() => {
    const unsubscribe = subscribeAuthChanges(async (user) => {
      setFirebaseUser(user);
      try {
        if (user) {
          const adminOk = await checkFirestoreAdminAccess(user);
          setIsFirebaseAdmin(adminOk);
          if (adminOk) {
            setIsAdminLoggedIn(true);
            if (isFirebaseConfigured) {
              await runSerializedSync(async () => {
                try {
                  const pullStartEpoch = mutationEpochRef.current;
                  const fbRes = await pullAquariumFromFirestore(true, user);
                  const pendingSnapshot = pendingSyncRef.current;
                  const localDraft = latestPayloadRef.current;
                  const merged =
                    fbRes.hasRemoteData && mutationEpochRef.current === pullStartEpoch
                      ? mergeAquariumPayloadWithRemote(fbRes.payload, localDraft, pendingSnapshot)
                      : localDraft;
                  if (fbRes.hasRemoteData && mutationEpochRef.current === pullStartEpoch) {
                    applySyncedPayload(merged, fbRes.updatedAt);
                  }
                  if (hasAnyPendingSync(pendingSnapshot)) {
                    const flushedTs = await flushPendingSyncToFirestore(
                      merged,
                      pendingSnapshot,
                      user
                    );
                    lastDirectMutationFinishedAtRef.current = flushedTs;
                    clearFlushedPendingSync(pendingSnapshot);
                    setLastLocalSyncTimestamp(flushedTs);
                  }
                  setSyncStatus({
                    state: 'synced',
                    lastSyncedAt: Math.max(fbRes.updatedAt, Date.now()),
                    endpoint: 'Firebase Cloud Firestore',
                    message: 'Đã đồng bộ thành công',
                  });
                } catch (err) {
                  const parsed = parseFirestoreErrorMessage(err);
                  if (parsed.isServiceDisabled || parsed.isPermissionDenied || parsed.isQuotaExceeded) {
                    showSyncToast('error', formatFirestoreWriteErrorVi(err), 5000);
                  }
                }
              });
            }
          }
        } else {
          setIsFirebaseAdmin(false);
        }
      } finally {
        setIsFirebaseAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, [applySyncedPayload, clearFlushedPendingSync, runSerializedSync, showSyncToast]);

  // Real-time Cloud Firestore snapshot listeners for ALL devices
  useEffect(() => {
    if (!isFirebaseAuthReady || !isFirebaseConfigured) return;
    const unsubscribe = subscribeAquariumRealtime(
      firebaseUser,
      isFirebaseAdmin,
      (patch, updatedAt) => {
        applyRemotePatch(patch, updatedAt);
        setSyncStatus((prev) => ({
          ...prev,
          state: 'synced',
          lastSyncedAt: Math.max(updatedAt, prev.lastSyncedAt),
          endpoint: 'Firebase Cloud Firestore',
          message: 'Đã đồng bộ thành công',
        }));
      },
      (err) => {
        const parsed = parseFirestoreErrorMessage(err);
        if (parsed.isServiceDisabled || parsed.isPermissionDenied || parsed.isQuotaExceeded) {
          setSyncStatus((prev) => ({
            ...prev,
            state: 'error',
            endpoint: 'Firebase Cloud Firestore',
            message: formatFirestoreWriteErrorVi(err),
          }));
        }
      }
    );
    return () => unsubscribe();
  }, [isFirebaseAuthReady, firebaseUser, isFirebaseAdmin, applyRemotePatch]);

  // Real-time Server-Sent Events (/api/sync/stream) fallback for instant Express mirror sync
  useEffect(() => {
    if (customSyncEndpoint !== DEFAULT_SYNC_ENDPOINT) return;
    const localDeviceId = getOrCreateDeviceId();
    const unsubscribe = subscribeCloudSyncStream((snapshot) => {
      if (snapshot.updatedBy === localDeviceId) return;
      if (isPushingRef.current) return;
      const currentLocalTs = getLastLocalSyncTimestamp();
      if (snapshot.updatedAt <= currentLocalTs) return;
      const merged = mergeAquariumPayloadWithRemote(
        snapshot.data,
        latestPayloadRef.current,
        pendingSyncRef.current
      );
      applySyncedPayload(merged, snapshot.updatedAt);
      setSyncStatus({
        state: 'synced',
        lastSyncedAt: snapshot.updatedAt,
        endpoint: DEFAULT_SYNC_ENDPOINT,
        message: 'Đã đồng bộ thành công',
      });
    });
    return () => unsubscribe();
  }, [customSyncEndpoint, applySyncedPayload]);

  // Sync per-user character like receipts when signed into Firebase
  useEffect(() => {
    if (!isFirebaseAuthReady || !isFirebaseConfigured || !firebaseUser?.emailVerified || characters.length === 0) {
      return;
    }
    let cancelled = false;
    void fetchUserLikedCharacterIdsFromFirestore(characters, firebaseUser).then((remoteLiked) => {
      if (cancelled || remoteLiked.length === 0) return;
      setLikedCharacterIds((prev) => {
        const merged = Array.from(new Set([...prev, ...remoteLiked]));
        return merged.length === prev.length ? prev : merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [isFirebaseAuthReady, firebaseUser, characters]);

  // Sync per-user idea like receipts when signed into Firebase
  useEffect(() => {
    if (!isFirebaseAuthReady || !isFirebaseConfigured || !firebaseUser?.emailVerified || submittedIdeas.length === 0) {
      return;
    }
    let cancelled = false;
    void fetchUserLikedIdeaIdsFromFirestore(submittedIdeas, firebaseUser).then((remoteLiked) => {
      if (cancelled || remoteLiked.length === 0) return;
      setLikedIdeaIds((prev) => {
        const merged = Array.from(new Set([...prev, ...remoteLiked]));
        return merged.length === prev.length ? prev : merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [isFirebaseAuthReady, firebaseUser, submittedIdeas]);

  const handlePullFromCloudRef = useRef(handlePullFromCloud);
  handlePullFromCloudRef.current = handlePullFromCloud;
  const isAdminLoggedInRef = useRef(isAdminLoggedIn);
  isAdminLoggedInRef.current = isAdminLoggedIn;

  // Pull latest cloud snapshot AFTER Firebase Auth initializes, and on focus/visibility/reconnect
  useEffect(() => {
    if (!isFirebaseAuthReady) return;
    void handlePullFromCloudRef.current(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void handlePullFromCloudRef.current(false);
      } else if (
        document.visibilityState === 'hidden' &&
        isAdminLoggedInRef.current &&
        mirrorTimerRef.current !== null &&
        isExpressApiAvailableRef.current !== false
      ) {
        window.clearTimeout(mirrorTimerRef.current);
        mirrorTimerRef.current = null;
        void pushCloudSnapshot(latestPayloadRef.current, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint, {
          keepalive: true,
        });
      }
    };
    const onPageHide = () => {
      if (
        isAdminLoggedInRef.current &&
        mirrorTimerRef.current !== null &&
        isExpressApiAvailableRef.current !== false
      ) {
        window.clearTimeout(mirrorTimerRef.current);
        mirrorTimerRef.current = null;
        void pushCloudSnapshot(latestPayloadRef.current, ADMIN_DEFAULT_PASSWORD, customSyncEndpoint, {
          keepalive: true,
        });
      }
    };
    const onFocusOrOnline = () => {
      void handlePullFromCloudRef.current(false);
    };
    const onOffline = () => {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'offline',
        message: 'Ngoại tuyến · Lưu localStorage',
      }));
    };
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isPushingRef.current) {
        void handlePullFromCloudRef.current(false);
      }
    }, 30000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [customSyncEndpoint, isFirebaseAuthReady]);

  // Audio playback controls
  const handleNextSong = useCallback(() => {
    if (webMusic.length === 0) return;
    const nextIdx = findNextAvailablePreviewIndex(currentSongIndex, webMusic, 'next');
    setCurrentSongIndex(nextIdx);
    setIsPlaying(true);
    setCurrentTime(0);
  }, [currentSongIndex, webMusic]);

  const handlePrevSong = useCallback(() => {
    if (webMusic.length === 0) return;
    const prevIdx = findNextAvailablePreviewIndex(currentSongIndex, webMusic, 'prev');
    setCurrentSongIndex(prevIdx);
    setIsPlaying(true);
    setCurrentTime(0);
  }, [currentSongIndex, webMusic]);

  const handleShuffle = useCallback(() => {
    if (webMusic.length === 0) return;
    const shuffled = [...webMusic];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setWebMusic(shuffled);
    const nextPreviewIdx = shuffled.findIndex((s) => hasValidPreview(s));
    const targetIdx = nextPreviewIdx !== -1 ? nextPreviewIdx : 0;
    setCurrentSongIndex(targetIdx);
    setIsPlaying(true);
    setCurrentTime(0);
  }, [webMusic]);

  const handleSeek = (time: number) => {
    if (audioRef.current && !isNaN(time)) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const currentSong = webMusic[currentSongIndex] || null;

  const resolveAndAttachPreview = useCallback(async (song: PlaylistItem): Promise<string | null> => {
    const existing = getDirectAudioUrl(song);
    if (existing) return existing;
    if (triedPreviewLookupRef.current.has(song.id)) return null;
    triedPreviewLookupRef.current.add(song.id);

    try {
      const params = new URLSearchParams({
        title: song.title,
        artist: song.artist || '',
      });
      const res = await fetch(`/api/music/preview?${params.toString()}`);
      if (!res.ok) return null;
      const data = (await res.json()) as { previewUrl?: string | null };
      if (data.previewUrl && typeof data.previewUrl === 'string') {
        const resolvedUrl = data.previewUrl;
        setWebMusic((prev) => {
          const next = prev.map((item) =>
            item.id === song.id ? { ...item, previewUrl: resolvedUrl } : item
          );
          latestPayloadRef.current = { ...latestPayloadRef.current, webMusic: next };
          return next;
        });
        return resolvedUrl;
      }
    } catch {
      // Ignore network lookup failures cleanly
    }
    return null;
  }, []);

  useEffect(() => {
    if (webMusic.length > 0 && currentSongIndex >= webMusic.length) {
      setCurrentSongIndex(0);
    }
  }, [webMusic.length, currentSongIndex]);

  useEffect(() => {
    if (!audioRef.current || !currentSong) return;

    const audio = audioRef.current;
    const targetUrl = getDirectAudioUrl(currentSong);

    if (!targetUrl) {
      if (!isPlaying) return;

      let cancelled = false;
      if (!triedPreviewLookupRef.current.has(currentSong.id)) {
        setPlayerNotice(`Đang tìm preview 30s cho "${currentSong.title}"...`);
        void resolveAndAttachPreview(currentSong).then((foundUrl) => {
          if (cancelled) return;
          if (foundUrl) {
            setPlayerNotice(null);
            return;
          }
          setPlayerNotice(`"${currentSong.title}" chưa có preview. Đang chuyển bài tiếp theo...`);
          const nextIdx = findNextAvailablePreviewIndex(currentSongIndex, webMusic, 'next');
          if (nextIdx !== currentSongIndex) {
            window.setTimeout(() => {
              if (!cancelled) {
                setCurrentSongIndex(nextIdx);
                setPlayerNotice(null);
              }
            }, 900);
          }
        });
        return () => {
          cancelled = true;
        };
      }

      setPlayerNotice(`"${currentSong.title}" chưa có preview. Đang chuyển bài tiếp theo...`);
      const nextIdx = findNextAvailablePreviewIndex(currentSongIndex, webMusic, 'next');
      if (nextIdx !== currentSongIndex) {
        const timeout = window.setTimeout(() => {
          setCurrentSongIndex(nextIdx);
          setPlayerNotice(null);
        }, 900);
        return () => window.clearTimeout(timeout);
      }
      return;
    }

    if (audio.src !== targetUrl) {
      audio.src = targetUrl;
      audio.load();
    }

    if (isPlaying) {
      setPlayerNotice(null);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsAutoplayBlocked(false))
          .catch((err) => {
            if (err.name === 'NotAllowedError') {
              setIsAutoplayBlocked(true);
              setIsPlaying(false);
            }
          });
      }
    } else {
      audio.pause();
    }
  }, [isPlaying, currentSongIndex, currentSong, webMusic, resolveAndAttachPreview]);

  const handleTogglePlay = () => {
    if (webMusic.length === 0) {
      handleOpenFolder('playlist');
      return;
    }
    setIsPlaying(!isPlaying);
  };

  // Character handlers
  const handleToggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavoriteIds((prev) => toggleFavoriteId(prev, id));
  };

  const handleLikeCharacter = async (charId: string) => {
    const targetChar = latestPayloadRef.current.characters.find((c) => c.id === charId);
    const prevLikedIds = likedCharacterIds;
    const prevLikes = targetChar ? Math.max(0, Math.floor(Number(targetChar.likes) || 0)) : 0;
    const { nextLikedIds, nextLiked, delta } = toggleSingleLikeId(likedCharacterIds, charId);

    setLikedCharacterIds(nextLikedIds);
    setCharacters((prev) => {
      const next = prev.map((c) => (c.id === charId ? applyCharacterLikeDelta(c, delta) : c));
      latestPayloadRef.current = { ...latestPayloadRef.current, characters: next };
      return next;
    });
    if (selectedChar && selectedChar.id === charId) {
      setSelectedChar((prev) => (prev ? applyCharacterLikeDelta(prev, delta) : null));
    }

    if (isFirebaseConfigured && firebaseUser?.emailVerified && targetChar) {
      try {
        const fbLikeRes = await likeCharacterInFirestore(targetChar, nextLiked);
        if (fbLikeRes.ok && typeof fbLikeRes.likes === 'number') {
          const canonicalLikes = fbLikeRes.likes;
          setLikedCharacterIds((prev) =>
            fbLikeRes.liked
              ? Array.from(new Set([...prev, charId]))
              : prev.filter((id) => id !== charId)
          );
          setCharacters((prev) => {
            const next = prev.map((c) => (c.id === charId ? { ...c, likes: canonicalLikes } : c));
            latestPayloadRef.current = { ...latestPayloadRef.current, characters: next };
            return next;
          });
          setSelectedChar((prev) =>
            prev && prev.id === charId ? { ...prev, likes: canonicalLikes } : prev
          );
          scheduleExpressSyncMirror();
          return;
        }
      } catch (err) {
        setLikedCharacterIds(prevLikedIds);
        setCharacters((prev) => {
          const next = prev.map((c) => (c.id === charId ? { ...c, likes: prevLikes } : c));
          latestPayloadRef.current = { ...latestPayloadRef.current, characters: next };
          return next;
        });
        setSelectedChar((prev) =>
          prev && prev.id === charId ? { ...prev, likes: prevLikes } : prev
        );
        showSyncToast('error', formatFirestoreWriteErrorVi(err), 4500);
        return;
      }
    }

    if (isExpressApiAvailableRef.current !== false) {
      const cloudRes = await toggleCharacterLikeInCloud(charId, nextLiked);
      if (cloudRes.ok && typeof cloudRes.likes === 'number') {
        const canonicalLikes = cloudRes.likes;
        setCharacters((prev) => {
          const next = prev.map((c) => (c.id === charId ? { ...c, likes: canonicalLikes } : c));
          latestPayloadRef.current = { ...latestPayloadRef.current, characters: next };
          return next;
        });
        setSelectedChar((prev) =>
          prev && prev.id === charId ? { ...prev, likes: canonicalLikes } : prev
        );
      }
    }
  };

  const handleAddComment = async (
    charId: string,
    author: string,
    content: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const targetChar = latestPayloadRef.current.characters.find((c) => c.id === charId);
    const newComment: CommentItem = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      author,
      content,
      createdAt: Date.now(),
    };
    const nextChars = latestPayloadRef.current.characters.map((c) =>
      c.id === charId ? { ...c, comments: [...(c.comments || []), newComment] } : c
    );
    setCharacters(nextChars);
    latestPayloadRef.current = { ...latestPayloadRef.current, characters: nextChars };
    if (selectedChar && selectedChar.id === charId) {
      setSelectedChar((prev) =>
        prev ? { ...prev, comments: [...(prev.comments || []), newComment] } : null
      );
    }

    if (isFirebaseConfigured && firebaseUser?.emailVerified && targetChar) {
      try {
        const serverComments = await commentCharacterInFirestore(targetChar, newComment);
        if (Array.isArray(serverComments)) {
          setCharacters((prev) => {
            const synced = prev.map((c) =>
              c.id === charId ? { ...c, comments: serverComments } : c
            );
            latestPayloadRef.current = { ...latestPayloadRef.current, characters: synced };
            return synced;
          });
          setSelectedChar((prev) =>
            prev && prev.id === charId ? { ...prev, comments: serverComments } : prev
          );
        }
        scheduleExpressSyncMirror({ ...latestPayloadRef.current });
        return { ok: true };
      } catch (err) {
        setCharacters((prev) => {
          const rolledBack = prev.map((c) =>
            c.id === charId
              ? { ...c, comments: (c.comments || []).filter((cmt) => cmt.id !== newComment.id) }
              : c
          );
          latestPayloadRef.current = { ...latestPayloadRef.current, characters: rolledBack };
          return rolledBack;
        });
        setSelectedChar((prev) =>
          prev && prev.id === charId
            ? {
                ...prev,
                comments: (prev.comments || []).filter((cmt) => cmt.id !== newComment.id),
              }
            : prev
        );
        const errMsg = formatFirestoreWriteErrorVi(err);
        showSyncToast('error', errMsg, 4500);
        return { ok: false, error: errMsg };
      }
    }

    if (isExpressApiAvailableRef.current !== false) {
      void pushGuestEventToCloud({ type: 'comment', characterId: charId, comment: { ...newComment } });
    }
    return { ok: true };
  };

  const handleAddCharacter = (
    newCharData: Omit<Character, 'id' | 'likes' | 'comments' | 'createdAt'>
  ) => {
    const newChar: Character = {
      ...newCharData,
      id: `char_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      likes: 0,
      comments: [],
      createdAt: Date.now(),
    };
    const nextChars = [newChar, ...latestPayloadRef.current.characters];
    const mirrorPayload = { ...latestPayloadRef.current, characters: nextChars };
    setCharacters(nextChars);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingUpsert('character', newChar.id);
    void runDirectCloudMutation(
      async (user) => {
        await upsertCharacterInFirestore(newChar, user);
      },
      {
        mirrorPayload,
        successMessage: `Đã lưu nhân vật "${newChar.name}" lên Firebase Cloud Firestore`,
        onSuccess: () => clearItemPendingUpsert('character', newChar.id),
      }
    );
  };

  const handleDeleteCharacter = (id: string) => {
    const nextChars = latestPayloadRef.current.characters.filter((c) => c.id !== id);
    const mirrorPayload = { ...latestPayloadRef.current, characters: nextChars };
    setCharacters(nextChars);
    latestPayloadRef.current = mirrorPayload;
    setFavoriteIds((prev) => prev.filter((favId) => favId !== id));
    if (selectedChar?.id === id) {
      setIsCharDetailOpen(false);
      setSelectedChar(null);
    }
    markItemPendingDelete('character', id);
    void runDirectCloudMutation(
      async () => {
        await deleteCharacterInFirestore(id);
      },
      {
        mirrorPayload,
        successMessage: 'Đã xóa nhân vật trên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingDelete('character', id),
      }
    );
  };

  const handleUpdateCharacterAdminNote = (charId: string, rawNote: string) => {
    if (!isAdminLoggedIn) return;
    const cleanNote = normalizeCharacterAdminNote(rawNote);
    const fallbackChar = latestPayloadRef.current.characters.find((c) => c.id === charId);
    const nextChars = updateCharacterAdminNoteInList(
      latestPayloadRef.current.characters,
      charId,
      cleanNote
    );
    const mirrorPayload = { ...latestPayloadRef.current, characters: nextChars };
    setCharacters(nextChars);
    latestPayloadRef.current = mirrorPayload;
    setSelectedChar((prev) =>
      prev && prev.id === charId ? { ...prev, adminNote: cleanNote || undefined } : prev
    );
    markItemPendingUpsert('character', charId);
    void runDirectCloudMutation(
      async () => {
        await updateCharacterAdminNoteInFirestore(charId, cleanNote, fallbackChar, isFirebaseAdmin);
      },
      {
        mirrorPayload,
        successMessage: 'Đã cập nhật ghi chú nhân vật lên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingUpsert('character', charId),
      }
    );
  };

  const handleUpdateCharacterCopy = (
    charId: string,
    rawDescription: string,
    rawNote: string
  ) => {
    if (!isAdminLoggedIn) return;
    const cleanDesc = normalizeCharacterDescription(rawDescription);
    const cleanNote = normalizeCharacterAdminNote(rawNote);
    const fallbackChar = latestPayloadRef.current.characters.find((c) => c.id === charId);
    const nextChars = updateCharacterCopyInList(
      latestPayloadRef.current.characters,
      charId,
      cleanDesc,
      cleanNote
    );
    const mirrorPayload = { ...latestPayloadRef.current, characters: nextChars };
    setCharacters(nextChars);
    latestPayloadRef.current = mirrorPayload;
    setSelectedChar((prev) =>
      prev && prev.id === charId
        ? {
            ...prev,
            description: cleanDesc || undefined,
            adminNote: cleanNote || undefined,
          }
        : prev
    );
    markItemPendingUpsert('character', charId);
    void runDirectCloudMutation(
      async () => {
        await updateCharacterCopyInFirestore(
          charId,
          cleanDesc,
          cleanNote,
          fallbackChar,
          isFirebaseAdmin
        );
      },
      {
        mirrorPayload,
        successMessage: 'Đã lưu mô tả nhân vật lên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingUpsert('character', charId),
      }
    );
  };

  // Artwork handlers
  const handleAddArtwork = async (
    newArt: Omit<Artwork, 'id' | 'createdAt'>
  ): Promise<{ ok: boolean; error?: string }> => {
    const art: Artwork = {
      ...newArt,
      id: `art_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    const cacheArt: Artwork = art;
    const prevArtworks = latestPayloadRef.current.artworks;
    const updated = [cacheArt, ...prevArtworks];
    const mirrorPayload = { ...latestPayloadRef.current, artworks: updated };

    setArtworks(updated);
    latestPayloadRef.current = mirrorPayload;
    try {
      localStorage.setItem('fb_artworks', JSON.stringify(updated));
    } catch (e) {
      console.warn('Storage quota for artworks', e);
    }
    await saveArtworkToDB(cacheArt);

    if (isFirebaseConfigured && firebaseUser && isFirebaseAdmin) {
      markItemPendingUpsert('artwork', art.id);
      const synced = await runDirectCloudMutation(
        async (user) => {
          await upsertArtworkInFirestore(art, user);
        },
        {
          mirrorPayload,
          successMessage: 'Đã lưu tranh lên Firebase Cloud Firestore',
          onSuccess: () => clearItemPendingUpsert('artwork', art.id),
        }
      );
      if (!synced) {
        clearItemPendingUpsert('artwork', art.id);
        setArtworks(prevArtworks);
        latestPayloadRef.current = { ...latestPayloadRef.current, artworks: prevArtworks };
        try {
          localStorage.setItem('fb_artworks', JSON.stringify(prevArtworks));
        } catch {
          // ignore storage quota errors
        }
        await deleteArtworkFromDB(art.id);
        return {
          ok: false,
          error: isBrowserOnline()
            ? 'Không thể lưu tranh lên Firebase Cloud Firestore, vui lòng kiểm tra lại.'
            : 'Đang mất mạng — chưa thể gửi tranh lên Firebase Cloud Firestore.',
        };
      }
      return { ok: true };
    }

    if (isFirebaseConfigured && firebaseUser?.emailVerified) {
      try {
        await submitArtworkToFirestore(art);
        if (isExpressApiAvailableRef.current !== false) {
          void pushGuestEventToCloud({
            type: 'artwork',
            item: cacheArt as unknown as Record<string, unknown>,
          });
        }
        return { ok: true };
      } catch (err) {
        setArtworks(prevArtworks);
        latestPayloadRef.current = { ...latestPayloadRef.current, artworks: prevArtworks };
        try {
          localStorage.setItem('fb_artworks', JSON.stringify(prevArtworks));
        } catch {
          // ignore storage quota errors
        }
        await deleteArtworkFromDB(art.id);
        const errMsg = formatFirestoreWriteErrorVi(err);
        showSyncToast('error', errMsg, 4500);
        return { ok: false, error: errMsg };
      }
    }

    if (isAdminLoggedIn) {
      markItemPendingUpsert('artwork', art.id);
      scheduleExpressSyncMirror(mirrorPayload);
    } else if (isExpressApiAvailableRef.current !== false) {
      void pushGuestEventToCloud({
        type: 'artwork',
        item: art as unknown as Record<string, unknown>,
      });
    }
    return { ok: true };
  };

  const handleApproveArtwork = async (id: string) => {
    const updated = latestPayloadRef.current.artworks.map((a) =>
      a.id === id ? { ...a, status: 'approved' as const } : a
    );
    const mirrorPayload = { ...latestPayloadRef.current, artworks: updated };
    setArtworks(updated);
    latestPayloadRef.current = mirrorPayload;
    try {
      localStorage.setItem('fb_artworks', JSON.stringify(updated));
    } catch (e) {
      console.warn('Storage quota for artworks', e);
    }
    const target = updated.find((a) => a.id === id);
    if (target) {
      await saveArtworkToDB(target);
      markItemPendingUpsert('artwork', id);
      void runDirectCloudMutation(
        async (user) => {
          await upsertArtworkInFirestore(target, user);
        },
        {
          mirrorPayload,
          successMessage: 'Đã duyệt tranh lên Firebase Cloud Firestore',
          onSuccess: () => clearItemPendingUpsert('artwork', id),
        }
      );
    }
  };

  const handleDeleteArtwork = async (
    id: string,
    credentials?: { artistName?: string; passcode?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    const prevArtworks = latestPayloadRef.current.artworks;
    const targetArt = prevArtworks.find((a) => a.id === id);

    if (!isAdminLoggedIn) {
      const artistName = credentials?.artistName?.trim() || '';
      const passcode = credentials?.passcode?.trim() || '';
      if (!artistName || !passcode) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ Tên Họa Nô và mã PIN xóa tranh.' };
      }
      if (!targetArt || !canDeleteArtwork(targetArt, artistName, passcode, false)) {
        return {
          ok: false,
          error: 'Tên Họa Nô hoặc mã PIN xóa tranh chưa đúng (hoặc tranh chỉ có thể xóa bởi Admin).',
        };
      }
      if (isFirebaseConfigured && firebaseUser?.emailVerified) {
        try {
          await deleteArtworkFromFirestore(id);
        } catch {
          // If not Firebase owner, local deletion proceeds only if locally authored
        }
      }
    }

    const updated = prevArtworks.filter((a) => a.id !== id);
    const mirrorPayload = { ...latestPayloadRef.current, artworks: updated };
    setArtworks(updated);
    latestPayloadRef.current = mirrorPayload;
    try {
      localStorage.setItem('fb_artworks', JSON.stringify(updated));
    } catch (e) {
      console.warn('Storage quota for artworks', e);
    }
    await deleteArtworkFromDB(id);

    if (isAdminLoggedIn) {
      markItemPendingDelete('artwork', id);
      const synced = await runDirectCloudMutation(
        async () => {
          await deleteArtworkFromFirestore(id);
        },
        {
          mirrorPayload,
          successMessage: 'Đã xóa tranh trên Firebase Cloud Firestore',
          onSuccess: () => clearItemPendingDelete('artwork', id),
        }
      );
      if (!synced && isFirebaseConfigured && isFirebaseAdmin && isBrowserOnline()) {
        clearItemPendingDelete('artwork', id);
        setArtworks(prevArtworks);
        latestPayloadRef.current = { ...latestPayloadRef.current, artworks: prevArtworks };
        try {
          localStorage.setItem('fb_artworks', JSON.stringify(prevArtworks));
        } catch {
          // ignore storage quota errors
        }
        const restoreArt = prevArtworks.find((a) => a.id === id);
        if (restoreArt) await saveArtworkToDB(restoreArt);
        return { ok: false, error: 'Không thể xóa tranh trên Firebase Cloud Firestore.' };
      }
      return { ok: true };
    }

    return { ok: true };
  };

  // Enter aquarium from cover screen
  const handleEnterAquarium = () => {
    if (exitedToCoverRef.current) {
      setBannerIndex((prev) => getNextBannerIndex(prev, CHIIKAWA_BANNERS.length));
      exitedToCoverRef.current = false;
    }
    setInCoverView(false);
    setIsPlaying(true);
    setCurrentTime(0);

    const firstSong = webMusic[currentSongIndex] || webMusic[0];
    const initialUrl = getDirectAudioUrl(firstSong);

    if (audioRef.current && initialUrl) {
      audioRef.current.src = initialUrl;
      audioRef.current
        .play()
        .then(() => setIsAutoplayBlocked(false))
        .catch((err) => {
          if (err.name === 'NotAllowedError') {
            setIsAutoplayBlocked(true);
          }
        });
    }
  };

  const handleSelectSong = (index: number) => {
    if (index >= 0 && index < webMusic.length) {
      const selected = webMusic[index];
      const directUrl = getDirectAudioUrl(selected);
      if (!directUrl && triedPreviewLookupRef.current.has(selected.id)) {
        setPlayerNotice(`"${selected.title}" chưa có preview. Đang chuyển bài tiếp theo...`);
        const nextIdx = findNextAvailablePreviewIndex(index, webMusic, 'next');
        setCurrentSongIndex(nextIdx);
        setIsPlaying(true);
        setCurrentTime(0);
        setTimeout(() => setPlayerNotice(null), 3000);
      } else {
        setPlayerNotice(
          directUrl ? null : `Đang tìm preview 30s cho "${selected.title}"...`
        );
        setCurrentSongIndex(index);
        setIsPlaying(true);
        setCurrentTime(0);
      }
    }
  };

  const handleAddWebMusic = (song: Omit<PlaylistItem, 'id'>) => {
    const newSong: PlaylistItem = {
      ...song,
      id: `bgm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    localStorage.setItem(DEFAULT_PLAYLIST_VERSION_KEY, DEFAULT_PLAYLIST_VERSION);
    localStorage.setItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY, '1');
    const nextMusic = [...latestPayloadRef.current.webMusic, newSong];
    const mirrorPayload = { ...latestPayloadRef.current, webMusic: nextMusic };
    setWebMusic(nextMusic);
    latestPayloadRef.current = mirrorPayload;
    markPlaylistDirty(true);
    void runDirectCloudMutation(
      async (user) => {
        await savePlaylistInFirestore(nextMusic, user);
      },
      {
        mirrorPayload,
        successMessage: 'Đã thêm nhạc lên Firebase Cloud Firestore',
        onSuccess: () => markPlaylistDirty(false),
      }
    );
    if (!getDirectAudioUrl(newSong)) {
      void resolveAndAttachPreview(newSong);
    }
  };

  const handleDeleteSong = (songId: string) => {
    const currentList = latestPayloadRef.current.webMusic;
    const removeIdx = currentList.findIndex((s) => s.id === songId);
    if (removeIdx === -1) return;
    const updated = currentList.filter((s) => s.id !== songId);
    localStorage.setItem(DEFAULT_PLAYLIST_VERSION_KEY, DEFAULT_PLAYLIST_VERSION);
    if (updated.length > 0) {
      localStorage.setItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY, '1');
    } else {
      localStorage.removeItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY);
    }
    const mirrorPayload = { ...latestPayloadRef.current, webMusic: updated };
    setWebMusic(updated);
    latestPayloadRef.current = mirrorPayload;
    if (updated.length === 0) {
      setIsPlaying(false);
      setCurrentSongIndex(0);
    } else if (removeIdx < currentSongIndex) {
      setCurrentSongIndex(currentSongIndex - 1);
    } else if (removeIdx === currentSongIndex) {
      setCurrentSongIndex(Math.min(currentSongIndex, updated.length - 1));
    }
    markPlaylistDirty(true);
    void runDirectCloudMutation(
      async (user) => {
        await savePlaylistInFirestore(updated, user);
      },
      {
        mirrorPayload,
        successMessage: 'Đã cập nhật danh sách nhạc lên Firebase Cloud Firestore',
        onSuccess: () => markPlaylistDirty(false),
      }
    );
  };

  const handleRestoreDefaultPlaylist = () => {
    const defaults = createDefaultWebMusic();
    triedPreviewLookupRef.current.clear();
    localStorage.setItem(DEFAULT_PLAYLIST_VERSION_KEY, DEFAULT_PLAYLIST_VERSION);
    localStorage.removeItem(DEFAULT_PLAYLIST_ADMIN_EDITED_KEY);
    const mirrorPayload = { ...latestPayloadRef.current, webMusic: defaults };
    setWebMusic(defaults);
    setCurrentSongIndex(0);
    setCurrentTime(0);
    latestPayloadRef.current = mirrorPayload;
    markPlaylistDirty(true);
    void runDirectCloudMutation(
      async (user) => {
        await savePlaylistInFirestore(defaults, user);
      },
      {
        mirrorPayload,
        successMessage: 'Đã khôi phục playlist mặc định lên Firebase Cloud Firestore',
        onSuccess: () => markPlaylistDirty(false),
      }
    );
  };

  const handleUpdateDefaultTags = (newTags: string[]) => {
    const mirrorPayload = { ...latestPayloadRef.current, defaultTags: newTags };
    setDefaultTags(newTags);
    latestPayloadRef.current = mirrorPayload;
    markConfigKeysDirty(['defaultTags']);
    void runDirectCloudMutation(
      async (user) => {
        await saveAquariumConfigInFirestore({ defaultTags: newTags }, user, mirrorPayload);
      },
      {
        mirrorPayload,
        successMessage: 'Đã cập nhật Tags lên Firebase Cloud Firestore',
        onSuccess: () => clearConfigKeysDirty(['defaultTags']),
      }
    );
  };

  const handleAddScenario = (scenarioData: Omit<RoleplayScenario, 'id' | 'createdAt'>) => {
    const newScenario: RoleplayScenario = {
      ...scenarioData,
      id: `rp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    const next = [newScenario, ...latestPayloadRef.current.roleplayScenarios];
    const mirrorPayload = { ...latestPayloadRef.current, roleplayScenarios: next };
    setRoleplayScenarios(next);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingUpsert('scenario', newScenario.id);
    void runDirectCloudMutation(
      async (user) => {
        await upsertScenarioInFirestore(newScenario, user);
      },
      {
        mirrorPayload,
        successMessage: 'Đã lưu kịch bản Roleplay lên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingUpsert('scenario', newScenario.id),
      }
    );
  };

  const handleDeleteScenario = (id: string) => {
    const next = latestPayloadRef.current.roleplayScenarios.filter((s) => s.id !== id);
    const mirrorPayload = { ...latestPayloadRef.current, roleplayScenarios: next };
    setRoleplayScenarios(next);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingDelete('scenario', id);
    void runDirectCloudMutation(
      async () => {
        await deleteScenarioFromFirestore(id);
      },
      {
        mirrorPayload,
        successMessage: 'Đã xóa kịch bản Roleplay trên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingDelete('scenario', id),
      }
    );
  };

  // Tệp 6: Character Note CRUD
  const handleAddNote = (noteData: Omit<CharacterNote, 'id' | 'createdAt'>) => {
    const newNote: CharacterNote = {
      ...noteData,
      id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    const next = [newNote, ...latestPayloadRef.current.characterNotes];
    const mirrorPayload = { ...latestPayloadRef.current, characterNotes: next };
    setCharacterNotes(next);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingUpsert('note', newNote.id);
    void runDirectCloudMutation(
      async (user) => {
        await upsertCharacterNoteInFirestore(newNote, user);
      },
      {
        mirrorPayload,
        successMessage: 'Đã lưu ghi chú nhân vật lên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingUpsert('note', newNote.id),
      }
    );
  };

  const handleUpdateNote = (
    id: string,
    updates: Partial<Omit<CharacterNote, 'id' | 'createdAt'>>
  ) => {
    let updatedNote: CharacterNote | null = null;
    const next = latestPayloadRef.current.characterNotes.map((n) => {
      if (n.id === id) {
        updatedNote = { ...n, ...updates, updatedAt: Date.now() };
        return updatedNote;
      }
      return n;
    });
    const mirrorPayload = { ...latestPayloadRef.current, characterNotes: next };
    setCharacterNotes(next);
    latestPayloadRef.current = mirrorPayload;
    if (updatedNote) {
      const noteToSave = updatedNote;
      markItemPendingUpsert('note', id);
      void runDirectCloudMutation(
        async (user) => {
          await upsertCharacterNoteInFirestore(noteToSave, user);
        },
        {
          mirrorPayload,
          successMessage: 'Đã cập nhật ghi chú nhân vật lên Firebase Cloud Firestore',
          onSuccess: () => clearItemPendingUpsert('note', id),
        }
      );
    }
  };

  const handleDeleteNote = (id: string) => {
    const next = latestPayloadRef.current.characterNotes.filter((n) => n.id !== id);
    const mirrorPayload = { ...latestPayloadRef.current, characterNotes: next };
    setCharacterNotes(next);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingDelete('note', id);
    void runDirectCloudMutation(
      async () => {
        await deleteCharacterNoteFromFirestore(id);
      },
      {
        mirrorPayload,
        successMessage: 'Đã xóa ghi chú nhân vật trên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingDelete('note', id),
      }
    );
  };

  const handleUpdatePartner = (
    id: string,
    updates: Partial<Omit<PartnerProfile, 'id'>>
  ) => {
    const next = normalizePartnersList(
      (latestPayloadRef.current.partners ?? DEFAULT_PARTNERS).map((p) =>
        p.id === id ? { ...p, ...updates } : p
      )
    );
    const mirrorPayload = { ...latestPayloadRef.current, partners: next };
    setPartners(next);
    latestPayloadRef.current = mirrorPayload;
    markConfigKeysDirty(['partners']);
    void runDirectCloudMutation(
      async (user) => {
        await saveAquariumConfigInFirestore({ partners: next }, user, mirrorPayload);
      },
      {
        mirrorPayload,
        successMessage: 'Đã lưu thông tin Partner lên Firebase Cloud Firestore',
        onSuccess: () => clearConfigKeysDirty(['partners']),
      }
    );
  };

  const handleUpdateConnectLinks = (links: ConnectLinks) => {
    const mirrorPayload = { ...latestPayloadRef.current, connectLinks: links };
    setConnectLinks(links);
    latestPayloadRef.current = mirrorPayload;
    markConfigKeysDirty(['connectLinks']);
    void runDirectCloudMutation(
      async (user) => {
        await saveAquariumConfigInFirestore({ connectLinks: links }, user, mirrorPayload);
      },
      {
        mirrorPayload,
        successMessage: 'Đã lưu Connect links lên Firebase Cloud Firestore',
        onSuccess: () => clearConfigKeysDirty(['connectLinks']),
      }
    );
  };

  const openAdminAtTab = (tab: AdminDashboardTab) => {
    setAdminInitialTab(tab);
    setIsAdminModalOpen(true);
  };

  const handleSubmitIdea = async (
    ideaData: Omit<IdeaSubmission, 'id' | 'createdAt'>
  ): Promise<{ ok: boolean; error?: string }> => {
    const newIdea: IdeaSubmission = {
      ...ideaData,
      id: `idea_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
      likes: 0,
      adminComments: [],
    };

    if (isFirebaseConfigured && firebaseUser?.emailVerified) {
      try {
        await submitIdeaToFirestore(newIdea);
        const next = mergeIdeasLists([newIdea], latestPayloadRef.current.submittedIdeas);
        setSubmittedIdeas(next);
        latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
        if (isExpressApiAvailableRef.current !== false) {
          void postIdeaToCloud(newIdea);
        }
        return { ok: true };
      } catch (err) {
        const errMsg = formatFirestoreWriteErrorVi(err);
        showSyncToast('error', errMsg, 4500);
        return { ok: false, error: errMsg };
      }
    }

    const next = mergeIdeasLists([newIdea], latestPayloadRef.current.submittedIdeas);
    setSubmittedIdeas(next);
    latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
    if (isExpressApiAvailableRef.current !== false) {
      await postIdeaToCloud(newIdea);
    }
    return { ok: true };
  };

  const handleLikeIdea = async (ideaId: string) => {
    const targetIdea = latestPayloadRef.current.submittedIdeas.find((item) => item.id === ideaId);
    const prevLikedIds = likedIdeaIds;
    const prevLikes = targetIdea ? Math.max(0, Math.floor(Number(targetIdea.likes) || 0)) : 0;
    const { nextLikedIds, nextLiked, delta } = toggleSingleLikeId(likedIdeaIds, ideaId);

    setLikedIdeaIds(nextLikedIds);
    setSubmittedIdeas((prev) => {
      const next = prev.map((item) =>
        item.id === ideaId ? applyIdeaLikeDelta(item, delta) : item
      );
      latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
      return next;
    });

    if (isFirebaseConfigured && firebaseUser?.emailVerified && targetIdea) {
      try {
        const fbRes = await likeIdeaInFirestore(targetIdea, nextLiked);
        if (fbRes.ok && typeof fbRes.likes === 'number') {
          const canonicalLikes = fbRes.likes;
          setLikedIdeaIds((prev) =>
            fbRes.liked
              ? Array.from(new Set([...prev, ideaId]))
              : prev.filter((id) => id !== ideaId)
          );
          setSubmittedIdeas((prev) => {
            const next = prev.map((item) =>
              item.id === ideaId ? { ...item, likes: canonicalLikes } : item
            );
            latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
            return next;
          });
          return;
        }
      } catch (err) {
        setLikedIdeaIds(prevLikedIds);
        setSubmittedIdeas((prev) => {
          const next = prev.map((item) =>
            item.id === ideaId ? { ...item, likes: prevLikes } : item
          );
          latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
          return next;
        });
        showSyncToast('error', formatFirestoreWriteErrorVi(err), 4500);
        return;
      }
    }

    if (isExpressApiAvailableRef.current !== false) {
      const updatedFromCloud = await likeIdeaInCloud(ideaId, targetIdea, nextLiked);
      if (updatedFromCloud) {
        setSubmittedIdeas((prev) => {
          const next = mergeIdeasLists([updatedFromCloud], prev);
          latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
          return next;
        });
      }
    }
  };

  const handleCommentIdea = async (
    ideaId: string,
    content: string,
    author: string = 'Chủ Web'
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdminLoggedIn) {
      return { ok: false, error: 'Chỉ chủ web / Admin mới có quyền viết bình luận.' };
    }
    const validation = validateAdminIdeaComment(content);
    if (!validation.valid) {
      return { ok: false, error: validation.error || 'Bình luận chưa hợp lệ.' };
    }

    const targetIdea = latestPayloadRef.current.submittedIdeas.find((item) => item.id === ideaId);
    const prevIdeas = latestPayloadRef.current.submittedIdeas;
    const trimmedAuthor = author.trim() || 'Chủ Web';
    const trimmedContent = content.trim();
    const commentCreatedAt = Date.now();
    const newComment: CommentItem = {
      id: `icmt_${commentCreatedAt}_${Math.random().toString(36).substring(2, 6)}`,
      author: trimmedAuthor,
      content: trimmedContent,
      createdAt: commentCreatedAt,
    };

    const nextIdeas = prevIdeas.map((item) =>
      item.id === ideaId
        ? {
            ...item,
            adminComments: mergeCommentsById(item.adminComments || [], [newComment]),
          }
        : item
    );
    setSubmittedIdeas(nextIdeas);
    latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: nextIdeas };

    if (isFirebaseConfigured) {
      if (!firebaseUser || !isFirebaseAdmin || !targetIdea) {
        markItemPendingUpsert('idea', ideaId);
        if (isExpressApiAvailableRef.current !== false) {
          void commentIdeaInCloud(
            ideaId,
            trimmedAuthor,
            trimmedContent,
            ADMIN_DEFAULT_PASSWORD,
            targetIdea
          );
        }
        const msg =
          'Đã lưu bình luận tạm trên máy (chế độ 527) — hãy Đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ lên Cloud!';
        showSyncToast('error', msg, 5500);
        return { ok: false, error: msg };
      }

      if (!isBrowserOnline()) {
        markItemPendingUpsert('idea', ideaId);
        const msg = 'Đang mất mạng — bình luận đã giữ tạm trên máy và sẽ đồng bộ lại sau.';
        showSyncToast('error', msg, 4500);
        return { ok: false, error: msg };
      }

      try {
        const canonicalComments = await runSerializedSync(async () => {
          const res = await commentIdeaInFirestore(targetIdea, newComment, isFirebaseAdmin);
          lastDirectMutationFinishedAtRef.current = Date.now();
          return res;
        });
        if (Array.isArray(canonicalComments)) {
          setSubmittedIdeas((prev) => {
            const synced = prev.map((item) =>
              item.id === ideaId ? { ...item, adminComments: canonicalComments } : item
            );
            latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: synced };
            return synced;
          });
        }
        clearItemPendingUpsert('idea', ideaId);
        scheduleExpressSyncMirror();
        showSyncToast('synced', 'Đã lưu phản hồi lên Firebase Cloud Firestore', 2800);
        return { ok: true };
      } catch (err) {
        setSubmittedIdeas(prevIdeas);
        latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: prevIdeas };
        const errMsg = formatFirestoreWriteErrorVi(err);
        showSyncToast('error', errMsg, 5000);
        return { ok: false, error: errMsg };
      }
    }

    const cloudRes = await commentIdeaInCloud(
      ideaId,
      trimmedAuthor,
      trimmedContent,
      ADMIN_DEFAULT_PASSWORD,
      targetIdea
    );
    if (cloudRes.ok && cloudRes.idea) {
      setSubmittedIdeas((prev) => {
        const next = mergeIdeasLists([cloudRes.idea!], prev);
        latestPayloadRef.current = { ...latestPayloadRef.current, submittedIdeas: next };
        return next;
      });
    }
    scheduleExpressSyncMirror();
    return { ok: true };
  };

  const handleDeleteIdea = async (id: string) => {
    const next = latestPayloadRef.current.submittedIdeas.filter((item) => item.id !== id);
    const mirrorPayload = { ...latestPayloadRef.current, submittedIdeas: next };
    setSubmittedIdeas(next);
    latestPayloadRef.current = mirrorPayload;
    markItemPendingDelete('idea', id);
    if (isExpressApiAvailableRef.current !== false) {
      await deleteIdeaFromCloud(id, ADMIN_DEFAULT_PASSWORD);
    }
    await runDirectCloudMutation(
      async () => {
        await deleteIdeaFromFirestore(id, isFirebaseAdmin);
      },
      {
        mirrorPayload,
        successMessage: 'Đã xóa idea trên Firebase Cloud Firestore',
        onSuccess: () => clearItemPendingDelete('idea', id),
      }
    );
  };

  const handleSaveAnnouncementToHistory = useCallback(
    (content: string) => {
      const next = addSavedAnnouncement(latestPayloadRef.current.announcementHistory || [], content);
      const mirrorPayload = { ...latestPayloadRef.current, announcementHistory: next };
      setAnnouncementHistory(next);
      latestPayloadRef.current = mirrorPayload;
      markConfigKeysDirty(['announcementHistory']);
      void runDirectCloudMutation(
        async (user) => {
          await saveAquariumConfigInFirestore({ announcementHistory: next }, user, mirrorPayload);
        },
        {
          mirrorPayload,
          successMessage: 'Đã lưu lịch sử thông báo lên Firebase Cloud Firestore',
          onSuccess: () => clearConfigKeysDirty(['announcementHistory']),
        }
      );
    },
    [clearConfigKeysDirty, markConfigKeysDirty, runDirectCloudMutation]
  );

  const handleDeleteSavedAnnouncement = useCallback(
    (id: string) => {
      const next = removeSavedAnnouncement(latestPayloadRef.current.announcementHistory || [], id);
      const mirrorPayload = { ...latestPayloadRef.current, announcementHistory: next };
      setAnnouncementHistory(next);
      latestPayloadRef.current = mirrorPayload;
      markConfigKeysDirty(['announcementHistory']);
      void runDirectCloudMutation(
        async (user) => {
          await saveAquariumConfigInFirestore({ announcementHistory: next }, user, mirrorPayload);
        },
        {
          mirrorPayload,
          successMessage: 'Đã xóa thông báo cũ trên Firebase Cloud Firestore',
          onSuccess: () => clearConfigKeysDirty(['announcementHistory']),
        }
      );
    },
    [clearConfigKeysDirty, markConfigKeysDirty, runDirectCloudMutation]
  );

  const handleSaveNotice = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noticeDraft.trim();
    if (!trimmed) return;

    const now = Date.now();
    let nextHistory = announcementHistory;
    const prevTrimmed = announcement.trim();

    if (savePrevNoticeToHistory && prevTrimmed && prevTrimmed !== trimmed) {
      nextHistory = addSavedAnnouncement(nextHistory, prevTrimmed, now - 1);
    }
    if (saveNoticeToHistory) {
      nextHistory = addSavedAnnouncement(nextHistory, trimmed, now);
    }

    setAnnouncement(trimmed);
    if (nextHistory !== announcementHistory) {
      setAnnouncementHistory(nextHistory);
    }
    const mirrorPayload = {
      ...latestPayloadRef.current,
      announcement: trimmed,
      announcementHistory: nextHistory,
    };
    latestPayloadRef.current = mirrorPayload;
    setSaveNoticeToHistory(false);
    setSavePrevNoticeToHistory(false);
    setIsEditingNotice(false);

    markConfigKeysDirty(['announcement', 'announcementHistory']);
    void runDirectCloudMutation(
      async (user) => {
        await saveAquariumConfigInFirestore(
          { announcement: trimmed, announcementHistory: nextHistory },
          user,
          mirrorPayload
        );
      },
      {
        mirrorPayload,
        successMessage: 'Đã cập nhật thông báo lên Firebase Cloud Firestore',
        onSuccess: () => clearConfigKeysDirty(['announcement', 'announcementHistory']),
      }
    );
  };

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (rect.width > 0 && duration > 0) {
      handleSeek((clickX / rect.width) * duration);
    }
  };

  // 6 Main Folders + Conditional 7th Folder (Duyệt Tranh ONLY when pendingArtworks.length > 0)
  const folderItems: Array<
    FolderMeta & {
      badgeCount?: number;
      titleKey: keyof SiteTitles;
      subtitleKey: keyof SiteTitles;
      rawTitle: string;
      rawSubtitle: string;
    }
  > = useMemo(() => {
    const baseFolders: Array<
      FolderMeta & {
        badgeCount?: number;
        titleKey: keyof SiteTitles;
        subtitleKey: keyof SiteTitles;
        rawTitle: string;
        rawSubtitle: string;
      }
    > = [
      {
        id: 'characters',
        title: siteTitles.folderCharactersTitle,
        subtitle: formatCountText(siteTitles.folderCharactersSubtitle, characters.length),
        rawTitle: siteTitles.folderCharactersTitle,
        rawSubtitle: siteTitles.folderCharactersSubtitle,
        titleKey: 'folderCharactersTitle',
        subtitleKey: 'folderCharactersSubtitle',
        pattern: 'apple-polka',
        tabColor: '#EB749D',
        sticker: '🐟',
      },
      {
        id: 'roleplay',
        title: siteTitles.folderRoleplayTitle,
        subtitle: siteTitles.folderRoleplaySubtitle,
        rawTitle: siteTitles.folderRoleplayTitle,
        rawSubtitle: siteTitles.folderRoleplaySubtitle,
        titleKey: 'folderRoleplayTitle',
        subtitleKey: 'folderRoleplaySubtitle',
        pattern: 'butter-gray-dots',
        tabColor: '#FCF3C7',
        sticker: '🍭',
      },
      {
        id: 'hoano',
        title: siteTitles.folderHoanoTitle,
        subtitle: formatCountText(siteTitles.folderHoanoSubtitle, uniqueArtistCount),
        rawTitle: siteTitles.folderHoanoTitle,
        rawSubtitle: siteTitles.folderHoanoSubtitle,
        titleKey: 'folderHoanoTitle',
        subtitleKey: 'folderHoanoSubtitle',
        pattern: 'mint-pink-stars',
        tabColor: '#EB5D87',
        sticker: '🎨',
      },
      {
        id: 'khoanh',
        title: siteTitles.folderKhoanhTitle,
        subtitle: formatCountText(siteTitles.folderKhoanhSubtitle, approvedArtworkCount),
        rawTitle: siteTitles.folderKhoanhTitle,
        rawSubtitle: siteTitles.folderKhoanhSubtitle,
        titleKey: 'folderKhoanhTitle',
        subtitleKey: 'folderKhoanhSubtitle',
        pattern: 'sky-butter-stripes',
        tabColor: '#CBD6FF',
        sticker: '🖼️',
      },
      {
        id: 'idea',
        title: siteTitles.folderIdeaTitle,
        subtitle: siteTitles.folderIdeaSubtitle,
        rawTitle: siteTitles.folderIdeaTitle,
        rawSubtitle: siteTitles.folderIdeaSubtitle,
        titleKey: 'folderIdeaTitle',
        subtitleKey: 'folderIdeaSubtitle',
        pattern: 'envelope-heart',
        tabColor: '#F5F7FA',
        sticker: '💌',
      },
      {
        id: 'notes',
        title: siteTitles.folderNotesTitle,
        subtitle: formatCountText(siteTitles.folderNotesSubtitle, characterNotes.length),
        rawTitle: siteTitles.folderNotesTitle,
        rawSubtitle: siteTitles.folderNotesSubtitle,
        titleKey: 'folderNotesTitle',
        subtitleKey: 'folderNotesSubtitle',
        pattern: 'monster-mouth',
        tabColor: '#FAF2F2',
        sticker: '📖',
      },
      {
        id: 'partners',
        title: siteTitles.folderPartnersTitle,
        subtitle: formatCountText(siteTitles.folderPartnersSubtitle, partners.length),
        rawTitle: siteTitles.folderPartnersTitle,
        rawSubtitle: siteTitles.folderPartnersSubtitle,
        titleKey: 'folderPartnersTitle',
        subtitleKey: 'folderPartnersSubtitle',
        pattern: 'sage-eight-stars',
        tabColor: '#96C892',
        sticker: '🌿',
      },
    ];

    if (pendingArtworks.length > 0) {
      baseFolders.push({
        id: 'duyettranh',
        title: siteTitles.folderDuyettranhTitle,
        subtitle: formatCountText(siteTitles.folderDuyettranhSubtitle, pendingArtworks.length),
        rawTitle: siteTitles.folderDuyettranhTitle,
        rawSubtitle: siteTitles.folderDuyettranhSubtitle,
        titleKey: 'folderDuyettranhTitle',
        subtitleKey: 'folderDuyettranhSubtitle',
        pattern: 'secret-stripes',
        tabColor: '#FFE885',
        sticker: '🔔',
        badgeCount: pendingArtworks.length,
      });
    }

    return baseFolders;
  }, [
    siteTitles,
    characters.length,
    uniqueArtistCount,
    approvedArtworkCount,
    characterNotes.length,
    partners.length,
    pendingArtworks.length,
  ]);

  const activeFolderMeta: Record<
    FolderId,
    { titleKey: keyof SiteTitles; title: string; tabColor: string; sticker: string }
  > = {
    characters: {
      titleKey: 'folderCharactersHeader',
      title: siteTitles.folderCharactersHeader,
      tabColor: '#DDF1FA',
      sticker: '🍎',
    },
    roleplay: {
      titleKey: 'folderRoleplayHeader',
      title: siteTitles.folderRoleplayHeader,
      tabColor: '#FCF3C7',
      sticker: '🍭',
    },
    hoano: {
      titleKey: 'folderHoanoHeader',
      title: siteTitles.folderHoanoHeader,
      tabColor: '#E8F7B5',
      sticker: '🎨',
    },
    khoanh: {
      titleKey: 'folderKhoanhHeader',
      title: siteTitles.folderKhoanhHeader,
      tabColor: '#DCE4FF',
      sticker: '🖼️',
    },
    idea: {
      titleKey: 'folderIdeaHeader',
      title: siteTitles.folderIdeaHeader,
      tabColor: '#E8F5FC',
      sticker: '💌',
    },
    notes: {
      titleKey: 'folderNotesHeader',
      title: siteTitles.folderNotesHeader,
      tabColor: '#F6ECEC',
      sticker: '📖',
    },
    partners: {
      titleKey: 'folderPartnersHeader',
      title: siteTitles.folderPartnersHeader,
      tabColor: '#CBEAC7',
      sticker: '🌿',
    },
    duyettranh: {
      titleKey: 'folderDuyettranhHeader',
      title: siteTitles.folderDuyettranhHeader,
      tabColor: '#FFF2B2',
      sticker: '🔔',
    },
    playlist: {
      titleKey: 'folderPlaylistHeader',
      title: siteTitles.folderPlaylistHeader,
      tabColor: '#DDF1FA',
      sticker: '🎵',
    },
  };

  const activeBanner = CHIIKAWA_BANNERS[bannerIndex] || CHIIKAWA_BANNERS[0];

  return (
    <div className="min-h-screen w-full relative bg-blue-stripes-dots text-[#5C3A2E]">
      {/* HTML5 audio element for direct preview playback */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
            if (audioRef.current.duration && !isNaN(audioRef.current.duration)) {
              setDuration(audioRef.current.duration);
            }
          }
        }}
        onLoadedMetadata={() => {
          if (
            audioRef.current &&
            audioRef.current.duration &&
            !isNaN(audioRef.current.duration)
          ) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={handleNextSong}
        onError={() => {
          if (isPlaying && currentSong && audioRef.current?.getAttribute('src')) {
            handleNextSong();
          }
        }}
        preload="auto"
      />

      {/* Ambient Pastel Sparkles & Interactive Click Particles */}
      <StarsBackground />
      <ParticleBurst />

      {/* VIEW 1: COVER SCREEN */}
      {inCoverView ? (
        <div className="relative z-10">
          <CoverScreen
            onOpenWeb={handleEnterAquarium}
            titles={siteTitles}
            isAdminLoggedIn={isAdminLoggedIn}
            isEditMode={isEditMode}
            onToggleEditMode={() => setIsEditMode((prev) => !prev)}
            onUpdateTitle={handleUpdateTitle}
          />
        </div>
      ) : isKhoAnhOpen ? (
        /* VIEW 2: DEDICATED FULL-PAGE ART GALLERY (KHO ẢNH) */
        <div className="relative z-10 animate-fade-in">
          <ArtGalleryView
            onBack={() => {
              setIsKhoAnhOpen(false);
              setKhoAnhInitialUpload(false);
              setOpeningFolder(null);
              setIsClosingFolder(false);
              setFolderGridVersion((v) => v + 1);
            }}
            artworks={artworks}
            onAddArtwork={handleAddArtwork}
            onApproveArtwork={handleApproveArtwork}
            onDeleteArtwork={handleDeleteArtwork}
            isAdminLoggedIn={isAdminLoggedIn}
            characters={characters}
            initialUploadOpen={khoAnhInitialUpload}
            titles={siteTitles}
            isEditMode={isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />
        </div>
      ) : (
        /* VIEW 3: LINELESS KAWAII PASTEL MINI DESKTOP WINDOW */
        <div className="relative z-10 min-h-screen flex flex-col justify-between py-5 sm:py-8 px-3 sm:px-6 animate-fade-in">
          <main className="w-full max-w-[1040px] mx-auto">
            {/* MAIN LINELESS WINDOW SHELL */}
            <div className="rounded-[30px] bg-[#FFFDF9] lineless-window overflow-hidden">
              {/* ------------------------------------------------------------------ */}
              {/* 1. CUTE LINELESS BROWSER TITLE BAR WITH 3 HEARTS TOP-RIGHT         */}
              {/* ------------------------------------------------------------------ */}
              <header className="px-4 sm:px-5 py-3 bg-[#DDF1FA] flex flex-wrap items-center justify-between gap-2">
                {/* Left: Cover Return + Brand Title + Visitor Badge */}
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-wrap">
                  <button
                    onClick={() => {
                      exitedToCoverRef.current = true;
                      setOpeningFolder(null);
                      setIsClosingFolder(false);
                      setActiveFolder(null);
                      setInCoverView(true);
                    }}
                    title="Quay lại trang bìa"
                    aria-label="Quay lại trang bìa"
                    className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:w-8 sm:h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] flex items-center justify-center transition-colors cursor-pointer shrink-0 lineless-btn active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4 text-[#5C3A2E]" />
                  </button>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      onClick={() => {
                        setOpeningFolder(null);
                        setIsClosingFolder(false);
                        setActiveFolder(null);
                        setFolderGridVersion((v) => v + 1);
                      }}
                      className="min-h-[44px] sm:min-h-0 flex items-center gap-1.5 font-display font-extrabold text-base sm:text-lg text-[#5C3A2E] tracking-tight cursor-pointer hover:opacity-85 truncate"
                      title="Về màn hình chính các thư mục"
                    >
                      <Candy className="w-4 h-4 text-[#367ADF] shrink-0" />
                      <span className="truncate">{siteTitles.headerBrandTitle}</span>
                    </button>
                    {isAdminLoggedIn && isEditMode && (
                      <EditableTitle
                        iconOnly
                        value={siteTitles.headerBrandTitle}
                        onSave={(val) => handleUpdateTitle('headerBrandTitle', val)}
                        isEditable={true}
                        editLabel="tên thương hiệu Header"
                      />
                    )}
                  </div>

                  <span className="hidden xs:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF9]/95 shadow-[0_2px_8px_rgba(92,58,46,0.08)] text-[10px] font-display font-bold text-[#7A4B3A] tabular-nums whitespace-nowrap shrink-0">
                    <Sparkles className="w-2.5 h-2.5 text-[#367ADF]" />
                    <EditableTitle
                      value={siteTitles.headerVisitorPrefix}
                      onSave={(val) => handleUpdateTitle('headerVisitorPrefix', val)}
                      isEditable={isAdminLoggedIn && isEditMode}
                      editLabel="nhãn bộ đếm khách"
                      className="inline"
                    />
                    <span>{visitorCount}</span>
                  </span>
                </div>

                {/* Right: Edit Titles Toggle (Admin only) + 3 Lineless Heart Icons (Blue=Sync, Yellow=Admin) */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      onClick={() => setIsEditMode((prev) => !prev)}
                      title="Bật/tắt chế độ viết lại toàn bộ tiêu đề trực tiếp trên web"
                      className={`min-h-[44px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-2xl text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer lineless-btn active:scale-95 whitespace-nowrap shrink-0 ${
                        isEditMode
                          ? 'bg-[#FFE885] text-[#5C3A2E]'
                          : 'bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[#5C3A2E]'
                      }`}
                    >
                      <Type className="w-3.5 h-3.5" />
                      <span>{isEditMode ? 'Sửa tiêu đề: BẬT' : 'Sửa tiêu đề: TẮT'}</span>
                    </button>
                  )}

                  {/* 3 Cute Lineless Heart Window Icons Top-Right (Blue = Sync, Yellow = Admin) */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="heart-sync-btn"
                      onClick={() => void handlePullFromCloud(true)}
                      title={syncStatus.message || getSyncStatusLabel(syncStatus)}
                      aria-label="Đồng bộ trang web"
                      className={`w-8 h-8 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5BAAD2] ${
                        syncStatus.state === 'syncing' ? 'ring-2 ring-[#5BAAD2]' : ''
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 fill-[#8ECAE6] text-[#5BAAD2] ${
                          syncStatus.state === 'syncing' ? 'animate-pulse' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      data-testid="heart-admin-btn"
                      onClick={() => openAdminAtTab(isAdminLoggedIn ? 'sync' : 'music')}
                      title={
                        isAdminLoggedIn
                          ? 'Admin đã đăng nhập · Bấm để mở bảng quản trị'
                          : 'Đăng nhập Admin'
                      }
                      aria-label={isAdminLoggedIn ? 'Mở Bảng Quản Trị Admin' : 'Đăng nhập Admin'}
                      className={`w-8 h-8 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] ${
                        isAdminLoggedIn ? 'ring-2 ring-[#F5C542]/80' : ''
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-[#FFE885] text-[#F5C542]" />
                    </button>
                    <span
                      aria-hidden="true"
                      className="w-8 h-8 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center"
                    >
                      <Heart className="w-4 h-4 fill-[#A8E6CF] text-[#7CCFA8]" />
                    </span>
                  </div>
                </div>
              </header>

              {syncBannerNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="sync-status-toast"
                  className={`px-4 py-2 text-xs font-display font-bold flex items-center justify-center gap-2 transition-colors ${
                    syncBannerNotice.type === 'syncing'
                      ? 'bg-[#E8F5FC] text-[#367ADF]'
                      : syncBannerNotice.type === 'synced'
                      ? 'bg-[#D7F7E9] text-[#2B6E53]'
                      : 'bg-[#FFE3EC] text-[#C93638]'
                  }`}
                >
                  {syncBannerNotice.type === 'syncing' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : syncBannerNotice.type === 'synced' ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <X className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{syncBannerNotice.text}</span>
                </div>
              )}

              {isAdminLoggedIn && !isFirebaseAdmin && hasAnyPendingSync(pendingSync) && (
                <div
                  data-testid="cloud-link-reminder"
                  className="px-4 py-2 bg-[#FFF2D6] text-[#5C3A2E] text-xs font-body flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="font-semibold">
                    Đang có <strong>{countPendingSyncItems(pendingSync)}</strong> thay đổi chỉ mới lưu trên máy này — hãy đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ lên Cloud cho các thiết bị khác.
                  </span>
                  <button
                    type="button"
                    onClick={() => openAdminAtTab('sync')}
                    className="px-3 py-1 rounded-xl bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[#5C3A2E] text-[11px] font-display font-bold cursor-pointer lineless-btn shrink-0"
                  >
                    Đăng nhập Firebase Cloud
                  </button>
                </div>
              )}

              {/* ------------------------------------------------------------------ */}
              {/* 2. CREAM & SKY-BLUE STAR INTERIOR                                  */}
              {/* ------------------------------------------------------------------ */}
              <div className="p-3.5 sm:p-6 bg-striped-stars space-y-4 sm:space-y-5">
                {/* TOP STORE & MINI CANDY MUSIC HEADER */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
                  {/* Left (~7 cols): Cute Aquarium Welcome Banner + Announcement + Connect Me */}
                  <div className="lg:col-span-7 flex flex-col justify-between gap-2.5 sm:gap-3 p-3.5 sm:p-4 rounded-[26px] bg-[#FFFDF9]/95 lineless-card">
                    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-3.5">
                      {/* Rotating 6-Image Chiikawa Positive Quote Banner (Lineless, dots hidden) */}
                      <div className="w-full sm:w-56 shrink-0 flex flex-col items-center">
                        <div className="w-full aspect-[16/9] sm:h-32 sm:aspect-auto rounded-2xl overflow-hidden bg-white shadow-[0_8px_20px_-4px_rgba(92,58,46,0.16)] flex items-center justify-center p-1">
                          <img
                            key={activeBanner.id}
                            src={activeBanner.src}
                            alt={activeBanner.alt}
                            decoding="async"
                            data-banner-id={activeBanner.id}
                            className="w-full h-full object-contain object-center animate-banner-fade rounded-xl"
                          />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                        <div className="space-y-0.5">
                          <EditableTitle
                            as="p"
                            value={siteTitles.welcomeEyebrow}
                            onSave={(val) => handleUpdateTitle('welcomeEyebrow', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="dòng giới thiệu nhỏ"
                            className="text-[11px] font-display font-bold uppercase tracking-wider text-[#367ADF]"
                          />
                          <div>
                            <EditableTitle
                              as="h1"
                              value={siteTitles.welcomeMainTitle}
                              onSave={(val) => handleUpdateTitle('welcomeMainTitle', val)}
                              isEditable={isAdminLoggedIn && isEditMode}
                              editLabel="tiêu đề chính cửa tiệm"
                              className="font-display font-extrabold text-xl sm:text-2xl text-[#5C3A2E] leading-tight"
                            />
                          </div>
                          <div>
                            <EditableTitle
                              as="p"
                              value={siteTitles.welcomeQuote}
                              onSave={(val) => handleUpdateTitle('welcomeQuote', val)}
                              isEditable={isAdminLoggedIn && isEditMode}
                              editLabel="câu trích dẫn"
                              className="text-xs font-handwriting font-semibold text-[#7A4B3A] italic"
                            />
                          </div>
                        </div>

                        {/* Connect Me 4 Circular Pastel Buttons (Lineless) */}
                        <div className="flex items-center justify-center sm:justify-start gap-2 pt-1 flex-wrap">
                          <EditableTitle
                            value={siteTitles.connectLabel}
                            onSave={(val) => handleUpdateTitle('connectLabel', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="nhãn Connect"
                            className="text-[10px] font-display font-bold uppercase tracking-wider text-[#7A4B3A] mr-0.5"
                          />
                          {(
                            [
                              {
                                key: 'facebook' as const,
                                label: 'Facebook',
                                url: connectLinks.facebook,
                                bg: 'bg-[#CFE4FF] hover:bg-[#B2D3FF]',
                                icon: (
                                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M13.5 22v-8.5h2.8l.4-3.3h-3.2V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.3h2.8V22h3.4z" />
                                  </svg>
                                ),
                              },
                              {
                                key: 'discord' as const,
                                label: 'Discord',
                                url: connectLinks.discord,
                                bg: 'bg-[#E5D4FF] hover:bg-[#D5B3FF]',
                                icon: (
                                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M20.3 4.4A19.7 19.7 0 0 0 15.4 3l-.6 1.2a18.3 18.3 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a19.8 19.8 0 0 0 6 3l.8-1.3a13 13 0 0 1-2-.9l.5-.4a14 14 0 0 0 13 0l.5.4a13 13 0 0 1-2 .9l.8 1.3a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.8-3.5-13.8zM8.5 15.1c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2zm7 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2z" />
                                  </svg>
                                ),
                              },
                              {
                                key: 'forms' as const,
                                label: 'Forms',
                                url: connectLinks.forms,
                                bg: 'bg-[#C7F2DF] hover:bg-[#A8E6CF]',
                                icon: <FileText className="w-4 h-4" />,
                              },
                              {
                                key: 'ngl' as const,
                                label: 'NGL',
                                url: connectLinks.ngl,
                                bg: 'bg-[#FFD1E6] hover:bg-[#FFB6D9]',
                                icon: <HelpCircle className="w-4 h-4" />,
                              },
                            ] as const
                          ).map((item) =>
                            item.url && item.url.trim() ? (
                              <a
                                key={item.key}
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                title={item.label}
                                aria-label={item.label}
                                className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full text-[#5C3A2E] flex items-center justify-center transition-transform hover:scale-110 lineless-btn ${item.bg}`}
                              >
                                {item.icon}
                              </a>
                            ) : (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => {
                                  if (isAdminLoggedIn) {
                                    openAdminAtTab('connect');
                                  } else {
                                    setConnectNotice(
                                      formatTemplate(siteTitles.connectMissingNoticeTemplate, {
                                        label: item.label,
                                      })
                                    );
                                    setTimeout(() => setConnectNotice(null), 2600);
                                  }
                                }}
                                title={`${item.label} (Chưa gắn link)`}
                                aria-label={`${item.label} (Chưa gắn link)`}
                                className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full text-[#5C3A2E] flex items-center justify-center transition-transform hover:scale-110 lineless-btn cursor-pointer ${item.bg}`}
                              >
                                {item.icon}
                              </button>
                            )
                          )}
                          {isAdminLoggedIn && (
                            <button
                              onClick={() => openAdminAtTab('connect')}
                              className="text-[11px] font-display font-bold text-[#D1477A] underline cursor-pointer ml-1"
                            >
                              Sửa link
                            </button>
                          )}
                        </div>
                        {connectNotice && (
                          <p className="text-[11px] font-handwriting font-semibold text-[#D1477A]">
                            {connectNotice}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Scrolling Marquee Announcement Bar (Clickable to view Admin-approved old announcements) */}
                    <div className="rounded-2xl bg-[#FFF6CC] px-3.5 py-2 flex flex-col gap-1.5 shadow-[inset_0_1px_4px_rgba(92,58,46,0.06)]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex items-center gap-1 text-[10px] font-display font-bold uppercase tracking-wider text-[#5C3A2E] shrink-0">
                          <Megaphone className="w-3.5 h-3.5 text-[#367ADF]" />
                          <EditableTitle
                            value={siteTitles.announcementLabel}
                            onSave={(val) => handleUpdateTitle('announcementLabel', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="nhãn Thông Báo"
                            className="inline"
                          />
                        </span>

                        {isEditingNotice ? (
                          <form onSubmit={handleSaveNotice} className="flex-1 flex items-center gap-1 min-w-0">
                            <input
                              type="text"
                              data-testid="announcement-edit-input"
                              value={noticeDraft}
                              onChange={(e) => setNoticeDraft(e.target.value)}
                              className="flex-1 min-w-0 px-2.5 py-1 rounded-xl text-xs font-body outline-none bg-[#FFFDF9] focus:ring-2 focus:ring-[#8ECAE6] select-text"
                              autoFocus
                            />
                            <button
                              type="submit"
                              data-testid="announcement-save-btn"
                              className="p-1.5 rounded-xl bg-[#A8E6CF] lineless-btn cursor-pointer shrink-0"
                              title="Lưu"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setNoticeDraft(announcement);
                                setSaveNoticeToHistory(false);
                                setSavePrevNoticeToHistory(false);
                                setIsEditingNotice(false);
                              }}
                              className="p-1.5 rounded-xl bg-[#DDF1FA] lineless-btn cursor-pointer shrink-0"
                              title="Hủy"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </form>
                        ) : (
                          <div className="flex-1 min-w-0 flex items-center gap-1">
                            <button
                              type="button"
                              data-testid="announcement-open-history-btn"
                              onClick={() => setIsAnnouncementHistoryOpen(true)}
                              title="Bấm để đọc các thông báo cũ đã được Admin lưu"
                              aria-label="Đọc các thông báo cũ đã lưu"
                              className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer group rounded-xl py-0.5 hover:bg-[#FFE885]/45 px-1 transition-colors"
                            >
                              <div
                                data-testid="announcement-marquee-viewport"
                                className="flex-1 min-w-0 overflow-hidden relative h-5 flex items-center"
                              >
                                <div
                                  data-testid="announcement-marquee-track"
                                  className="animate-marquee-track text-xs font-handwriting font-semibold text-[#5C3A2E]"
                                >
                                  <span className="pr-12">{announcement}</span>
                                  <span className="pr-12" aria-hidden="true">
                                    {announcement}
                                  </span>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFDF9]/90 group-hover:bg-[#FFFDF9] text-[#367ADF] text-[10px] font-display font-bold shrink-0 shadow-[0_1px_3px_rgba(92,58,46,0.08)]">
                                <History className="w-2.5 h-2.5" />
                                <span>
                                  {announcementHistory.length > 0
                                    ? formatCountText(
                                        siteTitles.announcementOldCountTemplate,
                                        announcementHistory.length
                                      )
                                    : siteTitles.announcementOldBtnText}
                                </span>
                              </span>
                            </button>
                            <EditableTitle
                              iconOnly
                              value={
                                announcementHistory.length > 0
                                  ? siteTitles.announcementOldCountTemplate
                                  : siteTitles.announcementOldBtnText
                              }
                              onSave={(val) =>
                                handleUpdateTitle(
                                  announcementHistory.length > 0
                                    ? 'announcementOldCountTemplate'
                                    : 'announcementOldBtnText',
                                  val
                                )
                              }
                              isEditable={isAdminLoggedIn && isEditMode}
                              editLabel={
                                announcementHistory.length > 0
                                  ? 'mẫu nút Tin cũ ({count})'
                                  : 'chữ nút Tin cũ'
                              }
                            />
                          </div>
                        )}

                        {isAdminLoggedIn && !isEditingNotice && (
                          <button
                            type="button"
                            data-testid="announcement-edit-btn"
                            onClick={() => {
                              setNoticeDraft(announcement);
                              setSaveNoticeToHistory(false);
                              setSavePrevNoticeToHistory(false);
                              setIsEditingNotice(true);
                            }}
                            title="Admin: Chỉnh sửa thông báo"
                            aria-label="Admin: Chỉnh sửa thông báo"
                            className="p-1 rounded-xl hover:bg-[#FFE885] cursor-pointer shrink-0"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isAdminLoggedIn && isEditingNotice && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-1 pt-0.5 text-[10.5px] font-body font-semibold text-[#5C3A2E]">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              data-testid="save-new-announcement-checkbox"
                              checked={saveNoticeToHistory}
                              onChange={(e) => setSaveNoticeToHistory(e.target.checked)}
                              className="rounded accent-[#367ADF] cursor-pointer"
                            />
                            <span>Đồng ý lưu thông báo này vào mục thông báo cũ</span>
                          </label>
                          {announcement.trim() &&
                            noticeDraft.trim() &&
                            announcement.trim() !== noticeDraft.trim() &&
                            !announcementHistory.some(
                              (item) => item.content.trim() === announcement.trim()
                            ) && (
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#367ADF]">
                                <input
                                  type="checkbox"
                                  data-testid="save-prev-announcement-checkbox"
                                  checked={savePrevNoticeToHistory}
                                  onChange={(e) => setSavePrevNoticeToHistory(e.target.checked)}
                                  className="rounded accent-[#367ADF] cursor-pointer"
                                />
                                <span>Lưu thêm thông báo trước đó</span>
                              </label>
                            )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right (~5 cols): Mini Lineless Sky-Pastel Music Player */}
                  <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 p-4 rounded-[26px] bg-[#E8F5FC]/95 lineless-card">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#367ADF] flex items-center gap-1">
                          <Music className="w-3 h-3 shrink-0" />
                          <EditableTitle
                            value={siteTitles.musicPlayerLabel}
                            onSave={(val) => handleUpdateTitle('musicPlayerLabel', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="tiêu đề Máy Phát Nhạc"
                            renderDisplay={(val) => formatCountText(val, webMusic.length)}
                            className="inline"
                          />
                        </span>
                        {currentSong ? (
                          <h2 className="font-display font-extrabold text-base text-[#5C3A2E] truncate">
                            {currentSong.title}
                          </h2>
                        ) : (
                          <EditableTitle
                            as="h2"
                            value={siteTitles.musicEmptyTitle}
                            onSave={(val) => handleUpdateTitle('musicEmptyTitle', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="chữ khi chưa chọn bài hát"
                            className="font-display font-extrabold text-base text-[#5C3A2E] truncate"
                          />
                        )}
                        {currentSong?.artist ? (
                          <p className="text-xs font-handwriting font-semibold text-[#7A4B3A] truncate">
                            {`♪ ${currentSong.artist}`}
                          </p>
                        ) : (
                          <EditableTitle
                            as="p"
                            value={siteTitles.musicDefaultArtist}
                            onSave={(val) => handleUpdateTitle('musicDefaultArtist', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="chữ mặc định tên ca sĩ"
                            className="text-xs font-handwriting font-semibold text-[#7A4B3A] truncate"
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setIsPlaylistModalOpen(true)}
                          title="Mở toàn bộ Kho Nhạc"
                          className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer lineless-btn active:scale-95 shrink-0"
                        >
                          <ListMusic className="w-3.5 h-3.5" />
                          <span>{siteTitles.musicArchiveBtnText}</span>
                        </button>
                        <EditableTitle
                          iconOnly
                          value={siteTitles.musicArchiveBtnText}
                          onSave={(val) => handleUpdateTitle('musicArchiveBtnText', val)}
                          isEditable={isAdminLoggedIn && isEditMode}
                          editLabel="chữ nút Kho Nhạc"
                        />
                      </div>
                    </div>

                    {/* Scrubber Bar (GPU scaleX transform instead of layout width) */}
                    <div className="space-y-1">
                      <div
                        onClick={handleProgressBarClick}
                        role="slider"
                        aria-label="Thanh tiến trình bài hát"
                        aria-valuenow={currentTime}
                        aria-valuemin={0}
                        aria-valuemax={duration || 30}
                        className="w-full h-3 sm:h-2.5 rounded-full overflow-hidden cursor-pointer bg-[#FFFDF9] shadow-[inset_0_1px_3px_rgba(92,58,46,0.12)]"
                      >
                        <div
                          className="w-full h-full origin-left transition-transform duration-150 bg-[#5BB3E8] rounded-full"
                          style={{ transform: `scaleX(${progressPercent / 100})` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#7A4B3A]">
                        <span>
                          {formatTime(currentTime)} / {formatTime(duration || 30)}
                        </span>
                        {currentSong?.url && (
                          <div className="inline-flex items-center gap-1">
                            <a
                              href={currentSong.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-display text-[#5C3A2E] hover:text-[#367ADF] hover:underline"
                            >
                              <span>{siteTitles.musicSpotifyBtnText}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <EditableTitle
                              iconOnly
                              value={siteTitles.musicSpotifyBtnText}
                              onSave={(val) => handleUpdateTitle('musicSpotifyBtnText', val)}
                              isEditable={isAdminLoggedIn && isEditMode}
                              editLabel="chữ nút Spotify"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {playerNotice && (
                      <p className="text-[11px] font-handwriting font-semibold text-[#367ADF]">
                        {playerNotice}
                      </p>
                    )}

                    {/* Lineless Toy Controls */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={handlePrevSong}
                          aria-label="Bài trước"
                          className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#FFFDF9] hover:bg-[#FFF2B2] flex items-center justify-center cursor-pointer lineless-btn active:scale-95 transition-transform"
                        >
                          <SkipBack className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          onClick={handleTogglePlay}
                          aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                          className="w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-[#9EC5FE] hover:bg-[#7FB3FE] flex items-center justify-center cursor-pointer lineless-btn active:scale-95 transition-transform"
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          onClick={handleNextSong}
                          aria-label="Bài tiếp theo"
                          className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#FFFDF9] hover:bg-[#FFF2B2] flex items-center justify-center cursor-pointer lineless-btn active:scale-95 transition-transform"
                        >
                          <SkipForward className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          onClick={handleShuffle}
                          title="Phát ngẫu nhiên"
                          aria-label="Phát ngẫu nhiên"
                          className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#C7F2DF] hover:bg-[#A8E6CF] flex items-center justify-center cursor-pointer lineless-btn active:scale-95 transition-transform"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenFolder('playlist')}
                          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#CFE4FF] hover:bg-[#B2D3FF] text-[11px] font-display font-bold cursor-pointer lineless-btn active:scale-95 transition-colors"
                        >
                          {siteTitles.musicPlaylistBtnText}
                        </button>
                        <EditableTitle
                          iconOnly
                          value={siteTitles.musicPlaylistBtnText}
                          onSave={(val) => handleUpdateTitle('musicPlaylistBtnText', val)}
                          isEditable={isAdminLoggedIn && isEditMode}
                          editLabel="chữ nút Danh sách nhạc"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ---------------------------------------------------------------- */}
                {/* 3. LEADERBOARD + FOLDER DESKTOP GRID OR EXPANDED OPENED FOLDER   */}
                {/* ---------------------------------------------------------------- */}
                {activeFolder === null ? (
                  <>
                    <CharacterLeaderboard
                      characters={characters}
                      likedCharacterIds={likedCharacterIds}
                      onLikeCharacter={handleLikeCharacter}
                      onSelectCharacter={(char) => {
                        setSelectedChar(char);
                        setIsCharDetailOpen(true);
                      }}
                      titles={siteTitles}
                      isEditMode={isAdminLoggedIn && isEditMode}
                      onUpdateTitle={handleUpdateTitle}
                    />

                    {/* DESKTOP FOLDER GRID (Clean opaque cream cushion over sky-star wallpaper for glitch-free mobile repaint) */}
                    <section
                      key={`folder-grid-${folderGridVersion}`}
                      id="folder-grid-section"
                      ref={folderSectionRef}
                      aria-label="Các thư mục chính của tiệm cá"
                      className="rounded-[28px] bg-[#FFFDF9]/92 p-4 sm:p-6 lineless-card"
                    >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4">
                      <div>
                        <EditableTitle
                          as="h2"
                          value={siteTitles.folderGridTitle}
                          onSave={(val) => handleUpdateTitle('folderGridTitle', val)}
                          isEditable={isAdminLoggedIn && isEditMode}
                          editLabel="tiêu đề lưới Thư Mục"
                          className="font-display font-extrabold text-lg sm:text-xl text-[#5C3A2E]"
                        />
                        <div>
                          <EditableTitle
                            as="p"
                            value={siteTitles.folderGridSubtitle}
                            onSave={(val) => handleUpdateTitle('folderGridSubtitle', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="mô tả lưới Thư Mục"
                            className="text-xs font-handwriting font-semibold text-[#7A4B3A]"
                          />
                        </div>
                      </div>
                      <span className="text-[11px] font-display font-bold text-[#5C3A2E] bg-[#E8F5FC] px-3.5 py-1.5 rounded-full shadow-[0_2px_8px_rgba(92,58,46,0.08)] self-start sm:self-auto">
                        <EditableTitle
                          value={siteTitles.folderGridCountTemplate}
                          onSave={(val) => handleUpdateTitle('folderGridCountTemplate', val)}
                          isEditable={isAdminLoggedIn && isEditMode}
                          editLabel="nhãn số lượng tệp"
                          renderDisplay={(val) => formatCountText(val, folderItems.length)}
                          className="inline"
                        />
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 justify-items-center">
                      {folderItems.map((folder) => (
                        <KawaiiFolderIcon
                          key={folder.id}
                          title={folder.title}
                          subtitle={folder.subtitle}
                          rawTitle={folder.rawTitle}
                          rawSubtitle={folder.rawSubtitle}
                          pattern={folder.pattern}
                          tabColor={folder.tabColor}
                          sticker={folder.sticker}
                          badgeCount={folder.badgeCount}
                          isOpening={openingFolder === folder.id}
                          onClick={() => handleOpenFolder(folder.id)}
                          isEditMode={isAdminLoggedIn && isEditMode}
                          onSaveTitle={(next) => handleUpdateTitle(folder.titleKey, next)}
                          onSaveSubtitle={(next) => handleUpdateTitle(folder.subtitleKey, next)}
                        />
                      ))}
                    </div>
                  </section>
                  </>
                ) : (
                  /* OPENED FOLDER PANEL WITH ZOOM-IN / ZOOM-OUT TRANSITION + BACK ARROW */
                  <section
                    className={`rounded-[28px] bg-[#FFFDF9] lineless-window overflow-hidden ${
                      isClosingFolder ? 'animate-folder-collapse' : 'animate-folder-expand'
                    }`}
                  >
                    {/* Folder Tab Top Bar with Prominent Back Arrow */}
                    <div
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3"
                      style={{ backgroundColor: activeFolderMeta[activeFolder].tabColor }}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={handleCloseFolder}
                            aria-label="Quay lại danh sách thư mục"
                            className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn active:scale-95 transition-colors shrink-0"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>{siteTitles.openedBackBtnText}</span>
                          </button>
                          <EditableTitle
                            iconOnly
                            value={siteTitles.openedBackBtnText}
                            onSave={(val) => handleUpdateTitle('openedBackBtnText', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="chữ nút Quay lại"
                          />
                        </div>

                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-xl shrink-0">
                            {activeFolderMeta[activeFolder].sticker}
                          </span>
                          <EditableTitle
                            as="h2"
                            value={activeFolderMeta[activeFolder].title}
                            onSave={(val) =>
                              handleUpdateTitle(activeFolderMeta[activeFolder].titleKey, val)
                            }
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="tiêu đề thanh thư mục đang mở"
                            className="font-display font-extrabold text-sm sm:text-xl text-[#5C3A2E] leading-snug break-words"
                          />
                        </div>
                      </div>

                      {/* Quick Pill to jump back to Hồ cá */}
                      {activeFolder !== 'characters' && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleOpenFolder('characters')}
                            className="min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#DDF1FA] text-xs font-display font-bold text-[#5C3A2E] cursor-pointer lineless-btn active:scale-95 shrink-0"
                          >
                            {siteTitles.openedFishTankBtnText}
                          </button>
                          <EditableTitle
                            iconOnly
                            value={siteTitles.openedFishTankBtnText}
                            onSave={(val) => handleUpdateTitle('openedFishTankBtnText', val)}
                            isEditable={isAdminLoggedIn && isEditMode}
                            editLabel="chữ nút Hồ cá"
                          />
                        </div>
                      )}
                    </div>

                    {/* Folder Content Area */}
                    <div className="p-4 sm:p-6 bg-striped-stars">
                      {activeFolder === 'characters' && (
                        <CharacterList
                          characters={characters}
                          favoriteIds={favoriteIds}
                          likedCharacterIds={likedCharacterIds}
                          defaultTags={defaultTags}
                          onSelectCharacter={(char) => {
                            setSelectedChar(char);
                            setIsCharDetailOpen(true);
                          }}
                          onToggleFavorite={handleToggleFavorite}
                          onLikeCharacter={handleLikeCharacter}
                          onUpdateAdminNote={handleUpdateCharacterAdminNote}
                          onUpdateCharacterCopy={handleUpdateCharacterCopy}
                          onOpenAddChar={() => setIsAddCharModalOpen(true)}
                          onDeleteChar={(id, e) => {
                            e.stopPropagation();
                            handleDeleteCharacter(id);
                          }}
                          onUpdateDefaultTags={handleUpdateDefaultTags}
                          isAdminLoggedIn={isAdminLoggedIn}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'roleplay' && (
                        <InlineRoleplayPanel
                          characters={characters}
                          scenarios={roleplayScenarios}
                          onOpenStoryDetail={(char) => {
                            setStoryReadingChar(char);
                            setIsStoryReaderOpen(true);
                          }}
                          isAdminLoggedIn={isAdminLoggedIn}
                          onAddScenario={handleAddScenario}
                          onDeleteScenario={handleDeleteScenario}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'hoano' && (
                        <InlineHoaNoPanel
                          characters={characters}
                          artworks={artworks}
                          onSubmitArtwork={handleAddArtwork}
                          onGoToKhoAnh={() => handleOpenFolder('khoanh')}
                          isAdminLoggedIn={isAdminLoggedIn}
                          onGoToReview={() => handleOpenFolder('duyettranh')}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'khoanh' && (
                        <InlineGalleryPanel
                          artworks={artworks}
                          isAdminLoggedIn={isAdminLoggedIn}
                          onDeleteArtwork={handleDeleteArtwork}
                          onGoToHoaNo={() => handleOpenFolder('hoano')}
                          onOpenFullGallery={(openUpload) => handleOpenFullKhoAnh(openUpload)}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'idea' && (
                        <InlineIdeaPanel
                          ideas={submittedIdeas}
                          likedIdeaIds={likedIdeaIds}
                          onSubmitIdea={handleSubmitIdea}
                          onRefreshIdeas={refreshIdeas}
                          isRefreshingIdeas={isRefreshingIdeas}
                          onDeleteIdea={handleDeleteIdea}
                          onLikeIdea={handleLikeIdea}
                          onCommentIdea={handleCommentIdea}
                          onAdminUnlock={() => setIsAdminLoggedIn(true)}
                          titles={siteTitles}
                          isAdminLoggedIn={isAdminLoggedIn}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'notes' && (
                        <SthAboutCharPanel
                          characters={characters}
                          notes={characterNotes}
                          isAdminLoggedIn={isAdminLoggedIn}
                          isCloudAdmin={isFirebaseAdmin}
                          onAddNote={handleAddNote}
                          onUpdateNote={handleUpdateNote}
                          onDeleteNote={handleDeleteNote}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'partners' && (
                        <PartnersPanel
                          partners={partners}
                          isAdminLoggedIn={isAdminLoggedIn}
                          isCloudAdmin={isFirebaseAdmin}
                          onUpdatePartner={handleUpdatePartner}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'duyettranh' && (
                        <InlineReviewArtPanel
                          artworks={artworks}
                          isAdminLoggedIn={isAdminLoggedIn}
                          onApproveArtwork={handleApproveArtwork}
                          onDeleteArtwork={handleDeleteArtwork}
                          onOpenAdmin={() => openAdminAtTab('review')}
                          onGoToKhoAnh={() => handleOpenFolder('khoanh')}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}

                      {activeFolder === 'playlist' && (
                        <InlinePlaylistPanel
                          playlists={playlists}
                          webMusic={webMusic}
                          currentSongIndex={currentSongIndex}
                          isPlaying={isPlaying}
                          onSelectSong={handleSelectSong}
                          isAdminLoggedIn={isAdminLoggedIn}
                          onOpenAddMusic={() => setIsAddMusicModalOpen(true)}
                          onDeleteSong={handleDeleteSong}
                          onExpandModal={() => setIsPlaylistModalOpen(true)}
                          titles={siteTitles}
                          isEditMode={isEditMode}
                          onUpdateTitle={handleUpdateTitle}
                        />
                      )}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </main>

          {/* Clean Lineless Pastel Footer */}
          <footer className="mt-6 text-center text-xs font-body">
            <div className="inline-block px-5 py-2 rounded-2xl bg-[#FFFDF9]/95 font-display font-bold text-[#5C3A2E] lineless-card">
              <EditableTitle
                as="p"
                value={siteTitles.footerText}
                onSave={(val) => handleUpdateTitle('footerText', val)}
                isEditable={isAdminLoggedIn && isEditMode}
                editLabel="chân trang Footer"
                className="font-display font-bold text-[#5C3A2E]"
              />
            </div>
          </footer>

          {/* ALL PRESERVED MODALS */}
          {selectedChar && (
            <CharacterDetailModal
              character={selectedChar}
              isOpen={isCharDetailOpen}
              onClose={() => {
                setIsCharDetailOpen(false);
                setSelectedChar(null);
              }}
              onOpenStory={() => {
                setStoryReadingChar(selectedChar);
                setIsStoryReaderOpen(true);
              }}
              onLike={handleLikeCharacter}
              isLiked={likedCharacterIds.includes(selectedChar.id)}
              isFavorite={favoriteIds.includes(selectedChar.id)}
              onToggleFavorite={(id) => handleToggleFavorite(id)}
              onAddComment={handleAddComment}
              titles={siteTitles}
              isEditMode={isAdminLoggedIn && isEditMode}
              onUpdateTitle={handleUpdateTitle}
            />
          )}

          <StoryReaderModal
            character={storyReadingChar}
            isOpen={isStoryReaderOpen}
            onClose={() => {
              setIsStoryReaderOpen(false);
              setStoryReadingChar(null);
            }}
            titles={siteTitles}
            isEditMode={isAdminLoggedIn && isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />

          <PlaylistModal
            isOpen={isPlaylistModalOpen}
            onClose={() => setIsPlaylistModalOpen(false)}
            playlists={playlists}
            webMusic={webMusic}
            currentSongIndex={currentSongIndex}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            onTogglePlay={handleTogglePlay}
            onSelectSong={handleSelectSong}
            onNextSong={handleNextSong}
            onPrevSong={handlePrevSong}
            onSeek={handleSeek}
            onOpenAdminPlaylist={() => setIsAddMusicModalOpen(true)}
            onDeleteSong={handleDeleteSong}
            isAdminLoggedIn={isAdminLoggedIn}
            titles={siteTitles}
            isEditMode={isAdminLoggedIn && isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />

          <RandomRoleplayModal
            characters={characters}
            isOpen={isRandomRoleplayOpen}
            onClose={() => setIsRandomRoleplayOpen(false)}
            onOpenStoryDetail={(char) => {
              setStoryReadingChar(char);
              setIsStoryReaderOpen(true);
            }}
            isAdminLoggedIn={isAdminLoggedIn}
            onOpenAddChar={() => setIsAddCharModalOpen(true)}
            titles={siteTitles}
            isEditMode={isAdminLoggedIn && isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />

          <IdeaModal
            isOpen={isIdeaModalOpen}
            onClose={() => setIsIdeaModalOpen(false)}
            onSubmitIdea={handleSubmitIdea}
            ideas={submittedIdeas}
            likedIdeaIds={likedIdeaIds}
            onLikeIdea={handleLikeIdea}
            onCommentIdea={handleCommentIdea}
            isAdminLoggedIn={isAdminLoggedIn}
            onAdminUnlock={() => setIsAdminLoggedIn(true)}
            titles={siteTitles}
            isEditMode={isAdminLoggedIn && isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />

          <AddCharacterModal
            isOpen={isAddCharModalOpen}
            onClose={() => setIsAddCharModalOpen(false)}
            onSave={handleAddCharacter}
            defaultTags={defaultTags}
          />

          <AddMusicModal
            isOpen={isAddMusicModalOpen}
            onClose={() => setIsAddMusicModalOpen(false)}
            onSave={handleAddWebMusic}
          />

          <AnnouncementHistoryModal
            isOpen={isAnnouncementHistoryOpen}
            onClose={() => setIsAnnouncementHistoryOpen(false)}
            currentAnnouncement={announcement}
            savedAnnouncements={announcementHistory}
            isAdminLoggedIn={isAdminLoggedIn}
            onSaveAnnouncementToHistory={handleSaveAnnouncementToHistory}
            onDeleteSavedAnnouncement={handleDeleteSavedAnnouncement}
            titles={siteTitles}
            isEditMode={isAdminLoggedIn && isEditMode}
            onUpdateTitle={handleUpdateTitle}
          />

          <AdminModal
            isOpen={isAdminModalOpen}
            onClose={() => setIsAdminModalOpen(false)}
            initialTab={adminInitialTab}
            isAdminLoggedIn={isAdminLoggedIn}
            onLoginSuccess={() => {
              setIsAdminLoggedIn(true);
              setIsEditMode(true);
              void handlePullFromCloud(false);
            }}
            onLogout={handleAdminLogout}
            webMusic={webMusic}
            currentSongIndex={currentSongIndex}
            onSelectSong={handleSelectSong}
            onOpenAddMusic={() => setIsAddMusicModalOpen(true)}
            onDeleteSong={handleDeleteSong}
            characters={characters}
            defaultTags={defaultTags}
            onUpdateDefaultTags={handleUpdateDefaultTags}
            onOpenAddCharacter={() => setIsAddCharModalOpen(true)}
            onDeleteCharacter={handleDeleteCharacter}
            scenarios={roleplayScenarios}
            onAddScenario={handleAddScenario}
            onDeleteScenario={handleDeleteScenario}
            characterNotes={characterNotes}
            onAddNote={handleAddNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            partners={partners}
            onUpdatePartner={handleUpdatePartner}
            artworks={artworks}
            onApproveArtwork={handleApproveArtwork}
            onDeleteArtwork={handleDeleteArtwork}
            connectLinks={connectLinks}
            onUpdateConnectLinks={handleUpdateConnectLinks}
            submittedIdeas={submittedIdeas}
            siteTitles={siteTitles}
            onUpdateSiteTitles={handleUpdateSiteTitles}
            onResetSiteTitles={handleResetSiteTitles}
            syncStatus={syncStatus}
            customSyncEndpoint={customSyncEndpoint}
            onUpdateSyncEndpoint={handleUpdateSyncEndpoint}
            onPullFromCloud={() => handlePullFromCloud(true)}
            onPushToCloud={handlePushToCloud}
            onSaveAndSync={handleSaveAndSyncNow}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onRestoreDefaultPlaylist={handleRestoreDefaultPlaylist}
            cloudUserEmail={firebaseUser?.email ?? null}
            isCloudAdmin={isFirebaseAdmin}
            isCloudConfigured={isFirebaseConfigured}
            defaultAdminEmail={FIREBASE_ADMIN_EMAIL}
            onCloudSignIn={handleFirebaseSignIn}
            onCloudSignOut={handleFirebaseSignOut}
            cloudAuthError={firebaseAuthError}
          />
        </div>
      )}

      {/* Floating PLAY MUSIC button when browser autoplay policy blocks audio */}
      {isAutoplayBlocked && (
        <div className="fixed bottom-5 right-5 z-50">
          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current
                  .play()
                  .then(() => {
                    setIsAutoplayBlocked(false);
                    setIsPlaying(true);
                  })
                  .catch(() => {});
              }
            }}
            className="px-4 py-2.5 rounded-2xl text-xs font-display font-bold lineless-btn flex items-center gap-2 cursor-pointer bg-[#9EC5FE] hover:bg-[#82B4FC] text-[#5C3A2E]"
            title="Trình duyệt đang chặn tự phát âm thanh. Nhấn để bắt đầu nghe nhạc"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>PLAY MUSIC 🎵</span>
          </button>
        </div>
      )}
    </div>
  );
}
