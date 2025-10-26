import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  saveSuggestionsToStorage,
  loadSuggestionsFromStorage,
  clearSuggestionsFromStorage
} from '../suggestionHistory';
import { AISuggestion } from '../../types';

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  length: 0,
  key: vi.fn()
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

describe('suggestionHistory utilities', () => {
  const mockSuggestions: AISuggestion[] = [
    {
      id: '1',
      text: 'Improved text',
      originalText: 'Original text',
      action: 'improve_writing',
      timestamp: new Date('2024-01-01'),
      applied: false
    },
    {
      id: '2',
      text: 'Another suggestion',
      originalText: 'Another original',
      action: 'make_shorter',
      timestamp: new Date('2024-01-02'),
      applied: true
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.length = 0;
  });

  describe('saveSuggestionsToStorage', () => {
    it('should save suggestions to localStorage', () => {
      saveSuggestionsToStorage('doc1', mockSuggestions);
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'ai-suggestions-doc1',
        expect.stringContaining('"suggestions":')
      );
    });

    it('should handle empty suggestions array', () => {
      saveSuggestionsToStorage('doc1', []);
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'ai-suggestions-doc1',
        expect.stringContaining('"suggestions":[]')
      );
    });

    it('should handle localStorage errors gracefully', () => {
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      // Should not throw
      expect(() => {
        saveSuggestionsToStorage('doc1', mockSuggestions);
      }).not.toThrow();
    });
  });

  describe('loadSuggestionsFromStorage', () => {
    it('should load suggestions from localStorage', () => {
      const data = {
        suggestions: mockSuggestions,
        timestamp: Date.now()
      };
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(data));
      
      const result = loadSuggestionsFromStorage('doc1');
      
      expect(result).toEqual(mockSuggestions);
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('ai-suggestions-doc1');
    });

    it('should return empty array when no stored data', () => {
      mockLocalStorage.getItem.mockReturnValue(null);
      
      const result = loadSuggestionsFromStorage('doc1');
      
      expect(result).toEqual([]);
    });

    it('should handle localStorage errors gracefully', () => {
      mockLocalStorage.getItem.mockImplementation(() => {
        throw new Error('Storage error');
      });

      const result = loadSuggestionsFromStorage('doc1');
      
      expect(result).toEqual([]);
    });

    it('should filter out malformed suggestions', () => {
      const malformedSuggestions = [
        { id: '1', text: 'Valid suggestion', originalText: 'Original text', action: 'improve_writing', timestamp: new Date().toISOString(), applied: false },
        { id: '2', text: 'Invalid suggestion' }, // Missing required fields
        { id: '3', text: 'Another valid', originalText: 'Another original', action: 'make_shorter', timestamp: new Date().toISOString(), applied: false }
      ];
      
      const data = {
        suggestions: malformedSuggestions,
        timestamp: Date.now()
      };
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(data));
      
      const result = loadSuggestionsFromStorage('doc1');
      
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe('Valid suggestion');
      expect(result[1].text).toBe('Another valid');
    });
  });

  describe('clearSuggestionsFromStorage', () => {
    it('should remove suggestions from localStorage', () => {
      clearSuggestionsFromStorage('doc1');
      
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('ai-suggestions-doc1');
    });

    it('should handle localStorage errors gracefully', () => {
      mockLocalStorage.removeItem.mockImplementation(() => {
        throw new Error('Storage error');
      });

      // Should not throw
      expect(() => {
        clearSuggestionsFromStorage('doc1');
      }).not.toThrow();
    });
  });
});
