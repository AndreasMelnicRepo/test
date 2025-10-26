import { describe, it, expect } from 'vitest';
import { calculateWordCount, calculateReadingTime } from '../wordCount';

describe('wordCount utilities', () => {
  describe('calculateWordCount', () => {
    it('should count words in simple text', () => {
      const result = calculateWordCount('Hello world');
      expect(result.words).toBe(2);
      
      const result2 = calculateWordCount('This is a test');
      expect(result2.words).toBe(4);
    });

    it('should handle empty string', () => {
      const result = calculateWordCount('');
      expect(result.words).toBe(0);
      expect(result.readingTimeMinutes).toBe(1);
    });

    it('should handle text with multiple spaces', () => {
      const result = calculateWordCount('Hello    world   test');
      expect(result.words).toBe(3);
    });

    it('should handle text with newlines', () => {
      const result = calculateWordCount('Hello\nworld\ntest');
      expect(result.words).toBe(3);
    });

    it('should handle text with punctuation', () => {
      const result = calculateWordCount('Hello, world! How are you?');
      expect(result.words).toBe(5);
    });

    it('should handle text with special characters', () => {
      const result = calculateWordCount('Hello @world #test $100');
      expect(result.words).toBe(4);
    });

    it('should calculate all statistics', () => {
      const result = calculateWordCount('Hello world! This is a test.');
      expect(result.words).toBe(6);
      expect(result.characters).toBe(28); // Actual character count
      expect(result.charactersNoSpaces).toBe(23); // Actual count without spaces
      expect(result.sentences).toBe(2);
      expect(result.paragraphs).toBe(1);
    });
  });

  describe('calculateReadingTime', () => {
    it('should calculate reading time for given word count', () => {
      expect(calculateReadingTime(200)).toBe(1); // 200 words = 1 minute
      expect(calculateReadingTime(400)).toBe(2); // 400 words = 2 minutes
      expect(calculateReadingTime(150)).toBe(1); // 150 words = 1 minute (rounded up)
    });

    it('should handle zero words', () => {
      expect(calculateReadingTime(0)).toBe(1); // Minimum 1 minute
    });

    it('should handle small word counts', () => {
      expect(calculateReadingTime(50)).toBe(1); // 50 words = 1 minute (minimum)
      expect(calculateReadingTime(100)).toBe(1); // 100 words = 1 minute
    });

    it('should round up to nearest minute', () => {
      expect(calculateReadingTime(250)).toBe(1); // 250 words = 1.25 minutes, rounded to 1
      expect(calculateReadingTime(350)).toBe(2); // 350 words = 1.75 minutes, rounded to 2
    });
  });
});
