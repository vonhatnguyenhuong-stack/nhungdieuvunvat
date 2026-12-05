import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  BookHeart,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  BookOpen,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  Search,
  Upload,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';
import { Character, CharacterNote, SiteTitles } from '../types';
import { validateCharacterNoteInput, buildSthAboutCharSummaries, isAllowedRasterImageFile } from '../utils/logic';
import { DEFAULT_SITE_TITLES, formatCountText, formatTemplate } from '../utils/titles';
import { compressImageFileToDataUrl } from '../utils/image';
import { EditableTitle } from './EditableTitle';

interface SthAboutCharPanelProps {
  characters: Character[];
  notes: CharacterNote[];
  isAdminLoggedIn: boolean;
  isCloudAdmin?: boolean;
  onAddNote: (note: Omit<CharacterNote, 'id' | 'createdAt'>) => void;
  onUpdateNote: (id: string, updates: Partial<Omit<CharacterNote, 'id' | 'createdAt'>>) => void;
  onDeleteNote: (id: string) => void;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const SthAboutCharPanel: React.FC<SthAboutCharPanelProps> = ({
  characters,
  notes,
  isAdminLoggedIn,
  isCloudAdmin = false,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isAdminLoggedIn && isEditMode && onUpdateTitle);

  // Outer Directory Search Filter ONLY (Tags filter removed as requested)
  const [searchQuery, setSearchQuery] = useState('');

  // Zoom / Fly-in Navigation inside Sth about char
  const [selectedCharKey, setSelectedCharKey] = useState<string | null>(null);
  const [openingCharKey, setOpeningCharKey] = useState<string | null>(null);
  const [isClosingChar, setIsClosingChar] = useState<boolean>(false);
  const [charGridVersion, setCharGridVersion] = useState<number>(0);
  const transitionTimerRef = useRef<number | null>(null);

  // Blurred Detail Modal for clicked article title
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [modalImageFailed, setModalImageFailed] = useState<boolean>(false);

  // Inline Admin Create / Edit form (Character, Title, Content, optional Image)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [formCharId, setFormCharId] = useState<string>(characters[0]?.id || 'custom');
  const [formCustomCharName, setFormCustomCharName] = useState<string>('');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const activeModalNote = useMemo(
    () => (activeNoteId ? notes.find((n) => n.id === activeNoteId) || null : null),
    [notes, activeNoteId]
  );

  useEffect(() => {
    setModalImageFailed(false);
  }, [activeNoteId]);

  useEffect(() => {
    if (!activeNoteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveNoteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNoteId]);

  const allCharCards = useMemo(
    () => buildSthAboutCharSummaries(characters, notes),
    [characters, notes]
  );

  const displayedCharCards = useMemo(() => {
    if (!searchQuery.trim()) return allCharCards;
    const q = searchQuery.toLowerCase().trim();
    return allCharCards.filter((card) => {
      const matchName = card.name.toLowerCase().includes(q);
      const matchDesc = card.description?.toLowerCase().includes(q);
      const matchNote = notes.some(
        (n) =>
          n.characterName.trim().toLowerCase() === card.key &&
          (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      );
      return matchName || matchDesc || matchNote;
    });
  }, [allCharCards, searchQuery, notes]);

  const activeCharSummary = useMemo(
    () => allCharCards.find((c) => c.key === selectedCharKey) || null,
    [allCharCards, selectedCharKey]
  );

  const activeCharNotes = useMemo(() => {
    if (!selectedCharKey) return [];
    return notes.filter((n) => n.characterName.trim().toLowerCase() === selectedCharKey);
  }, [notes, selectedCharKey]);

  const handleOpenCharCard = (charKey: string) => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setIsClosingChar(false);
    setOpeningCharKey(charKey);
    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      setOpeningCharKey(null);
      setIsClosingChar(false);
      setSelectedCharKey(charKey);
    }, 170);
  };

  const handleBackToCharSquares = () => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setOpeningCharKey(null);
    setActiveNoteId(null);
    if (selectedCharKey === null) {
      setIsClosingChar(false);
      return;
    }
    setIsClosingChar(true);
    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      setSelectedCharKey(null);
      setOpeningCharKey(null);
      setIsClosingChar(false);
      setCharGridVersion((v) => v + 1);
    }, 145);
  };

  const openCreateForm = (preselectedCharName?: string) => {
    setEditingNoteId(null);
    if (preselectedCharName) {
      const matched = characters.find(
        (c) => c.name.trim().toLowerCase() === preselectedCharName.trim().toLowerCase()
      );
      if (matched) {
        setFormCharId(matched.id);
        setFormCustomCharName('');
      } else {
        setFormCharId('custom');
        setFormCustomCharName(preselectedCharName);
      }
    } else {
      setFormCharId(characters[0]?.id || 'custom');
      setFormCustomCharName('');
    }
    setFormTitle('');
    setFormContent('');
    setFormImageUrl('');
    setFeedback(null);
    setIsFormOpen(true);
  };

  const openEditForm = (note: CharacterNote) => {
    setEditingNoteId(note.id);
    const matchedChar = characters.find(
      (c) => c.id === note.characterId || c.name.toLowerCase() === note.characterName.toLowerCase()
    );
    if (matchedChar) {
      setFormCharId(matchedChar.id);
      setFormCustomCharName('');
    } else {
      setFormCharId('custom');
      setFormCustomCharName(note.characterName);
    }
    setFormTitle(note.title);
    setFormContent(note.content);
    setFormImageUrl(note.imageUrl || '');
    setFeedback(null);
    setIsFormOpen(true);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedRasterImageFile(file)) {
      setFeedback({ type: 'error', text: 'Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP, GIF; không hỗ trợ SVG).' });
      return;
    }
    try {
      const optimized = await compressImageFileToDataUrl(file, {
        maxDimension: 1200,
        quality: 0.84,
        maxDataUrlLength: 550_000,
      });
      setFormImageUrl(optimized);
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xử lý ảnh này, vui lòng thử ảnh khác.',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenChar = characters.find((c) => c.id === formCharId);
    const resolvedCharName =
      formCharId === 'custom'
        ? formCustomCharName.trim()
        : chosenChar?.name || formCustomCharName.trim();
    const resolvedCharId =
      formCharId === 'custom' ? `custom_${resolvedCharName}` : chosenChar?.id || 'custom';

    const check = validateCharacterNoteInput(
      resolvedCharName,
      formTitle,
      formContent,
      formImageUrl
    );
    if (!check.valid) {
      setFeedback({ type: 'error', text: check.error || 'Dữ liệu chưa hợp lệ.' });
      return;
    }

    const cleanImage = formImageUrl.trim() || undefined;

    if (editingNoteId) {
      onUpdateNote(editingNoteId, {
        characterId: resolvedCharId,
        characterName: resolvedCharName,
        title: formTitle.trim(),
        content: formContent.trim(),
        imageUrl: cleanImage,
      });
      setFeedback({
        type: 'success',
        text: isCloudAdmin
          ? 'Đã cập nhật & gửi lên Firebase Cloud!'
          : 'Đã cập nhật trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!',
      });
    } else {
      onAddNote({
        characterId: resolvedCharId,
        characterName: resolvedCharName,
        title: formTitle.trim(),
        content: formContent.trim(),
        imageUrl: cleanImage,
      });
      setFeedback({
        type: 'success',
        text: isCloudAdmin
          ? 'Đã ghi thêm trang mới & gửi lên Firebase Cloud!'
          : 'Đã lưu trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!',
      });
    }

    setIsFormOpen(false);
    setEditingNoteId(null);
    setFormTitle('');
    setFormContent('');
    setFormImageUrl('');
    setTimeout(() => setFeedback(null), 2800);
  };

  const hasVisibleModalImage = Boolean(
    activeModalNote?.imageUrl && activeModalNote.imageUrl.trim() && !modalImageFailed
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-body font-bold flex items-center gap-2 lineless-card ${
            feedback.type === 'success'
              ? 'bg-[#D7F7E9] text-[#2B6E53]'
              : 'bg-[#FFE0EB] text-[#B02F57]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Admin Inline Create / Edit Form (Character, Title, Content, optional Image) */}
      {isAdminLoggedIn && isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 rounded-[24px] bg-[#E8F5FC] lineless-card space-y-3 animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-[#5C3A2E]">
              {editingNoteId ? 'Chỉnh sửa bài viết nhân vật' : 'Thêm bài viết mới cho Sth about char'}
            </span>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="p-1.5 rounded-xl bg-[#FFFDF9] hover:bg-[#FFE885] cursor-pointer"
              aria-label="Đóng form"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <label className="block text-xs font-body font-bold text-[#5C3A2E] mb-1">
              Nhân vật *
            </label>
            <select
              value={formCharId}
              onChange={(e) => setFormCharId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body font-semibold text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#FF9EC7]"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="custom">+ Tự nhập tên nhân vật khác...</option>
            </select>
          </div>

          {formCharId === 'custom' && (
            <div>
              <label className="block text-xs font-body font-bold text-[#5C3A2E] mb-1">
                Tên nhân vật *
              </label>
              <input
                type="text"
                value={formCustomCharName}
                onChange={(e) => setFormCustomCharName(e.target.value)}
                placeholder="Nhập tên nhân vật..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#FF9EC7]"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-body font-bold text-[#5C3A2E] mb-1">
              Tiêu đề bài viết *
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="VD: Thói quen pha trà hoa cúc lúc 1h sáng..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#FF9EC7]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-body font-bold text-[#5C3A2E] mb-1">
              Nội dung chi tiết *
            </label>
            <textarea
              rows={4}
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              placeholder="Viết những điều thú vị, kỷ niệm hoặc chi tiết riêng về nhân vật..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#FF9EC7]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-body font-bold text-[#5C3A2E] mb-1">
              Ảnh đính kèm (Tùy chọn · Chỉ nhận tệp ảnh tải lên)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-4 py-2.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-xs font-display font-bold text-[#5C3A2E] flex items-center justify-center gap-1.5 cursor-pointer lineless-btn shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{formImageUrl ? 'Thay ảnh khác' : 'Chọn tệp ảnh từ máy'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </label>
              {formImageUrl && (
                <span className="text-[11px] font-handwriting font-semibold text-[#2D8A68]">
                  Đã đính kèm ảnh từ thiết bị
                </span>
              )}
            </div>
            {formImageUrl && (
              <div className="mt-2 relative w-full max-w-xs rounded-2xl overflow-hidden bg-[#FFFDF9] p-1.5 shadow-xs">
                <img
                  src={formImageUrl}
                  alt="Xem trước ảnh đính kèm"
                  loading="lazy"
                  decoding="async"
                  className="w-full max-h-36 object-contain rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setFormImageUrl('')}
                  aria-label="Xóa ảnh đính kèm"
                  className="absolute top-2.5 right-2.5 p-1 rounded-full bg-[#FFFDF9] hover:bg-[#FF9EC7] text-[#5C3A2E] cursor-pointer shadow-xs"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-3.5 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-display font-bold text-[#5C3A2E] cursor-pointer lineless-btn"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{editingNoteId ? 'Cập nhật bài viết' : 'Lưu vào sổ tay'}</span>
            </button>
          </div>
        </form>
      )}

      {/* VIEW A: SQUARE CHARACTER CARDS GRID + SEARCH BAR ONLY */}
      {selectedCharKey === null ? (
        <div key={`sth-char-grid-${charGridVersion}`} className="space-y-4 animate-fade-in">
          {/* Header Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
            <div>
              <div className="flex items-center gap-2">
                <BookHeart className="w-5 h-5 text-[#367ADF] shrink-0" />
                <EditableTitle
                  as="h2"
                  value={titles.panelNotesTitle}
                  onSave={(val) => onUpdateTitle?.('panelNotesTitle', val)}
                  isEditable={canEdit}
                  editLabel="tiêu đề Sth about char"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#5C3A2E]"
                />
                <span className="text-xs font-body font-bold text-[#7A4B3A] tabular-nums">
                  ({displayedCharCards.length})
                </span>
              </div>
              <EditableTitle
                as="p"
                value={titles.panelNotesSubtitle}
                onSave={(val) => onUpdateTitle?.('panelNotesSubtitle', val)}
                isEditable={canEdit}
                editLabel="mô tả Sth about char"
                className="text-xs font-handwriting text-[#7A4B3A] mt-0.5"
              />
            </div>

            {isAdminLoggedIn && (
              <button
                onClick={() => (isFormOpen ? setIsFormOpen(false) : openCreateForm())}
                className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#9EC5FE] hover:bg-[#82B4FC] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn active:scale-95 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                {isFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isFormOpen ? 'Đóng form viết sổ' : 'Viết thêm trang sổ'}</span>
              </button>
            )}
          </div>

          {/* Search Bar Only (Tags bar removed) */}
          <div className="p-3.5 sm:p-4 rounded-[24px] bg-[#E8F5FC]/95 lineless-card">
            <div className="relative w-full flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7A4B3A]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={titles.notesSearchPlaceholder}
                  aria-label={titles.notesSearchPlaceholder}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs sm:text-sm font-body text-[#5C3A2E] placeholder-[#7A4B3A]/60 outline-none shadow-[inset_0_1px_4px_rgba(92,58,46,0.06)] focus:ring-2 focus:ring-[#8ECAE6]"
                />
              </div>
              {canEdit && (
                <EditableTitle
                  iconOnly
                  value={titles.notesSearchPlaceholder}
                  onSave={(val) => onUpdateTitle?.('notesSearchPlaceholder', val)}
                  isEditable={canEdit}
                  editLabel="placeholder tìm kiếm Sth about char"
                />
              )}
            </div>
          </div>

          {/* Square Character Cards Grid */}
          {displayedCharCards.length === 0 ? (
            <div className="p-8 text-center rounded-[24px] bg-[#FFFDF9]/95 lineless-card space-y-2">
              <BookOpen className="w-8 h-8 mx-auto text-[#FF9EC7]" />
              <EditableTitle
                as="p"
                value={titles.notesEmptyTitle}
                onSave={(val) => onUpdateTitle?.('notesEmptyTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề khi Sth about char trống"
                className="font-display font-bold text-base text-[#5C3A2E]"
              />
              {isAdminLoggedIn ? (
                <p className="text-xs font-handwriting text-[#7A4B3A]">
                  Hãy thêm nhân vật trong Danh sách nhân vật hoặc bấm "Viết thêm trang sổ" để tạo bài đầu tiên!
                </p>
              ) : (
                <p className="text-xs font-handwriting text-[#7A4B3A]">
                  {titles.notesEmptyGuestSubtitle}
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {displayedCharCards.map((card) => {
                const isHopping = openingCharKey === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    data-testid={`sth-char-card-${card.key}`}
                    onClick={() => handleOpenCharCard(card.key)}
                    className={`group relative aspect-[556/520] w-full min-w-0 text-left transition-transform duration-200 cursor-pointer cottage-doily-frame sm:hover:-translate-y-1 active:scale-95 touch-manipulation ${
                      isHopping ? 'animate-folder-hop' : ''
                    }`}
                  >
                    {/* Uploaded Pastel Blue Ribbon & Scalloped Lace Frame */}
                    <img
                      src="/assets/aistudio/sth-char-frame.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                    />

                    {/* Interior Content Safely Inset Inside the Inner Border */}
                    <div className="absolute top-[19.5%] bottom-[12%] left-[18%] right-[18%] flex flex-col justify-between items-center text-center p-1 sm:p-2 min-w-0 overflow-hidden">
                      {/* Top: Article Count */}
                      <div className="w-full flex items-center justify-center">
                        <span className="text-[9.5px] sm:text-[11px] font-display font-bold text-[#3D72B4] tabular-nums whitespace-nowrap">
                          {formatCountText(titles.notesCardCountTemplate, card.notesCount)}
                        </span>
                      </div>

                      {/* Center: Character Name */}
                      <div className="min-w-0 w-full my-auto px-0.5">
                        <h3 className="font-robin-vera font-normal text-[16px] sm:text-[20px] text-[#152D4F] group-hover:text-[#1D5CA8] transition-colors leading-[1.2] line-clamp-2 break-words [overflow-wrap:anywhere]">
                          {card.name}
                        </h3>
                      </div>

                      {/* Bottom: Open Action */}
                      <div className="w-full pt-1 border-t border-dashed border-[#9EC8F2]/75 text-[9.5px] sm:text-[11px] font-display font-bold text-[#2C62A6] flex items-center justify-center group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                        <span className="hidden sm:inline">{titles.notesCardViewListDesktop}</span>
                        <span className="sm:hidden">{titles.notesCardViewListMobile}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* VIEW B: ZOOMED-IN CHARACTER PAGE (ARTICLE TITLES LIST ONLY) */
        <div
          className={`rounded-[28px] bg-[#FFFDF9]/95 lineless-window overflow-hidden ${
            isClosingChar ? 'animate-folder-collapse' : 'animate-folder-expand'
          }`}
        >
          {/* Prominent Top Bar with Clear Back Arrow */}
          <div className="px-4 sm:px-5 py-3.5 bg-[#E8F5FC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleBackToCharSquares}
                  aria-label="Quay lại danh sách ô vuông nhân vật"
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn active:scale-95 transition-colors shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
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

              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-base sm:text-xl text-[#5C3A2E] truncate">
                  📖 {activeCharSummary?.name}
                </h2>
                <EditableTitle
                  as="p"
                  value={titles.notesDetailSubheaderTemplate}
                  onSave={(val) => onUpdateTitle?.('notesDetailSubheaderTemplate', val)}
                  isEditable={canEdit}
                  editLabel="phụ đề trang bài viết"
                  renderDisplay={(val) => formatCountText(val, activeCharNotes.length)}
                  className="text-[11px] font-body font-bold text-[#7A4B3A] tabular-nums"
                />
              </div>
            </div>

            {isAdminLoggedIn && activeCharSummary && (
              <button
                type="button"
                onClick={() => openCreateForm(activeCharSummary.name)}
                className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#9EC5FE] hover:bg-[#82B4FC] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer lineless-btn active:scale-95 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Viết thêm cho {activeCharSummary.name}</span>
              </button>
            )}
          </div>

          <div className="p-4 sm:p-5 bg-striped-stars">
            {activeCharNotes.length === 0 ? (
              <div className="p-8 text-center rounded-[24px] bg-[#FFFDF9]/95 lineless-card space-y-2">
                <BookOpen className="w-8 h-8 mx-auto text-[#FF9EC7]" />
                <EditableTitle
                  as="p"
                  value={titles.notesDetailEmptyTitleTemplate}
                  onSave={(val) => onUpdateTitle?.('notesDetailEmptyTitleTemplate', val)}
                  isEditable={canEdit}
                  editLabel="chữ khi nhân vật chưa có bài viết"
                  renderDisplay={(val) =>
                    formatTemplate(val, { name: activeCharSummary?.name || '' })
                  }
                  className="font-display font-bold text-base text-[#5C3A2E]"
                />
                {isAdminLoggedIn ? (
                  <p className="text-xs font-handwriting text-[#7A4B3A]">
                    Bấm nút "Viết thêm" ở góc trên để thêm bài viết mới cho nhân vật này!
                  </p>
                ) : (
                  <p className="text-xs font-handwriting text-[#7A4B3A]">
                    {titles.notesDetailEmptyGuestSubtitle}
                  </p>
                )}
              </div>
            ) : (
              /* Clean List of Clickable Titles ONLY */
              <div className="space-y-2.5">
                {activeCharNotes.map((note, idx) => (
                  <div
                    key={note.id}
                    className="rounded-[22px] bg-[#FFFDF9]/96 lineless-card flex items-center justify-between gap-2 p-2 sm:p-2.5 transition-transform sm:hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveNoteId(note.id)}
                      className="flex-1 min-w-0 min-h-[48px] flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left cursor-pointer hover:bg-[#E8F5FC]/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-xl bg-[#DDF1FA] text-[#367ADF] font-display font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="font-display font-bold text-sm sm:text-base text-[#5C3A2E] leading-snug break-words [overflow-wrap:anywhere]">
                          {note.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 text-[#367ADF]">
                        {note.imageUrl && (
                          <ImageIcon
                            className="w-3.5 h-3.5 text-[#7A4B3A]/75"
                            aria-label="Có ảnh đính kèm"
                          />
                        )}
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </button>

                    {isAdminLoggedIn && (
                      <div className="flex items-center gap-1.5 pr-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(note)}
                          title="Chỉnh sửa"
                          aria-label={`Chỉnh sửa ${note.title}`}
                          className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-xl bg-[#FFE885] hover:bg-[#ffdf59] text-[#5C3A2E] cursor-pointer shadow-xs flex items-center justify-center"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeNoteId === note.id) setActiveNoteId(null);
                            onDeleteNote(note.id);
                          }}
                          title="Xóa bài viết"
                          aria-label={`Xóa ${note.title}`}
                          className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-xl bg-[#FFD6E7] hover:bg-[#FF9EC7] text-[#5C3A2E] cursor-pointer shadow-xs flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BLURRED DETAIL MODAL FOR SELECTED ARTICLE TITLE */}
      {activeModalNote &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sth-note-modal-title"
            onClick={() => setActiveNoteId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-sm overflow-y-auto animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-[30px] bg-[#FFFDF9] text-[#5C3A2E] lineless-window overflow-hidden my-8"
            >
              {/* Top Lineless Pastel Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#DDF1FA]">
                <div className="min-w-0">
                  <span className="text-[11px] uppercase tracking-wider font-display font-bold text-[#367ADF] block truncate">
                    📖 {activeModalNote.characterName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNoteId(null)}
                  aria-label="Đóng chi tiết bài viết"
                  className="w-11 h-11 sm:w-8 sm:h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[#5C3A2E] flex items-center justify-center transition-colors cursor-pointer lineless-btn shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body: Responsive Balanced Layout for Image + Text OR Text-Only */}
              <div
                className={`bg-striped-stars max-h-[75vh] overflow-y-auto ${
                  hasVisibleModalImage ? 'p-5 sm:p-6 space-y-4' : 'p-6 sm:p-8'
                }`}
              >
                {hasVisibleModalImage && (
                  <div className="w-full rounded-[22px] overflow-hidden bg-[#FFFDF9] p-2 lineless-card">
                    <img
                      src={activeModalNote.imageUrl}
                      alt={activeModalNote.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setModalImageFailed(true)}
                      className="w-full max-h-[320px] object-contain mx-auto rounded-2xl"
                    />
                  </div>
                )}

                <div
                  className={`rounded-[24px] bg-[#FFFDF9]/96 lineless-card ${
                    hasVisibleModalImage
                      ? 'p-4 sm:p-5 space-y-3'
                      : 'p-6 sm:p-7 space-y-4 text-left'
                  }`}
                >
                  <div className="space-y-1.5 border-b border-[#5C3A2E]/8 pb-3">
                    <h3
                      id="sth-note-modal-title"
                      className="font-display font-extrabold text-xl sm:text-2xl text-[#5C3A2E] leading-snug break-words [overflow-wrap:anywhere]"
                    >
                      {activeModalNote.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] font-body font-semibold text-[#7A4B3A] tabular-nums">
                      <EditableTitle
                        value={titles.notesModalUpdatedPrefix}
                        onSave={(val) => onUpdateTitle?.('notesModalUpdatedPrefix', val)}
                        isEditable={canEdit}
                        editLabel="tiền tố Cập nhật bài viết"
                        className="inline"
                      />
                      <span>
                        {new Date(
                          activeModalNote.updatedAt || activeModalNote.createdAt
                        ).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>

                  <p className="font-handwriting text-base sm:text-[17px] text-[#5C3A2E] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                    {activeModalNote.content}
                  </p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
