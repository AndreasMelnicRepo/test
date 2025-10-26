import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useTypingDebounce } from '../useTypingDebounce';

describe('useTypingDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should initialize with correct values', () => {
    const { result } = renderHook(() => useTypingDebounce('initial', {
      delay: 1000,
      onDebouncedChange: vi.fn()
    }));

    expect(result.current.debouncedValue).toBe('initial');
    expect(result.current.isTyping).toBe(false);
    expect(result.current.hasChanged).toBe(false);
  });

  it('should set isTyping to true when value changes', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTypingDebounce(value, {
        delay: 1000,
        onDebouncedChange: vi.fn()
      }),
      { initialProps: { value: 'initial' } }
    );

    rerender({ value: 'changed' });

    expect(result.current.isTyping).toBe(true);
    expect(result.current.hasChanged).toBe(true);
  });

  it('should call onDebouncedChange after delay', () => {
    const mockOnDebouncedChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useTypingDebounce(value, {
        delay: 1000,
        onDebouncedChange: mockOnDebouncedChange
      }),
      { initialProps: { value: 'initial' } }
    );

    rerender({ value: 'changed' });

    expect(mockOnDebouncedChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockOnDebouncedChange).toHaveBeenCalledWith('changed');
    expect(result.current.isTyping).toBe(false);
  });

  it('should not call onDebouncedChange if value is same as initial', () => {
    const mockOnDebouncedChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useTypingDebounce(value, {
        delay: 1000,
        onDebouncedChange: mockOnDebouncedChange
      }),
      { initialProps: { value: 'initial' } }
    );

    // Wait for initial debounce to complete
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Clear any calls from initial setup
    mockOnDebouncedChange.mockClear();

    // Change to same value
    rerender({ value: 'initial' });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockOnDebouncedChange).not.toHaveBeenCalled();
  });

  it('should clear timeout when value changes again', () => {
    const mockOnDebouncedChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useTypingDebounce(value, {
        delay: 1000,
        onDebouncedChange: mockOnDebouncedChange
      }),
      { initialProps: { value: 'initial' } }
    );

    rerender({ value: 'changed1' });
    rerender({ value: 'changed2' });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockOnDebouncedChange).toHaveBeenCalledTimes(1);
    expect(mockOnDebouncedChange).toHaveBeenCalledWith('changed2');
  });

  it('should reset hasChanged when debouncedValue equals current value', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTypingDebounce(value, {
        delay: 1000,
        onDebouncedChange: vi.fn()
      }),
      { initialProps: { value: 'initial' } }
    );

    rerender({ value: 'changed' });
    expect(result.current.hasChanged).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.hasChanged).toBe(false);
  });
});
