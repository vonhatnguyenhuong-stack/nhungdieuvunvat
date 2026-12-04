import React, { useEffect, useState } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  symbol: string;
}

const CANDY_SYMBOLS = ['🐚', '🍓', '✨', '🍭', '🩷'];

export const ParticleBurst: React.FC = () => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    let nextId = 0;

    const handlePointerDown = (e: PointerEvent) => {
      // Skip decorative click bursts on narrow/touch viewports to keep mobile taps instantaneous
      if (typeof window !== 'undefined' && (window.innerWidth < 768 || e.pointerType === 'touch')) {
        return;
      }
      if (typeof e.clientX !== 'number' || typeof e.clientY !== 'number') return;

      const symbol = CANDY_SYMBOLS[nextId % CANDY_SYMBOLS.length];
      const newParticle: Particle = {
        id: nextId++,
        x: e.clientX,
        y: e.clientY,
        symbol,
      };

      setParticles((prev) => [...prev.slice(-6), newParticle]);

      setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== newParticle.id));
      }, 850);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  if (particles.length === 0) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute select-none pointer-events-none animate-shell-pop text-xl sm:text-2xl leading-none"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
          }}
        >
          {p.symbol}
        </span>
      ))}
    </div>
  );
};
