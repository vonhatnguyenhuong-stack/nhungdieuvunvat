import React, { useMemo } from 'react';
import {
  Users,
  Palette,
  Sparkles,
  PlusCircle,
  ExternalLink,
  ImageIcon,
  ZoomIn,
  Heart,
  X,
  Award,
} from 'lucide-react';
import { Artwork, ThemeMode } from '../types';
import { VictorianBotanicalFrame } from './VictorianBotanicalFrame';

interface HoaNoSectionProps {
  artworks: Artwork[];
  theme: ThemeMode;
  onOpenKhoAnh: (filterArtist?: string) => void;
  onOpenUpload: () => void;
}

export interface ArtistSummary {
  name: string;
  count: number;
  artworks: Artwork[];
  latestArtwork?: Artwork;
}

export const HoaNoSection: React.FC<HoaNoSectionProps> = ({
  artworks,
  theme,
  onOpenKhoAnh,
  onOpenUpload,
}) => {
  const isDark = theme === 'dark';

  // Only consider approved artworks for the public artist list
  const approvedArtworks = useMemo(() => {
    return artworks.filter(
      (a) => a.status === 'approved' || (!a.status && a.status !== 'pending')
    );
  }, [artworks]);

  // Group artworks by artist name
  const artistsList: ArtistSummary[] = useMemo(() => {
    const map = new Map<string, Artwork[]>();

    approvedArtworks.forEach((art) => {
      const name = art.artistName?.trim() || 'Ẩn danh';
      if (!map.has(name)) {
        map.set(name, []);
      }
      map.get(name)!.push(art);
    });

    const list: ArtistSummary[] = [];
    map.forEach((arts, name) => {
      list.push({
        name,
        count: arts.length,
        artworks: arts,
        latestArtwork: arts[0],
      });
    });

    // Sort by most contributions first
    return list.sort((a, b) => b.count - a.count);
  }, [approvedArtworks]);

  return (
    <section id="hoano-section" className="w-full max-w-4xl mx-auto px-4 py-6 select-none animate-fade-in">
      {/* 1. LARGE MONET ARTWORK BANNER BOX */}
      <div
        className={`relative overflow-hidden rounded-[36px] border shadow-lg mb-6 transition-colors ${
          isDark
            ? 'bg-[#0f172a]/95 border-[#A5C4D4]/30 text-[#E2EDF8]'
            : 'bg-[#f5f7fa]/95 border-[#3B526D]/20 text-[#2C4A6F]'
        }`}
      >
        <div className="relative w-full h-44 sm:h-52 overflow-hidden">
          <img
            src="/assets/aistudio/IMG_9280_686188f9.jpeg"
            alt="Monet Water Lilies"
            className="w-full h-full object-cover object-center filter contrast-[1.05]"
          />
          <div
            className={`absolute inset-0 ${
              isDark
                ? 'bg-gradient-to-t from-[#070e18] via-[#070e18]/70 to-transparent'
                : 'bg-gradient-to-t from-[#1b3452] via-[#1b3452]/65 to-transparent'
            }`}
          />

          {/* Banner Title & Info */}
          <div className="absolute inset-0 flex flex-col items-center justify-end p-5 text-center text-white">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-clean text-[#A5C4D4] mb-1 flex items-center gap-1.5 font-semibold">
              <span>✦</span>
              <span>DANH SÁCH ARTIST & CỘNG TÁC VIÊN</span>
              <span>✦</span>
            </span>
            <h2 className="font-editorial text-2xl sm:text-4xl tracking-wide drop-shadow-md text-white font-bold flex items-center gap-2">
              <span>Họa Nô</span>
              <span className="text-xl sm:text-2xl">🧑‍🎨</span>
            </h2>
            <p className="text-xs sm:text-sm font-vintage italic text-[#E2EDF8]/90 mt-1 max-w-md">
              “Nơi vinh danh các bàn tay tài hoa đã góp họa phẩm cho tiệm cá của Seal”
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenKhoAnh()}
                className={`px-4 py-1.5 rounded-full text-xs font-clean font-semibold flex items-center gap-1.5 shadow-md transition-all cursor-pointer hover:scale-105 ${
                  isDark
                    ? 'bg-[#A5C4D4] text-[#070e18] hover:bg-[#c2dbeb]'
                    : 'bg-[#2C4A6F] text-white hover:bg-[#1e3552]'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Mở Kho Ảnh ({approvedArtworks.length} tranh)</span>
              </button>

              <button
                type="button"
                onClick={onOpenUpload}
                className={`px-3.5 py-1.5 rounded-full text-xs font-clean font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  isDark
                    ? 'bg-[#0f172a]/80 hover:bg-[#0f172a] border-white/25 text-white'
                    : 'bg-white/95 hover:bg-white border-[#2C4A6F]/30 text-[#2C4A6F]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Đăng tranh mới</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ARTISTS SHOWCASE FRAME */}
      <VictorianBotanicalFrame
        containerId="hoano-list-frame"
        theme={theme}
        className="mb-4"
      >
        <div className="space-y-4">
          {/* Header */}
          <div
            className={`flex flex-col sm:flex-row items-center justify-between pb-3 border-b gap-2 ${
              isDark ? 'border-[#A5C4D4]/20' : 'border-[#3B526D]/15'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users className={`w-4 h-4 ${isDark ? 'text-[#A5C4D4]' : 'text-[#2C4A6F]'}`} />
              <h3 className="font-editorial text-lg sm:text-xl font-bold tracking-wide">
                HỌA NÔ · CỘNG TÁC VIÊN ĐÃ ĐÓNG GÓP ({artistsList.length})
              </h3>
            </div>

            <span
              className={`text-xs font-clean px-3 py-1 rounded-full border ${
                isDark
                  ? 'border-[#A5C4D4]/25 bg-[#0f172a]/60 text-[#A5C4D4]'
                  : 'border-[#3B526D]/20 bg-white/70 text-[#2C4A6F]'
              }`}
            >
              {approvedArtworks.length} tác phẩm đã duyệt
            </span>
          </div>

          {/* Artist Grid or Empty State */}
          {artistsList.length === 0 ? (
            <div
              className={`text-center py-12 px-4 rounded-3xl border border-dashed ${
                isDark
                  ? 'border-[#A5C4D4]/25 bg-[#070e18]/80 text-[#E2EDF8]'
                  : 'border-[#3B526D]/20 bg-white/90 text-[#2C4A6F]'
              }`}
            >
              <ImageIcon className="w-9 h-9 mx-auto mb-2 opacity-50" />
              <p className="font-editorial text-lg font-bold mb-1">
                Chưa có bức ảnh nào ở đây
              </p>
              <p
                className={`text-xs font-vintage italic max-w-sm mx-auto mb-4 ${
                  isDark ? 'text-[#94b8cc]' : 'text-[#476282]'
                }`}
              >
                Hiện chưa có họa sĩ nào đăng tranh vào kho ảnh. Bạn có muốn trở thành Họa Nô đầu tiên gửi tranh cho tiệm cá không?
              </p>
              <button
                type="button"
                onClick={onOpenUpload}
                className={`px-5 py-2 rounded-full text-xs font-clean font-semibold cursor-pointer inline-flex items-center gap-1.5 shadow-sm transition-all hover:scale-105 ${
                  isDark
                    ? 'bg-[#A5C4D4] text-[#070e18] hover:bg-[#c2dbeb]'
                    : 'bg-[#2C4A6F] text-white hover:bg-[#1e3552]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Đăng tranh ngay (Trở thành Họa Nô)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {artistsList.map((artist, idx) => (
                <div
                  key={artist.name}
                  className={`p-3.5 rounded-[24px] border transition-colors duration-300 hover:shadow-md flex flex-col justify-between ${
                    isDark
                      ? 'bg-[#0f172a]/95 border-[#A5C4D4]/25 hover:border-[#A5C4D4]/50 text-[#E2EDF8]'
                      : 'bg-white/95 border-[#3B526D]/20 hover:border-[#2C4A6F]/40 text-[#2C4A6F]'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2.5">
                    {/* Medallion Avatar with Initial */}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-editorial font-bold text-base shrink-0 shadow-xs border ${
                        idx === 0
                          ? isDark
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-amber-100 border-amber-400 text-amber-900'
                          : isDark
                          ? 'bg-[#16273e] border-[#A5C4D4]/35 text-[#A5C4D4]'
                          : 'bg-[#e2edf8] border-[#3B526D]/25 text-[#2C4A6F]'
                      }`}
                    >
                      {artist.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-editorial text-sm font-bold truncate">
                          {artist.name}
                        </h4>
                        {idx === 0 && (
                          <span
                            title="Họa Nô đóng góp nhiều nhất"
                            className="text-amber-400 text-xs"
                          >
                            👑
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] font-clean font-medium ${
                          isDark ? 'text-[#94b8cc]' : 'text-[#476282]'
                        }`}
                      >
                        {artist.count} tác phẩm đã đăng
                      </p>
                    </div>
                  </div>

                  {/* Artwork Mini Previews */}
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {artist.artworks.slice(0, 3).map((art) => (
                      <div
                        key={art.id}
                        onClick={() => onOpenKhoAnh(artist.name)}
                        className="relative aspect-square rounded-xl overflow-hidden border border-current/15 bg-black/10 cursor-pointer group"
                        title={`Xem tác phẩm "${art.characterName}" của ${artist.name}`}
                      >
                        <img
                          src={art.imageDataUrl}
                          alt={art.characterName}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <ZoomIn className="w-3 h-3 text-white" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Button */}
                  <button
                    type="button"
                    onClick={() => onOpenKhoAnh(artist.name)}
                    className={`w-full py-1.5 rounded-full text-xs font-clean font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      isDark
                        ? 'border-[#A5C4D4]/30 hover:bg-[#A5C4D4] hover:text-[#070e18] text-[#E2EDF8]'
                        : 'border-[#3B526D]/25 hover:bg-[#2C4A6F] hover:text-white text-[#2C4A6F]'
                    }`}
                  >
                    <Palette className="w-3 h-3" />
                    <span>Xem tranh ({artist.count})</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </VictorianBotanicalFrame>
    </section>
  );
};

interface HoaNoModalProps {
  isOpen: boolean;
  onClose: () => void;
  artworks: Artwork[];
  theme: ThemeMode;
  onOpenKhoAnh: (filterArtist?: string) => void;
  onOpenUpload: () => void;
}

export const HoaNoModal: React.FC<HoaNoModalProps> = ({
  isOpen,
  onClose,
  artworks,
  theme,
  onOpenKhoAnh,
  onOpenUpload,
}) => {
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách Họa Nô"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Container */}
      <div
        className={`relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[36px] border shadow-2xl p-4 sm:p-6 transition-all duration-300 ${
          isDark
            ? 'bg-[#0a1220]/95 border-[#A5C4D4]/35 text-[#E2EDF8]'
            : 'bg-[#f8fafc]/95 border-[#3B526D]/30 text-[#2C4A6F]'
        }`}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Đóng bảng Họa Nô"
          className={`absolute top-4 right-4 z-20 p-2 rounded-full border transition-colors cursor-pointer ${
            isDark
              ? 'border-[#A5C4D4]/30 hover:bg-[#16273e] text-[#E2EDF8]'
              : 'border-[#3B526D]/25 hover:bg-[#e2edf8] text-[#2C4A6F]'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        <HoaNoSection
          artworks={artworks}
          theme={theme}
          onOpenKhoAnh={(filterArtist) => {
            onClose();
            onOpenKhoAnh(filterArtist);
          }}
          onOpenUpload={() => {
            onClose();
            onOpenUpload();
          }}
        />
      </div>
    </div>
  );
};
