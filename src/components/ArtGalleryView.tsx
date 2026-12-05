import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Palette,
  CheckCircle,
  PlusCircle,
  Trash2,
  ZoomIn,
  Image as ImageIcon,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Upload,
  Check,
  ArrowLeft,
  Heart,
} from 'lucide-react';
import { Artwork, Character, SiteTitles, ThemeMode } from '../types';
import { validateArtworkInput, canDeleteArtwork, isAllowedRasterImageFile } from '../utils/logic';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import { compressImageFileToDataUrl } from '../utils/image';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';
import { EditableTitle } from './EditableTitle';

interface ArtGalleryViewProps {
  onBack: () => void;
  artworks: Artwork[];
  onAddArtwork: (
    artwork: Omit<Artwork, 'id' | 'createdAt'>
  ) => Promise<{ ok: boolean; error?: string } | void> | { ok: boolean; error?: string } | void;
  onApproveArtwork: (id: string) => void;
  onDeleteArtwork: (
    id: string,
    credentials?: { artistName?: string; passcode?: string }
  ) => Promise<{ ok: boolean; error?: string } | void> | { ok: boolean; error?: string } | void;
  isAdminLoggedIn: boolean;
  theme?: ThemeMode;
  characters: Character[];
  initialUploadOpen?: boolean;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const ArtGalleryView: React.FC<ArtGalleryViewProps> = ({
  onBack,
  artworks,
  onAddArtwork,
  onApproveArtwork,
  onDeleteArtwork,
  isAdminLoggedIn,
  characters,
  initialUploadOpen = false,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isAdminLoggedIn && isEditMode && onUpdateTitle);
  const [activeTab, setActiveTab] = useState<'gallery' | 'review'>('gallery');
  const [activeCharacterFolder, setActiveCharacterFolder] = useState<string | null>(null);

  const [isUploadOpen, setIsUploadOpen] = useState(initialUploadOpen);
  const [charName, setCharName] = useState('');
  const [artistName, setArtistName] = useState('');
  const [deletePasscode, setDeletePasscode] = useState('');
  const [showPasscodeInForm, setShowPasscodeInForm] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const [deletingArt, setDeletingArt] = useState<Artwork | null>(null);
  const [delArtistInput, setDelArtistInput] = useState('');
  const [delPasscodeInput, setDelPasscodeInput] = useState('');
  const [showDelPasscode, setShowDelPasscode] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);
  const [delSuccess, setDelSuccess] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const approvedArtworks = artworks.filter(
    (a) => a.status === 'approved' || (!a.status && a.status !== 'pending')
  );
  const pendingArtworks = artworks.filter((a) => a.status === 'pending');

  const characterFolders = useMemo(() => {
    const map = new Map<string, Artwork[]>();
    characters.forEach((c) => {
      if (c.name?.trim() && !map.has(c.name.trim())) {
        map.set(c.name.trim(), []);
      }
    });
    approvedArtworks.forEach((a) => {
      const cName = a.characterName?.trim() || 'Khác';
      if (!map.has(cName)) map.set(cName, []);
      map.get(cName)!.push(a);
    });

    const result: Array<{ name: string; count: number; artworks: Artwork[]; coverUrl?: string }> = [];
    map.forEach((arts, name) => {
      result.push({
        name,
        count: arts.length,
        artworks: arts,
        coverUrl: arts.length > 0 ? arts[0].imageDataUrl : undefined,
      });
    });
    return result.sort((a, b) => b.count - a.count);
  }, [characters, approvedArtworks]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAllowedRasterImageFile(file)) {
      setFormError('Chỉ hỗ trợ file ảnh JPG, PNG, WebP hoặc GIF (không hỗ trợ SVG).');
      return;
    }

    setFormError(null);
    try {
      const optimized = await compressImageFileToDataUrl(file, {
        maxDimension: 1200,
        quality: 0.85,
        maxDataUrlLength: 850_000,
      });
      setPreviewUrl(optimized);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh này, vui lòng thử ảnh khác.'
      );
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) {
      setFormError('Vui lòng chọn hình ảnh tranh vẽ.');
      return;
    }
    const validation = validateArtworkInput(charName, artistName, previewUrl, deletePasscode);
    if (!validation.valid) {
      setFormError(validation.error || 'Dữ liệu không hợp lệ.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await onAddArtwork({
        characterName: charName.trim(),
        artistName: artistName.trim(),
        deletePasscode: deletePasscode.trim(),
        imageDataUrl: previewUrl,
        status: 'pending',
      });

      if (res && res.ok === false) {
        setFormError(res.error || 'Không thể gửi tranh lên máy chủ, vui lòng thử lại.');
        return;
      }

      setFormSuccess(
        'Gửi tranh thành công! Tranh của bạn đã được chuyển đến Admin để kiểm duyệt và sẽ xuất hiện trong kho ảnh sau khi được duyệt.'
      );
      setCharName('');
      setArtistName('');
      setDeletePasscode('');
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setTimeout(() => {
        setFormSuccess(null);
        setIsUploadOpen(false);
      }, 3200);
    } catch {
      setFormError('Có lỗi xảy ra khi lưu tranh. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingArt || isDeleting) return;

    const allowed = canDeleteArtwork(
      deletingArt,
      delArtistInput.trim(),
      delPasscodeInput.trim(),
      isAdminLoggedIn
    );

    if (!allowed) {
      setDelError('Tên họa nô hoặc ký hiệu xóa không chính xác.');
      return;
    }

    setIsDeleting(true);
    setDelError(null);
    try {
      const res = await onDeleteArtwork(
        deletingArt.id,
        isAdminLoggedIn
          ? undefined
          : { artistName: delArtistInput.trim(), passcode: delPasscodeInput.trim() }
      );
      if (res && res.ok === false) {
        setDelError(res.error || 'Không thể xóa tranh. Vui lòng kiểm tra lại thông tin.');
        return;
      }
      setDelSuccess('Đã xóa bức tranh thành công.');
      setTimeout(() => {
        setDeletingArt(null);
        setDelArtistInput('');
        setDelPasscodeInput('');
        setDelError(null);
        setDelSuccess(null);
      }, 1200);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen relative py-6 sm:py-10 px-3 sm:px-6 bg-blue-stripes-dots text-[#5C3A2E]">
      <div className="relative z-10 max-w-[960px] mx-auto rounded-[30px] bg-[#FFFDF9] lineless-window overflow-hidden">
        {/* Pastel Title Bar (Lineless) */}
        <div className="px-4 sm:px-6 py-3 bg-[#DDF1FA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onBack}
                className="min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-xs font-display font-bold flex items-center gap-1.5 lineless-btn cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{titles.openedBackBtnText}</span>
              </button>
              {canEdit && (
                <EditableTitle
                  iconOnly
                  value={titles.openedBackBtnText}
                  onSave={(val) => onUpdateTitle?.('openedBackBtnText', val)}
                  isEditable={canEdit}
                  editLabel="chữ nút Quay lại"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <Palette className="w-4 h-4 shrink-0 text-[#367ADF]" />
              <EditableTitle
                value={titles.fullGalleryHeaderTitle}
                onSave={(val) => onUpdateTitle?.('fullGalleryHeaderTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề thanh Kho Ảnh"
                className="font-display font-bold text-sm sm:text-base truncate"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 fill-[#8ECAE6] text-[#5BAAD2]" />
            </span>
            <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 fill-[#FFE885] text-[#F5C542]" />
            </span>
            <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/90 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 fill-[#A8E6CF] text-[#7CCFA8]" />
            </span>
          </div>
        </div>

        {/* Striped-Star Interior */}
        <div className="p-4 sm:p-6 bg-striped-stars space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
            <div>
              <EditableTitle
                as="h1"
                value={titles.fullGalleryMainTitle}
                onSave={(val) => onUpdateTitle?.('fullGalleryMainTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề chính Kho Ảnh"
                className="font-display text-2xl sm:text-3xl font-bold text-[#5C3A2E]"
              />
              <EditableTitle
                as="p"
                value={titles.fullGalleryMainSubtitle}
                onSave={(val) => onUpdateTitle?.('fullGalleryMainSubtitle', val)}
                isEditable={canEdit}
                editLabel="mô tả Kho Ảnh"
                className="text-xs font-handwriting font-semibold text-[#7A4B3A] mt-0.5"
              />
            </div>

            <div className="flex items-center gap-1 self-start sm:self-auto shrink-0">
              <button
                onClick={() => setIsUploadOpen(true)}
                className="px-4 py-2.5 rounded-2xl bg-[#9EC5FE] hover:bg-[#82B4FC] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 lineless-btn cursor-pointer shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{titles.fullGalleryUploadBtn}</span>
              </button>
              {canEdit && (
                <EditableTitle
                  iconOnly
                  value={titles.fullGalleryUploadBtn}
                  onSave={(val) => onUpdateTitle?.('fullGalleryUploadBtn', val)}
                  isEditable={canEdit}
                  editLabel="chữ nút Đăng tranh mới"
                />
              )}
            </div>
          </div>

          {isAdminLoggedIn && (
            <div className="flex items-center gap-2 pb-1">
              <button
                onClick={() => setActiveTab('gallery')}
                className={`px-4 py-2 rounded-2xl text-xs font-display font-bold cursor-pointer transition-all lineless-btn ${
                  activeTab === 'gallery'
                    ? 'bg-[#D5B3FF] text-[#5C3A2E]'
                    : 'bg-[#FFFDF9] text-[#7A4B3A]'
                }`}
              >
                Ngắm tranh ({approvedArtworks.length})
              </button>
              <button
                onClick={() => setActiveTab('review')}
                className={`px-4 py-2 rounded-2xl text-xs font-display font-bold cursor-pointer flex items-center gap-1.5 transition-all lineless-btn ${
                  activeTab === 'review'
                    ? 'bg-[#FFE885] text-[#5C3A2E]'
                    : 'bg-[#FFFDF9] text-[#7A4B3A]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Duyệt tranh chờ ({pendingArtworks.length})</span>
              </button>
            </div>
          )}

          {activeTab === 'review' && isAdminLoggedIn ? (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#5C3A2E] inline-block px-3.5 py-1 rounded-2xl bg-[#FFFDF9]/90 shadow-xs">
                Danh sách tranh chờ kiểm duyệt
              </h2>
              {pendingArtworks.length === 0 ? (
                <div className="p-10 text-center rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
                  <CheckCircle className="w-10 h-10 mx-auto mb-2 text-emerald-600" />
                  <p className="font-display font-bold text-base">
                    Không có bức tranh nào đang chờ duyệt.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {pendingArtworks.map((art) => (
                    <div
                      key={art.id}
                      className="p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card space-y-3"
                    >
                      <div className="aspect-square rounded-2xl overflow-hidden bg-[#FFF5F7]">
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
                        <h3 className="font-display font-bold text-base text-[#5C3A2E]">
                          {art.characterName}
                        </h3>
                        <p className="text-xs font-handwriting text-[#7A4B3A]">
                          {titles.khoanhArtistPrefix} {art.artistName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => onApproveArtwork(art.id)}
                          className="flex-1 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer lineless-btn"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Duyệt</span>
                        </button>
                        <button
                          onClick={() => setDeletingArt(art)}
                          className="p-2 rounded-2xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] cursor-pointer lineless-btn"
                          title="Từ chối / Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeCharacterFolder === null ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-[20px] bg-[#FFFDF9]/90 inline-block shadow-xs space-y-0.5">
                <EditableTitle
                  as="h2"
                  value={titles.fullGalleryFolderHeading}
                  onSave={(val) => onUpdateTitle?.('fullGalleryFolderHeading', val)}
                  isEditable={canEdit}
                  editLabel="tiêu đề danh sách nhân vật Kho Ảnh"
                  className="font-display text-xl font-bold text-[#5C3A2E]"
                />
                <EditableTitle
                  as="p"
                  value={titles.fullGalleryFolderSubheading}
                  onSave={(val) => onUpdateTitle?.('fullGalleryFolderSubheading', val)}
                  isEditable={canEdit}
                  editLabel="phụ đề danh sách nhân vật Kho Ảnh"
                  className="text-xs font-handwriting font-semibold text-[#7A4B3A]"
                />
              </div>

              {characterFolders.length === 0 ? (
                <div className="p-12 text-center rounded-[26px] bg-[#FFFDF9]/95 lineless-card space-y-2">
                  <Palette className="w-12 h-12 mx-auto mb-1 text-[#FF9EC7]" />
                  <EditableTitle
                    as="p"
                    value={titles.fullGalleryEmptyTitle}
                    onSave={(val) => onUpdateTitle?.('fullGalleryEmptyTitle', val)}
                    isEditable={canEdit}
                    editLabel="tiêu đề khi Kho Ảnh trống"
                    className="font-display font-bold text-lg"
                  />
                  <EditableTitle
                    as="p"
                    multiline
                    value={titles.fullGalleryEmptySubtitle}
                    onSave={(val) => onUpdateTitle?.('fullGalleryEmptySubtitle', val)}
                    isEditable={canEdit}
                    editLabel="mô tả khi Kho Ảnh trống"
                    className="text-xs font-body max-w-sm mx-auto text-[#7A4B3A]"
                  />
                  <div className="pt-2 inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setIsUploadOpen(true)}
                      className="px-5 py-2.5 rounded-2xl bg-[#FFB6D9] hover:bg-[#FF9EC7] text-[#5C3A2E] text-xs font-display font-bold inline-flex items-center gap-2 cursor-pointer lineless-btn"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>{titles.fullGalleryEmptyBtn}</span>
                    </button>
                    {canEdit && (
                      <EditableTitle
                        iconOnly
                        value={titles.fullGalleryEmptyBtn}
                        onSave={(val) => onUpdateTitle?.('fullGalleryEmptyBtn', val)}
                        isEditable={canEdit}
                        editLabel="chữ nút Đăng tranh ngay"
                      />
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {characterFolders.map((folder) => (
                    <div
                      key={folder.name}
                      onClick={() => setActiveCharacterFolder(folder.name)}
                      className="group p-4 rounded-[26px] bg-[#FFFDF9]/95 hover:bg-[#FFF8FB] transition-all cursor-pointer lineless-card hover:-translate-y-0.5"
                    >
                      <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-[#FFE8F3] mb-3 relative">
                        {folder.coverUrl ? (
                          <img
                            src={folder.coverUrl}
                            alt={folder.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#7A4B3A]/50">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#5C3A2E]/65 via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white">
                          <span className="text-[11px] font-display font-bold px-2.5 py-0.5 rounded-xl bg-[#5C3A2E]/75">
                            {formatCountText(titles.fullGalleryCardCountTemplate, folder.count)}
                          </span>
                          <span className="text-xs font-handwriting font-semibold">
                            {titles.fullGalleryViewText}
                          </span>
                        </div>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#5C3A2E] group-hover:text-[#D1477A] transition-colors">
                        {folder.name}
                      </h3>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActiveCharacterFolder(null)}
                    className="px-3.5 py-2 rounded-2xl text-xs font-display font-bold flex items-center gap-1.5 bg-[#CFE4FF] hover:bg-[#B2D3FF] text-[#5C3A2E] lineless-btn cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{titles.fullGalleryBackListBtn}</span>
                  </button>
                  {canEdit && (
                    <EditableTitle
                      iconOnly
                      value={titles.fullGalleryBackListBtn}
                      onSave={(val) => onUpdateTitle?.('fullGalleryBackListBtn', val)}
                      isEditable={canEdit}
                      editLabel="chữ nút Danh sách nhân vật"
                    />
                  )}
                </div>

                <h2 className="font-display text-xl font-bold text-[#5C3A2E] px-3.5 py-1.5 rounded-2xl bg-[#FFFDF9]/95 shadow-xs flex items-center gap-1.5">
                  <EditableTitle
                    value={titles.khoanhCharPrefix}
                    onSave={(val) => onUpdateTitle?.('khoanhCharPrefix', val)}
                    isEditable={canEdit}
                    editLabel="tiền tố Nhân vật"
                    className="inline"
                  />
                  <span className="underline decoration-[#FF9EC7] decoration-2">{activeCharacterFolder}</span>
                </h2>
              </div>

              {(() => {
                const charArtworks = approvedArtworks.filter(
                  (a) => a.characterName.trim().toLowerCase() === activeCharacterFolder.toLowerCase()
                );

                if (charArtworks.length === 0) {
                  return (
                    <div className="p-10 text-center rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
                      <p className="font-display font-bold text-base">
                        Chưa có bức ảnh đã duyệt nào cho nhân vật này.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {charArtworks.map((art) => (
                      <div
                        key={art.id}
                        className="group p-4 rounded-[26px] bg-[#FFFDF9]/95 lineless-card"
                      >
                        <div
                          onClick={() => setSelectedArtwork(art)}
                          className="aspect-square rounded-2xl overflow-hidden bg-[#F2FAFF] relative group cursor-pointer mb-3"
                        >
                          <img
                            src={art.imageDataUrl}
                            alt={art.characterName}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-[#5C3A2E]/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <ZoomIn className="w-6 h-6 text-white" />
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="text-xs font-handwriting font-semibold text-[#7A4B3A]">
                            {titles.khoanhArtistPrefix}{' '}
                            <span className="text-[#5C3A2E] font-bold">{art.artistName}</span>
                          </p>
                          <button
                            onClick={() => setDeletingArt(art)}
                            className="p-1.5 rounded-xl bg-[#FFE3EC] hover:bg-[#FF9EC7] text-[#C93638] transition-colors cursor-pointer"
                            title="Xóa tranh"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* UPLOAD ARTWORK MODAL */}
      {isUploadOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-xs animate-fade-in select-none"
        >
          <VictorianBotanicalFrame className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4">
              <EditableTitle
                as="h2"
                value={titles.fullGalleryUploadModalTitle}
                onSave={(val) => onUpdateTitle?.('fullGalleryUploadModalTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề cửa sổ Đăng Tác Phẩm Mới"
                className="font-display text-xl font-bold text-[#5C3A2E]"
              />
              <button
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 rounded-2xl bg-[#E8F5FC] hover:bg-[#9EC5FE] cursor-pointer lineless-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-2xl bg-[#FFE3EC] text-[#C93638] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="p-3 rounded-2xl bg-[#E8FFF5] text-[#2D8A68] text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-display font-bold mb-1">
                  Tên nhân vật trong tranh *
                </label>
                <input
                  type="text"
                  value={charName}
                  onChange={(e) => setCharName(e.target.value)}
                  placeholder="Ví dụ: Seally, Sirius, Lyra..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-bold mb-1">
                  Tên họa nô (Nghệ sĩ) *
                </label>
                <input
                  type="text"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  placeholder="Bút danh của bạn..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-bold mb-1">
                  Ký hiệu / PIN tự xóa tranh *
                </label>
                <div className="relative">
                  <input
                    type={showPasscodeInForm ? 'text' : 'password'}
                    value={deletePasscode}
                    onChange={(e) => setDeletePasscode(e.target.value)}
                    placeholder="Mã PIN để tự xóa tranh sau này..."
                    className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscodeInForm(!showPasscodeInForm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A4B3A] cursor-pointer"
                  >
                    {showPasscodeInForm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-display font-bold mb-1">
                  Hình ảnh tranh vẽ (JPG, PNG, WebP) *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full text-xs font-body file:mr-4 file:py-2 file:px-4 file:rounded-2xl file:border-0 file:bg-[#A8E6CF] file:text-[#5C3A2E] file:font-display file:font-bold cursor-pointer"
                />
              </div>

              {previewUrl && (
                <div className="aspect-video rounded-2xl overflow-hidden bg-[#F2FAFF]">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-2xl bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[#5C3A2E] text-xs font-display font-bold flex items-center justify-center gap-2 cursor-pointer lineless-btn"
              >
                <Upload className="w-4 h-4" />
                <span>{titles.hoanoSubmitBtn}</span>
              </button>
            </form>
          </VictorianBotanicalFrame>
        </div>
      )}

      {/* LIGHTBOX ZOOM MODAL */}
      {selectedArtwork && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedArtwork(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/55 backdrop-blur-xs animate-fade-in"
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-[30px] p-4 bg-[#FFFDF9] lineless-window">
            <img
              src={selectedArtwork.imageDataUrl}
              alt={selectedArtwork.characterName}
              className="max-w-full max-h-[76vh] object-contain rounded-2xl mx-auto"
            />
            <div className="text-center mt-3 text-[#5C3A2E]">
              <h3 className="font-display font-bold text-2xl">{selectedArtwork.characterName}</h3>
              <p className="text-xs font-handwriting font-semibold text-[#7A4B3A]">
                {titles.khoanhArtistPrefix} {selectedArtwork.artistName}
              </p>
            </div>
            <button
              onClick={() => setSelectedArtwork(null)}
              aria-label="Đóng xem ảnh"
              className="absolute top-3 right-3 w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#DDF1FA] hover:bg-[#9EC5FE] text-[#5C3A2E] cursor-pointer lineless-btn flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {deletingArt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-xs animate-fade-in select-none"
        >
          <VictorianBotanicalFrame className="w-full max-w-md">
            <div className="flex items-center justify-between pb-3 mb-3">
              <h2 className="font-display text-lg font-bold text-[#5C3A2E]">Xác Nhận Xóa Tranh</h2>
              <button
                onClick={() => setDeletingArt(null)}
                className="p-1.5 rounded-xl bg-[#E8F5FC] hover:bg-[#9EC5FE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteDelete} className="space-y-4">
              {delError && (
                <div className="p-3 rounded-2xl bg-[#FFE3EC] text-[#C93638] text-xs font-semibold">
                  {delError}
                </div>
              )}
              {delSuccess && (
                <div className="p-3 rounded-2xl bg-[#E8FFF5] text-[#2D8A68] text-xs font-semibold">
                  {delSuccess}
                </div>
              )}

              <p className="text-xs font-body text-[#7A4B3A]">
                Nhập chính xác Tên Họa Nô và Ký hiệu xóa đã đăng ký (hoặc dùng quyền Admin).
              </p>

              {!isAdminLoggedIn && (
                <>
                  <div>
                    <label className="block text-xs font-display font-bold mb-1">Tên Họa Nô</label>
                    <input
                      type="text"
                      value={delArtistInput}
                      onChange={(e) => setDelArtistInput(e.target.value)}
                      placeholder="Tên họa nô lúc đăng..."
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-display font-bold mb-1">Ký hiệu / Mật mã xóa</label>
                    <div className="relative">
                      <input
                        type={showDelPasscode ? 'text' : 'password'}
                        value={delPasscodeInput}
                        onChange={(e) => setDelPasscodeInput(e.target.value)}
                        placeholder="Mã PIN cá nhân..."
                        className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDelPasscode(!showDelPasscode)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A4B3A] cursor-pointer"
                      >
                        {showDelPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeletingArt(null)}
                  className="flex-1 py-2.5 rounded-2xl text-xs font-display font-bold bg-[#E8F5FC] cursor-pointer lineless-btn disabled:opacity-60"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isDeleting}
                  className="flex-1 py-2.5 rounded-2xl text-xs font-display font-bold bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[#5C3A2E] lineless-btn cursor-pointer disabled:opacity-60"
                >
                  {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                </button>
              </div>
            </form>
          </VictorianBotanicalFrame>
        </div>
      )}
    </div>
  );
};
