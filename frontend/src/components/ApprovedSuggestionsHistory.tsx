/**
 * Approved Suggestions History Component
 * 
 * Shows a list of applied AI suggestions with the ability to undo them
 */

import React from 'react';
import { AISuggestion } from '../types';
import { Undo2, CheckCircle, Clock, RotateCcw } from 'lucide-react';

interface ApprovedSuggestionsHistoryProps {
  approvedSuggestions: AISuggestion[];
  onUndo: (suggestionId: string) => void;
}

export const ApprovedSuggestionsHistory: React.FC<ApprovedSuggestionsHistoryProps> = ({
  approvedSuggestions,
  onUndo,
}) => {
  const formatAction = (action: string): string => {
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatTimestamp = (timestamp: Date): string => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (approvedSuggestions.length === 0) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Applied Suggestions
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Applied AI suggestions will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
          Applied Suggestions
        </h3>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {approvedSuggestions.length} applied
        </span>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {approvedSuggestions.map((suggestion) => (
          <div
            key={suggestion.id}
            className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200">
                  {formatAction(suggestion.action)}
                </span>
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Clock className="w-3 h-3" />
                  <span>{formatTimestamp(suggestion.timestamp)}</span>
                </div>
              </div>
              
              <button
                onClick={() => onUndo(suggestion.id)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                title="Undo this suggestion"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
            </div>

            <div className="space-y-2">
              <div>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Original:
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 rounded px-2 py-1 line-clamp-2">
                  {suggestion.originalText}
                </p>
              </div>
              
              <div>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Applied:
                </p>
                <p className="text-sm text-gray-900 dark:text-gray-100 bg-green-100 dark:bg-green-900/30 rounded px-2 py-1 line-clamp-2">
                  {suggestion.text}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
