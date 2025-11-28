import { useMemo } from 'react';
import { useThemeStore } from '../stores/themeStore';
import type { ThemeColors } from '../types';

export const useThemeColors = (): ThemeColors => {
  const { theme } = useThemeStore();

  return useMemo(() => {
    return theme === 'dark' ? {
      bg: {
        primary: '#1e1e1e',
        secondary: '#252526',
        tertiary: '#2d2d2d',
        hover: '#333',
        active: '#444',
        element: '#2a2a2a',
        selected: 'rgba(217, 70, 239, 0.2)',
      },
      border: {
        primary: '#333',
        secondary: '#444',
        element: '#555',
      },
      text: {
        primary: '#ffffff',
        secondary: '#e5e7eb',
        tertiary: '#9ca3af',
        muted: '#6b7280',
      }
    } : {
      bg: {
        primary: '#ffffff',
        secondary: '#f9fafb',
        tertiary: '#f3f4f6',
        hover: '#f3f4f6',
        active: '#e5e7eb',
        element: '#fafafa',
        selected: 'rgba(217, 70, 239, 0.1)',
      },
      border: {
        primary: '#f3f4f6',
        secondary: '#e5e7eb',
        element: '#d1d5db',
      },
      text: {
        primary: '#111827',
        secondary: '#374151',
        tertiary: '#6b7280',
        muted: '#9ca3af',
      }
    };
  }, [theme]);
};

