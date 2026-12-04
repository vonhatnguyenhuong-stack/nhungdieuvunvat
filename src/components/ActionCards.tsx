import React from 'react';
import { Music, Sparkles, Palette, Feather, Users } from 'lucide-react';
import { ThemeMode } from '../types';
import { VictorianBotanicalCard } from './VictorianBotanicalFrame';

interface ActionCardsProps {
  theme: ThemeMode;
  onOpenPlaylist: () => void;
  onOpenRandomRoleplay: () => void;
  onOpenHoaNo: () => void;
  onOpenHoaNoList?: () => void;
  onOpenIdea: () => void;
  playlistCount: number;
  artworkCount: number;
  artistCount?: number;
}

export const ActionCards: React.FC<ActionCardsProps> = ({
  theme,
  onOpenPlaylist,
  onOpenRandomRoleplay,
  onOpenHoaNo,
  onOpenHoaNoList,
  onOpenIdea,
  playlistCount,
  artworkCount,
  artistCount = 0,
}) => {
  const isDark = theme === 'dark';

  const items = [
    {
      id: 'playlist',
      title: 'PLAYLIST',
      subtitle: `${playlistCount} bài hát`,
      icon: Music,
      onClick: onOpenPlaylist,
    },
    {
      id: 'roleplay',
      title: 'RANDOM ROLEPLAY',
      subtitle: 'Kịch bản ngẫu nhiên',
      icon: Sparkles,
      onClick: onOpenRandomRoleplay,
    },
    {
      id: 'khoanh',
      title: 'KHO ẢNH',
      subtitle: `Xem & Đăng (${artworkCount})`,
      icon: Palette,
      onClick: onOpenHoaNo,
    },
    {
      id: 'hoano',
      title: 'HỌA NÔ',
      subtitle: artistCount > 0 ? `${artistCount} Artist đã góp` : 'Artist / Cộng tác viên',
      icon: Users,
      onClick: onOpenHoaNoList || onOpenHoaNo,
    },
    {
      id: 'idea',
      title: 'GÓP IDEA',
      subtitle: 'Gửi ý tưởng',
      icon: Feather,
      onClick: onOpenIdea,
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-2.5 select-none">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <VictorianBotanicalCard
              key={item.id}
              theme={theme}
              onClick={item.onClick}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  item.onClick();
                }
              }}
              aria-label={item.title}
              className="min-h-[145px] sm:min-h-[160px]"
            >
              {/* Icon in soft circular/oval medallion */}
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center mb-2 transition-transform duration-300 group-hover:scale-110 shadow-xs ${
                  isDark
                    ? 'bg-[#16273e] text-[#E2EDF8] border border-[#A5C4D4]/35 shadow-[0_2px_8px_rgba(165,196,212,0.15)]'
                    : 'bg-[#e2edf8] text-[#2C4A6F] border border-[#3B526D]/25 shadow-[0_2px_8px_rgba(44,74,111,0.08)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isDark ? 'text-[#A5C4D4]' : 'text-[#2C4A6F]'
                  }`}
                />
              </div>

              {/* Title in signature editorial serif */}
              <h3
                className={`font-editorial font-bold text-xs sm:text-[13px] tracking-[0.14em] uppercase leading-snug px-1 transition-colors ${
                  isDark
                    ? 'text-[#E2EDF8] group-hover:text-[#A5C4D4]'
                    : 'text-[#2C4A6F] group-hover:text-[#1e3552]'
                }`}
              >
                {item.title}
              </h3>

              {/* Subtitle in clean readable font */}
              <p
                className={`text-[10px] sm:text-[11px] font-clean font-medium mt-1 tracking-wider truncate max-w-full ${
                  isDark ? 'text-[#94b8cc]' : 'text-[#476282]'
                }`}
              >
                {item.subtitle}
              </p>
            </VictorianBotanicalCard>
          );
        })}
      </div>
    </div>
  );
};
