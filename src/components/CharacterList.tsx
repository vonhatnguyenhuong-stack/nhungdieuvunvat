import React, { useState, useMemo } from 'react';
import {
  Heart,
  Star,
  Sparkles,
  Plus,
  Trash2,
  Search,
  Tag,
  Check,
  X,
  ExternalLink,
  BookOpen,
  NotebookPen,
} from 'lucide-react';
import { Character, SiteTitles, ThemeMode } from '../types';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import { isValidHttpUrl } from '../utils/logic';
import { EditableTitle } from './EditableTitle';

interface CharacterListProps {
  characters: Character[];
  favoriteIds: string[];
  likedCharacterIds?: string[];
  defaultTags: string[];
  theme?: ThemeMode;
  onSelectCharacter: (char: Character) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onLikeCharacter?: (charId: string) => void;
  onUpdateAdminNote?: (charId: string, adminNote: string) => void;
  onUpdateCharacterCopy?: (charId: string, description: string, adminNote: string) => void;
  onOpenAddChar: () => void;
  onDeleteChar?: (id: string, e: React.MouseEvent) => void;
  onUpdateDefaultTags?: (newTags: string[]) => void;
  isAdminLoggedIn: boolean;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

const CANDY_TAG_COLORS = [
  'bg-[#FFD6E7]',
  'bg-[#C9F4E2]',
  'bg-[#D2E6FF]',
  'bg-[#FFF0B3]',
  'bg-[#E6D6FF]',
];

export const CharacterList: React.FC<CharacterListProps> = ({
  characters,
  favoriteIds,
  likedCharacterIds = [],
  defaultTags,
  onSelectCharacter,
  onToggleFavorite,
  onLikeCharacter,
  onUpdateAdminNote,
  onUpdateCharacterCopy,
  onOpenAddChar,
  onDeleteChar,
  onUpdateDefaultTags,
  isAdminLoggedIn,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isAdminLoggedIn && isEditMode && onUpdateTitle);
  const canAdminEditCopy = Boolean(isAdminLoggedIn && (onUpdateCharacterCopy || onUpdateAdminNote));
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [poppingLikeId, setPoppingLikeId] = useState<string | null>(null);
  const [editingNoteCharId, setEditingNoteCharId] = useState<string | null>(null);
  const [descDraft, setDescDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  const handleCardLike = (e: React.MouseEvent, charId: string) => {
    e.stopPropagation();
    if (!onLikeCharacter) return;
    setPoppingLikeId(charId);
    onLikeCharacter(charId);
    window.setTimeout(() => {
      setPoppingLikeId((prev) => (prev === charId ? null : prev));
    }, 360);
  };

  const handleOpenNoteEditor = (e: React.MouseEvent, char: Character) => {
    e.stopPropagation();
    setEditingNoteCharId(char.id);
    setDescDraft(char.description || '');
    setNoteDraft(char.adminNote || '');
  };

  const handleSaveAdminNote = (e: React.FormEvent, charId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (onUpdateCharacterCopy) {
      onUpdateCharacterCopy(charId, descDraft, noteDraft);
    } else if (onUpdateAdminNote) {
      onUpdateAdminNote(charId, noteDraft);
    }
    setEditingNoteCharId(null);
    setDescDraft('');
    setNoteDraft('');
  };

  const displayedCharacters = useMemo(() => {
    return characters.filter((c) => {
      if (filter === 'favorites' && !favoriteIds.includes(c.id)) {
        return false;
      }
      if (selectedTag) {
        const hasTag = c.tags?.some((t) => t.toLowerCase() === selectedTag.toLowerCase());
        if (!hasTag) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = c.name?.toLowerCase().includes(q);
        const matchDesc = c.description?.toLowerCase().includes(q);
        const matchTags = c.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchName && !matchDesc && !matchTags) return false;
      }
      return true;
    });
  }, [characters, favoriteIds, filter, selectedTag, searchQuery]);

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDefaultTags) return;
    const clean = newTagInput.trim().replace(/^#/, '');
    if (!clean) return;
    if (!defaultTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      onUpdateDefaultTags([...defaultTags, clean]);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!onUpdateDefaultTags) return;
    const updated = defaultTags.filter((t) => t !== tagToRemove);
    onUpdateDefaultTags(updated);
    if (selectedTag === tagToRemove) {
      setSelectedTag(null);
    }
  };

  return (
    <section className="w-full select-none space-y-4 animate-fade-in">
      {/* Header & All / Favorites Switcher (Lineless Cushion) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EditableTitle
                as="h2"
                value={titles.panelCharactersTitle}
                onSave={(val) => onUpdateTitle?.('panelCharactersTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề danh sách nhân vật"
                className="font-display text-xl sm:text-2xl font-extrabold text-[#5C3A2E] tracking-tight"
              />
              <span className="text-xs font-body font-bold text-[#7A4B3A] tabular-nums">
                ({displayedCharacters.length})
              </span>
            </div>
            <EditableTitle
              as="p"
              value={titles.panelCharactersSubtitle}
              onSave={(val) => onUpdateTitle?.('panelCharactersSubtitle', val)}
              isEditable={canEdit}
              editLabel="mô tả danh sách nhân vật"
              className="text-xs font-handwriting text-[#7A4B3A]"
            />
          </div>

          {isAdminLoggedIn && (
            <button
              onClick={onOpenAddChar}
              className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#9EC5FE] hover:bg-[#82B4FC] text-[#5C3A2E] text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 lineless-btn active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm nhân vật</span>
            </button>
          )}
        </div>

        {/* All / Favorites Segmented Toggle (Lineless container) */}
        <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-[#E8F5FC] self-start sm:self-auto shrink-0 flex-wrap">
          <button
            onClick={() => setFilter('all')}
            className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'all'
                ? 'bg-[#7A4B3A] text-[#FFFDF9] shadow-sm'
                : 'text-[#5C3A2E] hover:bg-[#FFFDF9]/75'
            }`}
          >
            {formatCountText(titles.charAllTabTemplate, characters.length)}
          </button>
          <EditableTitle
            iconOnly
            value={titles.charAllTabTemplate}
            onSave={(val) => onUpdateTitle?.('charAllTabTemplate', val)}
            isEditable={canEdit}
            editLabel="nhãn tab Tất cả nhân vật"
          />
          <button
            onClick={() => setFilter('favorites')}
            className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-display font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'favorites'
                ? 'bg-[#FFE885] text-[#5C3A2E] shadow-sm'
                : 'text-[#5C3A2E] hover:bg-[#FFFDF9]/75'
            }`}
          >
            <Star className="w-3 h-3 fill-[#FFE885] text-[#F5A623]" />
            <span>{formatCountText(titles.charFavTabTemplate, favoriteIds.length)}</span>
          </button>
          <EditableTitle
            iconOnly
            value={titles.charFavTabTemplate}
            onSave={(val) => onUpdateTitle?.('charFavTabTemplate', val)}
            isEditable={canEdit}
            editLabel="nhãn tab Yêu thích nhân vật"
          />
        </div>
      </div>

      {/* Candy Tag Filter Bar + Search (Lineless soft pastel card) */}
      <div className="space-y-3 p-4 rounded-[24px] bg-[#E8F5FC]/95 lineless-card">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <div className="inline-flex items-center gap-1">
            <button
              onClick={() => setSelectedTag(null)}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-2xl whitespace-nowrap shrink-0 transition-colors cursor-pointer font-display font-bold lineless-btn active:scale-95 ${
                selectedTag === null
                  ? 'bg-[#7A4B3A] text-[#FFFDF9]'
                  : 'bg-[#FFFDF9] text-[#5C3A2E] hover:bg-[#FFF2B2]'
              }`}
            >
              {titles.charAllTagsBtn}
            </button>
            <EditableTitle
              iconOnly
              value={titles.charAllTagsBtn}
              onSave={(val) => onUpdateTitle?.('charAllTagsBtn', val)}
              isEditable={canEdit}
              editLabel="nút Tất cả tag"
            />
          </div>

          {defaultTags.map((tag, idx) => {
            const active = selectedTag === tag;
            const candyBg = CANDY_TAG_COLORS[idx % CANDY_TAG_COLORS.length];
            return (
              <div key={tag} className="inline-flex items-center">
                <button
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-2xl whitespace-nowrap shrink-0 transition-transform cursor-pointer font-display font-bold flex items-center gap-1 lineless-btn active:scale-95 ${
                    active
                      ? `${candyBg} text-[#5C3A2E] -translate-y-0.5 ring-2 ring-[#FF9EC7]/60`
                      : 'bg-[#FFFDF9] text-[#5C3A2E] hover:bg-[#FFF2B2]/80'
                  }`}
                >
                  <span>#{tag}</span>
                  {isAdminLoggedIn && isEditingTags && onUpdateDefaultTags && (
                    <span
                      role="button"
                      aria-label={`Xóa tag ${tag}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveTag(tag);
                      }}
                      className="ml-1 p-0.5 rounded-full hover:bg-[#7A4B3A] hover:text-white text-[#7A4B3A]"
                    >
                      <X className="w-3 h-3" />
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {isAdminLoggedIn && onUpdateDefaultTags && (
            <button
              onClick={() => setIsEditingTags((prev) => !prev)}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-2xl text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 lineless-btn ${
                isEditingTags
                  ? 'bg-[#A8E6CF] text-[#5C3A2E]'
                  : 'bg-[#FFFDF9] text-[#5C3A2E] hover:bg-[#E6D6FF]'
              }`}
              title="Admin: Chỉnh sửa danh sách tags mặc định"
            >
              <Tag className="w-3 h-3" />
              <span>{isEditingTags ? 'Xong' : 'Sửa tags'}</span>
            </button>
          )}
        </div>

        {/* Inline Admin Add Default Tag Row */}
        {isAdminLoggedIn && isEditingTags && onUpdateDefaultTags && (
          <form
            onSubmit={handleAddTag}
            className="p-2.5 rounded-2xl bg-[#FFFDF9] flex items-center gap-2 shadow-[0_3px_10px_rgba(122,75,58,0.08)]"
          >
            <input
              type="text"
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              placeholder="Nhập tên tag pastel mới (VD: ngọt ngào, bí ẩn)..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-xs font-display font-bold text-[#5C3A2E] flex items-center gap-1 cursor-pointer shrink-0 lineless-btn"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Thêm tag</span>
            </button>
          </form>
        )}

        {/* Search Input (Lineless) */}
        <div className="flex items-center gap-1.5 w-full">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7A4B3A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={titles.charSearchPlaceholder}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs sm:text-sm font-body text-[#5C3A2E] placeholder-[#7A4B3A]/60 outline-none shadow-[inset_0_1px_4px_rgba(92,58,46,0.06)] focus:ring-2 focus:ring-[#8ECAE6] select-text"
            />
          </div>
          <EditableTitle
            iconOnly
            value={titles.charSearchPlaceholder}
            onSave={(val) => onUpdateTitle?.('charSearchPlaceholder', val)}
            isEditable={canEdit}
            editLabel="placeholder tìm kiếm nhân vật"
          />
        </div>
      </div>

      {/* Character Grid using Cloud Swirl + Blue-White Ombre Polka Dot Frame */}
      {displayedCharacters.length === 0 ? (
        <div className="text-center py-10 px-5 rounded-[24px] bg-[#FFFDF9]/95 lineless-card space-y-2">
          <Sparkles className="w-7 h-7 mx-auto text-[#FF9EC7]" />
          <div className="flex justify-center">
            <EditableTitle
              as="p"
              value={characters.length === 0 ? titles.charEmptyTitle : titles.charSearchEmptyTitle}
              onSave={(val) =>
                onUpdateTitle?.(
                  characters.length === 0 ? 'charEmptyTitle' : 'charSearchEmptyTitle',
                  val
                )
              }
              isEditable={canEdit}
              editLabel="tiêu đề danh sách trống"
              className="font-display text-base font-bold text-[#5C3A2E]"
            />
          </div>
          <div className="flex justify-center">
            <EditableTitle
              as="p"
              multiline
              value={characters.length === 0 ? titles.charEmptySubtitle : titles.charSearchEmptySubtitle}
              onSave={(val) =>
                onUpdateTitle?.(
                  characters.length === 0 ? 'charEmptySubtitle' : 'charSearchEmptySubtitle',
                  val
                )
              }
              isEditable={canEdit}
              editLabel="phụ đề danh sách trống"
              className="text-xs font-handwriting text-[#7A4B3A] max-w-sm mx-auto"
            />
          </div>
          {isAdminLoggedIn && (
            <button
              onClick={onOpenAddChar}
              className="mt-2 px-4 py-2 rounded-2xl bg-[#FF9EC7] hover:bg-[#FFB6D9] text-[#5C3A2E] text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer lineless-btn"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm nhân vật mới</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {displayedCharacters.map((char, idx) => {
            const isFav = favoriteIds.includes(char.id);
            const isLiked = likedCharacterIds.includes(char.id);
            const isPoppingLike = poppingLikeId === char.id;
            const likesCount = Math.max(0, Math.floor(Number(char.likes) || 0));
            const cardTint = CANDY_TAG_COLORS[idx % CANDY_TAG_COLORS.length];
            const storyLink = isValidHttpUrl(char.storyUrl)
              ? char.storyUrl!.trim()
              : isValidHttpUrl(char.story)
              ? char.story.trim()
              : null;
            const ggAiLink = isValidHttpUrl(char.googleAiUrl) ? char.googleAiUrl!.trim() : null;
            const isEditingThisNote = editingNoteCharId === char.id;

            return (
              <div
                key={char.id}
                data-testid={`character-card-${char.id}`}
                onClick={() => onSelectCharacter(char)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCharacter(char);
                  }
                }}
                className="group relative w-full aspect-[913/652] cottage-doily-frame transition-transform duration-200 cursor-pointer sm:hover:-translate-y-1 active:scale-[0.988] min-w-0"
              >
                {/* Exact Cloud Swirl + Blue-White Ombre Polka Dot Frame */}
                <img
                  src="/assets/aistudio/char-cloud-frame.png"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                />

                {/* Interior Content Safely Inset Inside Cloud Swirls & Ombre Dot Canvas */}
                <div className="absolute top-[18%] bottom-[18.5%] left-[12.5%] right-[12%] flex flex-col justify-between min-w-0 overflow-hidden">
                  {/* Top Header Block: Tiny Description ABOVE Character Name + Star */}
                  <div className="flex items-start justify-between gap-1.5 min-w-0">
                    <div className="min-w-0 flex-1 pr-1">
                      {char.description && (
                        <p
                          data-testid={`character-card-desc-${char.id}`}
                          className="text-[9.5px] sm:text-[10.5px] font-body font-semibold text-[#16457C] [text-shadow:0_1px_1px_rgba(255,255,255,0.85)] leading-[1.28] whitespace-pre-wrap line-clamp-2 break-words [overflow-wrap:anywhere] mb-0.5"
                          title={char.description}
                        >
                          {char.description}
                        </p>
                      )}
                      <h3
                        data-testid={`character-card-name-${char.id}`}
                        className="font-robin-vera font-normal text-[19px] sm:text-[23px] tracking-[0.01em] text-[#152D4F] [text-shadow:0_1px_2px_rgba(255,255,255,0.92)] group-hover:text-[#1D5CA8] transition-colors truncate leading-[1.18] py-0.5"
                        title={char.name}
                      >
                        {char.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => onToggleFavorite(char.id, e)}
                      aria-label="Yêu thích"
                      className={`min-w-[28px] min-h-[28px] p-1 rounded-full transition-colors cursor-pointer shrink-0 flex items-center justify-center ${
                        isFav
                          ? 'bg-[#FFE885]/95 text-[#5C3A2E] shadow-xs'
                          : 'bg-[#FFFDF9]/85 hover:bg-[#FFF2B2] text-[#5C3A2E] shadow-[0_1px_3px_rgba(30,70,130,0.12)]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#FF9E00] text-[#FF9E00]' : ''}`} />
                    </button>
                  </div>

                  {/* Middle Section: Compact Tags + GG AI / Story Buttons */}
                  <div className="space-y-1 sm:space-y-1.5 min-w-0">
                    {char.tags && char.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 max-h-[20px] overflow-hidden">
                        {char.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`px-1.5 py-0.5 rounded-md text-[8.5px] sm:text-[9.5px] font-display font-bold text-[#2B3E57] ${cardTint}/90 shadow-[0_1px_2px_rgba(30,70,130,0.08)]`}
                          >
                            #{tag.replace(/^#/, '')}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      {ggAiLink ? (
                        <a
                          href={ggAiLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[26px] sm:min-h-[30px] px-2 py-1 rounded-xl bg-[#E3F0FF]/95 hover:bg-[#CFE4FF] text-[#1C4273] border border-white/80 text-[9.5px] sm:text-[10.5px] font-display font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap shadow-[0_1px_3px_rgba(45,107,196,0.15)]"
                        >
                          <ExternalLink className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                          <span>{titles.charCardGgAiBtn}</span>
                        </a>
                      ) : (
                        <span className="min-h-[26px] sm:min-h-[30px] px-2 py-1 rounded-xl bg-[#FFFDF9]/85 text-[#587091] border border-white/70 text-[9.5px] sm:text-[10.5px] font-display font-semibold flex items-center justify-center text-center whitespace-nowrap">
                          {titles.charCardGgAiMissing}
                        </span>
                      )}

                      {storyLink ? (
                        <a
                          href={storyLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[26px] sm:min-h-[30px] px-2 py-1 rounded-xl bg-[#D2F5E5]/95 hover:bg-[#B8EED6] text-[#1D523E] border border-white/80 text-[9.5px] sm:text-[10.5px] font-display font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap shadow-[0_1px_3px_rgba(46,125,95,0.13)]"
                        >
                          <BookOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                          <span>{titles.charCardStoryBtn}</span>
                        </a>
                      ) : char.story && char.story.trim() && char.story.trim() !== char.description?.trim() ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCharacter(char);
                          }}
                          className="min-h-[26px] sm:min-h-[30px] px-2 py-1 rounded-xl bg-[#D2F5E5]/95 hover:bg-[#B8EED6] text-[#1D523E] border border-white/80 text-[9.5px] sm:text-[10.5px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shadow-[0_1px_3px_rgba(46,125,95,0.13)]"
                        >
                          <BookOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                          <span>{titles.charCardStoryBtn}</span>
                        </button>
                      ) : (
                        <span className="min-h-[26px] sm:min-h-[30px] px-2 py-1 rounded-xl bg-[#FFFDF9]/85 text-[#587091] border border-white/70 text-[9.5px] sm:text-[10.5px] font-display font-semibold flex items-center justify-center text-center whitespace-nowrap">
                          {titles.charCardStoryMissing}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom Footer: Blue Heart + Message Only (No Chủ trạm Prefix) + Admin Edit Controls */}
                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-dashed border-[#8FBCE6]/75 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <button
                        type="button"
                        data-testid={`character-card-like-btn-${char.id}`}
                        onClick={(e) => handleCardLike(e, char.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                          }
                        }}
                        aria-pressed={isLiked}
                        aria-label={
                          isLiked
                            ? `Bỏ tim cho ${char.name} (${likesCount} tim)`
                            : `Thả tim cho ${char.name} (${likesCount} tim)`
                        }
                        className={`inline-flex items-center gap-1 min-h-[24px] sm:min-h-[26px] px-2 py-0.5 rounded-full tabular-nums font-display font-extrabold text-[10px] sm:text-[11px] cursor-pointer active:scale-90 transition-all shrink-0 ${
                          isLiked
                            ? 'bg-[#CFE7FF] text-[#1D5499] shadow-[0_1px_4px_rgba(45,107,196,0.22)]'
                            : 'bg-[#FFFDF9]/95 hover:bg-[#E3F1FF] text-[#39679E] shadow-[0_1px_3px_rgba(74,128,184,0.16)]'
                        }`}
                      >
                        <Heart
                          className={`w-3 h-3 shrink-0 transition-transform ${
                            isLiked
                              ? 'fill-[#3D86E0] text-[#235CAE]'
                              : 'text-[#5A97DF] fill-transparent'
                          } ${isPoppingLike ? 'animate-heart-pop' : ''}`}
                        />
                        <span>{likesCount}</span>
                      </button>

                      {/* Message only — no "Chủ trạm:" label */}
                      {char.adminNote && (
                        <span
                          data-testid={`character-card-admin-note-${char.id}`}
                          title={char.adminNote}
                          className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-body font-semibold text-[#1D4E89] leading-[1.28] min-w-0"
                        >
                          <NotebookPen className="w-2.5 h-2.5 shrink-0 text-[#2E72C6]" />
                          <span className="whitespace-pre-wrap line-clamp-2 break-words [overflow-wrap:anywhere]">
                            {char.adminNote}
                          </span>
                        </span>
                      )}

                      {canAdminEditCopy && (
                        <button
                          type="button"
                          data-testid={`character-card-note-btn-${char.id}`}
                          onClick={(e) => handleOpenNoteEditor(e, char)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                            }
                          }}
                          title="Chỉnh sửa mô tả nhỏ và lời nhắn"
                          aria-label="Chỉnh sửa mô tả nhỏ và lời nhắn"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#E3F1FF] hover:bg-[#CFE7FF] text-[#1D5499] text-[9.5px] font-display font-bold cursor-pointer shrink-0 transition-colors"
                        >
                          <NotebookPen className="w-2.5 h-2.5" />
                          <span>{char.adminNote || char.description ? 'Sửa' : 'Lời nhắn'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isAdminLoggedIn && onDeleteChar && (
                        <button
                          type="button"
                          onClick={(e) => onDeleteChar(char.id, e)}
                          className="p-1 rounded-lg bg-[#FFD6E7]/90 text-[#5C3A2E] hover:bg-[#FF9EC7] transition-colors cursor-pointer"
                          title="Xóa nhân vật"
                          aria-label="Xóa nhân vật"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      <span className="font-display font-bold text-[9.5px] sm:text-[10.5px] text-[#1D4E89] group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                        <span className="hidden sm:inline">{titles.charCardViewMoreDesktop}</span>
                        <span className="sm:hidden">{titles.charCardViewMoreMobile}</span> →
                      </span>
                    </div>
                  </div>
                </div>

                {/* Inline Compact Admin Editor Overlay (Mô tả nhỏ + Lời nhắn) */}
                {isAdminLoggedIn && isEditingThisNote && (
                  <form
                    onSubmit={(e) => handleSaveAdminNote(e, char.id)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="absolute inset-x-[12.5%] bottom-[16%] z-20 p-2.5 rounded-xl bg-[#FFFDF9]/98 shadow-[0_8px_20px_rgba(33,92,168,0.24)] border border-[#9EC8F2] space-y-1.5 select-text"
                  >
                    <div>
                      <label
                        htmlFor={`admin-desc-input-${char.id}`}
                        className="block text-[9px] font-display font-bold text-[#1D5499] mb-0.5"
                      >
                        Mô tả nhỏ (đặt trên tên nhân vật):
                      </label>
                      <input
                        id={`admin-desc-input-${char.id}`}
                        data-testid={`character-card-desc-input-${char.id}`}
                        type="text"
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        placeholder="Nhập mô tả bình thường..."
                        maxLength={300}
                        className="w-full px-2 py-1 rounded-lg bg-[#EEF6FF] text-[10px] font-body text-[#1D3557] outline-none focus:ring-1 focus:ring-[#5A97DF] select-text"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`admin-note-input-${char.id}`}
                        className="block text-[9px] font-display font-bold text-[#1D5499] mb-0.5"
                      >
                        Lời nhắn (chỉ hiện lời nhắn, để trống để xóa):
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          id={`admin-note-input-${char.id}`}
                          data-testid={`character-card-note-input-${char.id}`}
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Nhập lời nhắn bình thường..."
                          maxLength={300}
                          autoFocus
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#EEF6FF] text-[10px] font-body text-[#1D3557] outline-none focus:ring-1 focus:ring-[#5A97DF] select-text"
                        />
                        <button
                          type="submit"
                          data-testid={`character-card-note-save-${char.id}`}
                          className="px-2 py-1 rounded-lg bg-[#8ECAE6] hover:bg-[#70BCE0] text-[#1D3557] text-[10px] font-display font-bold cursor-pointer shrink-0"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingNoteCharId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] text-[10px] font-display font-bold cursor-pointer shrink-0"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

