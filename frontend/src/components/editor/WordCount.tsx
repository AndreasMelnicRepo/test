/**
 * Word count and reading time display
 * 
 * Requirement: "Add word count and reading time indicators"
 */

import React from 'react';
import { WordCountStats } from '../../types';

interface WordCountProps {
  stats: WordCountStats | null;
}

export const WordCount: React.FC<WordCountProps> = ({ stats }) => {
  if (!stats) return null;

  return (
    <div className="flex items-center gap-4 text-sm text-gray-600">
      <div
        className="flex items-center gap-1"
        title={`${stats.characters} characters total, ${stats.charactersNoSpaces} without spaces`}
      >
        <span className="font-medium">{stats.words}</span>
        <span>words</span>
      </div>
      
      <div className="w-px h-4 bg-gray-300" />
      
      <div
        className="flex items-center gap-1"
        title={`${stats.sentences} sentences, ${stats.paragraphs} paragraphs`}
      >
        <span className="font-medium">{stats.characters}</span>
        <span>characters</span>
      </div>
      
      <div className="w-px h-4 bg-gray-300" />
      
      <div
        className="flex items-center gap-1"
        title="Estimated reading time at 200 words per minute"
      >
        <span className="font-medium">{stats.readingTimeMinutes}</span>
        <span>min read</span>
      </div>
    </div>
  );
};

