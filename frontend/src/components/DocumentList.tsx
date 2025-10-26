/**
 * Modern Document List Component
 * 
 * Beautiful grid layout with modern cards and animations
 */

import { memo, useCallback, useMemo, useEffect, useRef } from 'react';
import { useDocuments, useCreateDocument } from '../hooks';
import { usePerformanceMonitor } from '../hooks/usePerformanceMonitor';
import { useToast } from '../hooks/useToast';
import { Document } from '../types';
import { FileText, Plus, Loader2, Calendar, Clock, Sparkles, AlertCircle } from 'lucide-react';
import { VirtualList } from './VirtualList';
import { generatePreview } from '../utils/richContent';
import { isRateLimitError, getRateLimitMessage, getRetryAfterSeconds } from '../utils/rateLimitHandler';

interface DocumentListProps {
  onDocumentSelect: (doc: Document) => void;
}

const DocumentList = memo(({ onDocumentSelect }: DocumentListProps) => {
  const { data, isLoading, error } = useDocuments();
  const createDocument = useCreateDocument();
  const toast = useToast();
  const lastErrorRef = useRef<Error | null>(null);

  // Performance monitoring for document list
  const { getPerformanceSummary } = usePerformanceMonitor({
    componentName: 'DocumentList',
    logToConsole: process.env.NODE_ENV === 'development',
    trackMemory: true,
    threshold: 16,
    sampleRate: 15, // Only track every 15th render to reduce overhead
  });

  // Show toast notification for rate limit errors (only once per error)
  useEffect(() => {
    if (error && isRateLimitError(error) && error !== lastErrorRef.current) {
      lastErrorRef.current = error;
      toast.showError('Rate limit exceeded', getRateLimitMessage(error));
    }
  }, [error, toast]);

  const handleCreateNew = useCallback(async () => {
    try {
      const newDoc = await createDocument.mutateAsync({
        title: 'Untitled Document',
        content: '',
      });
      onDocumentSelect(newDoc);
    } catch (error) {
      if (isRateLimitError(error)) {
        toast.showError('Rate limit exceeded', getRateLimitMessage(error));
      } else {
        console.error('Failed to create document:', error);
      }
    }
  }, [createDocument, onDocumentSelect, toast]);

  // Memoize document count
  const documentCount = useMemo(() => data?.total || 0, [data?.total]);

  // Check if we should use virtual scrolling (for large lists)
  const shouldUseVirtualList = useMemo(() => {
    return (data?.documents?.length || 0) > 50; // Use virtual list for 50+ documents
  }, [data?.documents?.length]);

  if (error) {
    const isRateLimit = isRateLimitError(error);
    const retryAfter = isRateLimit ? getRetryAfterSeconds(error) : 0;
    
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
          isRateLimit 
            ? 'bg-yellow-100 dark:bg-yellow-900/20' 
            : 'bg-red-100 dark:bg-red-900/20'
        }`}>
          {isRateLimit ? (
            <AlertCircle className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
          ) : (
            <FileText className="w-8 h-8 text-red-600 dark:text-red-400" />
          )}
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          {isRateLimit ? 'Rate limit exceeded' : 'Failed to load documents'}
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md">
          {isRateLimit 
            ? `You've made too many requests. Please wait ${retryAfter} seconds before trying again.`
            : 'There was an error loading your documents. Please try again.'
          }
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 cursor-pointer"
        >
          {isRateLimit ? `Try Again in ${retryAfter}s` : 'Try Again'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Your Documents
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {documentCount} documents • Click to edit
          </p>
        </div>
        
        <button
          onClick={handleCreateNew}
          disabled={createDocument.isPending}
          className="
            group relative inline-flex items-center gap-3 px-6 py-3
            bg-gradient-to-r from-blue-600 to-purple-600
            text-white font-medium rounded-xl
            hover:from-blue-700 hover:to-purple-700
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-300 ease-out
            shadow-lg hover:shadow-xl
            transform hover:-translate-y-0.5 active:translate-y-0
            focus-ring
            cursor-pointer
          "
        >
          {createDocument.isPending ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          )}
          <span>New Document</span>
        </button>
      </div>

      {/* Documents Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div 
              key={i} 
              className="
                bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700
                p-6 animate-pulse
                shadow-sm
              "
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-8 h-8 bg-gray-200 dark:bg-slate-700 rounded-lg"></div>
                <div className="w-16 h-4 bg-gray-200 dark:bg-slate-700 rounded"></div>
              </div>
              <div className="h-6 bg-gray-200 dark:bg-slate-700 rounded mb-3"></div>
              <div className="space-y-2 mb-4">
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded"></div>
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/2"></div>
              </div>
              <div className="flex justify-between items-center">
                <div className="w-20 h-4 bg-gray-200 dark:bg-slate-700 rounded"></div>
                <div className="w-16 h-6 bg-gray-200 dark:bg-slate-700 rounded-full"></div>
              </div>
            </div>
          ))}
        </div>
      ) : !data?.documents || data.documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/20 dark:to-purple-900/20 flex items-center justify-center mb-6">
            <FileText className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
            No Documents yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md">
            Create a document to see it here. Start writing and let AI help you improve your content.
          </p>
          <button
            onClick={handleCreateNew}
            disabled={createDocument.isPending}
            className="
              group relative inline-flex items-center gap-3 px-8 py-4
              bg-gradient-to-r from-blue-600 to-purple-600
              text-white font-medium rounded-xl
              hover:from-blue-700 hover:to-purple-700
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-300 ease-out
              shadow-lg hover:shadow-xl
              transform hover:-translate-y-0.5 active:translate-y-0
              focus-ring
              cursor-pointer
            "
          >
            {createDocument.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
            )}
            <span>Create Your First Document</span>
          </button>
        </div>
      ) : shouldUseVirtualList ? (
        <VirtualList
          items={data?.documents || []}
          itemHeight={300} // Approximate height of each document card
          containerHeight={600} // Fixed container height
          overscan={5}
          renderItem={(doc, index) => (
            <div
              key={doc.id}
              onClick={() => onDocumentSelect(doc)}
              className="
                group relative bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700
                p-6 overflow-hidden
                hover:shadow-xl hover:border-blue-300 dark:hover:border-blue-600
                transition-all duration-300 ease-out
                transform hover:-translate-y-1
                card-hover
                slide-up
                cursor-pointer
              "
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
              
              {/* Header */}
              <div className="relative flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow duration-300">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
                
                {doc.content.length > 0 && (
                  <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                    <Sparkles className="w-3 h-3" />
                    <span>AI Ready</span>
                  </div>
                )}
              </div>
              
              {/* Title */}
              <h3 className="relative text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300 line-clamp-2">
                {doc.title}
              </h3>
              
              {/* Preview */}
              <p className="relative text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 leading-relaxed">
                {generatePreview(doc.content) || 'No preview available'}
              </p>
              
              {/* Footer */}
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    v{doc.version}
                  </span>
                  <span className="px-2 py-1 bg-gray-100 dark:bg-slate-700 rounded-full">
                    {doc.content.length > 0 ? 'Has content' : 'Empty'}
                  </span>
                </div>
                
                <div className="w-2 h-2 rounded-full bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
            </div>
          )}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {data?.documents.map((doc, index) => (
            <div
              key={doc.id}
              onClick={() => onDocumentSelect(doc)}
              className="
                group relative bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700
                p-6 overflow-hidden
                hover:shadow-xl hover:border-blue-300 dark:hover:border-blue-600
                transition-all duration-300 ease-out
                transform hover:-translate-y-1
                card-hover
                slide-up
                cursor-pointer
              "
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
              
              {/* Header */}
              <div className="relative flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow duration-300">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
                
                {doc.content.length > 0 && (
                  <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                    <Sparkles className="w-3 h-3" />
                    <span>AI Ready</span>
                  </div>
                )}
              </div>
              
              {/* Title */}
              <h3 className="relative text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300 line-clamp-2">
                {doc.title}
              </h3>
              
              {/* Preview */}
              <p className="relative text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 leading-relaxed">
                {generatePreview(doc.content) || 'No preview available'}
              </p>
              
              {/* Footer */}
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    v{doc.version}
                  </span>
                  <span className="px-2 py-1 bg-gray-100 dark:bg-slate-700 rounded-full">
                    {doc.content.length > 0 ? 'Has content' : 'Empty'}
                  </span>
                </div>
                
                <div className="w-2 h-2 rounded-full bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

DocumentList.displayName = 'DocumentList';

export { DocumentList };