import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Volume2, VolumeX, Repeat, AlertCircle, ExternalLink } from 'lucide-react';
import { PlaylistItem, ThemeMode } from '../types';
import { calculateNextSongIndex, isSpotifyUrl, getSpotifyEmbedUrl } from '../utils/logic';

interface AudioPlayerEngineProps {
  title: string;
  songs: PlaylistItem[];
  theme: ThemeMode;
  isFloating?: boolean;
  onClose?: () => void;
}

export const AudioPlayerEngine: React.FC<AudioPlayerEngineProps> = ({
  title,
  songs,
  theme,
  isFloating = false,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [remainingTime, setRemainingTime] = useState(30); // 30s auto-switch
  const [isLooping, setIsLooping] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const failedTracksRef = useRef<Set<string>>(new Set());

  const currentSong = songs[currentIndex];
  const isDark = theme === 'dark';
  const isCurrentSpotify = currentSong ? isSpotifyUrl(currentSong.url) : false;

  // Handle advancing to next song
  const handleNext = useCallback(() => {
    if (songs.length === 0) return;
    const nextIdx = calculateNextSongIndex(currentIndex, songs.length, isLooping);
    
    // Check if we looped back and all tracks failed
    if (failedTracksRef.current.size >= songs.length) {
      setIsPlaying(false);
      setErrorNotice('Tất cả các bài hát đều không thể phát được.');
      return;
    }

    setCurrentIndex(nextIdx);
    setRemainingTime(30);
  }, [currentIndex, songs.length, isLooping]);

  // Audio error handler to prevent infinite loop
  const handleAudioError = () => {
    if (!currentSong) return;
    // Don't treat Spotify tracks as audio errors since they are handled via Spotify Embed
    if (isSpotifyUrl(currentSong.url)) return;

    failedTracksRef.current.add(currentSong.url);
    setErrorNotice(`Không thể phát "${currentSong.title}". Đang chuyển bài...`);

    // Advance after brief pause
    setTimeout(() => {
      setErrorNotice(null);
      handleNext();
    }, 1200);
  };

  // 30-second timer countdown logic:
  // When isPlaying is true, countdown each second.
  // When pause, timer stops and retains remainingTime!
  useEffect(() => {
    if (!isPlaying || songs.length === 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          handleNext();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, handleNext, songs.length]);

  // Sync actual HTML audio playback (only for direct audio files, not Spotify)
  useEffect(() => {
    if (!audioRef.current || !currentSong) return;

    if (isCurrentSpotify) {
      audioRef.current.pause();
      return;
    }

    if (isPlaying) {
      audioRef.current.src = currentSong.url;
      audioRef.current.play().catch(() => {
        // Autoplay may be restricted until user interacts
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, currentIndex, currentSong, isCurrentSpotify]);

  const togglePlay = () => {
    if (songs.length === 0) return;
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  if (songs.length === 0) {
    return (
      <div
        className={`p-4 rounded-2xl border text-center font-serif text-xs ${
          isDark
            ? 'bg-[#19283E]/60 border-[#789CC5]/30 text-[#DCE9F5]'
            : 'bg-[#DCE9F5]/40 border-[#789CC5]/40 text-[#19283E]'
        }`}
      >
        <p className="font-semibold mb-1">{title}</p>
        <p className="opacity-70">
          Hiện chưa có bài hát nào được thêm. Quản trị viên có thể thêm bài hát trong phần Admin.
        </p>
      </div>
    );
  }

  // Floating Pill version (like in the user screenshot!)
  if (isFloating) {
    return (
      <div
        className={`fixed bottom-4 right-4 z-40 rounded-full border shadow-xl px-3.5 py-2 flex items-center gap-2.5 transition-colors select-none ${
          isDark
            ? 'bg-[#101b2d]/95 border-[#789CC5]/40 text-[#FFFDF7]'
            : 'bg-[#FFFDF7]/95 border-[#789CC5]/50 text-[#19283E]'
        }`}
      >
        <audio
          ref={audioRef}
          onEnded={handleNext}
          onError={handleAudioError}
          preload="metadata"
        />

        <button
          onClick={togglePlay}
          aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
          className="w-7 h-7 rounded-full bg-[#789CC5] text-white flex items-center justify-center hover:bg-[#658cb8] transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 translate-x-0.5" />}
        </button>

        <div className="flex flex-col max-w-[140px] sm:max-w-[180px]">
          <span className="text-[10px] font-sans-clean text-[#789CC5] uppercase tracking-wider flex items-center gap-1">
            <span>♫ {isPlaying ? 'Đang phát' : 'Tạm dừng'}</span>
            <span className="font-mono text-[9px]">({remainingTime}s)</span>
          </span>
          <span className="font-serif text-xs font-semibold truncate">
            {currentSong ? currentSong.title : 'Chưa chọn'}
          </span>
        </div>

        <button
          onClick={handleNext}
          aria-label="Chuyển bài tiếp theo"
          className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <SkipForward className="w-4 h-4 text-[#789CC5]" />
        </button>
      </div>
    );
  }

  // Full Player Card version
  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        isDark
          ? 'bg-[#132238]/70 border-[#789CC5]/30 text-[#FFFDF7]'
          : 'bg-[#FFFDF7] border-[#789CC5]/40 text-[#19283E]'
      }`}
    >
      <audio
        ref={audioRef}
        onEnded={handleNext}
        onError={handleAudioError}
        preload="metadata"
      />

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-sans-clean text-[#789CC5]">
            {title}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#789CC5]/20 text-[#789CC5]">
            30s Auto · {remainingTime}s
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsLooping(!isLooping)}
            title={isLooping ? 'Đang lặp danh sách' : 'Không lặp'}
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              isLooping ? 'text-[#789CC5]' : 'opacity-40 hover:opacity-100'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleMute}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {errorNotice && (
        <div className="mb-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-serif flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      {/* Current song info & 30s progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-sm sm:text-base font-semibold truncate">
            {currentSong?.title}
          </h4>
          {isCurrentSpotify && (
            <span className="text-[10px] font-sans-clean text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 font-semibold ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Spotify
            </span>
          )}
        </div>
        {currentSong?.artist && (
          <p className="text-xs font-serif opacity-75 truncate">{currentSong.artist}</p>
        )}

        {/* If Spotify URL: Render Spotify Embed Player directly */}
        {isCurrentSpotify && currentSong ? (
          <div className="mt-2.5 overflow-hidden rounded-xl border border-[#789CC5]/30 bg-black/20">
            <iframe
              src={getSpotifyEmbedUrl(currentSong.url) || ''}
              width="100%"
              height="80"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl w-full"
              title={`Spotify: ${currentSong.title}`}
            />
            <div className="px-3 py-1 flex items-center justify-between text-[11px] font-sans-clean bg-black/10">
              <span className="text-emerald-400 text-[10px] font-serif">
                Nhấn Play trên thanh Spotify để nghe nhạc trực tiếp
              </span>
              <a
                href={currentSong.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#789CC5] hover:underline flex items-center gap-1 font-serif text-[10px]"
              >
                <span>Mở Spotify</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="w-full bg-[#789CC5]/20 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#789CC5] h-full transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${((30 - remainingTime) / 30) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] font-sans-clean opacity-60">
          Bài {currentIndex + 1} / {songs.length}
        </span>
        <div className="flex items-center gap-2">
          {!isCurrentSpotify && (
            <button
              onClick={togglePlay}
              className="px-4 py-1.5 rounded-full bg-[#789CC5] text-white text-xs font-serif flex items-center gap-1.5 hover:bg-[#658cb8] transition-colors cursor-pointer shadow-xs"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Phát nhạc (30s)</span>
                </>
              )}
            </button>
          )}
          <button
            onClick={handleNext}
            className="p-1.5 rounded-full border border-[#789CC5]/40 hover:bg-[#789CC5]/10 transition-colors cursor-pointer flex items-center gap-1 px-3 text-xs font-serif"
            title="Bài tiếp theo"
          >
            <span>Tiếp theo</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
