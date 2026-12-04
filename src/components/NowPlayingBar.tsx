import React from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, ExternalLink, ListMusic, Sparkles, Volume2 } from 'lucide-react';
import { PlaylistItem, ThemeMode } from '../types';
import { formatTime, hasValidPreview } from '../utils/logic';

interface NowPlayingBarProps {
  currentSong: PlaylistItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onNextSong: () => void;
  onPrevSong: () => void;
  onSeek: (time: number) => void;
  onOpenFullPlaylist: () => void;
  theme: ThemeMode;
  statusNotice?: string | null;
}

export const NowPlayingBar: React.FC<NowPlayingBarProps> = ({
  currentSong,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onNextSong,
  onPrevSong,
  onSeek,
  onOpenFullPlaylist,
  theme,
  statusNotice,
}) => {
  const isDark = theme === 'dark';
  const hasPreview = hasValidPreview(currentSong);

  const fallbackLyric =
    '“everybody falling in love, i’m falling behind ~ chào mừng bạn đến với thuỷ cung của Seal 🐚”';
  const lyricsText = currentSong?.lyrics?.trim() ? currentSong.lyrics : fallbackLyric;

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

  return (
    <section className="w-full max-w-4xl mx-auto px-4 mt-2 mb-6">
      {/* Victorian Ornamental Preview Player Container */}
      <div
        className={`relative rounded-[22px] border p-4 transition-all duration-300 shadow-md ${
          isDark
            ? 'bg-[#101b2d]/90 border-[#789CC5]/40 text-[#FFFDF7]'
            : 'bg-[#FFFDF7]/95 border-[#789CC5]/50 text-[#19283E]'
        }`}
      >
        {/* Subtle decorative floral corners */}
        <div className="absolute top-2 left-3 text-[10px] text-[#789CC5]/50 select-none pointer-events-none">
          𝜗ৎ
        </div>
        <div className="absolute top-2 right-3 text-[10px] text-[#789CC5]/50 select-none pointer-events-none">
          𝜗ৎ
        </div>

        {/* Main Flex Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left: Player Controls & Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {/* Prev Track Button */}
            <button
              onClick={onPrevSong}
              aria-label="Bài trước đó"
              title="Bài trước đó"
              className="p-2 rounded-full border border-[#789CC5]/30 hover:border-[#789CC5] hover:bg-[#789CC5]/10 shrink-0 transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 text-[#789CC5]" />
            </button>

            {/* Play/Pause Button */}
            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc preview'}
              className="w-10 h-10 rounded-full bg-[#789CC5] text-white flex items-center justify-center shrink-0 hover:bg-[#658cb8] transition-transform active:scale-95 cursor-pointer shadow-sm"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 translate-x-0.5" />
              )}
            </button>

            {/* Next Track Button */}
            <button
              onClick={onNextSong}
              aria-label="Chuyển sang bài tiếp theo"
              title="Chuyển sang bài tiếp theo"
              className="p-2 rounded-full border border-[#789CC5]/30 hover:border-[#789CC5] hover:bg-[#789CC5]/10 shrink-0 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 text-[#789CC5]" />
            </button>

            {/* Track Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-sans-clean tracking-wider font-semibold text-[#789CC5] flex items-center gap-1">
                  <Music className="w-3 h-3" />
                  <span>Đang phát:</span>
                </span>
                {hasPreview ? (
                  <span className="text-[9px] font-sans-clean font-semibold px-2 py-0.5 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    30s Preview
                  </span>
                ) : (
                  <span className="text-[9px] font-sans-clean px-2 py-0.5 rounded-full bg-amber-950/40 border border-amber-500/30 text-amber-300">
                    Đang tìm preview...
                  </span>
                )}
                {isPlaying && (
                  <span className="flex items-end gap-0.5 h-2.5">
                    <span className="w-0.5 h-2.5 bg-[#789CC5] animate-pulse" />
                    <span className="w-0.5 h-1.5 bg-[#789CC5] animate-pulse delay-100" />
                    <span className="w-0.5 h-3 bg-[#789CC5] animate-pulse delay-200" />
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1.5 truncate mt-0.5">
                <span className="font-serif font-semibold text-base sm:text-lg tracking-wide truncate">
                  {currentSong ? currentSong.title : 'Chưa chọn bài hát'}
                </span>
                {currentSong?.artist && (
                  <span
                    className={`font-serif italic text-xs sm:text-sm truncate ${
                      isDark ? 'text-[#B8D5F0]/80' : 'text-[#506e90]'
                    }`}
                  >
                    — {currentSong.artist}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: "VIEW FULL PLAYLIST" Button */}
          <div className="flex items-center gap-2 self-end md:self-center shrink-0">
            {currentSong?.url && (
              <a
                href={currentSong.url}
                target="_blank"
                rel="noreferrer"
                title="Mở bài hát trên Spotify để nghe bản đầy đủ"
                className="hidden sm:inline-flex items-center gap-1 text-xs text-[#789CC5] hover:underline px-2.5 py-1.5 rounded-full border border-[#789CC5]/30 hover:border-[#789CC5]"
              >
                <span>Mở Spotify</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            <button
              onClick={onOpenFullPlaylist}
              className="px-4 py-2 rounded-full bg-[#789CC5] text-white text-xs sm:text-sm font-serif font-semibold tracking-wide flex items-center gap-1.5 hover:bg-[#658cb8] hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm"
            >
              <ListMusic className="w-4 h-4" />
              <span>VIEW FULL PLAYLIST</span>
            </button>
          </div>
        </div>

        {/* Playback Progress Bar */}
        <div className="mt-3 pt-2">
          <div
            onClick={handleProgressBarClick}
            role="slider"
            aria-valuemin={0}
            aria-valuemax={duration || 30}
            aria-valuenow={currentTime}
            aria-label="Thanh tiến trình bài hát"
            tabIndex={0}
            className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden cursor-pointer relative group"
          >
            <div
              className="h-full bg-[#789CC5] transition-all duration-150 rounded-full group-hover:bg-[#658cb8]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] font-mono mt-1 text-[#789CC5]">
            <span>{formatTime(currentTime)}</span>
            <span className="text-[10px] font-sans-clean opacity-70">
              {statusNotice || 'Bản xem trước 30 giây · Tự động chuyển bài'}
            </span>
            <span>{formatTime(duration || 30)}</span>
          </div>
        </div>

        {/* Memorable Lyric Excerpt Bar with Marquee / Subtle Styling */}
        <div
          className={`mt-2 pt-2 border-t flex items-center gap-2 text-xs font-serif italic ${
            isDark
              ? 'border-[#789CC5]/20 text-[#DCE9F5]/90'
              : 'border-[#789CC5]/25 text-[#19283E]/85'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#789CC5] shrink-0" />
          <div className="overflow-hidden relative w-full h-5 flex items-center">
            <div className="animate-marquee whitespace-nowrap pl-2">
              <span>{lyricsText}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
