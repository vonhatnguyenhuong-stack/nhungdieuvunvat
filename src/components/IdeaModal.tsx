import React, { useMemo, useState } from 'react';
import {
  X,
  Feather,
  CheckCircle,
  AlertCircle,
  Mail,
  Heart,
  MessageSquare,
  Maximize2,
} from 'lucide-react';
import { ThemeMode, IdeaSubmission, SiteTitles } from '../types';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import { validateIdeaLetterContent, deriveIdeaTitle } from '../utils/logic';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';
import { IdeaDetailModal } from './IdeaDetailModal';
import { EditableTitle } from './EditableTitle';

interface IdeaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitIdea: (
    idea: Omit<IdeaSubmission, 'id' | 'createdAt'>
  ) => Promise<{ ok: boolean; error?: string } | void> | { ok: boolean; error?: string } | void;
  ideas?: IdeaSubmission[];
  likedIdeaIds?: string[];
  onLikeIdea?: (ideaId: string) => Promise<void> | void;
  onCommentIdea?: (
    ideaId: string,
    content: string,
    author?: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  isAdminLoggedIn?: boolean;
  onAdminUnlock?: () => void;
  theme?: ThemeMode;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const IdeaModal: React.FC<IdeaModalProps> = ({
  isOpen,
  onClose,
  onSubmitIdea,
  ideas = [],
  likedIdeaIds = [],
  onLikeIdea,
  onCommentIdea,
  isAdminLoggedIn = false,
  onAdminUnlock,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isEditMode && onUpdateTitle);
  const [activeTab, setActiveTab] = useState<'send' | 'read'>('send');
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [poppingIdeaId, setPoppingIdeaId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const selectedIdea = useMemo(
    () => (selectedIdeaId ? ideas.find((item) => item.id === selectedIdeaId) || null : null),
    [ideas, selectedIdeaId]
  );

  if (!isOpen) return null;

  const handleCardLike = (e: React.MouseEvent, ideaId: string) => {
    e.stopPropagation();
    setPoppingIdeaId(ideaId);
    void onLikeIdea?.(ideaId);
    window.setTimeout(() => {
      setPoppingIdeaId((prev) => (prev === ideaId ? null : prev));
    }, 360);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateIdeaLetterContent(content);
    if (!validation.valid) {
      setStatusMessage({ type: 'error', text: validation.error || 'Nội dung chưa hợp lệ.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedContent = content.trim();
      const res = await onSubmitIdea({
        title: deriveIdeaTitle(trimmedContent),
        content: trimmedContent,
        author: author.trim() || 'Ẩn danh',
        likes: 0,
        adminComments: [],
      });

      if (res && res.ok === false) {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Không thể gửi idea lên máy chủ, vui lòng thử lại.',
        });
        return;
      }

      setStatusMessage({
        type: 'success',
        text: titles.ideaSuccessText,
      });
      setContent('');
      setAuthor('');

      setTimeout(() => {
        setStatusMessage(null);
      }, 3200);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="idea-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#5C3A2E]/35 backdrop-blur-sm overflow-y-auto animate-fade-in"
    >
      <VictorianBotanicalFrame className="w-full max-w-2xl max-h-[92vh] flex flex-col my-auto">
        <div className="flex items-center justify-between px-4 py-3 mb-2 rounded-[22px] bg-[#EDF5FF]">
          <div className="flex items-center gap-2 min-w-0">
            <Feather className="w-4 h-4 text-[#5C3A2E] shrink-0" />
            <EditableTitle
              as="h2"
              value={titles.panelIdeaTitle}
              onSave={(val) => onUpdateTitle?.('panelIdeaTitle', val)}
              isEditable={canEdit}
              editLabel="tiêu đề cửa sổ Góp Idea"
              className="font-display font-bold text-base sm:text-lg text-[#5C3A2E]"
              renderDisplay={(val) => <span id="idea-modal-title">{val}</span>}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu góp ý"
            className="w-8 h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center lineless-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 sm:p-4 overflow-y-auto space-y-4">
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('send')}
                className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-display font-extrabold flex items-center gap-1.5 cursor-pointer lineless-btn ${
                  activeTab === 'send' ? 'bg-[#FF9EC7] text-[#5C3A2E]' : 'bg-[#FFFDF9] text-[#7A4B3A]'
                }`}
              >
                <Feather className="w-3.5 h-3.5" />
                <span>{titles.ideaSendTabText}</span>
              </button>
              <EditableTitle
                iconOnly
                value={titles.ideaSendTabText}
                onSave={(val) => onUpdateTitle?.('ideaSendTabText', val)}
                isEditable={canEdit}
                editLabel="chữ tab Gửi idea"
              />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('read')}
                className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-display font-extrabold flex items-center gap-1.5 cursor-pointer lineless-btn ${
                  activeTab === 'read' ? 'bg-[#9EC5FE] text-[#5C3A2E]' : 'bg-[#FFFDF9] text-[#7A4B3A]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{formatCountText(titles.ideaReadTabTemplate, ideas.length)}</span>
              </button>
              <EditableTitle
                iconOnly
                value={titles.ideaReadTabTemplate}
                onSave={(val) => onUpdateTitle?.('ideaReadTabTemplate', val)}
                isEditable={canEdit}
                editLabel="chữ tab Đọc idea"
              />
            </div>
          </div>

          {activeTab === 'send' ? (
            <div className="w-full max-w-[440px] mx-auto space-y-3">
              {statusMessage && (
                <div
                  className={`p-3 rounded-2xl text-xs font-semibold flex items-start gap-2 lineless-card ${
                    statusMessage.type === 'success'
                      ? 'bg-[#E6FFF5] text-[#2D8A68]'
                      : 'bg-[#FFE3EC] text-[#C93638]'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="relative w-full aspect-[1064/1428] select-none drop-shadow-[0_10px_24px_rgba(92,58,46,0.14)]">
                  <img
                    src="/assets/aistudio/lace-letter-blank.png"
                    alt="Khung thư viền ren trắng"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />
                  <div className="absolute top-[20.5%] bottom-[13%] left-[17%] right-[17%] flex flex-col justify-between gap-2 select-text">
                    <textarea
                      aria-label="Nội dung idea gửi lên lá thư"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder={titles.ideaContentPlaceholder}
                      maxLength={5000}
                      className="w-full flex-1 min-h-0 resize-none bg-transparent text-[#5C3A2E] placeholder-[#9B7B6F]/55 font-handwriting text-sm sm:text-base leading-relaxed outline-none p-1.5 sm:p-2 rounded-lg focus:bg-[#FFFDF9]/45 transition-colors"
                    />
                    <div className="pr-[21%] pt-1">
                      <input
                        type="text"
                        aria-label="Tên người gửi (nếu muốn)"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder={titles.ideaAuthorPlaceholder}
                        maxLength={120}
                        className="w-full bg-transparent border-b border-dashed border-[#C7B3AA]/75 focus:border-[#5C3A2E] text-[#5C3A2E] placeholder-[#9B7B6F]/60 font-handwriting text-xs sm:text-sm outline-none py-1 px-1"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 min-h-[44px] py-2.5 rounded-2xl bg-[#FF9EC7] hover:bg-[#FFB6D9] disabled:opacity-60 text-[#5C3A2E] font-display font-bold text-sm lineless-btn cursor-pointer flex items-center justify-center gap-2 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{isSubmitting ? titles.ideaSubmittingBtn : titles.ideaSubmitBtn}</span>
                  </button>
                  <EditableTitle
                    iconOnly
                    value={titles.ideaSubmitBtn}
                    onSave={(val) => onUpdateTitle?.('ideaSubmitBtn', val)}
                    isEditable={canEdit}
                    editLabel="chữ nút Gửi idea"
                  />
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              {ideas.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-[#FFFDF9] lineless-card text-xs font-body text-[#7A4B3A] flex justify-center">
                  <EditableTitle
                    value={titles.ideaEmptyText}
                    onSave={(val) => onUpdateTitle?.('ideaEmptyText', val)}
                    isEditable={canEdit}
                    editLabel="chữ khi chưa có idea"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ideas.map((idea) => {
                    const likesCount = Math.max(0, Math.floor(Number(idea.likes) || 0));
                    const ownerCommentCount = Array.isArray(idea.adminComments)
                      ? idea.adminComments.length
                      : 0;
                    const isLiked = likedIdeaIds.includes(idea.id);
                    const isPopping = poppingIdeaId === idea.id;
                    return (
                      <article
                        key={idea.id}
                        className="p-3 rounded-2xl bg-[#FFFDF9] lineless-card flex flex-col justify-between gap-2 text-[#5C3A2E]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedIdeaId(idea.id)}
                          className="w-full text-left space-y-1.5 rounded-xl p-2 bg-[#FFF8FB] hover:bg-[#FFF0F6] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold text-[#7A4B3A]">
                            <span className="truncate">💌 {idea.author || titles.ideaAnonymousName}</span>
                            <Maximize2 className="w-3 h-3 text-[#367ADF] shrink-0" />
                          </div>
                          <p className="font-handwriting text-xs sm:text-sm leading-relaxed line-clamp-3 break-words">
                            {idea.content}
                          </p>
                        </button>

                        <div className="flex items-center justify-between gap-2 text-[11px] font-body text-[#7A4B3A] pt-1 border-t border-[#E8DCE8]/70">
                          <span>{new Date(idea.createdAt || Date.now()).toLocaleDateString('vi-VN')}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleCardLike(e, idea.id)}
                              aria-pressed={isLiked}
                              aria-label={
                                isLiked
                                  ? `Đã tim idea (${likesCount} tim). Bấm lại để bỏ tim`
                                  : `Thả tim idea (${likesCount} tim)`
                              }
                              className={`px-2 py-1 rounded-xl font-display font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                isLiked
                                  ? 'bg-[#FF9EC7] hover:bg-[#FF89BC] text-[#5C3A2E]'
                                  : 'bg-[#FFF2F7] hover:bg-[#FFD6E7] text-[#5C3A2E]'
                              }`}
                            >
                              <Heart
                                className={`w-3 h-3 ${
                                  isLiked ? 'fill-[#E03574] text-[#E03574]' : 'text-[#C86B8B] fill-transparent'
                                } ${isPopping ? 'animate-heart-pop' : ''}`}
                              />
                              <span>{likesCount}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedIdeaId(idea.id)}
                              className="px-2 py-1 rounded-xl bg-[#E8F5FC] text-[#367ADF] font-display font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>{ownerCommentCount}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </VictorianBotanicalFrame>

      <IdeaDetailModal
        idea={selectedIdea}
        isLiked={selectedIdea ? likedIdeaIds.includes(selectedIdea.id) : false}
        onClose={() => setSelectedIdeaId(null)}
        onLikeIdea={(id) => onLikeIdea?.(id)}
        onCommentIdea={(id, text, commentAuthor) =>
          onCommentIdea
            ? onCommentIdea(id, text, commentAuthor)
            : { ok: false, error: 'Chưa kết nối lưu bình luận.' }
        }
        isAdminLoggedIn={isAdminLoggedIn}
        onAdminUnlock={onAdminUnlock}
        titles={titles}
        isEditMode={isEditMode}
        onUpdateTitle={onUpdateTitle}
      />
    </div>
  );
};

