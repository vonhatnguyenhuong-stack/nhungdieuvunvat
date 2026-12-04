import React, { useState } from 'react';
import { X, Music, Radio } from 'lucide-react';
import { PlaylistItem, ThemeMode } from '../types';
import { isSpotifyUrl, fetchSpotifyMetadata } from '../utils/logic';

interface AddMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (song: Omit<PlaylistItem, 'id'>) => void;
  theme?: ThemeMode;
}

export const AddMusicModal: React.FC<AddMusicModalProps> = ({ isOpen, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [url, setUrl] = useState('');
  const [isSpotify, setIsSpotify] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUrlChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrl(val);
    const spotify = isSpotifyUrl(val);
    setIsSpotify(spotify);

    if (spotify) {
      const meta = await fetchSpotifyMetadata(val);
      if (meta) {
        if (!title.trim() && meta.title) setTitle(meta.title);
        if (!artist.trim() && meta.artist) setArtist(meta.artist);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      setErrorNotice('Vui lòng nhập tên bài hát và link Spotify hoặc URL file audio.');
      return;
    }

    const trimmedUrl = url.trim();
    const spotify = isSpotifyUrl(trimmedUrl);

    onSave({
      title: title.trim(),
      artist: artist.trim() || undefined,
      url: trimmedUrl,
      previewUrl: !spotify ? trimmedUrl : undefined,
    });

    setTitle('');
    setArtist('');
    setUrl('');
    setIsSpotify(false);
    setErrorNotice(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-music-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#5C3A2E]/35 backdrop-blur-sm animate-fade-in select-none"
    >
      <div className="relative w-full max-w-lg rounded-[32px] bg-[#FFFDF9] text-[#5C3A2E] lineless-window overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#FFE8F3]">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-[#5C3A2E]" />
            <h2 id="add-music-title" className="font-display font-bold text-sm uppercase">
              ADMIN · THÊM BÀI HÁT MỚI
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng form"
            className="w-8 h-8 rounded-2xl bg-[#FFFDF9] hover:bg-[#FFE885] flex items-center justify-center lineless-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 bg-striped-stars">
          {errorNotice && (
            <div className="p-3 mb-3 rounded-2xl bg-[#FFE3EC] text-[#C93638] text-xs font-semibold lineless-card">
              {errorNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs uppercase tracking-wider font-display font-bold">
                  Link Spotify hoặc URL Audio *
                </label>
                {isSpotify && (
                  <span className="text-[11px] font-display font-bold text-[#2D8A68] flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-pulse" />
                    Spotify Link
                  </span>
                )}
              </div>
              <input
                type="text"
                placeholder="https://open.spotify.com/track/... hoặc URL .mp3/.ogg"
                value={url}
                onChange={handleUrlChange}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-sm font-body outline-none lineless-btn focus:ring-2 focus:ring-[#FF9EC7]"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider font-display font-bold mb-1">
                Tên bài hát *
              </label>
              <input
                type="text"
                placeholder="Ví dụ: Falling Behind, Lover, Valentine..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-sm font-body outline-none lineless-btn focus:ring-2 focus:ring-[#FF9EC7]"
                required
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider font-display font-bold mb-1">
                Tên ca sĩ / Nhóm nhạc
              </label>
              <input
                type="text"
                placeholder="Ví dụ: Laufey, Taylor Swift, Keshi..."
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFDF9] text-sm font-body outline-none lineless-btn focus:ring-2 focus:ring-[#FF9EC7]"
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
                className="px-6 py-2 rounded-2xl bg-[#FFB6D9] hover:bg-[#FF9EC7] text-[#5C3A2E] font-display font-bold text-xs lineless-btn cursor-pointer"
              >
                Thêm bài hát
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
