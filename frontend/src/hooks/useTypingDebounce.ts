/**
 * Hook for debouncing user input
 * Only triggers callback after user has stopped typing for the specified delay
 */

import { useState, useEffect, useRef } from 'react';

interface UseTypingDebounceOptions {
  delay?: number; // milliseconds to wait after user stops typing
  onDebouncedChange?: (value: string) => void;
  enabled?: boolean; // whether to detect typing (default: true)
}

export const useTypingDebounce = (value: string, options: UseTypingDebounceOptions) => {
  const { delay = 3000, onDebouncedChange, enabled = true } = options;
  
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timeoutRef = useRef<number | undefined>(undefined);
  const isTypingRef = useRef(false);

  // Update debounced value only after user stops typing
  useEffect(() => {
    // Don't detect typing if disabled
    if (!enabled) {
      isTypingRef.current = false;
      return;
    }

    // Clear existing timeout
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = window.setTimeout(() => {
      setDebouncedValue(value);
      isTypingRef.current = false;
      onDebouncedChange?.(value);
    }, delay);

    // Mark as typing
    isTypingRef.current = true;

    // Cleanup
    return () => {
      if (timeoutRef.current !== undefined) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay, onDebouncedChange, enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current !== undefined) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    debouncedValue,
    isTyping: isTypingRef.current,
    hasChanged: value !== debouncedValue,
  };
};
