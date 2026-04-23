'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Theme {
  id: string;
  name: string;
  icon: string;
  colors: {
    background: string;
    foreground: string;
    card: string;
    cardForeground: string;
    cardHover: string;
    border: string;
    primary: string;
    primaryHover: string;
    primaryForeground: string;
    secondary: string;
    secondaryForeground: string;
    accent: string;
    accentForeground: string;
    muted: string;
    mutedForeground: string;
    destructive: string;
    destructiveForeground: string;
    success: string;
    successForeground: string;
    ring: string;
    input: string;
  };
}

const themes: Theme[] = [
  {
    id: 'dark',
    name: '深色主题',
    icon: '🌙',
    colors: {
      background: '#0a0a0a',
      foreground: '#ededed',
      card: '#111827',
      cardForeground: '#f9fafb',
      cardHover: '#1f2937',
      border: '#374151',
      primary: '#3b82f6',
      primaryHover: '#2563eb',
      primaryForeground: '#ffffff',
      secondary: '#1f2937',
      secondaryForeground: '#f9fafb',
      accent: '#8b5cf6',
      accentForeground: '#ffffff',
      muted: '#111827',
      mutedForeground: '#9ca3af',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#3b82f6',
      input: '#1f2937',
    },
  },
  {
    id: 'light',
    name: '浅色主题',
    icon: '☀️',
    colors: {
      background: '#f9fafb',
      foreground: '#111827',
      card: '#ffffff',
      cardForeground: '#111827',
      cardHover: '#f3f4f6',
      border: '#e5e7eb',
      primary: '#3b82f6',
      primaryHover: '#2563eb',
      primaryForeground: '#ffffff',
      secondary: '#f3f4f6',
      secondaryForeground: '#111827',
      accent: '#8b5cf6',
      accentForeground: '#ffffff',
      muted: '#f3f4f6',
      mutedForeground: '#6b7280',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#3b82f6',
      input: '#ffffff',
    },
  },
  {
    id: 'ocean',
    name: '海洋主题',
    icon: '🌊',
    colors: {
      background: '#0c1929',
      foreground: '#e0f2fe',
      card: '#0f2847',
      cardForeground: '#e0f2fe',
      cardHover: '#1e3a5f',
      border: '#1e40af',
      primary: '#0ea5e9',
      primaryHover: '#0284c7',
      primaryForeground: '#ffffff',
      secondary: '#1e3a5f',
      secondaryForeground: '#e0f2fe',
      accent: '#06b6d4',
      accentForeground: '#ffffff',
      muted: '#0f2847',
      mutedForeground: '#7dd3fc',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#0ea5e9',
      input: '#1e3a5f',
    },
  },
  {
    id: 'forest',
    name: '森林主题',
    icon: '🌲',
    colors: {
      background: '#052e16',
      foreground: '#dcfce7',
      card: '#064e3b',
      cardForeground: '#dcfce7',
      cardHover: '#047857',
      border: '#166534',
      primary: '#22c55e',
      primaryHover: '#16a34a',
      primaryForeground: '#ffffff',
      secondary: '#064e3b',
      secondaryForeground: '#dcfce7',
      accent: '#84cc16',
      accentForeground: '#ffffff',
      muted: '#064e3b',
      mutedForeground: '#86efac',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#22c55e',
      input: '#064e3b',
    },
  },
  {
    id: 'sunset',
    name: '日落主题',
    icon: '🌅',
    colors: {
      background: '#1c1917',
      foreground: '#fef3c7',
      card: '#292524',
      cardForeground: '#fef3c7',
      cardHover: '#44403c',
      border: '#78350f',
      primary: '#f97316',
      primaryHover: '#ea580c',
      primaryForeground: '#ffffff',
      secondary: '#292524',
      secondaryForeground: '#fef3c7',
      accent: '#eab308',
      accentForeground: '#ffffff',
      muted: '#292524',
      mutedForeground: '#fcd34d',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#f97316',
      input: '#292524',
    },
  },
  {
    id: 'purple',
    name: '紫色主题',
    icon: '💜',
    colors: {
      background: '#1e1b4b',
      foreground: '#ede9fe',
      card: '#312e81',
      cardForeground: '#ede9fe',
      cardHover: '#4338ca',
      border: '#5b21b6',
      primary: '#8b5cf6',
      primaryHover: '#7c3aed',
      primaryForeground: '#ffffff',
      secondary: '#312e81',
      secondaryForeground: '#ede9fe',
      accent: '#a855f7',
      accentForeground: '#ffffff',
      muted: '#312e81',
      mutedForeground: '#c4b5fd',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      success: '#10b981',
      successForeground: '#ffffff',
      ring: '#8b5cf6',
      input: '#312e81',
    },
  },
];

interface ThemeContextType {
  currentTheme: Theme;
  themes: Theme[];
  setTheme: (themeId: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('streamlens-theme') || 'dark';
    }
    return 'dark';
  });

  const currentTheme = themes.find((t) => t.id === themeId) || themes[0];

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('streamlens-theme', themeId);
    }

    const root = document.documentElement;
    
    root.style.setProperty('--background', currentTheme.colors.background);
    root.style.setProperty('--foreground', currentTheme.colors.foreground);
    root.style.setProperty('--card', currentTheme.colors.card);
    root.style.setProperty('--card-foreground', currentTheme.colors.cardForeground);
    root.style.setProperty('--card-hover', currentTheme.colors.cardHover);
    root.style.setProperty('--border', currentTheme.colors.border);
    root.style.setProperty('--primary', currentTheme.colors.primary);
    root.style.setProperty('--primary-hover', currentTheme.colors.primaryHover);
    root.style.setProperty('--primary-foreground', currentTheme.colors.primaryForeground);
    root.style.setProperty('--secondary', currentTheme.colors.secondary);
    root.style.setProperty('--secondary-foreground', currentTheme.colors.secondaryForeground);
    root.style.setProperty('--accent', currentTheme.colors.accent);
    root.style.setProperty('--accent-foreground', currentTheme.colors.accentForeground);
    root.style.setProperty('--muted', currentTheme.colors.muted);
    root.style.setProperty('--muted-foreground', currentTheme.colors.mutedForeground);
    root.style.setProperty('--destructive', currentTheme.colors.destructive);
    root.style.setProperty('--destructive-foreground', currentTheme.colors.destructiveForeground);
    root.style.setProperty('--success', currentTheme.colors.success);
    root.style.setProperty('--success-foreground', currentTheme.colors.successForeground);
    root.style.setProperty('--ring', currentTheme.colors.ring);
    root.style.setProperty('--input', currentTheme.colors.input);
  }, [currentTheme]);

  const handleSetTheme = (id: string) => {
    setThemeId(id);
  };

  return (
    <ThemeContext.Provider value={{ currentTheme, themes, setTheme: handleSetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
