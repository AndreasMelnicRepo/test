/**
 * AI-related types
 */

export type AIAction = 
  | 'improve_writing'
  | 'make_shorter'
  | 'make_longer'
  | 'change_tone'
  | 'fix_grammar';

export type ToneType = 'professional' | 'casual' | 'friendly';

export type SentimentType = 'positive' | 'neutral' | 'negative';

export interface AISuggestRequest {
  text: string;
  action: AIAction;
  context?: string;
  tone?: ToneType;
}

export interface AISuggestResponse {
  suggestion: string;
  originalText: string;
  action: string;
  tokenCount: number;
  metadata?: Record<string, any>;
}

export interface AIAnalyzeRequest {
  content: string;
}

export interface AIAnalyzeResponse {
  readabilityScore: number;
  sentiment: SentimentType;
  keyTopics: string[];
  suggestions: string[];
  wordCount: number;
  readingTimeMinutes: number;
}

export interface AIChatRequest {
  message: string;
  context: string;
  conversationHistory?: Array<{ role: string; content: string }>;
}

export interface AIChatResponse {
  response: string;
  conversationId: string;
}

export interface AISuggestion {
  id: string;
  text: string;
  originalText: string;
  action: AIAction;
  timestamp: Date;
  applied: boolean;
}

