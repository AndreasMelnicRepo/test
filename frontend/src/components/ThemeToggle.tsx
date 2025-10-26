/**
 * Theme Toggle Component
 * 
 * Beautiful animated toggle for switching between light and dark modes
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="
        relative inline-flex h-10 w-10 items-center justify-center
        rounded-xl bg-white/80 dark:bg-gray-800/80
        border border-gray-200/50 dark:border-gray-700/50
        shadow-sm hover:shadow-md
        transition-all duration-300 ease-out
        hover:scale-105 active:scale-95
        focus-ring
        backdrop-blur-sm
      "
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <div className="relative w-5 h-5">
        <Sun
          className={`
            absolute inset-0 w-5 h-5 text-amber-500
            transition-all duration-500 ease-out
            ${theme === 'light' 
              ? 'opacity-100 rotate-0 scale-100' 
              : 'opacity-0 rotate-90 scale-75'
            }
          `}
        />
        <Moon
          className={`
            absolute inset-0 w-5 h-5 text-blue-400
            transition-all duration-500 ease-out
            ${theme === 'dark' 
              ? 'opacity-100 rotate-0 scale-100' 
              : 'opacity-0 -rotate-90 scale-75'
            }
          `}
        />
      </div>
    </button>
  );
}
