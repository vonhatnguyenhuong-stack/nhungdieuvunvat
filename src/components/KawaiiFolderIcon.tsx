import React, { useState } from 'react';
import { Edit3, Check, X } from 'lucide-react';

export type FolderPatternType =
  | 'apple-polka'
  | 'butter-gray-dots'
  | 'mint-pink-stars'
  | 'sky-butter-stripes'
  | 'envelope-heart'
  | 'monster-mouth'
  | 'sage-eight-stars'
  | 'confetti-cream'
  | 'choco-dots'
  | 'secret-stripes';

interface KawaiiFolderIconProps {
  title: string;
  subtitle: string;
  pattern: FolderPatternType;
  tabColor: string;
  sticker?: string;
  badgeCount?: number;
  isOpening?: boolean;
  onClick: () => void;
  isEditMode?: boolean;
  onSaveTitle?: (nextTitle: string) => void;
  onSaveSubtitle?: (nextSubtitle: string) => void;
  rawTitle?: string;
  rawSubtitle?: string;
}

const PATTERN_CLASS_MAP: Record<FolderPatternType, string> = {
  'apple-polka': 'pattern-apple-polka',
  'butter-gray-dots': 'pattern-butter-gray-dots',
  'mint-pink-stars': 'pattern-mint-pink-stars',
  'sky-butter-stripes': 'pattern-sky-butter-stripes',
  'envelope-heart': 'pattern-envelope-heart',
  'monster-mouth': 'pattern-monster-mouth',
  'sage-eight-stars': 'pattern-sage-eight-stars',
  'confetti-cream': 'pattern-confetti-cream',
  'choco-dots': 'pattern-choco-dots',
  'secret-stripes': 'pattern-secret-stripes',
};

export const KawaiiFolderIcon: React.FC<KawaiiFolderIconProps> = ({
  title,
  subtitle,
  pattern,
  tabColor,
  sticker,
  badgeCount,
  isOpening = false,
  onClick,
  isEditMode = false,
  onSaveTitle,
  onSaveSubtitle,
  rawTitle,
  rawSubtitle,
}) => {
  const isApple = pattern === 'apple-polka';
  const isEnvelopeHeart = pattern === 'envelope-heart';
  const isMonsterMouth = pattern === 'monster-mouth';
  const isSageEightStars = pattern === 'sage-eight-stars';
  const hidePeekingPaper = isApple || isEnvelopeHeart || isMonsterMouth || isSageEightStars;

  const [editingField, setEditingField] = useState<'title' | 'subtitle' | null>(null);
  const [draftVal, setDraftVal] = useState('');

  const startEdit = (field: 'title' | 'subtitle') => {
    setEditingField(field);
    setDraftVal(field === 'title' ? rawTitle ?? title : rawSubtitle ?? subtitle);
  };

  const commitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftVal.trim();
    if (cleaned) {
      if (editingField === 'title' && onSaveTitle) onSaveTitle(cleaned);
      if (editingField === 'subtitle' && onSaveSubtitle) onSaveSubtitle(cleaned);
    }
    setEditingField(null);
  };

  return (
    <div className="flex flex-col items-center text-center w-full max-w-[178px] min-w-0">
      <button
        type="button"
        onClick={onClick}
        className={`group relative w-full flex flex-col items-center text-center p-2 sm:p-2.5 rounded-3xl transition-transform duration-200 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ECAE6] sm:hover:-translate-y-1.5 active:scale-95 ${
          isOpening ? 'animate-folder-hop z-30' : ''
        }`}
      >
        {/* Cute Lineless Pending Notification Badge */}
        {typeof badgeCount === 'number' && badgeCount > 0 && (
          <span
            className="absolute top-1 right-2 sm:right-3 z-20 px-2.5 py-0.5 rounded-full bg-[#367ADF] text-white text-[11px] font-display font-bold shadow-[0_3px_10px_rgba(54,122,223,0.45)] tabular-nums animate-bounce"
            title={`${badgeCount} mục đang chờ`}
          >
            {badgeCount}
          </span>
        )}

        {/* Pure Lineless Layered Folder Silhouette */}
        <div
          className="relative w-full max-w-[134px] sm:max-w-[150px] aspect-[150/122] mb-2 select-none mx-auto"
          style={{
            filter: 'drop-shadow(0 8px 16px rgba(92, 58, 46, 0.13))',
          }}
        >
          {/* Apple Slice Top-Right Lime Leaf */}
          {isApple && (
            <svg
              viewBox="0 0 60 52"
              aria-hidden="true"
              className="absolute -top-2.5 right-3.5 w-[44px] h-[38px] z-20 pointer-events-none transition-transform duration-300 group-hover:rotate-6 group-hover:-translate-y-0.5"
            >
              <path d="M4 46 C4 20, 26 4, 54 4 C52 28, 34 48, 4 46 Z" fill="#D1E57F" />
              <path
                d="M10 42 C24 28, 36 18, 48 10"
                stroke="#B8D45D"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                opacity="0.65"
              />
            </svg>
          )}

          {/* 1. Back Folder Tab (Soft rounded ear top-left, zero dark border) */}
          <div
            className={`absolute top-[4px] left-1 w-[62px] sm:w-[68px] h-[24px] rounded-t-2xl transition-transform duration-200 group-hover:-translate-y-0.5 ${
              isApple ? 'pattern-apple-polka' : ''
            }`}
            style={{
              backgroundColor: tabColor,
              boxShadow: isEnvelopeHeart
                ? 'inset 0 2px 6px rgba(226, 232, 240, 0.7)'
                : 'inset 0 2px 6px rgba(255,255,255,0.45)',
            }}
          />

          {/* 2. Back Folder Shell */}
          <div
            className={`absolute top-[16px] inset-x-0 bottom-0 rounded-[22px] ${
              isApple ? 'pattern-apple-polka' : ''
            }`}
            style={{
              backgroundColor: tabColor,
              boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.05)',
            }}
          />

          {/* 3. Peeking Crisp Cream Paper Sheet inside Folder */}
          {!hidePeekingPaper && (
            <div
              className={`absolute top-[18px] left-2.5 right-2.5 h-[28px] bg-[#FFFDF9] rounded-t-xl shadow-[0_2px_6px_rgba(92,58,46,0.12)] transition-transform duration-200 ${
                isOpening ? '-translate-y-3 rotate-[-1.5deg]' : 'group-hover:-translate-y-1.5'
              }`}
            >
              <div className="w-2/3 h-1 mx-auto mt-1.5 rounded-full bg-[#9EC5FE]/55" />
            </div>
          )}

          {/* 4. Front Folder Pocket (Pure Lineless Body + Soft Shading) */}
          <div
            className={`absolute top-[28px] inset-x-0 bottom-0 rounded-[22px] overflow-hidden transition-transform duration-200 origin-bottom ${
              PATTERN_CLASS_MAP[pattern]
            } ${isOpening ? 'scale-y-90 skew-x-[-1deg]' : 'group-hover:scale-[1.025]'}`}
            style={{
              boxShadow:
                pattern === 'butter-gray-dots'
                  ? 'inset 0 0 12px rgba(235, 207, 146, 0.58), inset 0 2px 0 rgba(255,255,255,0.65)'
                  : isEnvelopeHeart
                  ? 'inset 0 0 12px rgba(226, 230, 238, 0.55), inset 0 2px 0 rgba(255,255,255,0.9)'
                  : isMonsterMouth
                  ? 'inset 0 0 14px rgba(225, 208, 206, 0.55), inset 0 2px 0 rgba(255,255,255,0.85)'
                  : 'inset 0 2px 0 rgba(255,255,255,0.52), inset 0 -6px 12px rgba(92,58,46,0.08)',
            }}
          >
            {/* Apple Slice Buttercream Inner Flesh & Two Centered Cacao Teardrop Seeds */}
            {isApple && (
              <div className="absolute inset-[9px] rounded-[13px] bg-[#FCF9CE] flex items-center justify-center shadow-[inset_0_2px_6px_rgba(235,116,157,0.12)]">
                <svg viewBox="0 0 64 44" className="w-[54px] h-[36px]" aria-hidden="true">
                  <path
                    d="M22 6 C23.5 6, 24.5 18, 22.5 29 C21 36, 17 39, 13.5 37 C10 35, 11 26, 15.5 16 C18.5 9.5, 20.8 6, 22 6 Z"
                    fill="#8C4A03"
                  />
                  <path
                    d="M42 6 C40.5 6, 39.5 18, 41.5 29 C43 36, 47 39, 50.5 37 C54 35, 53 26, 48.5 16 C45.5 9.5, 43.2 6, 42 6 Z"
                    fill="#8C4A03"
                  />
                </svg>
              </div>
            )}

            {/* GÓP IDEA: White Envelope Folder with Soft Diagonal Fold Lines & Pale Pink Heart Seal (IMG_0064) */}
            {isEnvelopeHeart && (
              <svg viewBox="0 0 150 94" className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id="envBottom" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EFF1F5" />
                    <stop offset="100%" stopColor="#FFFFFF" />
                  </linearGradient>
                  <linearGradient id="envTopFlap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="100%" stopColor="#F2F4F7" />
                  </linearGradient>
                  <radialGradient id="softPinkHeart" cx="45%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#FDEAF2" />
                    <stop offset="70%" stopColor="#FAD9E8" />
                    <stop offset="100%" stopColor="#EAC1D3" />
                  </radialGradient>
                </defs>
                {/* Bottom fold triangle shading */}
                <polygon points="4,94 75,38 146,94" fill="url(#envBottom)" opacity="0.7" />
                <line x1="2" y1="92" x2="54" y2="48" stroke="#E5E8EE" strokeWidth="1.5" />
                <line x1="148" y1="92" x2="96" y2="48" stroke="#E5E8EE" strokeWidth="1.5" />
                {/* Top envelope flap */}
                <path
                  d="M 2 2 L 148 2 L 84 55 Q 75 62 66 55 Z"
                  fill="url(#envTopFlap)"
                />
                <path
                  d="M 2 2 L 66 55 Q 75 62 84 55 L 148 2"
                  fill="none"
                  stroke="#E3E6EC"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Centered puffy pale pastel pink heart */}
                <path
                  d="M 75 73 C 75 73 56 60.5 56 49.5 C 56 43.2 61.2 38.8 66.8 39.2 C 71 39.5 73.8 42.3 75 44.8 C 76.2 42.3 79 39.5 83.2 39.2 C 88.8 38.8 94 43.2 94 49.5 C 94 60.5 75 73 75 73 Z"
                  fill="url(#softPinkHeart)"
                  stroke="#DEC0CE"
                  strokeWidth="1"
                />
              </svg>
            )}

            {/* STH ABOUT CHAR: Open-Mouthed Monster (Domo-style) Folder (IMG_0063) */}
            {isMonsterMouth && (
              <svg viewBox="0 0 150 94" className="w-full h-full" aria-hidden="true">
                {/* Two cute round cacao-brown eyes */}
                <circle cx="46" cy="24" r="4.6" fill="#7E6053" />
                <circle cx="104" cy="24" r="4.6" fill="#7E6053" />
                {/* Open rectangular mouth rounded */}
                <rect
                  x="44"
                  y="36"
                  width="62"
                  height="42"
                  rx="7.5"
                  fill="#FFF5F8"
                  stroke="#7E6053"
                  strokeWidth="3.2"
                />
                {/* Top jagged teeth (4 triangles) */}
                <path
                  d="M 46 37.5 L 53.5 46 L 61 37.5 L 68.5 46 L 76 37.5 L 83.5 46 L 91 37.5 L 98.5 46 L 104 37.5"
                  fill="#FFFFFF"
                  stroke="#7E6053"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                {/* Bottom jagged teeth (3 large triangles) */}
                <path
                  d="M 47 76.5 L 56.5 67.5 L 66 76.5 L 75.5 67.5 L 85 76.5 L 94.5 67.5 L 103 76.5"
                  fill="#FFFFFF"
                  stroke="#7E6053"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            {/* PARTNERS: Soft Sage Pastel Green with Scattered 8-Pointed Cream-Yellow Stars */}
            {isSageEightStars && (
              <svg viewBox="0 0 150 94" className="w-full h-full" aria-hidden="true">
                {[
                  { x: 18, y: 17, s: 1.05, r: -8 },
                  { x: 75, y: 24, s: 1.0, r: 12 },
                  { x: 134, y: 14, s: 1.08, r: 6 },
                  { x: 35, y: 51, s: 0.96, r: -14 },
                  { x: 112, y: 49, s: 1.02, r: 16 },
                  { x: 10, y: 80, s: 0.95, r: 10 },
                  { x: 74, y: 78, s: 1.04, r: -6 },
                  { x: 135, y: 84, s: 1.0, r: 18 },
                ].map((star, i) => (
                  <path
                    key={i}
                    d="M 0 -13 L 3 -3.5 L 11 -9 L 4.5 -1.5 L 14 1.5 L 4 3.5 L 9 11 L 1 4.5 L -1.5 14 L -3.5 4 L -11 9.5 L -4.5 1.5 L -14 -1.5 L -4 -3.5 L -9.5 -11 L -1.5 -4.5 Z"
                    fill="#FEF9C9"
                    transform={`translate(${star.x}, ${star.y}) scale(${star.s}) rotate(${star.r})`}
                  />
                ))}
              </svg>
            )}

            {/* Tiny Lineless Soft-Bubble Sticker */}
            {sticker && !isEnvelopeHeart && !isMonsterMouth && !isSageEightStars && (
              <span
                aria-hidden="true"
                className="absolute bottom-1.5 right-2 w-6 h-6 rounded-full bg-[#FFFDF9]/92 flex items-center justify-center text-xs shadow-[0_3px_8px_rgba(92,58,46,0.15)] transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110"
              >
                {sticker}
              </span>
            )}
          </div>
        </div>

        {/* Lineless Cream Title Chip & Short Descriptor */}
        <div className="space-y-1 max-w-[164px]">
          <div className="inline-block px-3 py-1 rounded-2xl bg-[#FFFDF9]/95 shadow-[0_4px_12px_rgba(92,58,46,0.12)] group-hover:bg-[#E4F4FC] transition-colors">
            <span className="font-display font-bold text-xs sm:text-[13px] text-[#5C3A2E] tracking-tight block leading-snug">
              {title}
            </span>
          </div>
          <p className="text-[11px] font-body font-semibold text-[#7A4B3A] leading-tight px-2 py-0.5 rounded-full bg-[#FFFDF9]/85 inline-block">
            {subtitle}
          </p>
        </div>
      </button>

      {/* Admin Inline Edit Controls for Folder Title & Subtitle (sibling buttons, never nested) */}
      {isEditMode && (onSaveTitle || onSaveSubtitle) && (
        <div className="mt-1 flex flex-col items-center gap-1 w-full">
          {editingField ? (
            <form onSubmit={commitEdit} className="flex items-center gap-1 w-full justify-center">
              <input
                type="text"
                value={draftVal}
                onChange={(e) => setDraftVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setEditingField(null);
                }}
                aria-label={editingField === 'title' ? `Sửa tên tệp ${title}` : `Sửa phụ đề ${title}`}
                autoFocus
                className="w-28 px-2 py-1 rounded-xl bg-[#FFFDF9] text-[11px] font-body font-bold text-[#5C3A2E] outline-none ring-2 ring-[#7EC4EE]"
              />
              <button
                type="submit"
                aria-label="Lưu tên tệp"
                className="p-1 rounded-lg bg-[#A8E6CF] text-[#5C3A2E] cursor-pointer"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setEditingField(null)}
                aria-label="Hủy sửa tên tệp"
                className="p-1 rounded-lg bg-[#DDF1FA] text-[#5C3A2E] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1">
              {onSaveTitle && (
                <button
                  type="button"
                  onClick={() => startEdit('title')}
                  className="px-2 py-0.5 rounded-lg bg-[#DDF1FA] hover:bg-[#FFE885] text-[10px] font-display font-bold text-[#5C3A2E] flex items-center gap-1 cursor-pointer shadow-xs"
                  title={`Sửa tên tệp ${title}`}
                >
                  <Edit3 className="w-2.5 h-2.5" />
                  <span>Tên</span>
                </button>
              )}
              {onSaveSubtitle && (
                <button
                  type="button"
                  onClick={() => startEdit('subtitle')}
                  className="px-2 py-0.5 rounded-lg bg-[#FFF3CC] hover:bg-[#FFE885] text-[10px] font-display font-bold text-[#5C3A2E] flex items-center gap-1 cursor-pointer shadow-xs"
                  title={`Sửa mô tả tệp ${title}`}
                >
                  <Edit3 className="w-2.5 h-2.5" />
                  <span>Mô tả</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
