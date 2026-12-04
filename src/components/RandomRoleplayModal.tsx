import React, { useState } from 'react';
import { X, Sparkles, Shuffle, BookOpen, Plus } from 'lucide-react';
import { Character, SiteTitles, ThemeMode } from '../types';
import { DEFAULT_SITE_TITLES } from '../utils/titles';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';
import { EditableTitle } from './EditableTitle';

interface RandomRoleplayModalProps {
  characters: Character[];
  isOpen: boolean;
  onClose: () => void;
  theme?: ThemeMode;
  onOpenStoryDetail: (char: Character) => void;
  isAdminLoggedIn: boolean;
  onOpenAddChar: () => void;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const RandomRoleplayModal: React.FC<RandomRoleplayModalProps> = ({
  characters,
  isOpen,
  onClose,
  onOpenStoryDetail,
  isAdminLoggedIn,
  onOpenAddChar,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isEditMode && onUpdateTitle);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  if (!isOpen) return null;

  const charactersWithStories = characters.filter((c) => c.story && c.story.trim().length > 0);

  const handleRoll = () => {
    if (charactersWithStories.length === 0) return;
    setIsRolling(true);
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * charactersWithStories.length);
      setSelectedChar(charactersWithStories[randomIndex]);
      setIsRolling(false);
    }, 400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="random-roleplay-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-sm animate-fade-in select-none"
    >
      <VictorianBotanicalFrame className="w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 mb-2 rounded-[22px] bg-[#FFF3CC]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#FF6B9E] shrink-0" />
            <EditableTitle
              as="h2"
              value={titles.rpModalTitle}
              onSave={(val) => onUpdateTitle?.('rpModalTitle', val)}
              isEditable={canEdit}
              editLabel="tiêu đề Modal Random Roleplay"
              className="font-display font-bold text-lg text-[#5C3A2E]"
              renderDisplay={(val) => <span id="random-roleplay-title">{val}</span>}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminLoggedIn && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAddChar();
                }}
                className="px-3 py-1.5 rounded-2xl text-xs font-display font-bold bg-[#FFE885] hover:bg-[#ffdf5e] text-[#5C3A2E] flex items-center gap-1 cursor-pointer lineless-btn"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Đóng Random Roleplay"
              className="w-8 h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center lineless-btn cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-5 text-center">
          {charactersWithStories.length === 0 ? (
            <div className="py-8 space-y-3">
              <Sparkles className="w-8 h-8 mx-auto text-[#FF9EC7]" />
              <div className="flex justify-center">
                <EditableTitle
                  as="p"
                  value={titles.rpModalEmptyText}
                  onSave={(val) => onUpdateTitle?.('rpModalEmptyText', val)}
                  isEditable={canEdit}
                  editLabel="chữ trống Modal Random Roleplay"
                  className="font-display font-bold text-base text-[#5C3A2E]"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center">
                <EditableTitle
                  as="p"
                  value={titles.rpModalSubtitle}
                  onSave={(val) => onUpdateTitle?.('rpModalSubtitle', val)}
                  isEditable={canEdit}
                  editLabel="phụ đề Modal Random Roleplay"
                  className="text-xs font-handwriting font-semibold text-[#7A4B3A]"
                />
              </div>

              {selectedChar ? (
                <div className="p-5 rounded-[26px] bg-[#FFFDF9] text-left space-y-3 lineless-card animate-fade-in">
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-2xl bg-[#FFE8F3]">
                    <EditableTitle
                      value={titles.rpModalResultBadge}
                      onSave={(val) => onUpdateTitle?.('rpModalResultBadge', val)}
                      isEditable={canEdit}
                      editLabel="nhãn Kết Quả Bốc Thăm"
                      className="text-[11px] uppercase tracking-wider font-display font-bold text-[#C9366F]"
                    />
                    <span className="text-sm">🍬</span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-2xl text-[#5C3A2E]">
                      {selectedChar.name}
                    </h3>
                    {selectedChar.tags && selectedChar.tags.length > 0 && (
                      <div className="text-[11px] font-handwriting text-[#7A4B3A] mt-0.5">
                        {selectedChar.tags.map((t) => `#${t}`).join(' · ')}
                      </div>
                    )}
                  </div>
                  <p className="font-body text-xs sm:text-sm line-clamp-4 italic text-[#5C3A2E] leading-relaxed">
                    “{selectedChar.story}”
                  </p>
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    <div className="flex-1 inline-flex items-center gap-1">
                      <button
                        onClick={handleRoll}
                        className="flex-1 py-2.5 rounded-2xl text-xs font-display font-bold bg-[#FFE885] hover:bg-[#ffdf5e] text-[#5C3A2E] flex items-center justify-center gap-1.5 cursor-pointer lineless-btn"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>{titles.rpModalRerollBtn}</span>
                      </button>
                      <EditableTitle
                        iconOnly
                        value={titles.rpModalRerollBtn}
                        onSave={(val) => onUpdateTitle?.('rpModalRerollBtn', val)}
                        isEditable={canEdit}
                        editLabel="chữ nút Quay lại"
                      />
                    </div>
                    <div className="flex-1 inline-flex items-center gap-1">
                      <button
                        onClick={() => {
                          onClose();
                          onOpenStoryDetail(selectedChar);
                        }}
                        className="flex-1 py-2.5 rounded-2xl text-xs font-display font-bold bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] flex items-center justify-center gap-1.5 cursor-pointer lineless-btn"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{titles.rpModalReadBtn}</span>
                      </button>
                      <EditableTitle
                        iconOnly
                        value={titles.rpModalReadBtn}
                        onSave={(val) => onUpdateTitle?.('rpModalReadBtn', val)}
                        isEditable={canEdit}
                        editLabel="chữ nút Đọc đầy đủ"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-[26px] bg-[#FFF5F7] text-center lineless-card">
                  <Sparkles className="w-10 h-10 mx-auto mb-3 text-[#FF9EC7]" />
                  <div className="flex justify-center mb-3">
                    <EditableTitle
                      as="p"
                      value={titles.rpModalWaitingTitle}
                      onSave={(val) => onUpdateTitle?.('rpModalWaitingTitle', val)}
                      isEditable={canEdit}
                      editLabel="tiêu đề hộp kịch bản chờ mở"
                      className="font-display font-bold text-lg text-[#5C3A2E]"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={handleRoll}
                      disabled={isRolling}
                      className="px-6 py-3 rounded-2xl bg-[#FFB6D9] hover:bg-[#FF9EC7] text-[#5C3A2E] text-xs font-display font-bold inline-flex items-center gap-2 cursor-pointer lineless-btn"
                    >
                      <Shuffle className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
                      <span>{titles.rpModalRollBtn}</span>
                    </button>
                    <EditableTitle
                      iconOnly
                      value={titles.rpModalRollBtn}
                      onSave={(val) => onUpdateTitle?.('rpModalRollBtn', val)}
                      isEditable={canEdit}
                      editLabel="chữ nút Quay Gacha Ngay"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </VictorianBotanicalFrame>
    </div>
  );
};
