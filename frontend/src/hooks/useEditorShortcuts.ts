/**
 * Hook for editor keyboard shortcuts
 * 
 * Requirement: "Implement keyboard shortcuts (e.g., Cmd/Ctrl + K for AI menu)"
 */

import { useEffect, useCallback } from 'react';
import { EditorShortcut } from '../types';

/**
 * Check if key combination matches shortcut
 */
function matchesShortcut(event: KeyboardEvent, shortcut: EditorShortcut): boolean {
  // Check key
  if (event.key.toLowerCase() !== shortcut.key.toLowerCase()) {
    return false;
  }

  // Check modifiers
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  // Handle Cmd (Mac) / Ctrl (Windows/Linux)
  if (shortcut.ctrl || shortcut.meta) {
    if (isMac) {
      if (!event.metaKey) return false;
    } else {
      if (!event.ctrlKey) return false;
    }
  }

  // Check Shift
  if (shortcut.shift && !event.shiftKey) return false;
  if (!shortcut.shift && event.shiftKey) return false;

  // Check Alt
  if (shortcut.alt && !event.altKey) return false;
  if (!shortcut.alt && event.altKey) return false;

  return true;
}

/**
 * Register editor keyboard shortcuts
 * 
 * @param shortcuts - Array of keyboard shortcuts to register
 */
export const useEditorShortcuts = (shortcuts: EditorShortcut[]) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    for (const shortcut of shortcuts) {
      if (matchesShortcut(event, shortcut)) {
        event.preventDefault();
        event.stopPropagation();
        
        try {
          shortcut.action();
        } catch (error) {
          console.error('Error executing shortcut:', error);
        }
        
        break; // Only execute first matching shortcut
      }
    }
  }, [shortcuts]);

  useEffect(() => {
    // Add event listener
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup on unmount
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
};

