/**
 * Hook for managing toast notifications
 */

import { useState, useCallback } from 'react';

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'success' | 'error' | 'warning';
  duration?: number;
}

export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast = { ...toast, id };
    
    setToasts(prev => [...prev, newToast]);
    
    return id;
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const showSuccess = useCallback((title: string, description?: string) => {
    return addToast({
      title,
      description,
      variant: 'success',
      duration: 3000,
    });
  }, [addToast]);

  const showError = useCallback((title: string, description?: string) => {
    return addToast({
      title,
      description,
      variant: 'error',
      duration: 5000,
    });
  }, [addToast]);

  const showWarning = useCallback((title: string, description?: string) => {
    return addToast({
      title,
      description,
      variant: 'warning',
      duration: 4000,
    });
  }, [addToast]);

  const showInfo = useCallback((title: string, description?: string) => {
    return addToast({
      title,
      description,
      variant: 'default',
      duration: 3000,
    });
  }, [addToast]);

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  return {
    toasts,
    addToast,
    removeToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    clearAll,
  };
};
