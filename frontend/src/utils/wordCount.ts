/**
 * Utility functions for word counting
 * 
 * Requirement: "Add word count and reading time indicators"
 */

import { WordCountStats } from '../types';

/**
 * Calculate word count statistics
 * 
 * Handles:
 * - Word counting (splits by whitespace)
 * - Character counting (with and without spaces)
 * - Sentence counting (splits by . ! ?)
 * - Paragraph counting (splits by double newlines)
 * - Edge cases (empty text, only whitespace)
 * 
 * @param text - Text to analyze
 * @returns Complete word count statistics
 */
export const calculateWordCount = (text: string): WordCountStats => {
  // Handle empty or whitespace-only text
  if (!text || !text.trim()) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeMinutes: 1,
    };
  }

  // Count words (split by whitespace, filter empty strings)
  const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;

  // Count all characters
  const characters = text.length;

  // Count characters without spaces
  const charactersNoSpaces = text.replace(/\s/g, '').length;

  // Count sentences (split by . ! ? followed by space or end of string)
  const sentenceEnders = text.match(/[.!?](?:\s|$)/g);
  const sentences = sentenceEnders ? sentenceEnders.length : (text.trim() ? 1 : 0);

  // Count paragraphs (split by double newlines or more)
  const paragraphSplit = text.split(/\n\s*\n/);
  const paragraphs = paragraphSplit.filter(p => p.trim().length > 0).length;

  // Calculate reading time
  const readingTimeMinutes = calculateReadingTime(words);

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeMinutes,
  };
};

/**
 * Calculate estimated reading time
 * 
 * Average reading speed: 200 words per minute
 * Returns minimum of 1 minute
 * 
 * @param wordCount - Number of words
 * @returns Reading time in minutes
 */
export const calculateReadingTime = (wordCount: number): number => {
  if (wordCount === 0) return 1;
  
  // Average reading speed: 200 words per minute
  const minutes = wordCount / 200;
  
  // Round to nearest minute, minimum 1
  return Math.max(1, Math.round(minutes));
};

