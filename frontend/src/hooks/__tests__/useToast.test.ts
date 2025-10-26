import { renderHook, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useToast } from '../useToast';

describe('useToast', () => {
  it('should initialize with empty toasts', () => {
    const { result } = renderHook(() => useToast());
    
    expect(result.current.toasts).toEqual([]);
  });

  it('should show a toast', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showInfo('Test Title', 'Test Description');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Test Title');
    expect(result.current.toasts[0].description).toBe('Test Description');
    expect(result.current.toasts[0].variant).toBe('default');
  });

  it('should show a success toast', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showSuccess('Success!', 'Operation completed successfully');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Success!');
    expect(result.current.toasts[0].description).toBe('Operation completed successfully');
    expect(result.current.toasts[0].variant).toBe('success');
  });

  it('should show an error toast', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showError('Error!', 'Something went wrong');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Error!');
    expect(result.current.toasts[0].description).toBe('Something went wrong');
    expect(result.current.toasts[0].variant).toBe('error');
  });

  it('should show a warning toast', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showWarning('Warning!', 'Please be careful');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Warning!');
    expect(result.current.toasts[0].description).toBe('Please be careful');
    expect(result.current.toasts[0].variant).toBe('warning');
  });

  it('should remove a toast', () => {
    const { result } = renderHook(() => useToast());
    
    // Add a toast
    act(() => {
      result.current.showInfo('Test Title', 'Test Description');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    
    // Remove the toast
    act(() => {
      result.current.removeToast(result.current.toasts[0].id);
    });
    
    expect(result.current.toasts).toHaveLength(0);
  });

  it('should handle multiple toasts', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showSuccess('Success 1');
      result.current.showError('Error 1');
      result.current.showWarning('Warning 1');
    });
    
    expect(result.current.toasts).toHaveLength(3);
    expect(result.current.toasts[0].variant).toBe('success');
    expect(result.current.toasts[1].variant).toBe('error');
    expect(result.current.toasts[2].variant).toBe('warning');
  });

  it('should generate unique IDs for toasts', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showInfo('Toast 1');
      result.current.showInfo('Toast 2');
    });
    
    expect(result.current.toasts).toHaveLength(2);
    expect(result.current.toasts[0].id).not.toBe(result.current.toasts[1].id);
  });

  it('should handle toast with custom duration', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.addToast({
        title: 'Test Title',
        description: 'Test Description',
        variant: 'default',
        duration: 10000
      });
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].duration).toBe(10000);
  });

  it('should handle toast without description', () => {
    const { result } = renderHook(() => useToast());
    
    act(() => {
      result.current.showInfo('Test Title');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Test Title');
    expect(result.current.toasts[0].description).toBeUndefined();
  });

  it('should handle removing non-existent toast', () => {
    const { result } = renderHook(() => useToast());
    
    // Add a toast
    act(() => {
      result.current.showInfo('Test Title');
    });
    
    expect(result.current.toasts).toHaveLength(1);
    
    // Try to remove non-existent toast
    act(() => {
      result.current.removeToast('non-existent-id');
    });
    
    // Should still have the original toast
    expect(result.current.toasts).toHaveLength(1);
  });

  it('should clear all toasts', () => {
    const { result } = renderHook(() => useToast());
    
    // Add multiple toasts
    act(() => {
      result.current.showSuccess('Success 1');
      result.current.showError('Error 1');
      result.current.showWarning('Warning 1');
    });
    
    expect(result.current.toasts).toHaveLength(3);
    
    // Clear all toasts
    act(() => {
      result.current.clearAll();
    });
    
    expect(result.current.toasts).toHaveLength(0);
  });

  it('should return toast ID when adding toast', () => {
    const { result } = renderHook(() => useToast());
    
    let toastId: string;
    
    act(() => {
      toastId = result.current.showSuccess('Success!');
    });
    
    expect(toastId!).toBeDefined();
    expect(typeof toastId!).toBe('string');
    expect(result.current.toasts[0].id).toBe(toastId!);
  });

  it('should handle addToast directly', () => {
    const { result } = renderHook(() => useToast());
    
    let toastId: string;
    
    act(() => {
      toastId = result.current.addToast({
        title: 'Custom Toast',
        description: 'Custom description',
        variant: 'default',
        duration: 5000
      });
    });
    
    expect(toastId!).toBeDefined();
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].title).toBe('Custom Toast');
    expect(result.current.toasts[0].description).toBe('Custom description');
    expect(result.current.toasts[0].variant).toBe('default');
    expect(result.current.toasts[0].duration).toBe(5000);
  });
});