/**
 * Hook for AI suggestions
 * 
 * Requirement: "Handle multiple concurrent AI requests gracefully"
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { aiApi } from '../services/api';
import { 
  AISuggestRequest, 
  AISuggestion,
} from '../types';
import { 
  saveSuggestionsToStorage, 
  loadSuggestionsFromStorage, 
  clearSuggestionsFromStorage 
} from '../utils/suggestionHistory';
import { isRateLimitError, getRateLimitMessage } from '../utils/rateLimitHandler';

export const useAISuggestion = (documentId?: string) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  
  // Track active requests for concurrent request handling
  const activeRequestsRef = useRef(new Set<string>());

  // Load suggestions from localStorage when documentId changes
  useEffect(() => {
    if (documentId) {
      const savedSuggestions = loadSuggestionsFromStorage(documentId);
      setSuggestions(savedSuggestions);
    } else {
      setSuggestions([]);
    }
  }, [documentId]);

  // Save suggestions to localStorage whenever they change
  useEffect(() => {
    if (documentId && suggestions.length > 0) {
      saveSuggestionsToStorage(documentId, suggestions);
    }
  }, [documentId, suggestions]);

  /**
   * Get AI suggestion (non-streaming)
   * 
   * Handles multiple concurrent requests gracefully
   * 
   * @param request - Suggestion request
   * @returns Suggestion ID
   */
  const getSuggestion = useCallback(async (request: AISuggestRequest): Promise<string> => {
    const requestId = Date.now().toString();
    activeRequestsRef.current.add(requestId);
    
    setIsLoading(true);
    setError(null);

    try {
      const response = await aiApi.suggest(request);
      
      console.log('API Response:', response);
      console.log('Request text:', request.text);
      
      // Only update if request is still active (not cancelled)
      if (activeRequestsRef.current.has(requestId)) {
        const newSuggestion: AISuggestion = {
          id: requestId,
          text: response.suggestion,
          originalText: response.originalText || request.text, // Fallback to request text
          action: request.action,
          timestamp: new Date(),
          applied: false,
        };
        
        console.log('Created suggestion:', newSuggestion);

        setSuggestions(prev => [newSuggestion, ...prev]);
      }
      
      return requestId;
    } catch (err) {
      let errorObj: Error;
      if (isRateLimitError(err)) {
        errorObj = new Error(getRateLimitMessage(err));
      } else {
        errorObj = err instanceof Error ? err : new Error('Failed to get suggestion');
      }
      setError(errorObj);
      throw errorObj;
    } finally {
      activeRequestsRef.current.delete(requestId);
      
      // Only set loading false if no more active requests
      if (activeRequestsRef.current.size === 0) {
        setIsLoading(false);
      }
    }
  }, []);

  /**
   * Stream AI suggestion token by token
   * 
   * Requirement: "Implement streaming responses for real-time suggestions"
   * 
   * @param request - Suggestion request
   * @param onUpdate - Callback for each token
   * @returns Suggestion ID
   */
  const streamSuggestion = useCallback(async (
    request: AISuggestRequest,
    onUpdate: (partialSuggestion: string) => void
  ): Promise<string> => {
    const requestId = Date.now().toString();
    activeRequestsRef.current.add(requestId);
    
    setIsLoading(true);
    setError(null);

    let accumulatedText = '';

    try {
      await aiApi.streamSuggestion(
        request,
        (token) => {
          // Only update if request is still active
          if (activeRequestsRef.current.has(requestId)) {
            accumulatedText += token;
            onUpdate(accumulatedText);
          }
        },
        () => {
          // On complete, add to suggestions
          if (activeRequestsRef.current.has(requestId)) {
            const newSuggestion: AISuggestion = {
              id: requestId,
              text: accumulatedText,
              originalText: request.text,
              action: request.action,
              timestamp: new Date(),
              applied: false,
            };
            
            console.log('Created stream suggestion:', newSuggestion);

            setSuggestions(prev => [newSuggestion, ...prev]);
          }
        },
        (err) => {
          setError(err);
        }
      );

      return requestId;
    } catch (err) {
      let errorObj: Error;
      if (isRateLimitError(err)) {
        errorObj = new Error(getRateLimitMessage(err));
      } else {
        errorObj = err instanceof Error ? err : new Error('Failed to stream suggestion');
      }
      setError(errorObj);
      throw errorObj;
    } finally {
      activeRequestsRef.current.delete(requestId);
      
      if (activeRequestsRef.current.size === 0) {
        setIsLoading(false);
      }
    }
  }, []);

  /**
   * Apply suggestion to editor
   * 
   * @param suggestionId - ID of suggestion to apply
   * @returns Suggestion text or null
   */
  const applySuggestion = useCallback((suggestionId: string): string | null => {
    const suggestion = suggestions.find(s => s.id === suggestionId);
    
    if (!suggestion) {
      return null;
    }

    // Mark as applied - this will move it from pending to approved list
    setSuggestions(prev =>
      prev.map(s =>
        s.id === suggestionId
          ? { ...s, applied: true }
          : s
      )
    );

    return suggestion.text;
  }, [suggestions]);

  /**
   * Dismiss suggestion
   * 
   * @param suggestionId - ID of suggestion to dismiss
   */
  const dismissSuggestion = useCallback((suggestionId: string) => {
    setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
  }, []);

  /**
   * Clear all suggestions
   */
  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    if (documentId) {
      clearSuggestionsFromStorage(documentId);
    }
  }, [documentId]);

  /**
   * Get approved suggestions (applied suggestions)
   */
  const approvedSuggestions = suggestions.filter(s => s.applied);

  /**
   * Undo an approved suggestion
   * 
   * @param suggestionId - ID of suggestion to undo
   * @returns Original text or null
   */
  const undoApprovedSuggestion = useCallback((suggestionId: string): string | null => {
    console.log('undoApprovedSuggestion called with:', suggestionId);
    console.log('Current suggestions:', suggestions);
    
    const suggestion = suggestions.find(s => s.id === suggestionId && s.applied);
    
    if (!suggestion) {
      console.log('Suggestion not found or not applied:', suggestionId);
      return null;
    }

    console.log('Found suggestion to undo:', suggestion);

    // Mark as not applied - this will move it back to pending list
    setSuggestions(prev =>
      prev.map(s =>
        s.id === suggestionId
          ? { ...s, applied: false }
          : s
      )
    );

    console.log('Returning original text:', suggestion.originalText);
    return suggestion.originalText;
  }, [suggestions]);

  /**
   * Cancel all active requests
   */
  const cancelAllRequests = useCallback(() => {
    activeRequestsRef.current.clear();
    setIsLoading(false);
  }, []);

  return {
    isLoading,
    error,
    suggestions,
    approvedSuggestions,
    getSuggestion,
    streamSuggestion,
    applySuggestion,
    dismissSuggestion,
    undoApprovedSuggestion,
    clearSuggestions,
    cancelAllRequests,
  };
};

