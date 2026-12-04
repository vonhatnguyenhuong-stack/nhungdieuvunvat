import React, { useMemo, useState } from 'react';
import { Crown, Heart } from 'lucide-react';
import { Character, SiteTitles } from '../types';
import { DEFAULT_SITE_TITLES, formatCountText } from '../utils/titles';
import {
  getMostLovedExtraNameSizeClass,
  getMostLovedNameSizeClass,
  splitMostLovedRows,
} from '../utils/logic';
import { EditableTitle } from './EditableTitle';

interface CharacterLeaderboardProps {
  characters: Character[];
  likedCharacterIds?: string[];
  onLikeCharacter: (charId: string) => void;
  onSelectCharacter: (char: Character) => void;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

const WIIIISH_NAME_HALO: React.CSSProperties = {
  textShadow:
    '-1.2px -1.2px 0 #FFFFFF, 1.2px -1.2px 0 #FFFFFF, -1.2px 1.2px 0 #FFFFFF, 1.2px 1.2px 0 #FFFFFF, 0 0 6px rgba(255,255,255,0.95), 0 2px 5px rgba(31,68,120,0.22)',
};

const RANK_HALO_STYLE: React.CSSProperties = {
  textShadow:
    '-1px -1px 0 #FFFFFF, 1px -1px 0 #FFFFFF, -1px 1px 0 #FFFFFF, 1px 1px 0 #FFFFFF, 0 0 5px rgba(255,255,255,0.95)',
};

const TOP_SCATTER_OFFSETS = [
  '-translate-y-0.5 sm:-translate-y-1 -rotate-2',
  'translate-y-0.5 sm:translate-y-1 rotate-1',
  '-translate-y-0.5 sm:-translate-y-1 rotate-2',
];

const BOTTOM_SCATTER_OFFSETS = [
  '-translate-y-0.5 sm:-translate-y-1 -rotate-2',
  'translate-y-0.5 sm:translate-y-1.5 rotate-2',
  '-translate-y-0.5 sm:-translate-y-1 -rotate-1',
  'translate-y-0.5 sm:translate-y-1.5 rotate-2',
];

/**
 * Leading curly spiral + tiny pastel sparkle matching reference "Wiiiish" (IMG_0275)
 */
const WiiiishLeftSwirl: React.FC = () => (
  <svg
    viewBox="0 0 22 20"
    fill="none"
    aria-hidden="true"
    className="w-2 h-2 sm:w-3.5 sm:h-3.5 shrink-0 sm:overflow-visible select-none drop-shadow-[0_1px_1.5px_rgba(255,255,255,0.95)]"
  >
    <path
      d="M 4 5 L 5 7.2 L 7.2 8.2 L 5 9.2 L 4 11.4 L 3 9.2 L 0.8 8.2 L 3 7.2 Z"
      fill="#FF9ECA"
    />
    <circle cx="2.5" cy="14.5" r="1.2" fill="#FFFDF7" />
    <path
      d="M 19 13 C 15.5 14.5, 11 12.5, 11 8.5 C 11 5.2, 14.2 3.8, 16.5 5.4 C 18.2 6.6, 17.5 9.2, 15.3 9.2 C 14 9.2, 13.5 8, 14.3 7.2"
      stroke="#FFFFFF"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    <path
      d="M 19 13 C 15.5 14.5, 11 12.5, 11 8.5 C 11 5.2, 14.2 3.8, 16.5 5.4 C 18.2 6.6, 17.5 9.2, 15.3 9.2 C 14 9.2, 13.5 8, 14.3 7.2"
      stroke="#2B61AA"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Trailing curly spiral tail + pastel star & dots matching reference "Wiiiish" (IMG_0275)
 */
const WiiiishRightSwirl: React.FC<{ starColor?: string }> = ({ starColor = '#FF9ECA' }) => (
  <svg
    viewBox="0 0 24 20"
    fill="none"
    aria-hidden="true"
    className="w-2 h-2 sm:w-3.5 sm:h-3.5 shrink-0 sm:overflow-visible select-none drop-shadow-[0_1px_1.5px_rgba(255,255,255,0.95)]"
  >
    <path
      d="M 2 11 C 5.5 14.5, 11.5 14, 12.5 9.5 C 13.2 6.4, 10.2 4.6, 8 6.2 C 6.4 7.4, 7.2 9.8, 9.2 9.6"
      stroke="#FFFFFF"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    <path
      d="M 2 11 C 5.5 14.5, 11.5 14, 12.5 9.5 C 13.2 6.4, 10.2 4.6, 8 6.2 C 6.4 7.4, 7.2 9.8, 9.2 9.6"
      stroke="#2B61AA"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <polygon
      points="17,2.5 18.1,5 20.8,5.2 18.7,6.9 19.4,9.6 17,8.1 14.6,9.6 15.3,6.9 13.2,5.2 15.9,5"
      fill={starColor}
      stroke="#FFFFFF"
      strokeWidth="0.9"
      strokeLinejoin="round"
      transform="rotate(10 17 6)"
    />
    <circle cx="20.5" cy="12.5" r="1.25" fill="#FFFDF7" />
    <circle cx="16.5" cy="15.5" r="1" fill="#FFD1E4" />
  </svg>
);

/**
 * Compact, fluidly scaling "Most Loved" die-cut sticker wordmark tuned for
 * sharp visibility against the pastel sky-blue cat-ear pattern (IMG_0277).
 */
const MostLovedStickerBadge: React.FC = () => (
  <svg
    viewBox="0 0 380 172"
    fill="none"
    aria-hidden="true"
    className="w-[clamp(124px,36%,212px)] h-auto select-none overflow-visible drop-shadow-[0_4px_10px_rgba(31,68,120,0.22)]"
  >
    <defs>
      <linearGradient id="mostMFillCat" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#2A5893" />
        <stop offset="55%" stopColor="#4F8CD6" />
        <stop offset="100%" stopColor="#264D80" />
      </linearGradient>

      <linearGradient id="mostOstFillCat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF3B2" />
        <stop offset="52%" stopColor="#FFD8EA" />
        <stop offset="100%" stopColor="#A9DAFF" />
      </linearGradient>

      <linearGradient id="lovedBaseGradCat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFDF9" />
        <stop offset="42%" stopColor="#E6F4FF" />
        <stop offset="100%" stopColor="#9ED3FF" />
      </linearGradient>

      <pattern id="lovedPolkaDotsCat" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="url(#lovedBaseGradCat)" />
        <circle cx="3" cy="3" r="1.55" fill="#FFFFFF" opacity="0.85" />
        <circle cx="9" cy="9" r="1.55" fill="#FFFFFF" opacity="0.85" />
      </pattern>

      <filter id="stickerWhiteRimCat" x="-16%" y="-16%" width="132%" height="132%">
        <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="5.4" />
        <feFlood floodColor="#FFFFFF" result="WHITE" />
        <feComposite in="WHITE" in2="DILATED" operator="in" result="OUTLINE" />
        <feMerge>
          <feMergeNode in="OUTLINE" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <g filter="url(#stickerWhiteRimCat)">
      {/* Upper-left buttercream star */}
      <polygon
        points="68,36 74,50 89,51 77,61 81,76 68,67 55,76 59,61 47,51 62,50"
        fill="#FFE68C"
        stroke="#274E80"
        strokeWidth="2"
        strokeLinejoin="round"
        transform="rotate(-14 68 56)"
      />

      {/* Lower-right blush-pink star */}
      <polygon
        points="318,104 323,116 336,117 326,126 329,139 318,131 307,139 310,126 300,117 313,116"
        fill="#FFA8CF"
        stroke="#274E80"
        strokeWidth="2"
        strokeLinejoin="round"
        transform="rotate(14 318 122)"
      />

      {/* Upper-right dotted-outline angel wing */}
      <g transform="translate(242, 24) rotate(12)">
        <path
          d="M 10 56 C 8 36, 26 12, 54 6 C 63 4, 66 13, 57 21 C 49 28, 39 30, 34 31 C 49 31, 56 39, 48 47 C 41 54, 31 53, 25 52 C 35 56, 36 64, 27 67 C 18 70, 11 64, 10 56 Z"
          fill="#FFFDF9"
          stroke="#3566A3"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="0.1 4.8"
        />
        <path
          d="M 19 47 C 23 35, 34 24, 46 17"
          fill="none"
          stroke="#7CB9F5"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="0.1 4.6"
        />
      </g>

      {/* Top word: "Most" */}
      <g>
        <text
          x="108"
          y="78"
          fontFamily="'Charm', 'Corinthia', cursive"
          fontWeight="700"
          fontSize="72"
          fill="url(#mostMFillCat)"
          stroke="#244978"
          strokeWidth="2.3"
          paintOrder="stroke fill"
          transform="rotate(-4 134 60)"
        >
          M
        </text>
        <text
          x="166"
          y="76"
          fontFamily="'Baloo 2', 'Nunito', sans-serif"
          fontWeight="800"
          fontSize="44"
          letterSpacing="0.2"
          fill="url(#mostOstFillCat)"
          stroke="#244978"
          strokeWidth="3.8"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          ost
        </text>
      </g>

      {/* Bottom word: "Loved" */}
      <text
        x="194"
        y="129"
        textAnchor="middle"
        fontFamily="'Baloo 2', 'Nunito', sans-serif"
        fontWeight="800"
        fontSize="64"
        letterSpacing="0.6"
        fill="url(#lovedPolkaDotsCat)"
        stroke="#244978"
        strokeWidth="4.5"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      >
        Loved
      </text>

      {/* Lower-left miniature sealed envelope with blush heart */}
      <g transform="translate(36, 84) rotate(-10)">
        <rect
          x="0"
          y="0"
          width="50"
          height="36"
          rx="4"
          fill="#FFFDF9"
          stroke="#5991CF"
          strokeWidth="1.6"
        />
        <path d="M 1 2 L 25 20 L 49 2" fill="#F2FAFF" stroke="#A6D2F7" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M 1 34 L 18 20 M 49 34 L 32 20" stroke="#C6E3FA" strokeWidth="1.3" strokeLinecap="round" />
        <path
          d="M 25 24.5 C 25 24.5, 19.5 21, 19.5 17.5 C 19.5 15.5, 21.3 14.3, 23 15.2 C 24 15.7, 24.6 16.5, 25 17.2 C 25.4 16.5, 26 15.7, 27 15.2 C 28.7 14.3, 30.5 15.5, 30.5 17.5 C 30.5 21, 25 24.5, 25 24.5 Z"
          fill="#FFA2CC"
          stroke="#3E6FA8"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </g>
  </svg>
);

const TAIL_STAR_COLORS = ['#FF9ECA', '#FFE382', '#FFFFFF', '#FFD1E4'];

export const CharacterLeaderboard: React.FC<CharacterLeaderboardProps> = ({
  characters,
  likedCharacterIds = [],
  onLikeCharacter,
  onSelectCharacter,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEdit = Boolean(isEditMode && onUpdateTitle);
  const [poppingId, setPoppingId] = useState<string | null>(null);

  const { topRow, bottomRow, extra } = useMemo(
    () => splitMostLovedRows(characters),
    [characters]
  );

  const triggerLike = (e: React.MouseEvent, charId: string) => {
    e.stopPropagation();
    setPoppingId(charId);
    onLikeCharacter(charId);
    window.setTimeout(() => {
      setPoppingId((prev) => (prev === charId ? null : prev));
    }, 360);
  };

  const topSlots: Array<{ rank: number; char: Character | null }> = [0, 1, 2].map((idx) => ({
    rank: idx + 1,
    char: topRow[idx] || null,
  }));

  const bottomSlots: Array<{ rank: number; char: Character | null }> = [0, 1, 2, 3].map((idx) => ({
    rank: idx + 4,
    char: bottomRow[idx] || null,
  }));

  const renderCharacterNameItem = (
    rank: number,
    char: Character | null,
    isTopRow: boolean,
    offsetClass: string
  ) => {
    if (!char) {
      return (
        <div
          key={`empty-slot-${rank}`}
          data-testid={`most-loved-empty-${rank}`}
          className={`flex flex-col items-center justify-center py-0.5 ${offsetClass}`}
        >
          <span
            className="inline-flex items-center gap-0.5 text-[8.5px] sm:text-[10px] font-display font-extrabold text-[#244D80]/75 tabular-nums leading-none"
            style={RANK_HALO_STYLE}
          >
            <span>{rank}</span>
            <span className="font-wiiiish font-normal text-[10px] sm:text-xs opacity-75">···</span>
          </span>
        </div>
      );
    }

    const isLiked = likedCharacterIds.includes(char.id);
    const isPopping = poppingId === char.id;
    const likesCount = Math.max(0, Math.floor(Number(char.likes) || 0));
    const tailStarColor = TAIL_STAR_COLORS[(rank - 1) % TAIL_STAR_COLORS.length];

    return (
      <article
        key={char.id}
        data-testid={`podium-rank-${rank}`}
        data-character-id={char.id}
        className={`min-w-0 w-full flex flex-col items-center text-center gap-0.5 relative z-10 transition-transform duration-200 hover:-translate-y-0.5 ${offsetClass}`}
      >
        {/* Tiny rank number + Wiiiish-stylized curly character name (NO avatar, NEVER truncated) */}
        <button
          type="button"
          onClick={() => onSelectCharacter(char)}
          aria-label={`Xem hồ sơ ${char.name} (hạng ${rank})`}
          className="group inline-flex items-center justify-center gap-[1px] sm:gap-1 min-w-0 max-w-full px-0.5 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244978]"
        >
          <span
            aria-label={`Hạng ${rank}`}
            className="inline-flex items-center gap-[1px] text-[8px] sm:text-[9.5px] font-display font-extrabold text-[#1F477A] tabular-nums leading-none shrink-0"
            style={RANK_HALO_STYLE}
          >
            {rank === 1 && <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-[#D08205] fill-[#FFE066]" />}
            <span>{rank}</span>
          </span>

          <WiiiishLeftSwirl />

          <h3
            title={char.name}
            className={`font-wiiiish font-normal text-[#255799] group-hover:text-[#183E73] min-w-0 max-w-full whitespace-normal break-words text-center leading-[1.2] py-0.5 transition-colors ${getMostLovedNameSizeClass(
              char.name,
              isTopRow
            )}`}
            style={{
              ...WIIIISH_NAME_HALO,
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {char.name}
          </h3>

          <WiiiishRightSwirl starColor={tailStarColor} />
        </button>

        {/* Compact Inline 1-Like-Per-Person Heart Control */}
        <button
          type="button"
          onClick={(e) => triggerLike(e, char.id)}
          data-testid={`leaderboard-like-btn-${char.id}`}
          aria-pressed={isLiked}
          aria-label={
            isLiked
              ? `Bỏ tim cho ${char.name} (${likesCount} tim)`
              : `Thả tim cho ${char.name} (${likesCount} tim)`
          }
          className={`inline-flex items-center justify-center gap-0.5 sm:gap-1 min-h-[19px] sm:min-h-[22px] px-1.5 sm:px-2 py-0.5 rounded-full text-[8.5px] sm:text-[10px] font-display font-extrabold cursor-pointer active:scale-90 transition-all ${
            isLiked
              ? 'bg-[#CFE7FF] text-[#1D5499] shadow-[0_2px_6px_rgba(45,107,196,0.24)]'
              : 'bg-[#FFFDF9]/95 hover:bg-[#FFFFFF] text-[#234E85] shadow-[0_2px_6px_rgba(31,68,120,0.16)]'
          }`}
        >
          <Heart
            className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 transition-transform ${
              isLiked ? 'fill-[#3D86E0] text-[#235CAE]' : 'text-[#4C88D4] fill-transparent'
            } ${isPopping ? 'animate-heart-pop' : ''}`}
          />
          <span className="tabular-nums leading-none">{likesCount}</span>
        </button>
      </article>
    );
  };

  return (
    <section
      id="character-leaderboard-section"
      data-testid="character-leaderboard"
      aria-label="Most Loved — Bảng xếp hạng nhân vật"
      className="rounded-[22px] sm:rounded-[26px] most-loved-ocean-bg lineless-card relative overflow-hidden max-w-[600px] mx-auto w-full px-2 sm:px-5 py-2.5 sm:py-4 flex flex-col justify-center min-h-[210px] sm:min-h-[338px]"
    >
      {/* Crisp original-aspect 1200x675 cat-ear pastel blue image (no blur, no cloudy overlay) */}
      <img
        src="/assets/aistudio/IMG_0277_45b646e3.jpeg"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Delicate White-Dashed Connector Lines radiating from Most Loved */}
      <svg
        viewBox="0 0 900 420"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 sm:inset-x-5 inset-y-2.5 sm:inset-y-4 w-[calc(100%-1.5rem)] sm:w-[calc(100%-2.5rem)] h-[calc(100%-1.25rem)] sm:h-[calc(100%-2rem)] opacity-70"
      >
        <path d="M 352 162 L 220 105" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
        <path d="M 450 146 L 450 112" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
        <path d="M 548 162 L 680 105" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />

        <path d="M 326 244 L 135 292" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
        <path d="M 404 258 L 340 304" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
        <path d="M 496 258 L 560 304" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
        <path d="M 574 244 L 765 292" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 5" />
      </svg>

      {characters.length === 0 ? (
        <div className="relative z-10 flex flex-col items-center text-center gap-2 w-full">
          <h2 className="m-0 flex items-center justify-center gap-1.5 w-full">
            {titles.mostLovedTitle === DEFAULT_SITE_TITLES.mostLovedTitle ? (
              <>
                <span className="sr-only">{titles.mostLovedTitle}</span>
                <MostLovedStickerBadge />
              </>
            ) : (
              <span
                className="font-display font-extrabold text-2xl sm:text-4xl text-[#244978] tracking-wide px-4 py-1"
                style={WIIIISH_NAME_HALO}
              >
                {titles.mostLovedTitle}
              </span>
            )}
            <EditableTitle
              iconOnly
              value={titles.mostLovedTitle}
              onSave={(val) => onUpdateTitle?.('mostLovedTitle', val)}
              isEditable={canEdit}
              editLabel="tiêu đề Most Loved"
            />
          </h2>
          <EditableTitle
            as="p"
            multiline
            value={titles.mostLovedEmptyText}
            onSave={(val) => onUpdateTitle?.('mostLovedEmptyText', val)}
            isEditable={canEdit}
            editLabel="chữ trống Most Loved"
            className="text-[11px] sm:text-xs font-wiiiish text-[#255799]"
            renderDisplay={(val) => <span style={WIIIISH_NAME_HALO}>{val}</span>}
          />
        </div>
      ) : (
        <div className="relative z-10 w-full flex flex-col gap-1 sm:gap-2.5">
          {/* TOP CLUSTER: 3 CHARACTER NAMES (RANKS 1, 2, 3) */}
          <div
            data-testid="most-loved-top-row"
            className="grid grid-cols-3 gap-1 sm:gap-3 w-full items-end"
          >
            {topSlots.map(({ rank, char }, idx) =>
              renderCharacterNameItem(rank, char, true, TOP_SCATTER_OFFSETS[idx] || '')
            )}
          </div>

          {/* CENTER FLUID-SCALING "Most Loved" STICKER */}
          <header className="text-center my-0 sm:my-0.5 relative flex flex-col items-center w-full">
            <h2 className="m-0 flex items-center justify-center gap-1.5 w-full">
              {titles.mostLovedTitle === DEFAULT_SITE_TITLES.mostLovedTitle ? (
                <>
                  <span className="sr-only">{titles.mostLovedTitle}</span>
                  <MostLovedStickerBadge />
                </>
              ) : (
                <span
                  className="font-display font-extrabold text-2xl sm:text-4xl text-[#244978] tracking-wide px-4 py-1"
                  style={WIIIISH_NAME_HALO}
                >
                  {titles.mostLovedTitle}
                </span>
              )}
              <EditableTitle
                iconOnly
                value={titles.mostLovedTitle}
                onSave={(val) => onUpdateTitle?.('mostLovedTitle', val)}
                isEditable={canEdit}
                editLabel="tiêu đề Most Loved"
              />
            </h2>
          </header>

          {/* BOTTOM CLUSTER: 4 CHARACTER NAMES (RANKS 4, 5, 6, 7) — ALWAYS 4 IN ONE ROW */}
          <div
            data-testid="most-loved-bottom-row"
            className="grid grid-cols-4 gap-0.5 sm:gap-2 w-full items-start"
          >
            {bottomSlots.map(({ rank, char }, idx) =>
              renderCharacterNameItem(rank, char, false, BOTTOM_SCATTER_OFFSETS[idx] || '')
            )}
          </div>

          {/* RANK 8+ EXTRA LIST (ONLY IF > 7 CHARACTERS, COMPACT) */}
          {extra.length > 0 && (
            <div className="w-full mt-1 pt-1.5 border-t border-dashed border-[#FFFFFF]/80">
              <div className="flex items-center justify-between gap-2 px-1 mb-1">
                <EditableTitle
                  value={titles.mostLovedExtraHeadingTemplate}
                  onSave={(val) => onUpdateTitle?.('mostLovedExtraHeadingTemplate', val)}
                  isEditable={canEdit}
                  editLabel="tiêu đề danh sách hạng 8+"
                  className="text-[9.5px] sm:text-[10.5px] font-display font-extrabold text-[#1F477A]"
                  renderDisplay={(tmpl) => (
                    <span style={RANK_HALO_STYLE}>
                      {formatCountText(tmpl, extra.length)}
                    </span>
                  )}
                />
                <EditableTitle
                  value={titles.mostLovedScrollHint}
                  onSave={(val) => onUpdateTitle?.('mostLovedScrollHint', val)}
                  isEditable={canEdit}
                  editLabel="gợi ý cuộn xem thêm"
                  className="text-[9.5px] sm:text-[10.5px] font-wiiiish text-[#255799]"
                  renderDisplay={(val) => <span style={WIIIISH_NAME_HALO}>{val}</span>}
                />
              </div>
              <div
                data-testid="leaderboard-rest-list"
                className="max-h-[112px] overflow-y-auto pr-1 flex flex-wrap justify-center gap-1.5 overscroll-contain"
              >
                {extra.map((char, idx) => {
                  const rank = idx + 8;
                  const isLiked = likedCharacterIds.includes(char.id);
                  const isPopping = poppingId === char.id;
                  const likesCount = Math.max(0, Math.floor(Number(char.likes) || 0));

                  return (
                    <div
                      key={char.id}
                      data-testid={`leaderboard-row-${rank}`}
                      data-character-id={char.id}
                      className="inline-flex items-center gap-1.5 max-w-full rounded-2xl bg-[#FFFDF9]/95 px-2.5 py-1 shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCharacter(char)}
                        aria-label={`Hạng ${rank}: ${char.name}`}
                        className="inline-flex items-center gap-1 min-w-0 max-w-full text-left cursor-pointer group"
                      >
                        <span className="text-[9px] font-display font-extrabold text-[#1F477A] tabular-nums shrink-0">
                          {rank}
                        </span>
                        <span
                          className={`font-wiiiish text-[#255799] min-w-0 max-w-full whitespace-normal break-words text-left leading-[1.2] group-hover:text-[#183E73] ${getMostLovedExtraNameSizeClass(
                            char.name
                          )}`}
                          style={{
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                          }}
                        >
                          {char.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => triggerLike(e, char.id)}
                        data-testid={`leaderboard-like-btn-${char.id}`}
                        aria-pressed={isLiked}
                        aria-label={
                          isLiked
                            ? `Bỏ tim cho ${char.name} (${likesCount} tim)`
                            : `Thả tim cho ${char.name} (${likesCount} tim)`
                        }
                        className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full text-[9px] font-display font-extrabold shrink-0 cursor-pointer active:scale-90 transition-transform ${
                          isLiked ? 'text-[#1D5499]' : 'text-[#234E85]'
                        }`}
                      >
                        <Heart
                          className={`w-2.5 h-2.5 ${
                            isLiked ? 'fill-[#3D86E0] text-[#235CAE]' : 'text-[#4C88D4] fill-transparent'
                          } ${isPopping ? 'animate-heart-pop' : ''}`}
                        />
                        <span className="tabular-nums">{likesCount}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
