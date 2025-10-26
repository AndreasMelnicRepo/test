/**
 * AI suggestions sidebar
 * 
 * Requirement: "AI Suggestions Sidebar: A collapsible sidebar within the modal"
 * Requirement: "Loading state during AI processing"
 * Requirement: "AI suggestions with Apply and Dismiss buttons"
 * Requirement: "History of previous suggestions"
 */

import React, { useState } from 'react';
import { AISuggestion } from '../../types';
import { 
  Check, 
  Sparkles, 
  Wand2, 
  Clock, 
  ThumbsUp, 
  ThumbsDown,
  Copy,
  Brain,
  Zap,
  FileText,
  Scissors,
  Expand,
  Palette,
  CheckCircle
} from 'lucide-react';

interface AISidebarProps {
  suggestions: AISuggestion[];
  isLoading: boolean;
  onApply: (suggestionId: string) => void;
  onDismiss: (suggestionId: string) => void;
}

export const AISidebar: React.FC<AISidebarProps> = ({
  suggestions,
  isLoading,
  onApply,
  onDismiss,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Only show pending suggestions (not applied ones)
  const pendingSuggestions = suggestions.filter(s => !s.applied);

  const formatAction = (action: string): string => {
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'improve_writing':
        return <Wand2 className="w-4 h-4" />;
      case 'make_shorter':
        return <Scissors className="w-4 h-4" />;
      case 'make_longer':
        return <Expand className="w-4 h-4" />;
      case 'fix_grammar':
        return <CheckCircle className="w-4 h-4" />;
      case 'change_tone_professional':
        return <FileText className="w-4 h-4" />;
      case 'change_tone_casual':
        return <Palette className="w-4 h-4" />;
      case 'change_tone_friendly':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Brain className="w-4 h-4" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'improve_writing':
        return 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20';
      case 'make_shorter':
        return 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20';
      case 'make_longer':
        return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20';
      case 'fix_grammar':
        return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20';
      case 'change_tone_professional':
        return 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20';
      case 'change_tone_casual':
        return 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/20';
      case 'change_tone_friendly':
        return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20';
      default:
        return 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-6">
        {/* Animated Loading Icon */}
        <div className="relative">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center animate-pulse shadow-lg">
            <Brain className="w-10 h-10 text-white animate-spin" />
          </div>
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center animate-bounce">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
        </div>
        
        {/* Loading Text */}
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            AI is thinking...
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
            Analyzing your text and generating intelligent suggestions
          </p>
        </div>
        
        {/* Animated Dots */}
        <div className="flex space-x-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-3 h-3 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    );
  }

  if (pendingSuggestions.length === 0) {
    return (
      <div className="text-center py-12">
        {/* Empty State Icon */}
        <div className="relative mb-8">
          <div className="w-24 h-24 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center mx-auto shadow-xl">
            <Sparkles className="w-12 h-12 text-white" />
          </div>
          <div className="absolute -top-3 -right-3 w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center animate-pulse">
            <Zap className="w-5 h-5 text-white" />
          </div>
        </div>
        
        {/* Empty State Text */}
        <div className="space-y-4">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            AI Assistant Ready
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto leading-relaxed">
            Select text and use AI actions to get intelligent suggestions for improving your writing
          </p>
        </div>
        
        {/* Quick Start Guide */}
        <div className="mt-8 space-y-3">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-center space-x-2 text-sm text-blue-700 dark:text-blue-300">
              <Wand2 className="w-4 h-4" />
              <span>Try selecting text and clicking "Ask AI"</span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-2 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center justify-center space-x-2">
              <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">/ai</span>
              <span>for slash commands</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Cmd/Ctrl+K</span>
              <span>for quick AI access</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              AI Suggestions
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {pendingSuggestions.length} suggestion{pendingSuggestions.length !== 1 ? 's' : ''} ready
            </p>
          </div>
        </div>
      </div>

      {/* Suggestions */}
      <div className="space-y-4">
        {pendingSuggestions.map((suggestion, index) => (
          <div
            key={suggestion.id}
            className="group bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 hover:border-blue-300 dark:hover:border-blue-600 hover:-translate-y-1"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Suggestion Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${getActionColor(suggestion.action)}`}>
                  {getActionIcon(suggestion.action)}
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-gray-100">
                    {formatAction(suggestion.action)}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    Just now
                  </p>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleCopy(suggestion.text, suggestion.id)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  title="Copy suggestion"
                >
                  {copiedId === suggestion.id ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => onApply(suggestion.id)}
                  className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                  title="Apply suggestion"
                >
                  <ThumbsUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDismiss(suggestion.id)}
                  className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Dismiss suggestion"
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {/* Suggestion Content */}
            <div className="bg-gradient-to-r from-gray-50 to-blue-50 dark:from-slate-700 dark:to-slate-600 rounded-xl p-4 border border-gray-100 dark:border-slate-600">
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {suggestion.text}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="pt-6 border-t border-gray-200 dark:border-slate-700">
        <div className="flex items-center justify-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
          <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
          <span>Powered by AI • Suggestions are generated in real-time</span>
        </div>
      </div>
    </div>
  );
};