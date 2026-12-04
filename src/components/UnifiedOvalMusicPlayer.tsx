import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shuffle,
  ListMusic,
  Music,
  ExternalLink,
} from 'lucide-react';
import { PlaylistItem, ThemeMode } from '../types';
import { formatTime, hasValidPreview } from '../utils/logic';

interface UnifiedOvalMusicPlayerProps {
  currentSong: PlaylistItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onNextSong: () => void;
  onPrevSong: () => void;
  onShuffle: () => void;
  onSeek: (time: number) => void;
  onOpenFullPlaylist: () => void;
  theme: ThemeMode;
  statusNotice?: string | null;
}

export const UnifiedOvalMusicPlayer: React.FC<UnifiedOvalMusicPlayerProps> = ({
  currentSong,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onNextSong,
  onPrevSong,
  onShuffle,
  onSeek,
  onOpenFullPlaylist,
  theme,
  statusNotice,
}) => {
  const isDark = theme === 'dark';
  const hasPreview = hasValidPreview(currentSong);
  const [isShufflingAnim, setIsShufflingAnim] = useState(false);

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    if (width > 0 && duration > 0) {
      const newTime = (clickX / width) * duration;
      onSeek(newTime);
    }
  };

  const handleShuffleClick = () => {
    setIsShufflingAnim(true);
    onShuffle();
    setTimeout(() => setIsShufflingAnim(false), 500);
  };

  return (
    <section className="w-full max-w-4xl mx-auto px-4 my-3 select-none">
      {/* 
        ONE CONTINUOUS HORIZONTALLY ELONGATED OVAL MUSIC PLAYER
        Impressionist Water Lilies glass aesthetic
      */}
      <div
        className={`relative overflow-hidden rounded-[36px] sm:rounded-full border px-4 sm:px-6 py-3.5 sm:py-4 transition-colors duration-300 shadow-md ${
          isDark
            ? 'bg-[#0f172a]/95 border-[#A5C4D4]/35 text-[#E2EDF8] shadow-[0_8px_30px_rgba(2,6,23,0.55)]'
            : 'bg-[#f5f7fa]/95 border-[#3B526D]/25 text-[#2C4A6F] shadow-[0_8px_25px_rgba(44,74,111,0.08)]'
        }`}
      >
        {/* Hairline inner highlight ring */}
        <div
          className={`absolute inset-1 rounded-[32px] sm:rounded-full pointer-events-none border ${
            isDark ? 'border-[#A5C4D4]/15' : 'border-[#3B526D]/10'
          }`}
        />

        {/* Top/Main Row: Controls, Song Info, and Action Pills */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left Cluster: Prev, Play/Pause, Next */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Previous Track Button */}
            <button
              onClick={onPrevSong}
              aria-label="Bài trước đó"
              className={`p-2 rounded-full border transition-all duration-200 active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-[#16273e] hover:bg-[#1f3755] border-[#A5C4D4]/35 text-[#E2EDF8]'
                  : 'bg-[#e2edf8] hover:bg-[#d6e5f3] border-[#3B526D]/30 text-[#2C4A6F]'
              }`}
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            {/* Play / Pause Button */}
            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-md cursor-pointer active:scale-95 border ${
                isDark
                  ? 'bg-[#A5C4D4] text-[#0a1424] border-white/20 hover:bg-[#c2dbeb]'
                  : 'bg-[#2C4A6F] text-white border-[#3B526D]/40 hover:bg-[#1e3552]'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            {/* Next Track Button */}
            <button
              onClick={onNextSong}
              aria-label="Bài tiếp theo"
              className={`p-2 rounded-full border transition-all duration-200 active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-[#16273e] hover:bg-[#1f3755] border-[#A5C4D4]/35 text-[#E2EDF8]'
                  : 'bg-[#e2edf8] hover:bg-[#d6e5f3] border-[#3B526D]/30 text-[#2C4A6F]'
              }`}
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>

          {/* Center Cluster: Current Song Title & Artist + Now Playing Badge */}
          <div className="flex-1 min-w-0 px-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-clean font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                <Music className="w-3 h-3" />
                <span>Đang phát</span>
              </span>
              {hasPreview ? (
                <span className={`text-[10px] font-clean italic ${isDark ? 'text-[#94b8cc]' : 'text-[#476282]'}`}>
                  Audio Preview (30s)
                </span>
              ) : (
                <span className="text-[10px] font-clean italic text-amber-300">
                  Không có audio preview
                </span>
              )}
            </div>

            {/* Song Title & Artist in signature serif */}
            <div className="flex items-baseline gap-2 truncate mt-0.5">
              <span className="font-editorial text-base sm:text-lg font-bold tracking-wide truncate">
                {currentSong ? currentSong.title : 'Chưa chọn bài hát'}
              </span>
              {currentSong?.artist && (
                <span
                  className={`font-vintage italic text-xs sm:text-sm truncate ${
                    isDark ? 'text-[#94b8cc]' : 'text-[#476282]'
                  }`}
                >
                  — {currentSong.artist}
                </span>
              )}
            </div>
          </div>

          {/* Right Cluster: Action Pill Buttons (Random + View Full Playlist) */}
          <div className="flex items-center gap-2 self-start md:self-center shrink-0 flex-wrap">
            {/* Random / Shuffle Button */}
            <button
              onClick={handleShuffleClick}
              title="Phát ngẫu nhiên (Shuffle)"
              aria-label="Phát ngẫu nhiên danh sách nhạc"
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-clean font-semibold tracking-wide flex items-center gap-1.5 transition-all duration-200 active:scale-95 cursor-pointer border ${
                isDark
                  ? 'bg-[#16273e] hover:bg-[#1f3755] border-[#A5C4D4]/35 text-[#E2EDF8]'
                  : 'bg-[#e2edf8] hover:bg-[#d6e5f3] border-[#3B526D]/30 text-[#2C4A6F]'
              }`}
            >
              <Shuffle
                className={`w-3.5 h-3.5 ${
                  isShufflingAnim ? 'animate-spin' : ''
                } ${isDark ? 'text-[#A5C4D4]' : 'text-[#2C4A6F]'}`}
              />
              <span>Random</span>
            </button>

            {/* View Full Playlist Button */}
            <button
              onClick={onOpenFullPlaylist}
              title="Mở toàn bộ danh sách phát"
              aria-label="Mở danh sách nhạc đầy đủ"
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-clean font-semibold tracking-wide flex items-center gap-1.5 transition-all duration-200 active:scale-95 cursor-pointer border ${
                isDark
                  ? 'bg-[#1b2f4c] hover:bg-[#25426c] border-[#A5C4D4]/40 text-[#E2EDF8] shadow-xs'
                  : 'bg-[#2C4A6F] hover:bg-[#1e3552] border-transparent text-[#f5f7fa] shadow-xs'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span>View Full Playlist</span>
            </button>

            {/* Spotify External Track Link */}
            {currentSong?.url && (
              <a
                href={currentSong.url}
                target="_blank"
                rel="noreferrer"
                title="Mở trên Spotify"
                aria-label="Mở bài trên Spotify để nghe bản đầy đủ"
                className={`p-1.5 rounded-full transition-colors border ${
                  isDark
                    ? 'border-[#A5C4D4]/25 hover:border-[#A5C4D4] text-[#A5C4D4]'
                    : 'border-[#3B526D]/25 hover:border-[#2C4A6F] text-[#2C4A6F]'
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Integrated Progress Bar & Playback Time directly inside the single bar */}
        <div className="relative z-10 mt-2.5 pt-2 border-t border-current/10">
          <div
            onClick={handleProgressBarClick}
            className={`w-full h-2 rounded-full overflow-hidden cursor-pointer relative group transition-all ${
              isDark ? 'bg-white/10 hover:h-2.5' : 'bg-[#2C4A6F]/15 hover:h-2.5'
            }`}
            role="slider"
            aria-label="Thanh tiến trình bài hát"
            aria-valuenow={currentTime}
            aria-valuemin={0}
            aria-valuemax={duration || 30}
          >
            <div
              className={`h-full transition-all duration-150 rounded-full relative ${
                isDark ? 'bg-[#A5C4D4]' : 'bg-[#2C4A6F]'
              }`}
              style={{ width: `${progressPercent}%` }}
            >
              <div
                className={`absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-xs opacity-0 group-hover:opacity-100 transition-opacity border ${
                  isDark ? 'border-[#A5C4D4]' : 'border-[#2C4A6F]'
                }`}
              />
            </div>
          </div>

          {/* Time & Playback status */}
          <div className="flex items-center justify-between text-[11px] font-clean font-medium mt-1">
            <span className={`font-mono text-[10px] ${isDark ? 'text-[#94b8cc]' : 'text-[#476282]'}`}>
              {formatTime(currentTime)}
            </span>

            <span className={`font-vintage italic text-xs ${isDark ? 'text-[#A5C4D4]' : 'text-[#2C4A6F]'}`}>
              {currentSong ? `Đang phát: ${currentSong.title}` : 'Kho nhạc tiệm cá'}
            </span>

            <span className={`font-mono text-[10px] ${isDark ? 'text-[#94b8cc]' : 'text-[#476282]'}`}>
              {formatTime(duration || 30)}
            </span>
          </div>

          {/* Notice for preview skip if any */}
          {statusNotice && (
            <div className="mt-1 text-center">
              <span className="text-[10px] font-clean text-amber-300 italic animate-pulse">
                {statusNotice}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
