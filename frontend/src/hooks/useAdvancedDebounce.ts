/**
 * Advanced debouncing hook with multiple strategies
 * 
 * Provides different debouncing strategies for different use cases:
 * - immediate: Execute immediately, then debounce subsequent calls
 * - trailing: Execute after delay, cancel previous calls
 * - leading: Execute immediately on first call, then debounce
 */

import { useCallback, useRef, useEffect } from 'react';

export type DebounceStrategy = 'immediate' | 'trailing' | 'leading';

interface UseAdvancedDebounceOptions {
  delay: number;
  strategy?: DebounceStrategy;
  maxWait?: number; // Maximum time to wait before forcing execution
  leading?: boolean;
  trailing?: boolean;
}

export function useAdvancedDebounce<T extends (...args: any[]) => any>(
  callback: T,
  options: UseAdvancedDebounceOptions
): T {
  const {
    delay,
    strategy = 'trailing',
    maxWait,
    leading = false,
    trailing = true,
  } = options;

  const timeoutRef = useRef<number | undefined>(undefined);
  const maxTimeoutRef = useRef<number | undefined>(undefined);
  const lastCallTimeRef = useRef<number>(0);
  const lastInvokeTimeRef = useRef<number>(0);
  const lastArgsRef = useRef<Parameters<T> | undefined>(undefined);

  const invokeCallback = useCallback((...args: Parameters<T>) => {
    lastInvokeTimeRef.current = Date.now();
    return callback(...args);
  }, [callback]);

  const shouldInvoke = useCallback((time: number) => {
    const timeSinceLastCall = time - lastCallTimeRef.current;
    const timeSinceLastInvoke = time - lastInvokeTimeRef.current;

    return (
      lastCallTimeRef.current === 0 ||
      timeSinceLastCall >= delay ||
      (maxWait !== undefined && timeSinceLastInvoke >= maxWait)
    );
  }, [delay, maxWait]);

  const leadingEdge = useCallback((time: number) => {
    lastInvokeTimeRef.current = time;
    timeoutRef.current = window.setTimeout(timerExpired, delay);
    return leading && lastArgsRef.current ? invokeCallback(...lastArgsRef.current) : undefined;
  }, [leading, delay, invokeCallback]);

  const remainingWait = useCallback((time: number) => {
    const timeSinceLastCall = time - lastCallTimeRef.current;
    const timeSinceLastInvoke = time - lastInvokeTimeRef.current;
    const timeWaiting = delay - timeSinceLastCall;

    return maxWait === undefined
      ? timeWaiting
      : Math.min(timeWaiting, maxWait - timeSinceLastInvoke);
  }, [delay, maxWait]);

  const trailingEdge = useCallback((time: number) => {
    timeoutRef.current = undefined;
    if (trailing && lastArgsRef.current) {
      return invokeCallback(...lastArgsRef.current);
    }
    lastArgsRef.current = undefined;
    return undefined;
  }, [trailing, invokeCallback]);

  const timerExpired = useCallback(() => {
    const time = Date.now();
    if (shouldInvoke(time)) {
      return trailingEdge(time);
    }
    const timeWaiting = remainingWait(time);
    timeoutRef.current = window.setTimeout(timerExpired, timeWaiting);
  }, [shouldInvoke, trailingEdge, remainingWait]);

  const cancel = useCallback(() => {
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }
    if (maxTimeoutRef.current !== undefined) {
      clearTimeout(maxTimeoutRef.current);
    }
    lastCallTimeRef.current = 0;
    lastInvokeTimeRef.current = 0;
    lastArgsRef.current = undefined;
    timeoutRef.current = undefined;
    maxTimeoutRef.current = undefined;
  }, []);

  const flush = useCallback(() => {
    return timeoutRef.current === undefined
      ? undefined
      : trailingEdge(Date.now());
  }, [trailingEdge]);

  const debounced = useCallback(
    ((...args: Parameters<T>) => {
      const time = Date.now();
      const isInvoking = shouldInvoke(time);

      lastArgsRef.current = args;
      lastCallTimeRef.current = time;

      if (isInvoking) {
        if (timeoutRef.current === undefined) {
          return leadingEdge(time);
        }
        if (maxWait) {
          timeoutRef.current = window.setTimeout(timerExpired, delay);
          return invokeCallback(...args);
        }
        return leadingEdge(time);
      }

      if (timeoutRef.current === undefined) {
        timeoutRef.current = window.setTimeout(timerExpired, delay);
      }

      return undefined;
    }) as T,
    [shouldInvoke, leadingEdge, timerExpired, maxWait, delay, invokeCallback]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current !== undefined) {
        clearTimeout(timeoutRef.current);
      }
      if (maxTimeoutRef.current !== undefined) {
        clearTimeout(maxTimeoutRef.current);
      }
    };
  }, []);

  return Object.assign(debounced, {
    cancel,
    flush,
  });
}