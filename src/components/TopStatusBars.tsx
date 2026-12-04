import React, { useState } from 'react';
import { Megaphone, Edit3, Check, X } from 'lucide-react';
import { PlaylistItem, ThemeMode } from '../types';

interface TopStatusBarsProps {
  currentSong?: PlaylistItem | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onNextSong?: () => void;
  announcement: string;
  onUpdateAnnouncement: (text: string) => void;
  isAdminLoggedIn: boolean;
  onOpenAddMusic?: () => void;
  theme: ThemeMode;
  songCountdown?: number;
}

/**
 * Announcement Bar:
 * Styled as an elegant, softly rounded frosted glass oval pill bar
 * adhering to the Impressionist Water Lilies palette.
 */
export const TopStatusBars: React.FC<TopStatusBarsProps> = ({
  announcement,
  onUpdateAnnouncement,
  isAdminLoggedIn,
  theme,
}) => {
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(announcement);

  const isDark = theme === 'dark';

  const handleSaveNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeDraft.trim()) return;
    onUpdateAnnouncement(noticeDraft.trim());
    setIsEditingNotice(false);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-1.5 select-none">
      <div
        className={`relative overflow-hidden rounded-full border px-4 py-2.5 flex items-center justify-between gap-2.5 transition-colors duration-300 shadow-xs ${
          isDark
            ? 'bg-[#0f172a]/95 border-[#A5C4D4]/30 text-[#E2EDF8] shadow-[0_4px_16px_rgba(2,6,23,0.4)]'
            : 'bg-[#f5f7fa]/95 border-[#3B526D]/20 text-[#2C4A6F] shadow-[0_4px_16px_rgba(44,74,111,0.06)]'
        }`}
      >
        {/* Hairline inner highlight ring */}
        <div
          className={`absolute inset-0.5 rounded-full pointer-events-none border ${
            isDark ? 'border-[#A5C4D4]/15' : 'border-[#3B526D]/10'
          }`}
        />

        <div className="flex items-center gap-2 overflow-hidden flex-1 sm:px-2 relative z-10">
          <span
            className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-clean font-bold uppercase tracking-wider shrink-0 ${
              isDark ? 'text-[#A5C4D4]' : 'text-[#2C4A6F]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Thông báo:</span>
          </span>

          {isEditingNotice ? (
            <form onSubmit={handleSaveNotice} className="flex-1 flex items-center gap-1.5">
              <input
                type="text"
                value={noticeDraft}
                onChange={(e) => setNoticeDraft(e.target.value)}
                placeholder="Nhập thông báo mới..."
                className={`flex-1 px-3 py-1 rounded-full text-xs font-clean outline-none border ${
                  isDark
                    ? 'bg-[#16273e] border-[#A5C4D4] text-[#E2EDF8]'
                    : 'bg-white border-[#2C4A6F] text-[#2C4A6F]'
                }`}
                autoFocus
              />
              <button
                type="submit"
                className="p-1 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                title="Lưu thông báo"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoticeDraft(announcement);
                  setIsEditingNotice(false);
                }}
                className="p-1 rounded-full bg-gray-500 text-white hover:bg-gray-600 cursor-pointer"
                title="Hủy"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <span
              className={`font-serif italic text-xs sm:text-sm truncate opacity-90 ${
                isDark ? 'text-[#E2EDF8]' : 'text-[#2C4A6F]'
              }`}
            >
              {announcement || 'Cửa tiệm cá cảnh của em Seally - Chúc bạn một ngày êm ả.'}
            </span>
          )}
        </div>

        {/* Only Admin sees Edit Notice button */}
        {isAdminLoggedIn && !isEditingNotice && (
          <button
            onClick={() => {
              setNoticeDraft(announcement);
              setIsEditingNotice(true);
            }}
            title="Admin: Chỉnh sửa thông báo này"
            aria-label="Admin sửa thông báo"
            className={`px-3 py-1 rounded-full text-[11px] font-clean font-semibold flex items-center gap-1 shrink-0 transition-colors cursor-pointer border relative z-10 ${
              isDark
                ? 'border-[#A5C4D4]/35 text-[#E2EDF8] hover:bg-[#16273e]'
                : 'border-[#3B526D]/25 text-[#2C4A6F] hover:bg-[#e2edf8]'
            }`}
          >
            <Edit3 className="w-3 h-3" />
            <span className="hidden sm:inline">Sửa thông báo</span>
          </button>
        )}
      </div>
    </div>
  );
};
