import React from 'react';
import { Sun, Moon, Monitor, History } from 'lucide-react';
import { useStore } from '../store/useStore';

export const ThemeToggle: React.FC = () => {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const language = useStore((s) => s.language);
  const setIsVersionHistoryOpen = useStore((s) => s.setIsVersionHistoryOpen);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const options = [
    {
      id: 'light' as const,
      label: language === 'Türkçe' ? 'Açık Tema' : 'Light Theme',
      shortLabel: language === 'Türkçe' ? 'Açık' : 'Light',
      icon: Sun,
    },
    {
      id: 'dark' as const,
      label: language === 'Türkçe' ? 'Koyu Tema' : 'Dark Theme',
      shortLabel: language === 'Türkçe' ? 'Koyu' : 'Dark',
      icon: Moon,
    },
    {
      id: 'system' as const,
      label: language === 'Türkçe' ? 'Sistem Teması' : 'System Theme',
      shortLabel: language === 'Türkçe' ? 'Sistem' : 'System',
      icon: Monitor,
    },
  ];

  return (
    <div
      id="top-right-theme-bar"
      role="region"
      aria-label="Theme selector & versions"
      className={`fixed top-3.5 right-4 z-30 flex items-center gap-1.5 p-1 rounded-2xl border shadow-lg backdrop-blur-md select-none transition-all duration-150 ${
        isDark
          ? 'bg-[#1e1e24]/95 border-[#31313c] text-slate-100 shadow-black/50'
          : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-slate-200/60'
      }`}
    >
      {/* Version History Button (Sağ Üst Taraf) */}
      <button
        id="btn-header-version-history"
        type="button"
        onClick={() => setIsVersionHistoryOpen(true)}
        title={language === 'Türkçe' ? 'Proje Sürüm Geçmişi (Snapshots)' : 'Version History'}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-150 transform active:scale-95 ${
          isDark
            ? 'text-indigo-300 hover:text-white hover:bg-[#282832]'
            : 'text-indigo-600 hover:text-indigo-800 hover:bg-slate-100'
        }`}
      >
        <History className="w-3.5 h-3.5 text-indigo-500" />
        <span className="text-[11px] font-medium">
          {language === 'Türkçe' ? 'Sürümler' : 'Versions'}
        </span>
      </button>

      {/* Divider */}
      <div className={`w-[1px] h-5 mx-0.5 ${isDark ? 'bg-[#31313c]' : 'bg-slate-200'}`} />
      {options.map((opt) => {
        const Icon = opt.icon;
        const isSelected = theme === opt.id;
        return (
          <button
            key={opt.id}
            id={`theme-btn-${opt.id}`}
            type="button"
            onClick={() => setTheme(opt.id)}
            title={opt.label}
            aria-pressed={isSelected}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all duration-150 transform active:scale-95 ${
              isSelected
                ? isDark
                  ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                  : 'bg-indigo-600 text-white font-semibold shadow-sm'
                : isDark
                ? 'text-slate-400 hover:text-slate-200 hover:bg-[#282832]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">{opt.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
};
