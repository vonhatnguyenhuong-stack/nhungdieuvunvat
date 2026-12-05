import React, { useState } from 'react';
import { X, Heart, Star, ExternalLink, BookOpen, Music, Send, MessageCircle, NotebookPen } from 'lucide-react';
import { Character, SiteTitles, ThemeMode } from '../types';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import { EditableTitle } from './EditableTitle';

interface CharacterDetailModalProps {
  character: Character;
  isOpen: boolean;
  onClose: () => void;
  onOpenStory: () => void;
  onLike: (charId: string) => void;
  isLiked?: boolean;
  isFavorite: boolean;
  onToggleFavorite: (charId: string) => void;
  onAddComment: (
    charId: string,
    author: string,
    content: string
  ) => Promise<{ ok: boolean; error?: string } | void> | { ok: boolean; error?: string } | void;
  onPlaySong?: (title: string, url: string) => void;
  theme?: ThemeMode;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const CharacterDetailModal: React.FC<CharacterDetailModalProps> = ({
  character,
  isOpen,
  onClose,
  onOpenStory,
  onLike,
  isLiked = false,
  isFavorite,
  onToggleFavorite,
  onAddComment,
  onPlaySong,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isEditMode && onUpdateTitle);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [isLikedRecently, setIsLikedRecently] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  if (!isOpen) return null;

  const handleLikeClick = () => {
    onLike(character.id);
    setIsLikedRecently(true);
    setTimeout(() => setIsLikedRecently(false), 800);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || isSubmittingComment) return;
    setIsSubmittingComment(true);
    setCommentError(null);
    try {
      const res = await onAddComment(
        character.id,
        commentAuthor.trim() || 'Khách ghé tiệm',
        commentContent.trim()
      );
      if (res && res.ok === false) {
        setCommentError(res.error || 'Không thể gửi bình luận lúc này, vui lòng thử lại.');
        return;
      }
      setCommentContent('');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="char-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-xs overflow-y-auto animate-fade-in select-none"
    >
      <div className="relative w-full max-w-lg rounded-[30px] bg-[#FFFDF9] text-[#5C3A2E] lineless-window overflow-hidden my-8">
        {/* Top Lineless Pastel Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FFE8F3]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base">🐟</span>
            <EditableTitle
              value={titles.charDetailHeaderBadge}
              onSave={(val) => onUpdateTitle?.('charDetailHeaderBadge', val)}
              isEditable={canEdit}
              editLabel="nhãn đầu hồ sơ nhân vật"
              className="text-xs uppercase tracking-wider font-display font-bold text-[#5C3A2E]"
            />
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="p-1.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF2B2] text-[#5C3A2E] transition-colors cursor-pointer lineless-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body content */}
        <div className="p-5 sm:p-6 bg-striped-stars space-y-5 max-h-[75vh] overflow-y-auto">
          {/* NAME & QUICK REACTIONS (Lineless cream cushion) */}
          <div className="text-center p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
            {character.description && (
              <p className="text-[11px] font-body font-semibold text-[#1D4E89] mb-1 leading-relaxed whitespace-pre-wrap">
                {character.description}
              </p>
            )}
            <h2
              id="char-detail-title"
              className="font-robin-vera font-normal text-2xl sm:text-3xl text-[#1E3554] tracking-[0.01em]"
            >
              {character.name}
            </h2>
            {character.adminNote && (
              <p className="inline-flex items-center justify-center gap-1 text-[11px] font-body font-semibold text-[#2B5A94] mt-1.5 whitespace-pre-wrap">
                <NotebookPen className="w-3 h-3 shrink-0" />
                <span>{character.adminNote}</span>
              </p>
            )}
            <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
              <div className="inline-flex items-center gap-1">
                <button
                  onClick={handleLikeClick}
                  aria-pressed={isLiked}
                  aria-label={isLiked ? 'Bỏ tim nhân vật' : 'Thả tim nhân vật'}
                  className={`px-3.5 py-1.5 rounded-2xl text-xs font-display font-bold flex items-center gap-1.5 transition-all cursor-pointer lineless-btn ${
                    isLiked
                      ? 'bg-[#BFE0FF] hover:bg-[#A6D3FF] text-[#1D5499]'
                      : 'bg-[#EEF6FF] hover:bg-[#DCEEFF] text-[#35649C]'
                  } ${isLikedRecently ? 'scale-105' : ''}`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isLiked ? 'fill-[#3D86E0] text-[#235CAE]' : 'text-[#5A97DF] fill-transparent'
                    }`}
                  />
                  <span>
                    {isLiked ? titles.charDetailLikedBtn : titles.charDetailLikeBtn} · {character.likes || 0}
                  </span>
                </button>
                <EditableTitle
                  iconOnly
                  value={isLiked ? titles.charDetailLikedBtn : titles.charDetailLikeBtn}
                  onSave={(val) =>
                    onUpdateTitle?.(isLiked ? 'charDetailLikedBtn' : 'charDetailLikeBtn', val)
                  }
                  isEditable={canEdit}
                  editLabel="chữ nút Thả tim"
                />
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  onClick={() => onToggleFavorite(character.id)}
                  aria-label="Yêu thích nhân vật"
                  className={`px-3.5 py-1.5 rounded-2xl text-xs font-display font-bold flex items-center gap-1.5 transition-all cursor-pointer lineless-btn ${
                    isFavorite
                      ? 'bg-[#FFE885] text-[#5C3A2E]'
                      : 'bg-[#FFF7DC] hover:bg-[#FFF0B3] text-[#5C3A2E]'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isFavorite ? 'fill-[#FF9E00] text-[#FF9E00]' : 'text-[#7A4B3A]'
                    }`}
                  />
                  <span>{isFavorite ? titles.charDetailSavedFavBtn : titles.charDetailFavBtn}</span>
                </button>
                <EditableTitle
                  iconOnly
                  value={isFavorite ? titles.charDetailSavedFavBtn : titles.charDetailFavBtn}
                  onSave={(val) =>
                    onUpdateTitle?.(
                      isFavorite ? 'charDetailSavedFavBtn' : 'charDetailFavBtn',
                      val
                    )
                  }
                  isEditable={canEdit}
                  editLabel="chữ nút Lưu yêu thích"
                />
              </div>
            </div>

            {character.tags && character.tags.length > 0 && (
              <div className="text-center text-xs font-handwriting font-semibold text-[#7A4B3A] mt-3">
                {character.tags.map((t) => `#${t.replace(/^#/, '')}`).join('  ·  ')}
              </div>
            )}
          </div>

          {/* ACTION BUTTONS: STORY & GG AI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(() => {
              const directStoryUrl =
                character.storyUrl && (character.storyUrl.startsWith('http://') || character.storyUrl.startsWith('https://'))
                  ? character.storyUrl
                  : character.story && (character.story.startsWith('http://') || character.story.startsWith('https://'))
                  ? character.story
                  : null;
              if (directStoryUrl) {
                return (
                  <div className="flex items-center gap-1">
                    <a
                      href={directStoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 px-4 py-3 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 lineless-btn cursor-pointer transition-all"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{titles.charDetailStoryBtn}</span>
                    </a>
                    <EditableTitle
                      iconOnly
                      value={titles.charDetailStoryBtn}
                      onSave={(val) => onUpdateTitle?.('charDetailStoryBtn', val)}
                      isEditable={canEdit}
                      editLabel="chữ nút Đọc Cốt Truyện"
                    />
                  </div>
                );
              }
              if (character.story && character.story.trim() && character.story.trim() !== character.description?.trim()) {
                return (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={onOpenStory}
                      className="flex-1 px-4 py-3 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 lineless-btn cursor-pointer transition-all"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{titles.charDetailStoryBtn}</span>
                    </button>
                    <EditableTitle
                      iconOnly
                      value={titles.charDetailStoryBtn}
                      onSave={(val) => onUpdateTitle?.('charDetailStoryBtn', val)}
                      isEditable={canEdit}
                      editLabel="chữ nút Đọc Cốt Truyện"
                    />
                  </div>
                );
              }
              return (
                <div className="flex items-center gap-1">
                  <button
                    disabled
                    className="flex-1 px-4 py-3 rounded-2xl bg-[#FFFDF9]/80 text-[#7A4B3A]/60 font-body font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-not-allowed shadow-xs"
                  >
                    <span>{titles.charDetailStoryMissing}</span>
                  </button>
                  <EditableTitle
                    iconOnly
                    value={titles.charDetailStoryMissing}
                    onSave={(val) => onUpdateTitle?.('charDetailStoryMissing', val)}
                    isEditable={canEdit}
                    editLabel="chữ chưa gắn link cốt truyện"
                  />
                </div>
              );
            })()}

            {character.googleAiUrl ? (
              <div className="flex items-center gap-1">
                <a
                  href={character.googleAiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-4 py-3 rounded-2xl bg-[#CFE4FF] hover:bg-[#B2D3FF] text-[#5C3A2E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 lineless-btn cursor-pointer transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{titles.charDetailGgAiBtn}</span>
                </a>
                <EditableTitle
                  iconOnly
                  value={titles.charDetailGgAiBtn}
                  onSave={(val) => onUpdateTitle?.('charDetailGgAiBtn', val)}
                  isEditable={canEdit}
                  editLabel="chữ nút Mở Link GG AI"
                />
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  disabled
                  className="flex-1 px-4 py-3 rounded-2xl bg-[#FFFDF9]/80 text-[#7A4B3A]/60 font-body font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-not-allowed shadow-xs"
                >
                  <span>{titles.charDetailGgAiMissing}</span>
                </button>
                <EditableTitle
                  iconOnly
                  value={titles.charDetailGgAiMissing}
                  onSave={(val) => onUpdateTitle?.('charDetailGgAiMissing', val)}
                  isEditable={canEdit}
                  editLabel="chữ chưa gắn link GG AI"
                />
              </div>
            )}
          </div>

          {/* PLAYLIST (if any) */}
          {character.playlist && character.playlist.length > 0 && (
            <div className="p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card space-y-2">
              <div className="text-xs uppercase tracking-wider font-display font-bold text-[#5C3A2E] flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[#FF6B9E]" />
                <EditableTitle
                  value={titles.charDetailPlaylistHeading}
                  onSave={(val) => onUpdateTitle?.('charDetailPlaylistHeading', val)}
                  isEditable={canEdit}
                  editLabel="tiêu đề playlist nhân vật"
                />
              </div>
              <div className="space-y-1.5">
                {character.playlist.map((track) => (
                  <div
                    key={track.id}
                    className="p-2.5 rounded-2xl bg-[#F2FAFF] flex items-center justify-between text-xs"
                  >
                    <div className="truncate mr-2">
                      <span className="font-display font-bold">{track.title}</span>
                      {track.artist && (
                        <span className="font-handwriting text-[#7A4B3A] ml-1.5">
                          · {track.artist}
                        </span>
                      )}
                    </div>
                    {onPlaySong && (
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => onPlaySong(track.title, track.url)}
                          className="px-2.5 py-1 rounded-xl bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[11px] font-display font-bold cursor-pointer lineless-btn"
                        >
                          {titles.charDetailPlaySongBtn}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMMENTS */}
          <div className="p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card">
            <div className="text-xs uppercase tracking-wider font-display font-bold text-[#5C3A2E] mb-2.5 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#367ADF]" />
              <EditableTitle
                value={titles.charDetailCommentsHeadingTemplate}
                onSave={(val) => onUpdateTitle?.('charDetailCommentsHeadingTemplate', val)}
                isEditable={canEdit}
                editLabel="tiêu đề khu để lại lời nhắn"
                renderDisplay={(tmpl) =>
                  formatCountText(tmpl, character.comments?.length || 0)
                }
              />
            </div>

            <form onSubmit={handleCommentSubmit} className="space-y-2 mb-3.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder={titles.charDetailCommentAuthorPlaceholder}
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                />
                <EditableTitle
                  iconOnly
                  value={titles.charDetailCommentAuthorPlaceholder}
                  onSave={(val) => onUpdateTitle?.('charDetailCommentAuthorPlaceholder', val)}
                  isEditable={canEdit}
                  editLabel="placeholder tên người bình luận"
                />
              </div>
              {commentError && (
                <p className="text-xs font-body font-bold text-[#C93638] px-1">
                  {commentError}
                </p>
              )}
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder={titles.charDetailCommentContentPlaceholder}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                />
                <EditableTitle
                  iconOnly
                  value={titles.charDetailCommentContentPlaceholder}
                  onSave={(val) => onUpdateTitle?.('charDetailCommentContentPlaceholder', val)}
                  isEditable={canEdit}
                  editLabel="placeholder lời nhắn nhân vật"
                />
                <button
                  type="submit"
                  disabled={!commentContent.trim() || isSubmittingComment}
                  className="px-4 py-2 rounded-2xl bg-[#9EC5FE] hover:bg-[#7FB3FE] disabled:opacity-50 text-[#5C3A2E] lineless-btn cursor-pointer flex items-center justify-center"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            {!character.comments || character.comments.length === 0 ? (
              <div className="text-center py-2 flex justify-center">
                <EditableTitle
                  as="p"
                  value={titles.charDetailCommentsEmpty}
                  onSave={(val) => onUpdateTitle?.('charDetailCommentsEmpty', val)}
                  isEditable={canEdit}
                  editLabel="chữ khi chưa có bình luận"
                  className="text-xs font-handwriting text-[#7A4B3A]"
                />
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {character.comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-2xl bg-[#F2FAFF] text-xs"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-display font-bold text-[#367ADF]">{c.author}</span>
                      <span className="text-[10px] text-[#7A4B3A] font-body">
                        {new Date(c.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <p className="font-body text-[#5C3A2E]">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
