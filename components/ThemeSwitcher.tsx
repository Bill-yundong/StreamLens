'use client';

import { useState, useRef, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';

export default function ThemeSwitcher() {
  const { currentTheme, themes, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-theme-border bg-theme-card hover:bg-theme-card-hover transition-colors"
      >
        <span className="text-lg">{currentTheme.icon}</span>
        <span className="text-sm text-theme-foreground hidden sm:inline">
          {currentTheme.name}
        </span>
        <svg
          className={`w-4 h-4 text-theme-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-theme-border bg-theme-card shadow-xl z-50 overflow-hidden">
          <div className="p-2">
            <p className="text-xs text-theme-muted-foreground px-3 py-2 font-medium uppercase tracking-wider">
              选择主题
            </p>
            {themes.map((theme) => (
              <button
                key={theme.id}
                onClick={() => {
                  setTheme(theme.id);
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors
                  ${currentTheme.id === theme.id
                    ? 'bg-theme-primary text-theme-primary-foreground'
                    : 'text-theme-foreground hover:bg-theme-card-hover'
                  }
                `}
              >
                <span className="text-xl">{theme.icon}</span>
                <span className="text-sm font-medium">{theme.name}</span>
                {currentTheme.id === theme.id && (
                  <svg
                    className="w-4 h-4 ml-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          
          <div className="border-t border-theme-border p-3">
            <div className="grid grid-cols-6 gap-1">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    setTheme(theme.id);
                    setIsOpen(false);
                  }}
                  className={`
                    w-full aspect-square rounded-md border-2 transition-all flex items-center justify-center
                    ${currentTheme.id === theme.id
                      ? 'border-theme-ring scale-110'
                      : 'border-transparent hover:scale-105'
                    }
                  `}
                  style={{ backgroundColor: theme.colors.primary }}
                  title={theme.name}
                >
                  <span className="text-xs">{theme.icon}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-theme-muted-foreground text-center mt-2">
              快速切换
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
