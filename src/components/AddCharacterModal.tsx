import React, { useState } from 'react';
import { X, UserPlus, Link2, BookOpen } from 'lucide-react';
import { Character, ThemeMode } from '../types';
import { validateCharacterInput, normalizeTagsList } from '../utils/logic';

interface AddCharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (charData: Omit<Character, 'id' | 'likes' | 'comments' | 'createdAt'>) => void;
  defaultTags?: string[];
  theme?: ThemeMode;
}

export const AddCharacterModal: React.FC<AddCharacterModalProps> = ({
  isOpen,
  onClose,
  onSave,
  defaultTags = ['fantasy', 'hiện đại', 'GL', 'Âu cổ'],
}) => {
  const [name, setName] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState('');
  const [description, setDescription] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [googleAiUrl, setGoogleAiUrl] = useState('');
  const [storyUrl, setStoryUrl] = useState('');
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleTagSelection = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCharacterInput(name, storyUrl, googleAiUrl);
    if (!validation.valid) {
      setErrorNotice(validation.error || 'Dữ liệu không hợp lệ');
      return;
    }

    const extraTags = customTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const mergedTags = normalizeTagsList([...selectedTags, ...extraTags]);
    const cleanStoryUrl = storyUrl.trim();
    const cleanGoogleAiUrl = googleAiUrl.trim();
    const cleanDescription = description.trim();
    const cleanAdminNote = adminNote.trim().slice(0, 300);

    onSave({
      name: name.trim(),
      tags: mergedTags,
      description: cleanDescription || undefined,
      adminNote: cleanAdminNote || undefined,
      googleAiUrl: cleanGoogleAiUrl || undefined,
      storyUrl: cleanStoryUrl || undefined,
      story: cleanStoryUrl || cleanDescription || '',
    });

    setName('');
    setSelectedTags([]);
    setCustomTags('');
    setDescription('');
    setAdminNote('');
    setGoogleAiUrl('');
    setStoryUrl('');
    setErrorNotice(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-char-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-sm animate-fade-in select-none overflow-y-auto"
    >
      <div className="relative w-full max-w-lg rounded-[32px] bg-[#FFFDF9] text-[#5C3A2E] lineless-window my-auto max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#D4F5E6]">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#5C3A2E]" />
            <h2 id="add-char-title" className="font-display font-bold text-sm tracking-wide uppercase">
              THÊM NHÂN VẬT MỚI
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center lineless-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 bg-striped-stars overflow-y-auto">
          {errorNotice && (
            <div className="p-3 mb-4 rounded-2xl bg-[#FFE3EC] text-[#C93638] text-xs font-semibold lineless-card">
              {errorNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Mô tả nhỏ đặt trên tên nhân vật */}
            <div>
              <label
                htmlFor="char-desc-input"
                className="block text-xs uppercase tracking-wider font-display font-bold mb-1"
              >
                1. Mô tả nhỏ (hiển thị chữ nhỏ trên tên nhân vật)
              </label>
              <input
                id="char-desc-input"
                type="text"
                maxLength={300}
                placeholder="VD: user hoá kiếp sóc bay, chan t điii..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6] select-text"
              />
            </div>

            {/* 2. Tên nhân vật */}
            <div>
              <label
                htmlFor="char-name-input"
                className="block text-xs uppercase tracking-wider font-display font-bold mb-1"
              >
                2. Tên nhân vật *
              </label>
              <input
                id="char-name-input"
                type="text"
                placeholder="Ví dụ: Sirius, Lyra, Seally..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs sm:text-sm font-body outline-none lineless-btn focus:ring-2 focus:ring-[#FF9EC7]"
                required
                autoFocus
              />
            </div>

            {/* 3. Tags */}
            <div>
              <label
                htmlFor="char-custom-tags-input"
                className="block text-xs uppercase tracking-wider font-display font-bold mb-1.5"
              >
                3. Tags
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {defaultTags.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTagSelection(tag)}
                      className={`px-3 py-1 rounded-2xl text-xs font-display font-bold cursor-pointer transition-all lineless-btn ${
                        active
                          ? 'bg-[#FFB6D9] text-[#5C3A2E]'
                          : 'bg-[#FFFDF9] text-[#7A4B3A] hover:bg-[#FFE8F3]'
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
              <input
                id="char-custom-tags-input"
                type="text"
                placeholder="Hoặc thêm tag khác (cách nhau bằng dấu phẩy)"
                value={customTags}
                onChange={(e) => setCustomTags(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl bg-[#FFFDF9] text-xs font-body outline-none lineless-btn focus:ring-2 focus:ring-[#FF9EC7]"
              />
            </div>

            {/* 4. Link GG AI */}
            <div>
              <label
                htmlFor="char-ggai-input"
                className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-display font-bold mb-1"
              >
                <Link2 className="w-3.5 h-3.5 text-[#367ADF]" />
                <span>4. Link GG AI (Bot nhân vật)</span>
              </label>
              <input
                id="char-ggai-input"
                type="url"
                placeholder="https://aistudio.google.com/..."
                value={googleAiUrl}
                onChange={(e) => setGoogleAiUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
              />
            </div>

            {/* 5. Link gắn cốt truyện */}
            <div>
              <label
                htmlFor="char-story-url-input"
                className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-display font-bold mb-1"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#3B7A62]" />
                <span>5. Link gắn cốt truyện</span>
              </label>
              <input
                id="char-story-url-input"
                type="url"
                placeholder="https://docs.google.com/... hoặc link đọc cốt truyện"
                value={storyUrl}
                onChange={(e) => setStoryUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body outline-none lineless-btn focus:ring-2 focus:ring-[#A8E6CF]"
              />
            </div>

            {/* 6. Lời nhắn (chỉ hiện lời nhắn, bỏ chữ Chủ trạm) */}
            <div>
              <label
                htmlFor="char-admin-note-input"
                className="block text-xs uppercase tracking-wider font-display font-bold mb-1"
              >
                6. Lời nhắn (tùy chọn — chỉ hiện lời nhắn ở thẻ)
              </label>
              <input
                id="char-admin-note-input"
                type="text"
                maxLength={300}
                placeholder="VD: sâu ciu, hàng bét seo lơ..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-xs font-body outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6] select-text"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFF5F7] text-xs font-display font-bold cursor-pointer lineless-btn"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] font-display font-bold text-xs lineless-btn cursor-pointer"
              >
                Lưu nhân vật
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
