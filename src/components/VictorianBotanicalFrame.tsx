import React from 'react';
import { ThemeMode } from '../types';

interface VictorianBotanicalCardProps {
  children: React.ReactNode;
  theme?: ThemeMode;
  className?: string;
  onClick?: () => void;
  role?: string;
  tabIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  'aria-label'?: string;
}

export const VictorianBotanicalCard: React.FC<VictorianBotanicalCardProps> = ({
  children,
  className = '',
  onClick,
  role,
  tabIndex,
  onKeyDown,
  'aria-label': ariaLabel,
}) => {
  return (
    <div
      onClick={onClick}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      aria-label={ariaLabel}
      className={`group relative overflow-hidden transition-transform duration-200 rounded-[26px] bg-[#FFFDF9] text-[#5C3A2E] select-none lineless-card ${
        onClick
          ? 'cursor-pointer sm:hover:-translate-y-1 hover:bg-[#F2FAFF] active:scale-[0.98]'
          : ''
      } ${className}`}
    >
      <div className="relative z-10 w-full h-full p-4 sm:p-5 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
};

interface VictorianBotanicalFrameProps {
  children: React.ReactNode;
  theme?: ThemeMode;
  className?: string;
  containerId?: string;
  title?: string;
}

export const VictorianBotanicalFrame: React.FC<VictorianBotanicalFrameProps> = ({
  children,
  className = '',
  containerId,
}) => {
  return (
    <div
      id={containerId}
      className={`relative rounded-[28px] sm:rounded-[32px] bg-[#FFFDF9] text-[#5C3A2E] lineless-window overflow-hidden transition-opacity duration-200 ${className}`}
    >
      <div className="relative z-10 w-full h-full p-5 sm:p-6">{children}</div>
    </div>
  );
};

export const VictorianOvalContainer: React.FC<VictorianBotanicalFrameProps> = VictorianBotanicalFrame;
