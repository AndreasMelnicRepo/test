/**
 * AI API service
 * 
 * Requirement: "Implement streaming responses for real-time suggestions"
 * Connects to backend AI endpoints
 */

import { apiClient } from './client';
import {
  AISuggestRequest,
  AISuggestResponse,
  AIAnalyzeRequest,
  AIAnalyzeResponse,
} from '../../types';

export const aiApi = {
  /**
   * Get AI suggestion (non-streaming)
   * 
   * @param request - Suggestion request
   * @returns AI suggestion with metadata
   */
  async suggest(request: AISuggestRequest): Promise<AISuggestResponse> {
    const response = await apiClient.post('/api/ai/suggest', request);
    return response.data;
  },

  /**
   * Stream AI suggestion token by token
   * 
   * Requirement: "Implement streaming responses for real-time suggestions"
   * 
   * Uses fetch API with streaming to receive tokens as they're generated
   * 
   * @param request - Suggestion request
   * @param onToken - Callback for each token
   * @param onComplete - Callback when stream completes
   * @param onError - Callback for errors
   */
  async streamSuggestion(
    request: AISuggestRequest,
    onToken: (token: string) => void,
    onComplete: () => void,
    onError: (error: Error) => void
  ): Promise<void> {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      
      const response = await fetch(`${apiUrl}/api/ai/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }

      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            onComplete();
            break;
          }

          // Decode chunk and send to callback
          const chunk = decoder.decode(value, { stream: true });
          onToken(chunk);
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      onError(error instanceof Error ? error : new Error('Stream failed'));
    }
  },

  /**
   * Analyze document
   * 
   * @param request - Analysis request with content
   * @returns Document analysis (readability, sentiment, topics, suggestions)
   */
  async analyze(request: AIAnalyzeRequest): Promise<AIAnalyzeResponse> {
    const response = await apiClient.post('/api/ai/analyze', request);
    return response.data;
  },
};

