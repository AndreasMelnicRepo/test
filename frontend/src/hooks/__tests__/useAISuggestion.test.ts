import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { useAISuggestion } from '../useAISuggestion';
import { aiApi } from '../../services/api';
import { AISuggestion } from '../../types';
import { loadSuggestionsFromStorage, saveSuggestionsToStorage } from '../../utils/suggestionHistory';

// Mock the API service
vi.mock('../../services/api', () => ({
  aiApi: {
    suggest: vi.fn(),
  },
}));

// Mock localStorage
const mockLocalStorage = (() => {
  let store: { [key: string]: string } = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    length: 0, // Add length property
    key: vi.fn((index: number) => Object.keys(store)[index] || null), // Add key method
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

describe('useAISuggestion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.clear();
    (aiApi.suggest as Mock).mockResolvedValue({ suggestion: 'Improved text', originalText: 'Original text' });
  });

  it('should return initial state', () => {
    const { result } = renderHook(() => useAISuggestion());
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBe(null);
    expect(result.current.suggestions).toEqual([]);
  });

  it('should fetch a suggestion successfully', async () => {
    const { result } = renderHook(() => useAISuggestion());

    await act(async () => {
      await result.current.getSuggestion({ text: 'test', action: 'improve_writing' });
    });

    expect(result.current.isLoading).toBe(false);

    expect(aiApi.suggest).toHaveBeenCalledWith({ text: 'test', action: 'improve_writing' });
    expect(result.current.suggestions).toHaveLength(1);
    expect(result.current.suggestions[0].text).toBe('Improved text');
    expect(result.current.suggestions[0].action).toBe('improve_writing');
  });

  it('should handle API error', async () => {
    (aiApi.suggest as Mock).mockRejectedValue(new Error('API Error'));
    const { result } = renderHook(() => useAISuggestion());

    await act(async () => {
      try {
        await result.current.getSuggestion({ text: 'test', action: 'improve_writing' });
      } catch (error) {
        // Expected to throw
      }
    });

    expect(result.current.error).toBeDefined();
    expect(result.current.isLoading).toBe(false);
  });

  it('should handle applySuggestion', async () => {
    const { result } = renderHook(() => useAISuggestion());
    
    // First get a suggestion to populate the suggestions array
    await act(async () => {
      await result.current.getSuggestion({ text: 'Original text', action: 'improve_writing' });
    });

    const appliedText = result.current.applySuggestion(result.current.suggestions[0].id);
    
    expect(appliedText).toBe('Improved text');
    
    // Wait for the state update to complete
    await waitFor(() => {
      expect(result.current.suggestions[0].applied).toBe(true);
    });
  });

  it('should handle dismissSuggestion', async () => {
    const { result } = renderHook(() => useAISuggestion());
    
    // First get a suggestion to populate the suggestions array
    await act(async () => {
      await result.current.getSuggestion({ text: 'Original text', action: 'improve_writing' });
    });

    act(() => {
      result.current.dismissSuggestion(result.current.suggestions[0].id);
    });

    expect(result.current.suggestions).toHaveLength(0);
  });

  it('should handle clearSuggestions', async () => {
    const { result } = renderHook(() => useAISuggestion('doc1'));
    
    // Add suggestions first
    await act(async () => {
      await result.current.getSuggestion({ text: 'test1', action: 'improve_writing' });
      await result.current.getSuggestion({ text: 'test2', action: 'make_shorter' });
    });
    await waitFor(() => expect(result.current.suggestions).toHaveLength(2));

    act(() => {
      result.current.clearSuggestions();
    });

    expect(result.current.suggestions).toHaveLength(0);
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('ai-suggestions-doc1');
  });

  it('should load suggestions from localStorage', async () => {
    const savedSuggestions: AISuggestion[] = [{
      id: '1',
      text: 'Saved suggestion',
      originalText: 'Original',
      action: 'improve_writing',
      timestamp: new Date(),
      applied: false,
    }];
    const data = {
      suggestions: savedSuggestions,
      timestamp: Date.now()
    };
    mockLocalStorage.setItem('ai-suggestions-doc1', JSON.stringify(data));

    const { result } = renderHook(() => useAISuggestion('doc1'));

    await waitFor(() => expect(result.current.suggestions).toHaveLength(1));
    expect(result.current.suggestions[0].text).toBe('Saved suggestion');
    expect(mockLocalStorage.getItem).toHaveBeenCalledWith('ai-suggestions-doc1');
  });

  it('should save suggestions to localStorage when they change', async () => {
    const { result } = renderHook(() => useAISuggestion('doc1'));

    await act(async () => {
      await result.current.getSuggestion({ text: 'new', action: 'improve_writing' });
    });
    await waitFor(() => expect(result.current.suggestions).toHaveLength(1));

    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      'ai-suggestions-doc1',
      expect.stringContaining('"suggestions":')
    );
  });
});
