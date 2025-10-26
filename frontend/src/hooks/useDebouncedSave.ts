/**
 * Hook for debounced auto-save after AI suggestions
 * 
 * Provides a debounced save mechanism that waits for a period of inactivity
 * before saving the document, preventing excessive API calls.
 */

import { useCallback, useRef } from 'react';

interface UseDebouncedSaveOptions {
  delay?: number; // milliseconds
  onSave: () => void | Promise<void>;
}

export const useDebouncedSave = (options: UseDebouncedSaveOptions) => {
  const { delay = 500, onSave } = options;
  const timeoutRef = useRef<number | undefined>(undefined);

  const triggerSave = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = window.setTimeout(() => {
      onSave();
    }, delay);
  }, [delay, onSave]);

  const cancelSave = useCallback(() => {
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  const saveImmediately = useCallback(() => {
    // Cancel any pending save
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }
    // Save immediately
    onSave();
  }, [onSave]);

  return {
    triggerSave,
    cancelSave,
    saveImmediately,
  };
};