import React, { useState, useMemo } from 'react';
import {
  X,
  Music,
  Search,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  ExternalLink,
  Volume2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PlaylistItem, CustomPlaylist, SiteTitles, ThemeMode } from '../types';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import { formatTime, hasValidPreview } from '../utils/logic';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';
import { EditableTitle } from './EditableTitle';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlists: CustomPlaylist[];
  webMusic: PlaylistItem[];
  currentSongIndex: number;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  onTogglePlay: () => void;
  onSelectSong: (index: number) => void;
  onNextSong: () => void;
  onPrevSong: () => void;
  onSeek?: (time: number) => void;
  theme?: ThemeMode;
  onOpenAdminPlaylist?: () => void;
  onDeleteSong?: (songId: string) => void;
  isAdminLoggedIn: boolean;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  playlists,
  webMusic,
  currentSongIndex,
  isPlaying,
  currentTime = 0,
  duration = 30,
  onTogglePlay,
  onSelectSong,
  onNextSong,
  onPrevSong,
  onSeek,
  onOpenAdminPlaylist,
  onDeleteSong,
  isAdminLoggedIn,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isEditMode && onUpdateTitle);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('web_music');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const currentSongsList: PlaylistItem[] = useMemo(() => {
    if (selectedPlaylistId === 'web_music') return webMusic;
    const pl = playlists.find((p) => p.id === selectedPlaylistId);
    return pl ? pl.songs : [];
  }, [selectedPlaylistId, webMusic, playlists]);

  const filteredSongs = useMemo(() => {
    if (!searchQuery.trim()) return currentSongsList;
    const query = searchQuery.toLowerCase().trim();
    return currentSongsList.filter(
      (song) =>
        song.title.toLowerCase().includes(query) ||
        (song.artist && song.artist.toLowerCase().includes(query))
    );
  }, [currentSongsList, searchQuery]);

  if (!isOpen) return null;

  const currentSong = webMusic[currentSongIndex];
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    if (width > 0 && duration > 0) {
      onSeek((clickX / width) * duration);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#5C3A2E]/35 backdrop-blur-sm animate-fade-in select-none"
    >
      <VictorianBotanicalFrame className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 mb-3 rounded-[22px] bg-[#DDF1FA]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[#9EC5FE] flex items-center justify-center lineless-btn">
              <Music className="w-4 h-4 text-[#5C3A2E]" />
            </span>
            <div>
              <EditableTitle
                as="h2"
                value={titles.playlistModalTitleTemplate}
                onSave={(val) => onUpdateTitle?.('playlistModalTitleTemplate', val)}
                isEditable={canEdit}
                editLabel="tiêu đề cửa sổ Kho Nhạc"
                className="font-display font-bold text-lg sm:text-xl text-[#5C3A2E]"
                renderDisplay={(tmpl) => (
                  <span id="playlist-modal-title">{formatCountText(tmpl, webMusic.length)}</span>
                )}
              />
              <EditableTitle
                as="p"
                value={titles.playlistModalSubtitle}
                onSave={(val) => onUpdateTitle?.('playlistModalSubtitle', val)}
                isEditable={canEdit}
                editLabel="phụ đề cửa sổ Kho Nhạc"
                className="text-[11px] font-handwriting font-semibold text-[#7A4B3A]"
              />
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng kho nhạc"
            className="w-9 h-9 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center lineless-btn transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 text-[#5C3A2E]" />
          </button>
        </div>

        {/* Tabs & Search */}
        <div className="space-y-2.5 pb-2.5">
          {playlists.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              <button
                onClick={() => setSelectedPlaylistId('web_music')}
                className={`px-3.5 py-1.5 rounded-2xl whitespace-nowrap font-display font-bold transition-all cursor-pointer lineless-btn ${
                  selectedPlaylistId === 'web_music'
                    ? 'bg-[#FFE885] text-[#5C3A2E]'
                    : 'bg-[#F2FAFF] text-[#7A4B3A] hover:bg-[#DDF1FA]'
                }`}
              >
                Nhạc nền Web ({webMusic.length})
              </button>
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => setSelectedPlaylistId(pl.id)}
                  className={`px-3.5 py-1.5 rounded-2xl whitespace-nowrap font-display font-bold transition-all cursor-pointer lineless-btn ${
                    selectedPlaylistId === pl.id
                      ? 'bg-[#FFE885] text-[#5C3A2E]'
                      : 'bg-[#F2FAFF] text-[#7A4B3A] hover:bg-[#DDF1FA]'
                  }`}
                >
                  {pl.title} ({pl.songs.length})
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A4B3A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={titles.playlistSearchPlaceholder}
                className="w-full pl-10 pr-12 py-2.5 rounded-2xl text-xs font-body bg-[#FFFDF9] text-[#5C3A2E] outline-none lineless-btn focus:ring-2 focus:ring-[#8ECAE6]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-display font-bold text-[#367ADF] cursor-pointer"
                >
                  Xóa
                </button>
              )}
            </div>
            <EditableTitle
              iconOnly
              value={titles.playlistSearchPlaceholder}
              onSave={(val) => onUpdateTitle?.('playlistSearchPlaceholder', val)}
              isEditable={canEdit}
              editLabel="placeholder tìm bài hát"
            />
          </div>
        </div>

        {/* Mini Player Summary Card */}
        {currentSong && (
          <div className="p-3.5 rounded-[22px] bg-[#E8F5FC] mb-3 space-y-2 lineless-card">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={onPrevSong}
                  aria-label="Bài trước đó"
                  className="p-2 rounded-full bg-[#FFFDF9] hover:bg-[#FFE885] lineless-btn transition-colors cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5 text-[#5C3A2E]" />
                </button>
                <button
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát tiếp'}
                  className="w-9 h-9 rounded-full bg-[#9EC5FE] hover:bg-[#7FB3FE] flex items-center justify-center shrink-0 cursor-pointer lineless-btn transition-colors"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current text-[#5C3A2E]" />
                  ) : (
                    <Play className="w-4 h-4 translate-x-0.5 fill-current text-[#5C3A2E]" />
                  )}
                </button>
                <button
                  onClick={onNextSong}
                  aria-label="Bài tiếp theo"
                  className="p-2 rounded-full bg-[#FFFDF9] hover:bg-[#FFE885] lineless-btn transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 text-[#5C3A2E]" />
                </button>

                <div className="min-w-0 ml-1">
                  <div className="text-[10px] font-display font-bold uppercase text-[#367ADF]">
                    Đang phát · {hasValidPreview(currentSong) ? titles.playlistPreviewBadge : 'Đang tìm preview'}
                  </div>
                  <p className="font-display font-bold text-sm truncate text-[#5C3A2E]">
                    {currentSong.title}{' '}
                    {currentSong.artist && (
                      <span className="font-handwriting font-normal text-[#7A4B3A]">
                        · {currentSong.artist}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {currentSong.url && (
                <a
                  href={currentSong.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl text-xs font-display font-bold bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] flex items-center gap-1 shrink-0 lineless-btn transition-colors"
                >
                  <span>{titles.musicSpotifyBtnText}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div>
              <div
                onClick={handleProgressBarClick}
                className="w-full h-2.5 rounded-full overflow-hidden cursor-pointer bg-[#FFFDF9]/90"
              >
                <div
                  className="h-full transition-all duration-150 bg-[#5BB3E8] rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-[#7A4B3A] mt-0.5">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || 30)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Song List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 max-h-[44vh]">
          {filteredSongs.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-2xl bg-[#FFFDF9]/90 text-xs font-body text-[#7A4B3A] lineless-card">
              Không tìm thấy bài hát phù hợp với "{searchQuery}".
            </div>
          ) : (
            filteredSongs.map((song) => {
              const realIndex = webMusic.findIndex((s) => s.id === song.id);
              const isActive = realIndex === currentSongIndex;
              const hasPreview = hasValidPreview(song);

              return (
                <div
                  key={song.id}
                  onClick={() => realIndex !== -1 && onSelectSong(realIndex)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if ((e.key === 'Enter' || e.key === ' ') && realIndex !== -1) {
                      e.preventDefault();
                      onSelectSong(realIndex);
                    }
                  }}
                  className={`p-2.5 rounded-2xl transition-all cursor-pointer flex items-center justify-between text-xs ${
                    isActive
                      ? 'bg-[#FFE885]/85 lineless-card'
                      : 'bg-[#FFFDF9]/92 hover:bg-[#E8F5FC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                    <div className="w-6 text-center shrink-0 font-mono text-[11px] font-bold text-[#7A4B3A]">
                      {isActive && isPlaying ? '♪' : realIndex !== -1 ? realIndex + 1 : '•'}
                    </div>
                    <div className="truncate flex-1 min-w-0">
                      <span className="font-display font-bold text-[13px] text-[#5C3A2E] truncate">
                        {song.title}
                      </span>
                      {song.artist && (
                        <span className="ml-1.5 text-[11px] font-handwriting text-[#7A4B3A]">
                          · {song.artist}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-[10px] font-body text-[#7A4B3A] hidden xs:inline">
                      {hasPreview ? titles.playlistPreviewBadge : titles.playlistAutoLookupBadge}
                    </span>

                    {isActive ? (
                      <span className="text-[10px] font-display font-bold px-2.5 py-1 rounded-xl bg-[#A8E6CF] text-[#5C3A2E] flex items-center gap-1 lineless-btn">
                        <Volume2 className="w-3 h-3" />
                        <span>{titles.charDetailPlaySongBtn}</span>
                      </span>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (realIndex !== -1) onSelectSong(realIndex);
                        }}
                        aria-label={`Phát ${song.title}`}
                        className="p-1.5 rounded-xl bg-[#DDF1FA] hover:bg-[#9EC5FE] text-[#5C3A2E] cursor-pointer lineless-btn"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {isAdminLoggedIn && onDeleteSong && selectedPlaylistId === 'web_music' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSong(song.id);
                        }}
                        aria-label={`Xóa bài hát ${song.title}`}
                        className="p-1.5 rounded-xl bg-[#FFE3EC] text-[#C93638] hover:bg-[#FF9EC7] hover:text-[#5C3A2E] cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 px-3 py-2 rounded-2xl bg-[#E8F5FC]/85 flex items-center justify-between gap-2 text-[11px] font-body text-[#7A4B3A]">
          <EditableTitle
            value={titles.playlistModalFooter}
            onSave={(val) => onUpdateTitle?.('playlistModalFooter', val)}
            isEditable={canEdit}
            editLabel="chú thích chân cửa sổ Kho Nhạc"
          />
          {isAdminLoggedIn && onOpenAdminPlaylist && (
            <button
              onClick={() => {
                onClose();
                onOpenAdminPlaylist();
              }}
              className="font-display font-bold text-[#367ADF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Thêm nhạc (Admin)</span>
            </button>
          )}
        </div>
      </VictorianBotanicalFrame>
    </div>
  );
};
