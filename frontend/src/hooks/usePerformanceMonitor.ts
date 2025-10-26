/**
 * Performance monitoring hook
 * 
 * Tracks component render times, memory usage, and performance metrics
 * Uses a more stable approach to avoid infinite re-renders
 */

import { useEffect, useRef, useState, useCallback } from 'react';

interface PerformanceMetrics {
  renderTime: number;
  memoryUsage?: number;
  componentName: string;
  timestamp: number;
}

interface UsePerformanceMonitorOptions {
  componentName: string;
  logToConsole?: boolean;
  trackMemory?: boolean;
  threshold?: number; // Log if render time exceeds threshold
  sampleRate?: number; // Only track every Nth render (default: 10)
}

export function usePerformanceMonitor(options: UsePerformanceMonitorOptions) {
  const { 
    componentName, 
    logToConsole = false, 
    trackMemory = false, 
    threshold = 16,
    sampleRate = 10 
  } = options;
  
  const renderCountRef = useRef(0);
  const renderStartRef = useRef<number>(0);
  const metricsRef = useRef<PerformanceMetrics[]>([]);
  const [metrics, setMetrics] = useState<PerformanceMetrics[]>([]);

  // Start timing on mount
  useEffect(() => {
    renderStartRef.current = performance.now();
  });

  // Track performance only on sampled renders
  useEffect(() => {
    renderCountRef.current += 1;
    
    // Only track every Nth render to avoid performance overhead
    if (renderCountRef.current % sampleRate !== 0) {
      return;
    }

    const renderTime = performance.now() - renderStartRef.current;
    
    const newMetric: PerformanceMetrics = {
      renderTime,
      componentName,
      timestamp: Date.now(),
    };

    // Add memory usage if available and requested
    if (trackMemory && 'memory' in performance) {
      const memory = (performance as any).memory;
      newMetric.memoryUsage = memory.usedJSHeapSize;
    }

    // Update ref immediately
    metricsRef.current = [...metricsRef.current.slice(-9), newMetric];

    // Log if exceeds threshold
    if (renderTime > threshold) {
      if (logToConsole) {
        console.warn(`Slow render detected in ${componentName}:`, {
          renderTime: `${renderTime.toFixed(2)}ms`,
          threshold: `${threshold}ms`,
          memoryUsage: newMetric.memoryUsage ? `${(newMetric.memoryUsage / 1024 / 1024).toFixed(2)}MB` : 'N/A',
        });
      }
    }

    // Update state with new metrics
    setMetrics([...metricsRef.current]);
  });

  // Get performance summary
  const getPerformanceSummary = useCallback(() => {
    if (metricsRef.current.length === 0) return null;

    const avgRenderTime = metricsRef.current.reduce((sum, m) => sum + m.renderTime, 0) / metricsRef.current.length;
    const maxRenderTime = Math.max(...metricsRef.current.map(m => m.renderTime));
    const minRenderTime = Math.min(...metricsRef.current.map(m => m.renderTime));

    return {
      averageRenderTime: avgRenderTime,
      maxRenderTime,
      minRenderTime,
      totalRenders: metricsRef.current.length,
      slowRenders: metricsRef.current.filter(m => m.renderTime > threshold).length,
    };
  }, [threshold]);

  // Clear metrics
  const clearMetrics = useCallback(() => {
    metricsRef.current = [];
    setMetrics([]);
  }, []);

  return {
    metrics,
    getPerformanceSummary,
    clearMetrics,
  };
}