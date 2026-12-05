import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Lock,
  LogOut,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Music,
  Users,
  Sparkles,
  Image as ImageIcon,
  Share2,
  Plus,
  Trash2,
  Check,
  Play,
  Tag,
  MessageSquare,
  BookHeart,
  Edit3,
  Type,
  RotateCcw,
  RefreshCw,
  Cloud,
  Upload,
  Download,
  Search,
} from 'lucide-react';
import {
  ThemeMode,
  PlaylistItem,
  Character,
  RoleplayScenario,
  Artwork,
  ConnectLinks,
  IdeaSubmission,
  CharacterNote,
  PartnerProfile,
  SiteTitles,
} from '../types';
import {
  checkAdminPassword,
  validateRoleplayScenarioInput,
  validateCharacterNoteInput,
  validatePartnerProfile,
  isAllowedRasterImageFile,
} from '../utils/logic';
import { DEFAULT_SITE_TITLES, SITE_TITLE_GROUPS } from '../utils/titles';
import { CloudSyncStatus, getSyncStatusLabel } from '../utils/cloudSync';
import { compressImageFileToDataUrl } from '../utils/image';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';

export type AdminDashboardTab =
  | 'sync'
  | 'music'
  | 'characters'
  | 'roleplay'
  | 'notes'
  | 'partners'
  | 'review'
  | 'connect'
  | 'titles';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AdminDashboardTab;
  isAdminLoggedIn: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
  theme?: ThemeMode;
  webMusic: PlaylistItem[];
  currentSongIndex: number;
  onSelectSong: (index: number) => void;
  onOpenAddMusic: () => void;
  onDeleteSong: (songId: string) => void;
  characters: Character[];
  defaultTags: string[];
  onUpdateDefaultTags: (newTags: string[]) => void;
  onOpenAddCharacter: () => void;
  onDeleteCharacter: (id: string) => void;
  scenarios: RoleplayScenario[];
  onAddScenario: (scenario: Omit<RoleplayScenario, 'id' | 'createdAt'>) => void;
  onDeleteScenario: (id: string) => void;
  characterNotes: CharacterNote[];
  onAddNote: (note: Omit<CharacterNote, 'id' | 'createdAt'>) => void;
  onUpdateNote: (id: string, updates: Partial<Omit<CharacterNote, 'id' | 'createdAt'>>) => void;
  onDeleteNote: (id: string) => void;
  partners: PartnerProfile[];
  onUpdatePartner: (id: string, updates: Partial<Omit<PartnerProfile, 'id'>>) => void;
  artworks: Artwork[];
  onApproveArtwork: (id: string) => void;
  onDeleteArtwork: (
    id: string,
    credentials?: { artistName?: string; passcode?: string }
  ) => Promise<{ ok: boolean; error?: string } | void> | { ok: boolean; error?: string } | void;
  connectLinks: ConnectLinks;
  onUpdateConnectLinks: (links: ConnectLinks) => void;
  submittedIdeas: IdeaSubmission[];
  siteTitles: SiteTitles;
  onUpdateSiteTitles: (titles: SiteTitles) => void;
  onResetSiteTitles: () => void;
  syncStatus: CloudSyncStatus;
  customSyncEndpoint: string;
  onUpdateSyncEndpoint: (endpoint: string) => void;
  onPullFromCloud: () => Promise<boolean>;
  onPushToCloud: () => Promise<boolean>;
  onSaveAndSync?: () => Promise<boolean>;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; error?: string };
  onRestoreDefaultPlaylist?: () => void;
  cloudUserEmail?: string | null;
  isCloudAdmin?: boolean;
  isCloudConfigured?: boolean;
  defaultAdminEmail?: string;
  onCloudSignIn?: (email: string, password: string) => Promise<void>;
  onCloudSignOut?: () => Promise<void>;
  cloudAuthError?: string | null;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'music',
  isAdminLoggedIn,
  onLoginSuccess,
  onLogout,
  webMusic,
  currentSongIndex,
  onSelectSong,
  onOpenAddMusic,
  onDeleteSong,
  characters,
  defaultTags,
  onUpdateDefaultTags,
  onOpenAddCharacter,
  onDeleteCharacter,
  scenarios,
  onAddScenario,
  onDeleteScenario,
  characterNotes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  partners,
  onUpdatePartner,
  artworks,
  onApproveArtwork,
  onDeleteArtwork,
  connectLinks,
  onUpdateConnectLinks,
  submittedIdeas,
  siteTitles,
  onUpdateSiteTitles,
  onResetSiteTitles,
  syncStatus,
  customSyncEndpoint,
  onUpdateSyncEndpoint,
  onPullFromCloud,
  onPushToCloud,
  onSaveAndSync,
  onExportBackup,
  onImportBackup,
  onRestoreDefaultPlaylist,
  cloudUserEmail,
  isCloudAdmin,
  isCloudConfigured = false,
  defaultAdminEmail = 'vonhatnguyenhuong@gmail.com',
  onCloudSignIn,
  onCloudSignOut,
  cloudAuthError,
}) => {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudEmailInput, setCloudEmailInput] = useState(defaultAdminEmail);
  const [cloudPasswordInput, setCloudPasswordInput] = useState('');
  const [showCloudPassword, setShowCloudPassword] = useState(false);
  const [isCloudSigningIn, setIsCloudSigningIn] = useState(false);
  const [loginFormNonce, setLoginFormNonce] = useState(0);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const cloudPasswordInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(initialTab);

  // Music search
  const [musicSearch, setMusicSearch] = useState('');

  // Tag management
  const [newTagInput, setNewTagInput] = useState('');

  // Roleplay scenario creation
  const [rpTitle, setRpTitle] = useState('');
  const [rpMood, setRpMood] = useState('');
  const [rpPrompt, setRpPrompt] = useState('');
  const [rpMessage, setRpMessage] = useState<string | null>(null);

  // Sth About Char CRUD state (no topic taxonomy, optional imageUrl)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteCharId, setNoteCharId] = useState<string>(characters[0]?.id || 'custom');
  const [noteCustomChar, setNoteCustomChar] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteImageUrl, setNoteImageUrl] = useState('');
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);

  // Partners draft state
  const [partnerDrafts, setPartnerDrafts] = useState<Record<string, PartnerProfile>>({});
  const [partnerFeedback, setPartnerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Connect Me form
  const [linksDraft, setLinksDraft] = useState<ConnectLinks>(connectLinks);
  const [linksSavedNotice, setLinksSavedNotice] = useState(false);

  // Site Titles Draft
  const [titlesDraft, setTitlesDraft] = useState<SiteTitles>(siteTitles);
  const [titlesSavedNotice, setTitlesSavedNotice] = useState<string | null>(null);
  const [titlesSearch, setTitlesSearch] = useState('');

  // Cloud Sync UI state
  const [endpointDraft, setEndpointDraft] = useState<string>(customSyncEndpoint);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [headerSyncNotice, setHeaderSyncNotice] = useState<string | null>(null);

  const clearAdminPasswordState = () => {
    setPasswordInput('');
    setShowPassword(false);
    setAuthError(null);
    setCloudPasswordInput('');
    setShowCloudPassword(false);
    if (passwordInputRef.current) {
      passwordInputRef.current.value = '';
    }
    if (cloudPasswordInputRef.current) {
      cloudPasswordInputRef.current.value = '';
    }
    setLoginFormNonce((n) => n + 1);
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setLinksSavedNotice(false);
      setTitlesSavedNotice(null);
      setSyncNotice(null);
      setPartnerFeedback(null);
      setCloudEmailInput((prev) => prev || defaultAdminEmail);
    }
    clearAdminPasswordState();
  }, [isOpen, initialTab, isAdminLoggedIn, defaultAdminEmail]);

  useEffect(() => {
    if (isOpen) {
      setLinksDraft(connectLinks);
      setTitlesDraft(siteTitles);
      setEndpointDraft(customSyncEndpoint);
      const nextDrafts: Record<string, PartnerProfile> = {};
      partners.forEach((p) => {
        nextDrafts[p.id] = { ...p };
      });
      setPartnerDrafts(nextDrafts);
      if (characters.length > 0 && !noteCharId) {
        setNoteCharId(characters[0].id);
      }
    }
  }, [
    isOpen,
    connectLinks,
    siteTitles,
    customSyncEndpoint,
    characters,
    partners,
    noteCharId,
  ]);

  if (!isOpen) return null;

  const pendingArtworks = artworks.filter((a) => a.status === 'pending');

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (checkAdminPassword(passwordInput)) {
      e.currentTarget.reset();
      clearAdminPasswordState();
      onLoginSuccess();
    } else {
      setAuthError('Mật khẩu chưa đúng rồi, thử lại nhé!');
    }
  };

  const handleCloudLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!onCloudSignIn || isCloudSigningIn) return;
    setIsCloudSigningIn(true);
    try {
      await onCloudSignIn(cloudEmailInput, cloudPasswordInput);
      setCloudPasswordInput('');
      setShowCloudPassword(false);
      if (cloudPasswordInputRef.current) {
        cloudPasswordInputRef.current.value = '';
      }
    } finally {
      setIsCloudSigningIn(false);
    }
  };

  const handleAdminLogoutClick = () => {
    clearAdminPasswordState();
    onLogout();
    onClose();
  };

  const handleAdminCloseClick = () => {
    clearAdminPasswordState();
    onClose();
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTagInput.trim().replace(/^#/, '');
    if (!clean) return;
    if (!defaultTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      onUpdateDefaultTags([...defaultTags, clean]);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    onUpdateDefaultTags(defaultTags.filter((t) => t !== tag));
  };

  const handleSaveScenario = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateRoleplayScenarioInput(rpTitle, rpPrompt);
    if (!check.valid) {
      setRpMessage(check.error || 'Dữ liệu chưa hợp lệ.');
      return;
    }
    onAddScenario({
      title: rpTitle.trim(),
      mood: rpMood.trim() || undefined,
      prompt: rpPrompt.trim(),
    });
    setRpTitle('');
    setRpMood('');
    setRpPrompt('');
    setRpMessage('Đã thêm kịch bản roleplay mới!');
    setTimeout(() => setRpMessage(null), 2500);
  };

  const handleEditNote = (note: CharacterNote) => {
    setEditingNoteId(note.id);
    const matched = characters.find(
      (c) => c.id === note.characterId || c.name.toLowerCase() === note.characterName.toLowerCase()
    );
    if (matched) {
      setNoteCharId(matched.id);
      setNoteCustomChar('');
    } else {
      setNoteCharId('custom');
      setNoteCustomChar(note.characterName);
    }
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteImageUrl(note.imageUrl || '');
  };

  const handleNoteImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedRasterImageFile(file)) {
      setNoteFeedback('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP, GIF; không hỗ trợ SVG).');
      return;
    }
    try {
      const optimized = await compressImageFileToDataUrl(file, {
        maxDimension: 1200,
        quality: 0.84,
        maxDataUrlLength: 550_000,
      });
      setNoteImageUrl(optimized);
      setNoteFeedback(null);
    } catch (err) {
      setNoteFeedback(
        err instanceof Error ? err.message : 'Không thể xử lý ảnh này, vui lòng thử ảnh khác.'
      );
    }
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = characters.find((c) => c.id === noteCharId);
    const charName =
      noteCharId === 'custom' ? noteCustomChar.trim() : matched?.name || noteCustomChar.trim();
    const charId = noteCharId === 'custom' ? `custom_${charName}` : matched?.id || 'custom';

    const check = validateCharacterNoteInput(charName, noteTitle, noteContent, noteImageUrl);
    if (!check.valid) {
      setNoteFeedback(check.error || 'Vui lòng nhập đầy đủ thông tin.');
      return;
    }

    const cleanImage = noteImageUrl.trim() || undefined;

    if (editingNoteId) {
      onUpdateNote(editingNoteId, {
        characterId: charId,
        characterName: charName,
        title: noteTitle.trim(),
        content: noteContent.trim(),
        imageUrl: cleanImage,
      });
      setNoteFeedback(
        isCloudAdmin
          ? 'Đã cập nhật & gửi lên Firebase Cloud!'
          : 'Đã cập nhật trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!'
      );
    } else {
      onAddNote({
        characterId: charId,
        characterName: charName,
        title: noteTitle.trim(),
        content: noteContent.trim(),
        imageUrl: cleanImage,
      });
      setNoteFeedback(
        isCloudAdmin
          ? 'Đã thêm bài viết mới & gửi lên Firebase Cloud!'
          : 'Đã lưu trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!'
      );
    }

    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteImageUrl('');
    setTimeout(() => setNoteFeedback(null), 2600);
  };

  const handlePartnerDraftChange = (
    partnerId: string,
    field: keyof Omit<PartnerProfile, 'id'>,
    value: string
  ) => {
    setPartnerDrafts((prev) => {
      const current = prev[partnerId] || partners.find((p) => p.id === partnerId) || {
        id: partnerId,
        name: '',
        avatarUrl: '',
        facebookUrl: '',
        discordUrl: '',
      };
      return {
        ...prev,
        [partnerId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handlePartnerAvatarFile = async (
    partnerId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedRasterImageFile(file)) {
      setPartnerFeedback({
        type: 'error',
        text: 'Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WebP, GIF; không hỗ trợ SVG).',
      });
      return;
    }
    try {
      const optimized = await compressImageFileToDataUrl(file, {
        maxDimension: 600,
        quality: 0.85,
        maxDataUrlLength: 380_000,
      });
      handlePartnerDraftChange(partnerId, 'avatarUrl', optimized);
      setPartnerFeedback(null);
    } catch (err) {
      setPartnerFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xử lý ảnh avatar, vui lòng thử ảnh khác.',
      });
    }
  };

  const handleSavePartner = (e: React.FormEvent, partnerId: string) => {
    e.preventDefault();
    const draft = partnerDrafts[partnerId];
    if (!draft) return;
    const isThirdPartner = partnerId === 'partner-3' || partners[2]?.id === partnerId;
    const nextDiscordUrl = isThirdPartner ? '' : (draft.discordUrl || '').trim();
    const check = validatePartnerProfile(
      draft.name,
      draft.avatarUrl,
      draft.facebookUrl,
      nextDiscordUrl
    );
    if (!check.valid) {
      setPartnerFeedback({ type: 'error', text: check.error || 'Dữ liệu chưa hợp lệ.' });
      return;
    }
    onUpdatePartner(partnerId, {
      name: draft.name.trim(),
      avatarUrl: (draft.avatarUrl || '').trim(),
      facebookUrl: (draft.facebookUrl || '').trim(),
      discordUrl: nextDiscordUrl,
    });
    setPartnerFeedback({
      type: 'success',
      text: isCloudAdmin
        ? `Đã lưu ${draft.name.trim()} & gửi lên Firebase Cloud!`
        : `Đã lưu ${draft.name.trim()} trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!`,
    });
    setTimeout(() => setPartnerFeedback(null), 2600);
  };

  const handleSaveConnectLinks = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConnectLinks({
      facebook: linksDraft.facebook.trim(),
      discord: linksDraft.discord.trim(),
      forms: linksDraft.forms.trim(),
      ngl: linksDraft.ngl.trim(),
    });
    setLinksSavedNotice(true);
    setTimeout(() => setLinksSavedNotice(false), 2500);
  };

  const filteredSongs = webMusic.filter((s) => {
    if (!musicSearch.trim()) return true;
    const q = musicSearch.toLowerCase().trim();
    return (
      s.title.toLowerCase().includes(q) ||
      (s.artist && s.artist.toLowerCase().includes(q))
    );
  });

  const handleSaveSiteTitles = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = { ...titlesDraft };
    (Object.keys(DEFAULT_SITE_TITLES) as Array<keyof SiteTitles>).forEach((k) => {
      if (!cleaned[k] || !cleaned[k].trim()) {
        cleaned[k] = DEFAULT_SITE_TITLES[k];
      }
    });
    onUpdateSiteTitles(cleaned);
    setTitlesSavedNotice(
      isCloudAdmin
        ? 'Đã lưu & gửi toàn bộ tiêu đề web lên Firebase Cloud!'
        : 'Đã lưu tiêu đề web trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!'
    );
    setTimeout(() => setTitlesSavedNotice(null), 2600);
  };

  const tabs: Array<{
    id: AdminDashboardTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'sync', label: 'Đồng bộ Cloud', icon: Cloud },
    { id: 'titles', label: 'Tiêu đề web', icon: Type },
    { id: 'music', label: `Nhạc (${webMusic.length})`, icon: Music },
    { id: 'characters', label: `Nhân vật & Tags (${characters.length})`, icon: Users },
    { id: 'roleplay', label: `Roleplay (${scenarios.length})`, icon: Sparkles },
    { id: 'notes', label: `Sth about char (${characterNotes.length})`, icon: BookHeart },
    { id: 'partners', label: `Partners (${partners.length})`, icon: Users },
    { id: 'review', label: `Duyệt Tranh (${pendingArtworks.length})`, icon: ImageIcon },
    { id: 'connect', label: 'Connect & Idea', icon: Share2 },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#5C3A2E]/35 backdrop-blur-sm animate-fade-in select-none"
    >
      <VictorianBotanicalFrame
        className={`w-full ${
          isAdminLoggedIn ? 'max-w-4xl max-h-[90vh] flex flex-col' : 'max-w-sm'
        } overflow-hidden`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 mb-3 rounded-[22px] bg-[#DDF1FA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-2xl bg-[#9EC5FE] flex items-center justify-center lineless-btn shrink-0">
              {isAdminLoggedIn ? (
                <ShieldCheck className="w-4 h-4 text-[#5C3A2E]" />
              ) : (
                <Lock className="w-4 h-4 text-[#5C3A2E]" />
              )}
            </span>
            <div className="min-w-0">
              <h2
                id="admin-modal-title"
                className="font-display text-base sm:text-xl font-extrabold tracking-wide text-[#5C3A2E] truncate"
              >
                {isAdminLoggedIn ? 'Bảng Quản Trị Admin' : 'Đăng Nhập Admin'}
              </h2>
              {isAdminLoggedIn && (
                <span className="block text-[10px] font-body font-bold text-[#7A4B3A] truncate">
                  {headerSyncNotice || getSyncStatusLabel(syncStatus)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {isAdminLoggedIn && (
              <>
                <button
                  type="button"
                  disabled={syncStatus.state === 'syncing'}
                  onClick={async () => {
                    setHeaderSyncNotice('Đang đồng bộ...');
                    const ok = onSaveAndSync ? await onSaveAndSync() : await onPushToCloud();
                    setHeaderSyncNotice(
                      ok
                        ? 'Đã đồng bộ thành công!'
                        : !isCloudAdmin
                        ? 'Cần Đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ lên Cloud giữa các thiết bị!'
                        : 'Lưu lên Cloud chưa thành công — toàn bộ thay đổi đang được giữ an toàn trong localStorage.'
                    );
                    setTimeout(() => setHeaderSyncNotice(null), 4200);
                  }}
                  className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] disabled:opacity-60 text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn transition-colors"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>{syncStatus.state === 'syncing' ? 'Đang đồng bộ...' : 'Lưu & Đồng bộ'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAdminLogoutClick}
                  className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-2xl bg-[#FFF3CC] hover:bg-[#FFE885] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Đăng xuất</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleAdminCloseClick}
              aria-label="Đóng cửa sổ admin"
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] text-[#5C3A2E] flex items-center justify-center transition-colors cursor-pointer lineless-btn shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isAdminLoggedIn ? (
          <div className="space-y-4 py-2 px-1 max-h-[75vh] overflow-y-auto">
            <form
              key={`admin-login-form-${loginFormNonce}`}
              onSubmit={handleLogin}
              autoComplete="off"
              className="space-y-3"
            >
              <p className="text-xs font-handwriting text-center text-[#7A4B3A] leading-relaxed">
                Nhập mật mã cục bộ để mở khóa giao diện chỉnh sửa trên máy này, hoặc đăng nhập tài khoản Admin Firebase (Email + Mật khẩu) bên dưới để lưu Cloud Firestore &amp; đồng bộ mọi thiết bị.
              </p>

              {authError && (
                <div className="p-3 rounded-2xl bg-[#FFE3EC] text-[#C93638] text-xs font-body font-bold flex items-center gap-2 lineless-card">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor={`admin_passcode_${loginFormNonce}`}
                  className="block text-xs font-body font-bold mb-1.5 text-[#5C3A2E]"
                >
                  Mật mã mở khóa giao diện (Local UI)
                </label>
                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    key={`admin-password-input-${loginFormNonce}`}
                    id={`admin_passcode_${loginFormNonce}`}
                    name={`admin_passcode_${loginFormNonce}`}
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••"
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    spellCheck={false}
                    autoFocus
                    className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A4B3A] hover:text-[#5C3A2E] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer lineless-btn"
              >
                <Lock className="w-4 h-4" />
                <span>Mở khóa quyền Admin</span>
              </button>
            </form>

            {onCloudSignIn && (
              <form
                key={`firebase-login-form-${loginFormNonce}`}
                onSubmit={(e) => void handleCloudLoginSubmit(e)}
                autoComplete="off"
                className="pt-3 border-t border-[#DDF1FA] space-y-2.5"
              >
                <div className="text-[11px] font-display font-extrabold text-center text-[#5C3A2E] flex items-center justify-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-[#367ADF]" />
                  <span>Đăng nhập Firebase Cloud (Email + Mật khẩu)</span>
                </div>
                <p className="text-[11px] font-body text-center text-[#7A4B3A]">
                  Chỉ tài khoản Admin đã xác thực mới có quyền ghi dữ liệu lên Cloud Firestore.
                </p>
                {cloudAuthError && (
                  <div className="p-2.5 rounded-xl bg-[#FFE3EC] text-[#C93638] text-[11px] font-body font-bold text-center">
                    {cloudAuthError}
                  </div>
                )}
                {!isCloudConfigured && (
                  <div className="p-2 rounded-xl bg-[#FFF3CC] text-[#7A4B3A] text-[11px] font-body text-center">
                    Chưa có cấu hình Firebase — tạm lưu cục bộ trên máy.
                  </div>
                )}
                <div>
                  <label
                    htmlFor={`firebase_email_${loginFormNonce}`}
                    className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]"
                  >
                    Email Admin
                  </label>
                  <input
                    id={`firebase_email_${loginFormNonce}`}
                    type="email"
                    value={cloudEmailInput}
                    onChange={(e) => setCloudEmailInput(e.target.value)}
                    placeholder={defaultAdminEmail}
                    autoComplete="username"
                    required
                    className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`firebase_password_${loginFormNonce}`}
                    className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]"
                  >
                    Mật khẩu Firebase
                  </label>
                  <div className="relative">
                    <input
                      ref={cloudPasswordInputRef}
                      id={`firebase_password_${loginFormNonce}`}
                      name={`firebase_password_${loginFormNonce}`}
                      type={showCloudPassword ? 'text' : 'password'}
                      value={cloudPasswordInput}
                      onChange={(e) => setCloudPasswordInput(e.target.value)}
                      placeholder="Nhập mật khẩu tài khoản Firebase..."
                      autoComplete="new-password"
                      data-lpignore="true"
                      required
                      className="w-full pl-3.5 pr-10 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
                    />
                    <button
                      type="button"
                      aria-label={showCloudPassword ? 'Ẩn mật khẩu Firebase' : 'Hiện mật khẩu Firebase'}
                      onClick={() => setShowCloudPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A4B3A] hover:text-[#5C3A2E] cursor-pointer"
                    >
                      {showCloudPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isCloudSigningIn || !isCloudConfigured}
                  data-testid="firebase-modal-login-btn"
                  className="w-full min-h-[44px] py-2.5 rounded-2xl bg-[#DDF1FA] hover:bg-[#BCE3F7] disabled:opacity-60 text-[#5C3A2E] text-xs font-display font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer lineless-btn"
                >
                  <Cloud className="w-4 h-4 text-[#367ADF]" />
                  <span>
                    {isCloudSigningIn ? 'Đang đăng nhập Firebase...' : 'Đăng nhập Admin Firebase'}
                  </span>
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 space-y-3 overflow-hidden">
            {/* Admin Section Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 shrink-0 text-xs">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl whitespace-nowrap shrink-0 font-display font-bold flex items-center gap-1.5 cursor-pointer transition-colors lineless-btn ${
                      active
                        ? 'bg-[#FFE885] text-[#5C3A2E]'
                        : 'bg-[#F2FAFF] text-[#7A4B3A] hover:bg-[#DDF1FA]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {/* TAB SYNC: MULTI-DEVICE CLOUD SYNC */}
              {activeTab === 'sync' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-[22px] bg-[#E8F5FC] space-y-3 lineless-card">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-display font-extrabold uppercase tracking-wider text-[#5C3A2E] flex items-center gap-1.5">
                          <Cloud className="w-4 h-4 text-[#367ADF]" />
                          <span>Đồng Bộ Dữ Liệu Đa Thiết Bị (Điện Thoại &amp; Máy Tính)</span>
                        </div>
                        <p className="text-[11px] font-body text-[#7A4B3A] mt-1">
                          Tự động lưu đồng thời lên Firebase Cloud Firestore ({syncStatus.endpoint}) khi Admin lưu hoặc đăng xuất, và luôn dự phòng an toàn trong localStorage trên máy này. Khi mở trên thiết bị khác, dữ liệu mới nhất sẽ tự động được kéo về.
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-display font-bold shrink-0 self-start ${
                          syncStatus.state === 'synced'
                            ? 'bg-[#D7F7E9] text-[#2B6E53]'
                            : syncStatus.state === 'syncing'
                            ? 'bg-[#FFF3CC] text-[#7A4B3A]'
                            : syncStatus.state === 'offline'
                            ? 'bg-[#FFF3CC] text-[#7A4B3A]'
                            : 'bg-[#FFFDF9] text-[#7A4B3A]'
                        }`}
                      >
                        {getSyncStatusLabel(syncStatus)}
                      </span>
                    </div>

                    <div className="text-[11px] font-body text-[#5C3A2E] bg-[#FFFDF9]/90 px-3.5 py-2 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Cập nhật Cloud gần nhất:{' '}
                        <strong>
                          {syncStatus.lastSyncedAt > 0
                            ? new Date(syncStatus.lastSyncedAt).toLocaleString('vi-VN')
                            : 'Chưa đồng bộ lần nào'}
                        </strong>
                      </span>
                      {syncStatus.message && (
                        <span className="text-[#367ADF] font-bold">{syncStatus.message}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        data-testid="admin-pull-sync-btn"
                        disabled={syncStatus.state === 'syncing'}
                        onClick={async () => {
                          setSyncNotice('Đang đồng bộ...');
                          const ok = await onPullFromCloud();
                          setSyncNotice(
                            ok
                              ? 'Đã đồng bộ thành công! (Ưu tiên kéo & hợp nhất an toàn từ Firebase Cloud Firestore)'
                              : 'Chưa có bản lưu mới hơn trên Cloud — đang giữ an toàn dữ liệu trên máy.'
                          );
                        }}
                        className="min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-2xl bg-[#9EC5FE] hover:bg-[#7FB3FE] disabled:opacity-60 text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${syncStatus.state === 'syncing' ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {syncStatus.state === 'syncing'
                            ? 'Đang đồng bộ...'
                            : 'Đồng bộ / Tải lại dữ liệu mới nhất'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="admin-push-sync-btn"
                        disabled={syncStatus.state === 'syncing'}
                        onClick={async () => {
                          setSyncNotice('Đang đồng bộ...');
                          const ok = await (onSaveAndSync ? onSaveAndSync() : onPushToCloud());
                          setSyncNotice(
                            ok
                              ? 'Đã đồng bộ thành công! Dữ liệu đã được hợp nhất an toàn lên Firebase Cloud Firestore.'
                              : !isCloudAdmin
                              ? 'Cần Đăng nhập Admin Firebase (Email + Mật khẩu) để đồng bộ lên Cloud giữa các thiết bị! Toàn bộ thay đổi hiện đang được giữ an toàn trong localStorage.'
                              : 'Lưu lên Cloud chưa thành công — toàn bộ thay đổi đang được giữ an toàn trong localStorage.'
                          );
                        }}
                        className="min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] disabled:opacity-60 text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Đẩy dữ liệu máy này lên Cloud</span>
                      </button>
                    </div>

                    {syncNotice && (
                      <div
                        data-testid="admin-sync-notice"
                        className={`px-3.5 py-2 rounded-2xl text-xs font-body font-bold flex items-center gap-2 ${
                          syncNotice.includes('Cần Đăng nhập') ||
                          syncNotice.includes('chưa thành công') ||
                          syncNotice.includes('Lỗi')
                            ? 'bg-[#FFE3EC] text-[#C93638]'
                            : 'bg-[#FFFDF9] text-[#2B6E53]'
                        }`}
                      >
                        {syncStatus.state === 'syncing' ? (
                          <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-[#367ADF]" />
                        ) : syncNotice.includes('Cần Đăng nhập') ||
                          syncNotice.includes('chưa thành công') ||
                          syncNotice.includes('Lỗi') ? (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <Check className="w-4 h-4 shrink-0" />
                        )}
                        <span>{syncNotice}</span>
                      </div>
                    )}
                  </div>

                  {/* Firebase Cloud Firestore & Email+Password Auth Panel */}
                  <div className="p-4 rounded-[22px] bg-[#FFF2D6]/75 space-y-3 lineless-card">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-display font-extrabold text-[#5C3A2E] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#E07B39]" />
                          <span>Firebase Cloud Firestore &amp; Tài Khoản Admin</span>
                        </div>
                        <p className="text-[11px] font-body text-[#7A4B3A] mt-0.5">
                          {cloudUserEmail
                            ? `Đang kết nối Firebase: ${cloudUserEmail} (${isCloudAdmin ? 'Quyền Admin Firebase ✓ · Mọi thay đổi lưu thẳng Firestore' : 'Chưa có quyền Admin'})`
                            : 'Bạn đang dùng mật mã mở khóa giao diện cục bộ (527). Hãy đăng nhập Email + Mật khẩu Firebase Admin để mọi thay đổi được phép ghi thẳng lên Cloud Firestore và tự đồng bộ đa thiết bị.'}
                        </p>
                      </div>
                      {cloudUserEmail && onCloudSignOut && (
                        <button
                          type="button"
                          onClick={() => void onCloudSignOut()}
                          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-[#FFFDF9] hover:bg-[#FFE3EC] text-[#5C3A2E] text-xs font-display font-bold cursor-pointer lineless-btn shrink-0"
                        >
                          Đăng xuất Firebase
                        </button>
                      )}
                    </div>

                    {!cloudUserEmail && onCloudSignIn && (
                      <form
                        key={`sync-tab-firebase-form-${loginFormNonce}`}
                        onSubmit={(e) => void handleCloudLoginSubmit(e)}
                        autoComplete="off"
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end pt-1"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                            Email Admin Firebase
                          </label>
                          <input
                            type="email"
                            value={cloudEmailInput}
                            onChange={(e) => setCloudEmailInput(e.target.value)}
                            placeholder={defaultAdminEmail}
                            autoComplete="username"
                            required
                            className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                            Mật khẩu Firebase
                          </label>
                          <div className="relative">
                            <input
                              ref={cloudPasswordInputRef}
                              type={showCloudPassword ? 'text' : 'password'}
                              value={cloudPasswordInput}
                              onChange={(e) => setCloudPasswordInput(e.target.value)}
                              placeholder="••••••••"
                              autoComplete="new-password"
                              required
                              className="w-full pl-3 pr-8 py-2 rounded-xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                            />
                            <button
                              type="button"
                              aria-label={showCloudPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                              onClick={() => setShowCloudPassword((prev) => !prev)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A4B3A] hover:text-[#5C3A2E] cursor-pointer"
                            >
                              {showCloudPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                        <div className="sm:col-span-3">
                          <button
                            type="submit"
                            disabled={isCloudSigningIn || !isCloudConfigured}
                            data-testid="sync-tab-firebase-login-btn"
                            className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-[#9EC5FE] hover:bg-[#7FB3FE] disabled:opacity-60 text-[#5C3A2E] text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer lineless-btn"
                          >
                            <Cloud className="w-3.5 h-3.5 shrink-0" />
                            <span>{isCloudSigningIn ? 'Đang đăng nhập...' : 'Đăng nhập Cloud'}</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {cloudAuthError && (
                      <div className="px-3 py-2 rounded-xl bg-[#FFE3EC] text-[#C93638] text-[11px] font-body font-bold">
                        {cloudAuthError}
                      </div>
                    )}
                  </div>

                  {/* Configurable Endpoint & Offline Backup */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-[22px] bg-[#FFFDF9]/95 space-y-2.5 lineless-card">
                      <div className="text-xs font-display font-bold text-[#5C3A2E]">
                        Cấu hình Endpoint Cloud Sync
                      </div>
                      <p className="text-[11px] font-body text-[#7A4B3A]">
                        Mặc định dùng máy chủ chung <code>/api/sync</code> tích hợp sẵn (không cần biến môi trường). Có thể điền endpoint REST riêng nếu muốn.
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={endpointDraft}
                          onChange={(e) => setEndpointDraft(e.target.value)}
                          placeholder="/api/sync"
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSyncEndpoint(endpointDraft);
                            setSyncNotice('Đã lưu cấu hình endpoint đồng bộ!');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#FFE885] hover:bg-[#FFD95A] text-[#5C3A2E] text-xs font-display font-bold cursor-pointer lineless-btn shrink-0"
                        >
                          Lưu
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-[22px] bg-[#FFFDF9]/95 space-y-2.5 lineless-card">
                      <div className="text-xs font-display font-bold text-[#5C3A2E]">
                        Sao lưu &amp; Chuyển file thủ công (JSON)
                      </div>
                      <p className="text-[11px] font-body text-[#7A4B3A]">
                        Xuất hoặc nhập file sao lưu toàn bộ dữ liệu tiệm cá khi cần dùng ngoại tuyến.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={onExportBackup}
                          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-[#DDF1FA] hover:bg-[#BCE3F7] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Xuất dữ liệu (Export JSON)</span>
                        </button>
                        <label className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-[#FFF3CC] hover:bg-[#FFE885] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Nhập dữ liệu (Import JSON)</span>
                          <input
                            type="file"
                            accept="application/json"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                const text = String(reader.result || '');
                                const res = onImportBackup(text);
                                setSyncNotice(
                                  res.ok
                                    ? 'Đã khôi phục dữ liệu từ file JSON thành công!'
                                    : res.error || 'File JSON không hợp lệ.'
                                );
                              };
                              reader.readAsText(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 0: REWRITE ALL WEBSITE TITLES & COPY */}
              {activeTab === 'titles' && (() => {
                const q = titlesSearch.trim().toLowerCase();
                const filteredTitleGroups = !q
                  ? SITE_TITLE_GROUPS
                  : SITE_TITLE_GROUPS.map((group) => {
                      const groupMatch = group.groupLabel.toLowerCase().includes(q);
                      const matchedFields = groupMatch
                        ? group.fields
                        : group.fields.filter(
                            (field) =>
                              field.label.toLowerCase().includes(q) ||
                              field.key.toLowerCase().includes(q) ||
                              (titlesDraft[field.key] || '').toLowerCase().includes(q)
                          );
                      return { ...group, fields: matchedFields };
                    }).filter((group) => group.fields.length > 0);

                return (
                  <form onSubmit={handleSaveSiteTitles} className="space-y-4">
                    <div className="p-4 rounded-[22px] bg-[#E8F5FC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 lineless-card">
                      <div>
                        <div className="text-xs font-display font-extrabold uppercase tracking-wider text-[#5C3A2E]">
                          Viết lại toàn bộ Nội dung, Nhãn &amp; Nút bấm Web
                        </div>
                        <p className="text-[11px] font-body text-[#7A4B3A]">
                          Mọi thay đổi tự động lưu và đồng bộ ngay tới các thiết bị khác (không áp dụng cho bài viết/tranh/bình luận do người xem đăng). Admin cũng có thể bấm nút bút chì (✎) trực tiếp ngay trên giao diện!
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onResetSiteTitles();
                            setTitlesDraft(DEFAULT_SITE_TITLES);
                            setTitlesSavedNotice('Đã khôi phục & đồng bộ toàn bộ nội dung mặc định!');
                            setTimeout(() => setTitlesSavedNotice(null), 2600);
                          }}
                          className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer lineless-btn"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Khôi phục mặc định</span>
                        </button>
                        <button
                          type="submit"
                          data-testid="save-all-titles-btn"
                          className="min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer lineless-btn"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Lưu tất cả</span>
                        </button>
                      </div>
                    </div>

                    {/* Search filter across all editable text groups */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#7A4B3A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        data-testid="titles-search-input"
                        value={titlesSearch}
                        onChange={(e) => setTitlesSearch(e.target.value)}
                        placeholder="Tìm nhanh nội dung, nút bấm, nhãn hoặc từ khóa..."
                        className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[#F4FAFE] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6] lineless-card select-text"
                      />
                      {titlesSearch && (
                        <button
                          type="button"
                          aria-label="Xóa từ khóa tìm kiếm"
                          onClick={() => setTitlesSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center text-[#5C3A2E] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {titlesSavedNotice && (
                      <div className="px-4 py-2.5 rounded-2xl bg-[#D7F7E9] text-[#2B6E53] text-xs font-body font-bold flex items-center gap-2 lineless-card">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{titlesSavedNotice}</span>
                      </div>
                    )}

                    {filteredTitleGroups.length === 0 ? (
                      <div className="p-6 rounded-[22px] bg-[#F4FAFE] text-center text-xs font-body text-[#7A4B3A] lineless-card">
                        Không tìm thấy mục văn bản nào khớp với “{titlesSearch}”.
                      </div>
                    ) : (
                      filteredTitleGroups.map((group) => (
                        <div
                          key={group.groupLabel}
                          className="p-4 rounded-[22px] bg-[#F4FAFE] space-y-2.5 lineless-card"
                        >
                          <h3 className="text-xs font-display font-extrabold uppercase tracking-wider text-[#394988]">
                            {group.groupLabel}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {group.fields.map((field) => (
                              <div
                                key={field.key}
                                className={field.multiline ? 'sm:col-span-2' : undefined}
                              >
                                <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                                  {field.label}
                                </label>
                                {field.multiline ? (
                                  <textarea
                                    rows={2}
                                    data-title-key={field.key}
                                    value={titlesDraft[field.key]}
                                    onChange={(e) =>
                                      setTitlesDraft((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value,
                                      }))
                                    }
                                    className="w-full px-3 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6] resize-y select-text"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    data-title-key={field.key}
                                    value={titlesDraft[field.key]}
                                    onChange={(e) =>
                                      setTitlesDraft((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value,
                                      }))
                                    }
                                    className="w-full px-3 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6] select-text"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </form>
                );
              })()}

              {/* TAB 1: MUSIC */}
              {activeTab === 'music' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      type="text"
                      value={musicSearch}
                      onChange={(e) => setMusicSearch(e.target.value)}
                      placeholder="Tìm nhanh bài hát..."
                      className="flex-1 px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
                    />
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {onRestoreDefaultPlaylist && (
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreDefaultPlaylist();
                            setHeaderSyncNotice('Đã khôi phục đủ 88 bài hát mặc định!');
                            setTimeout(() => setHeaderSyncNotice(null), 3000);
                          }}
                          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#DDF1FA] hover:bg-[#BCE3F7] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Khôi phục 88 bài</span>
                        </button>
                      )}
                      <button
                        onClick={onOpenAddMusic}
                        className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-2xl bg-[#FF9EC7] hover:bg-[#FFB6D9] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer shrink-0 lineless-btn transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm bài hát mới</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-[48vh] overflow-y-auto pr-1">
                    {filteredSongs.map((song) => {
                      const idx = webMusic.findIndex((s) => s.id === song.id);
                      const isCurrent = idx === currentSongIndex;
                      return (
                        <div
                          key={song.id}
                          className={`px-3.5 py-2 rounded-2xl flex items-center justify-between gap-2 text-xs transition-colors ${
                            isCurrent ? 'bg-[#FFE885]/85 lineless-card' : 'bg-[#FFFDF9]/92'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-display font-bold text-[#5C3A2E]">
                              {song.title}
                            </span>
                            {song.artist && (
                              <span className="font-handwriting text-[#7A4B3A] ml-1.5">
                                · {song.artist}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => idx !== -1 && onSelectSong(idx)}
                              title="Phát bài này"
                              aria-label={`Phát ${song.title}`}
                              className="p-1.5 rounded-xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] cursor-pointer lineless-btn"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteSong(song.id)}
                              title="Xóa bài hát này"
                              aria-label={`Xóa bài hát ${song.title}`}
                              className="p-1.5 rounded-xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] cursor-pointer lineless-btn"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: CHARACTERS & TAGS */}
              {activeTab === 'characters' && (
                <div className="space-y-4">
                  {/* Manage Default Tags */}
                  <div className="p-4 rounded-[22px] bg-[#E8F5FC]/85 space-y-2.5 lineless-card">
                    <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Thay đổi / chỉnh sửa Tags mặc định</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {defaultTags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-display font-bold bg-[#FFFDF9] text-[#5C3A2E] lineless-btn"
                        >
                          <span>#{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            aria-label={`Xóa tag ${tag}`}
                            className="p-0.5 rounded-lg hover:bg-[#FF9EC7] text-[#7A4B3A] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <form onSubmit={handleAddTag} className="flex gap-2">
                      <input
                        type="text"
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder="Thêm tag mặc định mới (VD: cổ trang, healing)..."
                        className="flex-1 px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-xs font-display font-bold text-[#5C3A2E] cursor-pointer lineless-btn"
                      >
                        Thêm tag
                      </button>
                    </form>
                  </div>

                  {/* Character List & Add/Delete */}
                  <div className="space-y-2">
                    {!isCloudAdmin && (
                      <div className="px-3.5 py-2.5 rounded-2xl bg-[#FFF2D6] text-[#5C3A2E] text-[11px] font-body flex flex-wrap items-center justify-between gap-2 lineless-card">
                        <span>
                          Lưu ý: Chưa đăng nhập Admin Firebase — nhân vật mới đang xếp hàng chờ cục bộ và sẽ tự đồng bộ lên Cloud Firestore ngay khi đăng nhập tài khoản Admin.
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('sync')}
                          className="px-3 py-1.5 rounded-xl bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[#5C3A2E] text-[11px] font-display font-bold cursor-pointer lineless-btn shrink-0"
                        >
                          Đăng nhập Admin Firebase
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                        Danh sách nhân vật ({characters.length})
                      </span>
                      <button
                        onClick={onOpenAddCharacter}
                        className="px-3.5 py-1.5 rounded-2xl bg-[#FF9EC7] hover:bg-[#FFB6D9] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1 cursor-pointer lineless-btn"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Thêm nhân vật</span>
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                      {characters.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-2xl bg-[#FFFDF9]/95 flex items-center justify-between gap-2 text-xs lineless-card"
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#5C3A2E]">
                              {c.name}
                            </div>
                            <div className="text-[11px] font-body text-[#7A4B3A] truncate">
                              {c.tags?.map((t) => `#${t}`).join(' · ')}
                            </div>
                          </div>
                          <button
                            onClick={() => onDeleteCharacter(c.id)}
                            title="Xóa nhân vật"
                            aria-label={`Xóa nhân vật ${c.name}`}
                            className="p-1.5 rounded-xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] cursor-pointer shrink-0 lineless-btn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ROLEPLAY SCENARIOS */}
              {activeTab === 'roleplay' && (
                <div className="space-y-3">
                  <form
                    onSubmit={handleSaveScenario}
                    className="p-4 rounded-[22px] bg-[#FFF3CC]/85 space-y-2.5 lineless-card"
                  >
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                      Thêm kịch bản Random Roleplay mới
                    </div>
                    {rpMessage && (
                      <p className="text-xs font-body text-[#2D8A68] font-bold">
                        {rpMessage}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={rpTitle}
                        onChange={(e) => setRpTitle(e.target.value)}
                        placeholder="Tiêu đề kịch bản *"
                        className="px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                        required
                      />
                      <input
                        type="text"
                        value={rpMood}
                        onChange={(e) => setRpMood(e.target.value)}
                        placeholder="Mood / Thể loại (VD: Bí ẩn · Lãng mạn)"
                        className="px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={rpPrompt}
                      onChange={(e) => setRpPrompt(e.target.value)}
                      placeholder="Nội dung tình huống roleplay *"
                      className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Lưu kịch bản</span>
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                    {scenarios.map((sc) => (
                      <div
                        key={sc.id}
                        className="p-3 rounded-2xl bg-[#FFFDF9]/95 flex items-start justify-between gap-2 text-xs lineless-card"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#5C3A2E]">
                            {sc.title}
                          </div>
                          <div className="font-body text-[#7A4B3A]">{sc.prompt}</div>
                        </div>
                        <button
                          onClick={() => onDeleteScenario(sc.id)}
                          aria-label={`Xóa kịch bản ${sc.title}`}
                          className="p-1.5 rounded-xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] cursor-pointer shrink-0 lineless-btn"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: STH ABOUT CHAR (TITLE + CONTENT + OPTIONAL IMAGE) */}
              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <form
                    onSubmit={handleSaveNote}
                    className="p-4 rounded-[22px] bg-[#E6FFF5]/85 space-y-2.5 lineless-card"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                        {editingNoteId
                          ? 'Chỉnh sửa bài viết Sth about char'
                          : 'Thêm bài viết mới vào Sth about char'}
                      </span>
                      {editingNoteId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(null);
                            setNoteTitle('');
                            setNoteContent('');
                            setNoteImageUrl('');
                          }}
                          className="text-xs font-display font-bold underline text-[#7A4B3A] cursor-pointer"
                        >
                          Hủy sửa
                        </button>
                      )}
                    </div>

                    {noteFeedback && (
                      <p className="text-xs font-body font-bold text-[#2D8A68]">{noteFeedback}</p>
                    )}

                    <select
                      value={noteCharId}
                      onChange={(e) => setNoteCharId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body font-bold text-[#5C3A2E] outline-none"
                    >
                      {characters.map((c) => (
                        <option key={c.id} value={c.id}>
                          Nhân vật: {c.name}
                        </option>
                      ))}
                      <option value="custom">+ Tự nhập tên nhân vật...</option>
                    </select>

                    {noteCharId === 'custom' && (
                      <input
                        type="text"
                        value={noteCustomChar}
                        onChange={(e) => setNoteCustomChar(e.target.value)}
                        placeholder="Nhập tên nhân vật..."
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                        required
                      />
                    )}

                    <input
                      type="text"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Tiêu đề bài viết *"
                      className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      required
                    />

                    <textarea
                      rows={3}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Nội dung chi tiết gắn với nhân vật *"
                      className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      required
                    />

                    <div>
                      <label className="block text-[11px] font-body font-bold text-[#5C3A2E] mb-1">
                        Ảnh đính kèm (Tùy chọn · Chỉ nhận tệp ảnh tải lên)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-3.5 py-2 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-xs font-display font-bold text-[#5C3A2E] flex items-center justify-center gap-1.5 cursor-pointer lineless-btn shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{noteImageUrl ? 'Thay ảnh khác' : 'Chọn tệp ảnh từ máy'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleNoteImageFileChange}
                            className="hidden"
                          />
                        </label>
                        {noteImageUrl && (
                          <span className="text-[11px] font-handwriting font-semibold text-[#2D8A68]">
                            Đã tải ảnh từ thiết bị
                          </span>
                        )}
                      </div>
                      {noteImageUrl && (
                        <div className="mt-2 relative w-full max-w-xs rounded-2xl overflow-hidden bg-[#FFFDF9] p-1.5 shadow-xs">
                          <img
                            src={noteImageUrl}
                            alt="Xem trước ảnh bài viết"
                            loading="lazy"
                            decoding="async"
                            className="w-full max-h-32 object-contain rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={() => setNoteImageUrl('')}
                            aria-label="Xóa ảnh đính kèm bài viết"
                            className="absolute top-2 right-2 p-1 rounded-full bg-[#FFFDF9] hover:bg-[#FF9EC7] text-[#5C3A2E] cursor-pointer shadow-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingNoteId ? 'Cập nhật bài viết' : 'Lưu bài viết mới'}</span>
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                    {characterNotes.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-2xl bg-[#FFFDF9]/95 flex items-start justify-between gap-2 text-xs lineless-card"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#5C3A2E] flex items-center gap-1.5 flex-wrap">
                            <span>{n.title}</span>
                            <span className="text-[11px] font-body text-[#7A4B3A]">
                              · {n.characterName}
                            </span>
                            {n.imageUrl && (
                              <ImageIcon
                                className="w-3.5 h-3.5 text-[#367ADF]"
                                aria-label="Có ảnh đính kèm"
                              />
                            )}
                          </div>
                          <div className="font-body text-[#7A4B3A] line-clamp-2">{n.content}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleEditNote(n)}
                            title="Sửa bài viết"
                            aria-label={`Sửa ${n.title}`}
                            className="p-1.5 rounded-xl bg-[#FFE885] hover:bg-[#ffdf59] text-[#5C3A2E] cursor-pointer lineless-btn"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteNote(n.id)}
                            title="Xóa bài viết"
                            aria-label={`Xóa ${n.title}`}
                            className="p-1.5 rounded-xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] cursor-pointer lineless-btn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4B: PARTNERS (3 LINELESS PROFILES) */}
              {activeTab === 'partners' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-[22px] bg-[#E6F7E4]/85 lineless-card">
                    <div className="text-xs font-display font-extrabold uppercase tracking-wider text-[#5C3A2E]">
                      Quản lý 3 Profile trong Tệp Partners
                    </div>
                    <p className="text-[11px] font-body text-[#7A4B3A] mt-1">
                      Cập nhật Tên, Avatar tròn (chỉ nhận tệp ảnh tải trực tiếp lên), Link Facebook và Link Discord cho từng người bạn / partner.
                    </p>
                  </div>

                  {partnerFeedback && (
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-xs font-body font-bold flex items-center gap-2 lineless-card ${
                        partnerFeedback.type === 'success'
                          ? 'bg-[#D7F7E9] text-[#2B6E53]'
                          : 'bg-[#FFE3EC] text-[#C93638]'
                      }`}
                    >
                      {partnerFeedback.type === 'success' ? (
                        <Check className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{partnerFeedback.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {partners.map((partner, idx) => {
                      const draft = partnerDrafts[partner.id] || partner;
                      const supportsDiscord = idx !== 2 && partner.id !== 'partner-3';
                      return (
                        <form
                          key={partner.id}
                          onSubmit={(e) => handleSavePartner(e, partner.id)}
                          className="p-4 rounded-[22px] bg-[#FFFDF9]/95 space-y-2.5 lineless-card"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-12 h-12 rounded-full overflow-hidden bg-[#E6F7E4] flex items-center justify-center shrink-0">
                              {draft.avatarUrl ? (
                                <img
                                  src={draft.avatarUrl}
                                  alt={draft.name || partner.name}
                                  loading="lazy"
                                  decoding="async"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Users className="w-5 h-5 text-[#4EA46B]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-[#4EA46B]">
                                Profile #{idx + 1}
                              </div>
                              <div className="font-display font-extrabold text-sm text-[#5C3A2E] truncate">
                                {draft.name || partner.name}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                              Tên Partner *
                            </label>
                            <input
                              type="text"
                              value={draft.name}
                              onChange={(e) =>
                                handlePartnerDraftChange(partner.id, 'name', e.target.value)
                              }
                              required
                              className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                              Ảnh Avatar (Tải tệp ảnh lên)
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="px-3 py-2 rounded-2xl bg-[#E6F7E4] hover:bg-[#D1F0CE] text-[11px] font-display font-bold text-[#5C3A2E] flex items-center gap-1.5 cursor-pointer shrink-0 lineless-btn">
                                <Upload className="w-3 h-3" />
                                <span>{draft.avatarUrl ? 'Thay avatar' : 'Chọn tệp ảnh'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handlePartnerAvatarFile(partner.id, e)}
                                  className="hidden"
                                />
                              </label>
                              {draft.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePartnerDraftChange(partner.id, 'avatarUrl', '')
                                  }
                                  className="text-[10px] font-display font-bold text-[#C93638] hover:underline cursor-pointer"
                                >
                                  Xóa avatar
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                              Link Facebook
                            </label>
                            <input
                              type="url"
                              value={draft.facebookUrl || ''}
                              onChange={(e) =>
                                handlePartnerDraftChange(partner.id, 'facebookUrl', e.target.value)
                              }
                              placeholder="https://facebook.com/..."
                              className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                            />
                          </div>

                          {supportsDiscord && (
                            <div>
                              <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                                Link Discord
                              </label>
                              <input
                                type="url"
                                value={draft.discordUrl || ''}
                                onChange={(e) =>
                                  handlePartnerDraftChange(partner.id, 'discordUrl', e.target.value)
                                }
                                placeholder="https://discord.gg/..."
                                className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                              />
                            </div>
                          )}

                          <button
                            type="submit"
                            className="w-full py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-xs font-display font-bold text-[#5C3A2E] flex items-center justify-center gap-1.5 cursor-pointer lineless-btn"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Lưu Profile #{idx + 1}</span>
                          </button>
                        </form>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 5: ARTWORK REVIEW */}
              {activeTab === 'review' && (
                <div className="space-y-3">
                  {pendingArtworks.length === 0 ? (
                    <div className="py-8 text-center text-xs font-body font-bold text-[#7A4B3A] rounded-[22px] bg-[#FFFDF9]/90 lineless-card">
                      Hiện không có tranh nào đang chờ duyệt.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {pendingArtworks.map((art) => (
                        <div
                          key={art.id}
                          className="p-3.5 rounded-[22px] bg-[#FFFDF9] space-y-2.5 lineless-card"
                        >
                          <div className="aspect-video rounded-2xl overflow-hidden bg-[#F2FAFF]">
                            <img
                              src={art.imageDataUrl}
                              alt={art.characterName}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-display font-bold text-sm text-[#5C3A2E]">
                              {art.characterName}
                            </div>
                            <div className="text-xs font-handwriting text-[#7A4B3A]">
                              Họa nô: {art.artistName}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => onApproveArtwork(art.id)}
                              className="flex-1 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer lineless-btn"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Duyệt</span>
                            </button>
                            <button
                              onClick={() => onDeleteArtwork(art.id)}
                              className="px-3.5 py-2 rounded-2xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] text-xs font-display font-bold cursor-pointer lineless-btn"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: CONNECT ME & SUBMITTED IDEAS */}
              {activeTab === 'connect' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleSaveConnectLinks}
                    className="p-4 rounded-[22px] bg-[#EDF5FF] space-y-2.5 lineless-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                        Cấu hình 4 nút Connect Me
                      </span>
                      {linksSavedNotice && (
                        <span className="text-xs font-body text-[#2D8A68] font-bold">
                          Đã lưu liên kết!
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                          Facebook URL
                        </label>
                        <input
                          type="url"
                          value={linksDraft.facebook}
                          onChange={(e) =>
                            setLinksDraft({ ...linksDraft, facebook: e.target.value })
                          }
                          placeholder="https://facebook.com/..."
                          className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#9EC5FE]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                          Discord URL
                        </label>
                        <input
                          type="url"
                          value={linksDraft.discord}
                          onChange={(e) =>
                            setLinksDraft({ ...linksDraft, discord: e.target.value })
                          }
                          placeholder="https://discord.gg/..."
                          className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#9EC5FE]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                          Google Forms URL
                        </label>
                        <input
                          type="url"
                          value={linksDraft.forms}
                          onChange={(e) =>
                            setLinksDraft({ ...linksDraft, forms: e.target.value })
                          }
                          placeholder="https://forms.gle/..."
                          className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#9EC5FE]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-body font-bold mb-1 text-[#5C3A2E]">
                          NGL URL
                        </label>
                        <input
                          type="url"
                          value={linksDraft.ngl}
                          onChange={(e) =>
                            setLinksDraft({ ...linksDraft, ngl: e.target.value })
                          }
                          placeholder="https://ngl.link/..."
                          className="w-full px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#9EC5FE]"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu liên kết Connect Me</span>
                    </button>
                  </form>

                  {/* Submitted Ideas Inbox */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[#5C3A2E]">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Bưu thiếp Góp Idea đã nhận ({submittedIdeas.length})</span>
                    </div>
                    {submittedIdeas.length === 0 ? (
                      <p className="text-xs font-body text-[#7A4B3A]">Chưa có ý tưởng nào được gửi.</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {submittedIdeas.map((idea) => (
                          <div
                            key={idea.id}
                            className="p-3.5 rounded-2xl bg-[#FFFDF9]/95 text-xs space-y-1 lineless-card min-w-0"
                          >
                            <div className="flex items-center justify-between gap-2 min-w-0">
                              <strong
                                className="font-display text-sm text-[#5C3A2E] break-words min-w-0"
                                style={{ wordWrap: 'break-word', overflowWrap: 'anywhere' }}
                              >
                                {idea.title}
                              </strong>
                              <span className="text-[10px] font-body text-[#7A4B3A] shrink-0">
                                {idea.author || 'Ẩn danh'}
                              </span>
                            </div>
                            <p
                              className="font-handwriting text-[#7A4B3A] whitespace-pre-wrap break-words"
                              style={{ wordWrap: 'break-word', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}
                            >
                              {idea.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Backup & Restore JSON Bar */}
            <div className="pt-2.5 mt-1 border-t border-[#DDF1FA] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-body font-bold text-[#7A4B3A]">
                Sao lưu toàn bộ dữ liệu ({webMusic.length} bài nhạc, nhân vật, ghi chú...):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setHeaderSyncNotice('Đã xuất toàn bộ dữ liệu ra file JSON!');
                    setTimeout(() => setHeaderSyncNotice(null), 3000);
                  }}
                  className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl bg-[#DDF1FA] hover:bg-[#BCE3F7] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất dữ liệu (Export JSON)</span>
                </button>
                <label className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl bg-[#FFF3CC] hover:bg-[#FFE885] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Nhập dữ liệu (Import JSON)</span>
                  <input
                    type="file"
                    accept="application/json"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const text = String(reader.result || '');
                        const res = onImportBackup(text);
                        setHeaderSyncNotice(
                          res.ok
                            ? 'Đã khôi phục toàn bộ dữ liệu từ file JSON!'
                            : res.error || 'File JSON không hợp lệ.'
                        );
                        setTimeout(() => setHeaderSyncNotice(null), 3500);
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </VictorianBotanicalFrame>
    </div>
  );
};
