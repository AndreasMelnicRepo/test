/**
 * Base API client configuration
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

// Simple in-memory cache for GET requests
const cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class APIClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // TODO: Add authentication token if needed
        // const token = localStorage.getItem('token');
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // Handle rate limit errors specifically
        if (error.response?.status === 429) {
          const rateLimitError = new Error('Rate limit exceeded');
          (rateLimitError as any).isRateLimit = true;
          (rateLimitError as any).retryAfter = error.response.headers['retry-after'];
          (rateLimitError as any).endpoint = error.config?.url;
          (rateLimitError as any).detail = (error.response.data as any)?.detail || 'Rate limit exceeded';
          return Promise.reject(rateLimitError);
        }
        
        // Handle other common errors
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  private generateCacheKey(config: AxiosRequestConfig): string {
    const { method, url, params, data } = config;
    return `${method}:${url}:${JSON.stringify(params)}:${JSON.stringify(data)}`;
  }

  getClient(): AxiosInstance {
    return this.client;
  }

  // Cache management methods
  clearCache(): void {
    cache.clear();
  }

  getCacheSize(): number {
    return cache.size;
  }
}

export const apiClient = new APIClient().getClient();

