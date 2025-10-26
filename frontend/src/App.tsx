/**
 * Main App Component
 * 
 * AI-Powered Document Editor with Modern UI
 * Integrates document management, AI features, and rich text editing
 */

import { useState, lazy, Suspense } from 'react';
import { DocumentList } from './components/DocumentList';
import { ErrorBoundary } from './components/ErrorBoundary';
import { usePerformanceMonitor } from './hooks/usePerformanceMonitor';
import { Document } from './types';
import { Loader2 } from 'lucide-react';

// Lazy load the EditorModal for better initial bundle size
const EditorModal = lazy(() => import('./components/EditorModal').then(module => ({ default: module.EditorModal })));

function App() {
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Performance monitoring for the main app
  const { getPerformanceSummary } = usePerformanceMonitor({
    componentName: 'App',
    logToConsole: process.env.NODE_ENV === 'development',
    trackMemory: true,
    threshold: 16,
    sampleRate: 25, // Only track every 25th render to reduce overhead
  });

  const handleOpenDocument = (doc: Document) => {
    setSelectedDocument(doc);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    // Small delay before clearing document to prevent flash
    setTimeout(() => setSelectedDocument(null), 300);
  };

  const handleSaveDocument = (content: string) => {
    console.log('Document saved:', { id: selectedDocument?.id, content });
    
    // Log performance summary in development
    if (process.env.NODE_ENV === 'development') {
      const performanceSummary = getPerformanceSummary();
      if (performanceSummary) {
        console.log('App Performance Summary:', performanceSummary);
      }
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 transition-colors duration-500">
        {/* Modern Header */}
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border-b border-gray-200/50 dark:border-slate-700/50 shadow-sm">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-lg">✨</span>
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
                    AI Document Editor
                  </h1>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                    Powered by LangChain, FastAPI, and React
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-6 py-8">
          <div className="fade-in">
            <DocumentList 
              onDocumentSelect={handleOpenDocument}
            />
          </div>
        </main>

        {/* Editor Modal - Lazy Loaded */}
        {isModalOpen && selectedDocument && (
          <Suspense fallback={
            <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center p-4 z-[1000]">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 flex items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="text-lg font-medium text-gray-900 dark:text-gray-100">Loading Editor...</span>
              </div>
            </div>
          }>
            <EditorModal
              document={selectedDocument}
              onClose={handleCloseModal}
              onSave={handleSaveDocument}
            />
          </Suspense>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
