import React from 'react';
import { ThemeMode } from '../types';

interface BannerProps {
  theme: ThemeMode;
}

export const Banner: React.FC<BannerProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  return (
    <section
      aria-label="Welcome to Falling Behind"
      className="relative w-full max-w-4xl mx-auto px-4 pt-3 pb-2.5 sm:pt-4 sm:pb-3 select-none"
    >
      {/* 
        The Welcome Section itself takes on the visual identity of the original angel illustration.
        Preserves:
        - Three hand-drawn angels (left with bow, center on cloud, right with heart)
        - Original cream-colored vintage background (#FEFBF4 / #FAF6EC)
        - Subtle vertical lace ribbons running top-to-bottom
        - Small decorative sparkle stars and delicate hearts
        - Scattered tiny dots
      */}
      <div
        className={`relative w-full overflow-hidden rounded-[36px] transition-colors duration-500 shadow-md border ${
          isDark
            ? 'bg-[#0f172a]/95 border-[#A5C4D4]/30 shadow-[0_8px_30px_rgba(2,6,23,0.45)]'
            : 'bg-[#f5f7fa]/95 border-[#3B526D]/20 shadow-[0_8px_25px_rgba(44,74,111,0.08)]'
        }`}
      >
        {/* Dual hairline highlight */}
        <div
          className={`absolute inset-1 rounded-[32px] pointer-events-none z-10 border ${
            isDark ? 'border-[#A5C4D4]/15' : 'border-[#3B526D]/10'
          }`}
        />

        {/* Aspect-ratio container maintaining proportional framing across desktop and mobile */}
        <div className="relative w-full aspect-[1080/680] max-h-[460px] flex items-center justify-center overflow-hidden">
          {/* Authentic angel illustration asset: strictly original line art, lace, and antique paper */}
          <img
            src="/assets/aistudio/angels_welcome_landscape.jpg"
            alt="Three little angels among lace patterns and stars"
            className={`w-full h-full object-cover object-center pointer-events-none transition-all duration-500 ${
              isDark
                ? 'opacity-90 brightness-95 contrast-105'
                : 'opacity-100'
            }`}
          />

          {/* Very subtle ambient vintage paper grain & soft edge vignette to melt into the site layout */}
          <div
            className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
              isDark
                ? 'bg-gradient-to-b from-[#0f172a]/20 via-transparent to-[#0f172a]/35'
                : 'bg-gradient-to-b from-white/10 via-transparent to-[#f5f7fa]/25'
            }`}
          />

          {/* 
            CAPTION / TEXT REPLACEMENT:
            "if life is a movie, then you're the best part"
            - Centered neatly underneath the three angels
            - Elegant italic serif lettering (Cormorant Garamond italic)
            - Delicate, slender weight (font-normal)
            - Natural italic slant
            - Refined letter spacing
          */}
          <div className="absolute inset-x-0 top-[70%] sm:top-[71%] md:top-[72%] flex flex-col items-center justify-center px-4 sm:px-8 text-center pointer-events-none z-20">
            <p
              className={`font-vintage italic font-normal text-[14px] xs:text-[16px] sm:text-[21px] md:text-[24px] tracking-[0.06em] sm:tracking-[0.08em] leading-relaxed transition-colors duration-300 drop-shadow-xs ${
                isDark ? 'text-[#1c3552]' : 'text-[#2C4A6F]'
              }`}
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontStyle: 'italic',
                fontWeight: 500,
              }}
            >
              “if life is a movie, then you’re the best part”
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
