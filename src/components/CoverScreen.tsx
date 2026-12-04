import React from 'react';
import { Heart, Sparkles, Disc3 } from 'lucide-react';
import { SiteTitles, ThemeMode } from '../types';
import { DEFAULT_SITE_TITLES } from '../utils/titles';
import { EditableTitle } from './EditableTitle';

interface CoverScreenProps {
  onOpenWeb: () => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  titles?: SiteTitles;
  isAdminLoggedIn?: boolean;
  isEditMode?: boolean;
  onToggleEditMode?: () => void;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

export const CoverScreen: React.FC<CoverScreenProps> = ({
  onOpenWeb,
  titles = DEFAULT_SITE_TITLES,
  isAdminLoggedIn = false,
  isEditMode = false,
  onToggleEditMode,
  onUpdateTitle,
}) => {
  const starWallpaper = '/assets/aistudio/IMG_0072_13b948a0.jpeg';
  const toroCdImage = '/assets/aistudio/IMG_0074_2d4122ff.jpeg';
  const canEdit = Boolean(isAdminLoggedIn && isEditMode && onUpdateTitle);

  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-6 md:p-8 overflow-hidden select-none text-[#5C3A2E]"
      style={{
        backgroundImage: `url(${starWallpaper}), linear-gradient(180deg, #CDE9FA 0%, #EEF7EE 52%, #FCF4CC 100%)`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
      }}
    >
      {/* Pure Lineless Pastel Window Card Container */}
      <div className="relative flex flex-col items-center justify-center w-full max-w-[460px] sm:max-w-[500px] z-20 rounded-[32px] bg-[#FFFDF9]/95 lineless-window overflow-hidden">
        {/* Cute Mini Browser Header with Pastel Sky-Blue Bar & 3 Lineless Hearts */}
        <div className="w-full px-4 sm:px-5 py-3 bg-[#DDF1FA] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#367ADF] shrink-0" />
            <EditableTitle
              value={titles.coverBarTitle}
              onSave={(val) => onUpdateTitle?.('coverBarTitle', val)}
              isEditable={canEdit}
              editLabel="tiêu đề thanh trang bìa"
              className="font-display font-bold text-xs sm:text-sm text-[#5C3A2E] truncate"
            />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isAdminLoggedIn && onToggleEditMode && (
              <button
                type="button"
                onClick={onToggleEditMode}
                className={`px-2 py-1 rounded-xl text-[10px] font-display font-bold cursor-pointer transition-colors shadow-2xs ${
                  isEditMode
                    ? 'bg-[#FFE885] text-[#5C3A2E]'
                    : 'bg-[#FFFDF9]/90 hover:bg-[#FFE885] text-[#5C3A2E]'
                }`}
              >
                {isEditMode ? 'Xong sửa bìa' : 'Sửa chữ bìa'}
              </button>
            )}
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/95 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
                <Heart className="w-3.5 h-3.5 fill-[#8ECAE6] text-[#5BAAD2]" />
              </span>
              <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/95 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
                <Heart className="w-3.5 h-3.5 fill-[#FFE885] text-[#F0B83A]" />
              </span>
              <span className="w-6 h-6 rounded-full bg-[#FFFDF9]/95 shadow-[0_2px_6px_rgba(92,58,46,0.1)] flex items-center justify-center">
                <Heart className="w-3.5 h-3.5 fill-[#A8E6CF] text-[#66C7A3]" />
              </span>
            </div>
          </div>
        </div>

        {/* Inner Framing with Star Wallpaper (IMG_0072) */}
        <div
          className="w-full p-6 sm:p-8 flex flex-col items-center justify-center"
          style={{
            backgroundImage: `url(${starWallpaper}), linear-gradient(180deg, #CDE9FA 0%, #EEF7EE 52%, #FCF4CC 100%)`,
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
          }}
        >
          {/* Floating Centered Stage Holding the Spinning Toro CD Disc directly over Star Wallpaper */}
          <div className="relative w-full aspect-square max-w-[330px] flex items-center justify-center p-2 sm:p-3">
            {/* Soft Ambient Disc Glow (radial gradient — zero GPU blur cost) */}
            <div
              aria-hidden="true"
              className="absolute w-[92%] h-[92%] rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,253,249,0.72) 0%, rgba(255,253,249,0.22) 55%, rgba(255,253,249,0) 75%)',
              }}
            />

            {/* Interactive Rotating Toro & Tree CD Disc Button */}
            <button
              type="button"
              onClick={onOpenWeb}
              aria-label={titles.coverButtonText}
              className="group relative w-[92%] aspect-square rounded-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#8ECAE6] transition-transform duration-300 sm:hover:scale-[1.035] active:scale-95 touch-manipulation"
              style={{
                boxShadow: '0 14px 28px rgba(72, 118, 152, 0.25)',
              }}
            >
              {/* Spinning Circular CD Container (Centered precisely on spindle center) */}
              <div className="w-full h-full rounded-full overflow-hidden relative bg-[#E6F4FA] animate-cd-spin">
                <img
                  src={toroCdImage}
                  alt="Đĩa CD Toro và cây xanh xoay tròn"
                  draggable={false}
                  decoding="async"
                  style={{
                    position: 'absolute',
                    width: '123.6%',
                    height: '221.2%',
                    maxWidth: 'none',
                    left: '-12.4%',
                    top: '-70.4%',
                  }}
                  className="select-none pointer-events-none"
                />
              </div>

              {/* Subtle Stationery Glossy Optical Sheen & Spindle Ring */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.0) 42%, rgba(255,255,255,0.14) 75%, rgba(255,255,255,0.0) 100%)',
                  boxShadow:
                    'inset 0 0 0 2px rgba(255, 255, 255, 0.78), inset 0 0 18px rgba(142, 202, 230, 0.25)',
                }}
              />
              {/* Inner Transparent Spindle Ring Polish */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[16%] h-[16%] rounded-full pointer-events-none shadow-[inset_0_0_6px_rgba(92,58,46,0.22),0_0_0_4px_rgba(255,255,255,0.45)]"
              />
            </button>
          </div>

          {/* Bottom Clean Editable CTA Button */}
          <div className="mt-5 text-center z-30 w-full flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onOpenWeb}
              className="min-h-[44px] px-6 py-3 rounded-2xl bg-[#FFFDF9]/95 hover:bg-[#DDF1FA] text-[#5C3A2E] font-display font-bold text-xs sm:text-sm tracking-wide shadow-[0_8px_22px_-4px_rgba(72,118,152,0.28),inset_0_2px_0_rgba(255,255,255,0.9)] sm:hover:-translate-y-0.5 active:scale-95 transition-transform cursor-pointer inline-flex items-center gap-2"
            >
              <Disc3 className="w-4 h-4 text-[#367ADF] animate-spin" style={{ animationDuration: '6s' }} />
              <span>{titles.coverButtonText}</span>
            </button>

            {canEdit && (
              <div className="px-3 py-1.5 rounded-2xl bg-[#FFFDF9]/95 lineless-card">
                <EditableTitle
                  value={titles.coverButtonText}
                  onSave={(val) => onUpdateTitle?.('coverButtonText', val)}
                  isEditable={canEdit}
                  editLabel="nút bấm đĩa CD trang bìa"
                  className="text-[11px] font-body font-bold text-[#7A4B3A]"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
