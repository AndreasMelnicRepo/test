/**
 * Rate limit error handling utilities
 */

export interface RateLimitError extends Error {
  isRateLimit: boolean;
  retryAfter?: string;
  endpoint?: string;
  detail?: string;
}

export function isRateLimitError(error: any): error is RateLimitError {
  return error?.isRateLimit === true;
}

export function getRateLimitMessage(error: RateLimitError): string {
  const retryAfter = error.retryAfter ? ` Try again in ${error.retryAfter} seconds.` : '';
  const endpoint = error.endpoint ? ` for ${error.endpoint}` : '';
  
  return `Rate limit exceeded${endpoint}.${retryAfter}`;
}

export function getRetryAfterSeconds(error: RateLimitError): number {
  const retryAfter = error.retryAfter;
  if (!retryAfter) return 60; // Default to 60 seconds
  
  const seconds = parseInt(retryAfter, 10);
  return isNaN(seconds) ? 60 : seconds;
}
