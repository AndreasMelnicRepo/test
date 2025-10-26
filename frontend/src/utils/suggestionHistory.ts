/**
 * Utility for managing AI suggestion history in localStorage
 * 
 * Persists suggestions per document so they survive page refreshes
 */

import { AISuggestion } from '../types';

const STORAGE_PREFIX = 'ai-suggestions-';

/**
 * Save suggestions for a specific document
 */
export const saveSuggestionsToStorage = (documentId: string, suggestions: AISuggestion[]): void => {
  try {
    const key = `${STORAGE_PREFIX}${documentId}`;
    const data = {
      suggestions,
      timestamp: Date.now(),
    };
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
  }
};

/**
 * Load suggestions for a specific document
 */
export const loadSuggestionsFromStorage = (documentId: string): AISuggestion[] => {
  try {
    const key = `${STORAGE_PREFIX}${documentId}`;
    const data = localStorage.getItem(key);
    
    if (!data) {
      return [];
    }
    
    const parsed = JSON.parse(data);
    
    // Filter out malformed suggestions and convert timestamp strings back to Date objects
    const suggestions = parsed.suggestions
      .filter((suggestion: any) => {
        // Check if suggestion has all required fields
        return suggestion.id && 
               suggestion.text && 
               suggestion.originalText && 
               suggestion.action && 
               suggestion.timestamp && 
               typeof suggestion.applied === 'boolean';
      })
      .map((suggestion: any) => ({
        ...suggestion,
        timestamp: new Date(suggestion.timestamp),
      }));
    
    return suggestions;
  } catch (error) {
    return [];
  }
};

/**
 * Clear suggestions for a specific document
 */
export const clearSuggestionsFromStorage = (documentId: string): void => {
  try {
    const key = `${STORAGE_PREFIX}${documentId}`;
    localStorage.removeItem(key);
  } catch (error) {
  }
};

/**
 * Get all suggestion keys (for cleanup purposes)
 */
export const getAllSuggestionKeys = (): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
};

/**
 * Clean up old suggestions (older than 30 days)
 */
export const cleanupOldSuggestions = (): void => {
  try {
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const keys = getAllSuggestionKeys();
    
    keys.forEach(key => {
      const data = localStorage.getItem(key);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.timestamp < thirtyDaysAgo) {
          localStorage.removeItem(key);
        }
      }
    });
  } catch (error) {
  }
};
