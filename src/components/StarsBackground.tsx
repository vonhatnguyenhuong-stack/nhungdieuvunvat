import React, { useEffect, useMemo, useState } from 'react';

const SPARKLE_COLORS = ['#8ECAE6', '#FFE885', '#9EC5FE', '#A8E6CF', '#B5D8F8'];

export const StarsBackground: React.FC = () => {
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const sparkles = useMemo(() => {
    const count = isMobileViewport ? 8 : 18;
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      top: `${(6 + ((i * 19) % 88)).toFixed(1)}%`,
      left: `${(5 + ((i * 23) % 90)).toFixed(1)}%`,
      size: i % 3 === 0 ? 10 : i % 2 === 0 ? 8 : 6,
      color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
      delay: `${(i % 5) * 0.9}s`,
      duration: `${4.5 + (i % 4)}s`,
      opacity: isMobileViewport ? 0.45 : 0.45 + (i % 3) * 0.14,
      isDiamond: i % 4 === 0,
    }));
  }, [isMobileViewport]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {sparkles.map((star) => (
        <span
          key={star.id}
          className={`absolute pointer-events-none ${isMobileViewport ? '' : 'animate-pulse'}`}
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor: star.color,
            opacity: star.opacity,
            animationDelay: isMobileViewport ? undefined : star.delay,
            animationDuration: isMobileViewport ? undefined : star.duration,
            borderRadius: star.isDiamond ? '3px' : '9999px',
            transform: star.isDiamond ? 'rotate(45deg)' : undefined,
          }}
        />
      ))}
    </div>
  );
};
