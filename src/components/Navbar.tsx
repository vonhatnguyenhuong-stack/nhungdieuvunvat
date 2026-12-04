import React from 'react';
import { Sun, Moon, Lock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { ThemeMode } from '../types';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  isAdminLoggedIn: boolean;
  onReturnToCover: () => void;
  visitorCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  onOpenAdmin,
  isAdminLoggedIn,
  onReturnToCover,
  visitorCount,
}) => {
  const isDark = theme === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-colors duration-300 ${
        isDark
          ? 'bg-[#0f172a]/95 border-[#A5C4D4]/25 text-[#E2EDF8]'
          : 'bg-[#f5f7fa]/95 border-[#3B526D]/15 text-[#2C4A6F]'
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        {/* Logo and Return to Cover */}
        <div className="flex items-center gap-2">
          <button
            onClick={onReturnToCover}
            title="Quay lại trang bìa"
            aria-label="Quay lại trang bìa"
            className={`p-1.5 rounded-full transition-all duration-200 cursor-pointer ${
              isDark
                ? 'hover:bg-[#16273e] text-[#A5C4D4]'
                : 'hover:bg-[#e2edf8] text-[#2C4A6F]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex flex-col">
            <button
              onClick={onReturnToCover}
              className="text-left font-ballet text-2xl sm:text-3xl tracking-wide cursor-pointer hover:opacity-85 transition-opacity leading-tight"
            >
              Falling Behind
            </button>
            <span
              className={`text-[9px] uppercase tracking-widest font-clean font-semibold ${
                isDark ? 'text-[#A5C4D4]' : 'text-[#3B526D]'
              }`}
            >
              VISITORS · {visitorCount}
            </span>
          </div>
        </div>

        {/* Right Actions: Theme Toggle and Admin Login */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Light/Dark Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label={`Chuyển sang chế độ ${isDark ? 'Sáng (Light)' : 'Tối (Dark)'}`}
            className={`px-3 py-1.5 rounded-full border transition-all duration-200 cursor-pointer flex items-center gap-1.5 font-clean text-xs font-semibold ${
              isDark
                ? 'bg-[#132238]/90 border-[#A5C4D4]/35 text-[#E2EDF8] hover:bg-[#1b2f4c]'
                : 'bg-white/90 border-[#3B526D]/25 text-[#2C4A6F] hover:bg-[#e2edf8]'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-200" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#2C4A6F]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          {/* Admin Login Button */}
          <button
            onClick={onOpenAdmin}
            aria-label={isAdminLoggedIn ? 'Quản trị viên đã đăng nhập' : 'Đăng nhập Admin'}
            className={`px-3.5 py-1.5 rounded-full border text-xs sm:text-sm font-clean font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-xs ${
              isAdminLoggedIn
                ? isDark
                  ? 'bg-emerald-800/90 text-emerald-100 border-emerald-500/40'
                  : 'bg-emerald-700 text-white border-transparent'
                : isDark
                ? 'bg-[#A5C4D4] text-[#0a1424] border-transparent hover:bg-[#c2dbeb]'
                : 'bg-[#2C4A6F] text-white border-transparent hover:bg-[#1e3552]'
            }`}
          >
            {isAdminLoggedIn ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Admin</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Admin</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
