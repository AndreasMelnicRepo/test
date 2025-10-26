import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useDebouncedSave } from '../useDebouncedSave';

describe('useDebouncedSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should trigger save after delay', () => {
    const mockOnSave = vi.fn();
    const { result } = renderHook(() => useDebouncedSave({
      delay: 1000,
      onSave: mockOnSave
    }));

    act(() => {
      result.current.triggerSave();
    });

    expect(mockOnSave).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockOnSave).toHaveBeenCalledTimes(1);
  });

  it('should clear previous timeout when triggered again', () => {
    const mockOnSave = vi.fn();
    const { result } = renderHook(() => useDebouncedSave({
      delay: 1000,
      onSave: mockOnSave
    }));

    act(() => {
      result.current.triggerSave();
    });

    act(() => {
      result.current.triggerSave();
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockOnSave).toHaveBeenCalledTimes(1);
  });

  it('should use default delay of 500ms', () => {
    const mockOnSave = vi.fn();
    const { result } = renderHook(() => useDebouncedSave({
      onSave: mockOnSave
    }));

    act(() => {
      result.current.triggerSave();
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(mockOnSave).toHaveBeenCalledTimes(1);
  });
});
