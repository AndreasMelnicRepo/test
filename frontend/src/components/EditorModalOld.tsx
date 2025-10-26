/**
 * Modern Editor Modal Component with Plate.js Rich Text Editor
 * 
 * Beautiful full-screen editor with modern design and AI features
 */

import { useState, useCallback, useEffect, useMemo, useRef, memo } from 'react';
import { Document } from '../types';
import { useUpdateDocument } from '../hooks/useDocument';
import { useAISuggestion } from '../hooks/useAISuggestion';
import { useTypingDebounce } from '../hooks/useTypingDebounce';
import { useEditorShortcuts } from '../hooks/useEditorShortcuts';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback';
import { useDebouncedSave } from '../hooks/useDebouncedSave';
import { useAdvancedDebounce } from '../hooks/useAdvancedDebounce';
import { usePerformanceMonitor } from '../hooks/usePerformanceMonitor';
import { useToast } from '../hooks/useToast';
import { isRateLimitError, getRateLimitMessage } from '../utils/rateLimitHandler';
import { PlateEditor } from './editor/PlateEditor';
import { AISidebar } from './editor/AISidebar';
import { WordCount } from './editor/WordCount';
import { ApprovedSuggestionsHistory } from './ApprovedSuggestionsHistory';
import { ToastContainer } from './ui/toast';
import { X, Save, Loader2, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { calculateWordCount } from '../utils/wordCount';

// Optimized title input component to prevent re-renders
const TitleInput = memo(({ 
  title, 
  onTitleChange 
}: { 
  title: string; 
  onTitleChange: (title: string) => void; 
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localTitle, setLocalTitle] = useState(title);
  
  // Update local title when prop changes (e.g., from document load)
  useEffect(() => {
    setLocalTitle(title);
  }, [title]);
  
  // Debounced title change to prevent excessive updates
  const debouncedTitleChange = useDebouncedCallback((newTitle: string) => {
    onTitleChange(newTitle);
  }, 150); // 150ms debounce for smooth typing
  
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setLocalTitle(newTitle); // Immediate local update for no lag
    debouncedTitleChange(newTitle); // Debounced parent update
  }, [debouncedTitleChange]);
  
  return (
    <input
      ref={inputRef}
      type="text"
      value={localTitle}
      onChange={handleChange}
      className="text-xl font-semibold bg-transparent border-none focus:outline-none focus-ring rounded-lg px-2 flex-1 max-w-md text-gray-900 dark:text-gray-100"
      placeholder="Untitled Document"
      aria-label="Document title"
    />
  );
});

TitleInput.displayName = 'TitleInput';

interface EditorModalProps {
  document: Document | null;
  onClose: () => void;
  onSave: (content: string) => void;
}

export function EditorModal({ document, onClose, onSave }: EditorModalProps) {
  const [title, setTitle] = useState(document?.title || 'Untitled Document');
  const [content, setContent] = useState(document?.content || '');
  const [editorValue, setEditorValue] = useState(() => {
    // Try to parse rich content structure, fallback to plain text
    if (document?.content) {
      try {
        // If content is already in Plate.js format (stored as JSON)
        const parsed = JSON.parse(document.content);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // If parsing fails, it's plain text - convert to Plate.js format
        return [
          {
            type: 'p',
            children: [{ text: document.content }],
          },
        ];
      }
    }
    return [
      {
        type: 'p',
        children: [{ text: '' }],
      },
    ];
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAISaving, setIsAISaving] = useState(false);

  const updateDocument = useUpdateDocument();
  const aiSuggestion = useAISuggestion(document?.id);
  const toast = useToast();

  // Performance monitoring for the editor modal
  const { getPerformanceSummary } = usePerformanceMonitor({
    componentName: 'EditorModal',
    logToConsole: process.env.NODE_ENV === 'development',
    trackMemory: true,
    threshold: 16, // 16ms threshold for 60fps
    sampleRate: 20, // Only track every 20th render to reduce overhead
  });

  // Use a ref to store the current content for AI saves
  const currentContentRef = useRef<string>(content);

  // Create a ref to store the current editorValue
  const currentEditorValueRef = useRef(editorValue);
  
  // Update the ref whenever editorValue changes
  useEffect(() => {
    currentEditorValueRef.current = editorValue;
  }, [editorValue]);

  // Update the ref whenever content changes
  useEffect(() => {
    currentContentRef.current = content;
  }, [content]);

  // Create a save function that uses the ref to get the current editorValue
  const saveAIContent = useCallback(async () => {
    // Get the current editorValue from the ref at the time of save
    const currentEditorValue = currentEditorValueRef.current;
    console.log('saveAIContent called', { document: !!document, currentEditorValue });
    if (document) {
      setIsAISaving(true);
      try {
        // Save rich content structure as JSON
        const richContent = JSON.stringify(currentEditorValue);
        console.log('Saving rich content:', richContent);
        await updateDocument.mutateAsync({
          id: document.id,
          data: { content: richContent, title },
        });
        
        // Update the plain text content for consistency
        const currentPlainText = currentEditorValue
          .map((node: any) => {
            if (node.children && Array.isArray(node.children)) {
              return node.children.map((child: any) => child.text || '').join('');
            }
            return '';
          })
          .join('\n')
          .trim();
        
        setLastSavedContent(currentPlainText);
        setHasUserChanges(false);
        console.log('AI content saved successfully');
        toast.showSuccess('Document saved', 'AI changes have been saved successfully');
      } catch (error) {
        if (isRateLimitError(error)) {
          toast.showError('Rate limit exceeded', getRateLimitMessage(error));
        } else {
          toast.showError('Save failed', 'Failed to save AI changes. Please try again.');
        }
      } finally {
        // Hide the AI saving indicator after a short delay
        setTimeout(() => setIsAISaving(false), 1000);
      }
    }
  }, [document, title, updateDocument, toast]);

  // Debounced save for AI suggestions
  const debouncedSave = useDebouncedSave({
    delay: 1000, // 1 second delay for faster save
    onSave: saveAIContent,
  });

  // Memoize plain text conversion to prevent unnecessary recalculations
  const plainTextContent = useMemo(() => {
    return editorValue.map(node => {
      if (node.children) {
        return node.children.map((child: any) => child.text || '').join('');
      }
      return (node as any).text || '';
    }).join('\n');
  }, [editorValue]);

  // Calculate word count statistics
  const wordCountStats = useMemo(() => {
    return calculateWordCount(plainTextContent);
  }, [plainTextContent]);

  // Memoize the title change handler to prevent re-renders
  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
  }, []);

  // Update content when editor value changes (only when user actually changes something)
  useEffect(() => {
    // Only update content if it's actually different from current content
    if (plainTextContent !== content) {
      const timeoutId = setTimeout(() => {
        setContent(plainTextContent);
      }, 100); // 100ms debounce

      return () => clearTimeout(timeoutId);
    }
  }, [plainTextContent, content]);


  // Advanced debounced onChange handler with leading edge for immediate feedback
  const debouncedOnChange = useAdvancedDebounce((newValue: any[]) => {
    setEditorValue(newValue);
  }, {
    delay: 50,
    strategy: 'leading',
    leading: true,
    trailing: true,
    maxWait: 200, // Force execution after 200ms even if still typing
  });

  // Track if user has made changes to prevent auto-save on document open
  const [hasUserChanges, setHasUserChanges] = useState(false);
  const [lastSavedContent, setLastSavedContent] = useState(content);
  const [lastSavedTitle, setLastSavedTitle] = useState(title);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Mark initial load as complete only when user actually starts typing
  useEffect(() => {
    if (hasUserChanges) {
      setIsInitialLoad(false);
    }
  }, [hasUserChanges]);

  // Typing debounce for content - only saves after user stops typing for 3 seconds
  const { isTyping: rawIsTyping } = useTypingDebounce(content, {
    delay: 3000, // 3 seconds after user stops typing
    enabled: !isInitialLoad, // Don't detect typing during initial load
    onDebouncedChange: async (newContent) => {
      // Only auto-save if user has made changes and it's not the initial load
      if (!document || !hasUserChanges || isInitialLoad) return;
      
      setIsSaving(true);
      try {
        // Save rich content structure as JSON
        const richContent = JSON.stringify(editorValue);
        await updateDocument.mutateAsync({
          id: document.id,
          data: { content: richContent, title },
        });
        onSave(newContent);
        setLastSavedContent(newContent);
        setHasUserChanges(false);
        toast.showSuccess('Auto-saved', 'Document saved automatically');
      } catch (error) {
        if (isRateLimitError(error)) {
          toast.showError('Rate limit exceeded', getRateLimitMessage(error));
        } else {
          toast.showError('Auto-save failed', 'Failed to save document automatically');
        }
      } finally {
        setTimeout(() => setIsSaving(false), 1000); // Show saving for at least 1 second
      }
    },
  });

  // Typing debounce for title - only saves after user stops typing for 2 seconds
  const { isTyping: rawIsTitleTyping } = useTypingDebounce(title, {
    delay: 2000, // 2 seconds after user stops typing title
    enabled: !isInitialLoad, // Don't detect typing during initial load
    onDebouncedChange: async (newTitle) => {
      // Only auto-save if title has actually changed and it's not the initial load
      if (!document || newTitle === lastSavedTitle || isInitialLoad) return;
      
      setIsSaving(true);
      try {
        // Save rich content structure as JSON
        const richContent = JSON.stringify(editorValue);
        await updateDocument.mutateAsync({
          id: document.id,
          data: { content: richContent, title: newTitle },
        });
        setLastSavedTitle(newTitle);
        toast.showSuccess('Title saved', 'Document title saved automatically');
      } catch (error) {
        if (isRateLimitError(error)) {
          toast.showError('Rate limit exceeded', getRateLimitMessage(error));
        } else {
          toast.showError('Title save failed', 'Failed to save title automatically');
        }
      } finally {
        setTimeout(() => setIsSaving(false), 1000);
      }
    },
  });

  // Computed typing indicators that respect initial load state
  const isTyping = rawIsTyping && !isInitialLoad;
  const isTitleTyping = rawIsTitleTyping && !isInitialLoad;

  // Track user changes - only after initial load
  useEffect(() => {
    if (!isInitialLoad && content !== lastSavedContent) {
      setHasUserChanges(true);
    }
  }, [content, lastSavedContent, isInitialLoad]);

  // Handle AI assistance
  const handleAIAssist = useCallback(async (text: string) => {
    if (!text.trim()) return;

    try {
      await aiSuggestion.getSuggestion({
        text,
        action: 'improve_writing',
        context: content,
      });
      } catch (error) {
        // AI suggestion failed silently
      }
  }, [content, aiSuggestion]);

  // Handle AI actions from plugins
  const handleAIAction = useCallback(async (event: CustomEvent) => {
    const { text, action, selectedText } = event.detail;
    
    // Prioritize selected text, then provided text, then fallback to content
    const textToProcess = selectedText?.trim() || text?.trim() || content;
    if (!textToProcess) {
      return;
    }

    // Handle tone change actions - convert to backend format
    let processedAction = action;
    let tone = undefined;
    
    if (action.startsWith('change_tone_')) {
      processedAction = 'change_tone';
      tone = action.replace('change_tone_', '');
    }


    try {
      await aiSuggestion.getSuggestion({
        text: textToProcess,
        action: processedAction,
        context: content,
        tone: tone,
      });
    } catch (error) {
      // Show rate limit errors to user
      if (isRateLimitError(error)) {
        toast.showError('Rate limit exceeded', getRateLimitMessage(error));
      }
      // Other errors are handled silently
    }
  }, [content, aiSuggestion]);

  // Listen for AI action events from plugins
  useEffect(() => {
    const handleAIActionEvent = (event: CustomEvent) => {
      handleAIAction(event);
    };

    window.addEventListener('ai-action', handleAIActionEvent as EventListener);
    window.addEventListener('ai-assist', handleAIActionEvent as EventListener);

    return () => {
      window.removeEventListener('ai-action', handleAIActionEvent as EventListener);
      window.removeEventListener('ai-assist', handleAIActionEvent as EventListener);
    };
  }, [handleAIAction]);

  // Handle slash commands
  const handleSlashCommand = useCallback(async (command: string) => {
    if (command === 'ai') {
      // Open AI menu - this will be handled by the Plate.js slash command plugin
    }
  }, []);

  // Handle applying AI suggestion
  const handleApplySuggestion = useCallback((suggestionId: string) => {
    const suggestion = aiSuggestion.applySuggestion(suggestionId);
    if (suggestion) {
      // Create a deep copy of the current editor value to avoid mutations
      const currentEditorValue = JSON.parse(JSON.stringify(editorValue));
      
      // Get the selected text from the editor
      const selection = window.getSelection();
      const selectedText = selection?.toString().trim() || '';
      
      let updatedEditorValue: any[];
      
      if (selectedText && currentEditorValue.length > 0) {
        // If text is selected, replace the entire selection with a single new block
        // This handles multi-block selections by replacing all selected content
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const startContainer = range.startContainer;
          const endContainer = range.endContainer;
          
          // Find the start and end nodes in our editor structure
          let startNodeIndex = -1;
          let endNodeIndex = -1;
          
          currentEditorValue.forEach((node: any, index: number) => {
            if (node.children && Array.isArray(node.children)) {
              node.children.forEach((child: any) => {
                if (child.text && startContainer.textContent && child.text.includes(startContainer.textContent)) {
                  startNodeIndex = index;
                }
                if (child.text && endContainer.textContent && child.text.includes(endContainer.textContent)) {
                  endNodeIndex = index;
                }
              });
            }
          });
          
          if (startNodeIndex !== -1 && endNodeIndex !== -1) {
            // Replace the range of nodes with a single new block containing the suggestion
            const beforeSelection = currentEditorValue.slice(0, startNodeIndex);
            const afterSelection = currentEditorValue.slice(endNodeIndex + 1);
            
            updatedEditorValue = [
              ...beforeSelection,
              {
                type: 'p',
                children: [{ text: suggestion }],
              },
              ...afterSelection
            ];
          } else {
            // Fallback: try to find and replace the selected text
            updatedEditorValue = currentEditorValue.map((node: any) => {
              if (node.children && Array.isArray(node.children)) {
                return {
                  ...node,
                  children: node.children.map((child: any) => {
                    if (child.text && child.text.includes(selectedText)) {
                      return {
                        ...child,
                        text: child.text.replace(selectedText, suggestion)
                      };
                    }
                    return child;
                  })
                };
              }
              return node;
            });
          }
        } else {
          // Fallback: try to find and replace the selected text
          updatedEditorValue = currentEditorValue.map((node: any) => {
            if (node.children && Array.isArray(node.children)) {
              return {
                ...node,
                children: node.children.map((child: any) => {
                  if (child.text && child.text.includes(selectedText)) {
                    return {
                      ...child,
                      text: child.text.replace(selectedText, suggestion)
                    };
                  }
                  return child;
                })
              };
            }
            return node;
          });
        }
      } else {
        // If no text is selected, append the suggestion as a new paragraph
        updatedEditorValue = [
          ...currentEditorValue,
          {
            type: 'p',
            children: [{ text: suggestion }],
          }
        ];
      }
      
      // Update the editor state
      setEditorValue(updatedEditorValue);
      
      // Update the content state with the new plain text content
      const newPlainText = updatedEditorValue
        .map((node: any) => {
          if (node.children && Array.isArray(node.children)) {
            return node.children.map((child: any) => child.text || '').join('');
          }
          return '';
        })
        .join('\n')
        .trim();
      
      setContent(newPlainText);
      
      // Update the ref for consistency
      currentContentRef.current = newPlainText;
      
      // Trigger debounced save after applying suggestion
      console.log('Triggering debounced save for AI suggestion');
      debouncedSave.triggerSave();
    }
    }, [aiSuggestion, debouncedSave, editorValue]);

  // Handle undo approved suggestion
  const handleUndoApprovedSuggestion = useCallback((suggestionId: string) => {
    const suggestion = aiSuggestion.suggestions.find(s => s.id === suggestionId && s.applied);
    if (!suggestion) {
      console.error('Suggestion not found:', suggestionId);
      toast.showError('Undo failed', 'Could not find suggestion to undo');
      return;
    }

    console.log('Undoing suggestion:', { suggestionId, originalText: suggestion.originalText, appliedText: suggestion.text });
    
    // Get current content
    const currentContent = currentContentRef.current;
    
    // Replace the applied text with the original text
    const updatedContent = currentContent.replace(suggestion.text, suggestion.originalText);
    
    if (updatedContent === currentContent) {
      console.warn('No text replacement occurred - applied text not found in current content');
      toast.showError('Undo failed', 'Could not find the applied text to undo');
      return;
    }
    
    // Instead of flattening, preserve the rich structure by updating the editor value
    const currentEditorValue = JSON.parse(JSON.stringify(editorValue));
    
    // Find and replace the applied text in the editor structure
    const updatedEditorValue = currentEditorValue.map((node: any) => {
      if (node.children && Array.isArray(node.children)) {
        return {
          ...node,
          children: node.children.map((child: any) => {
            if (child.text && child.text.includes(suggestion.text)) {
              return {
                ...child,
                text: child.text.replace(suggestion.text, suggestion.originalText)
              };
            }
            return child;
          })
        };
      }
      return node;
    });
    
    // Update editor value with the preserved structure
    setEditorValue(updatedEditorValue);
    
    // Update content state with the new plain text content
    const newPlainText = updatedEditorValue
      .map((node: any) => {
        if (node.children && Array.isArray(node.children)) {
          return node.children.map((child: any) => child.text || '').join('');
        }
        return '';
      })
      .join('\n')
      .trim();
    
    setContent(newPlainText);
    
    // Update the ref
    currentContentRef.current = newPlainText;
    
    // Mark suggestion as not applied
    aiSuggestion.undoApprovedSuggestion(suggestionId);
    
    // Trigger debounced save
    debouncedSave.triggerSave();
    
    toast.showSuccess('Suggestion undone', 'AI suggestion has been undone');
  }, [aiSuggestion, debouncedSave, toast]);

  // Keyboard shortcuts
  useEditorShortcuts([
    {
      key: 'k',
      meta: true,
      ctrl: true,
      description: 'Toggle AI sidebar',
      action: () => setIsSidebarCollapsed(!isSidebarCollapsed),
    },
    {
      key: 's',
      meta: true,
      ctrl: true,
      description: 'Save document',
      action: () => {
        if (document) {
          updateDocument.mutate({
            id: document.id,
            data: { content, title },
          });
        }
      },
    },
    {
      key: 'b',
      meta: true,
      ctrl: true,
      description: 'Toggle AI sidebar',
      action: () => setIsSidebarCollapsed(!isSidebarCollapsed),
    },
  ]);

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center p-4 z-[1000] fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-7xl h-[90vh] flex flex-col shadow-2xl border border-gray-200 dark:border-slate-700 slide-up">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-4 flex-1">
            <TitleInput 
              title={title} 
              onTitleChange={handleTitleChange} 
            />
            
            {/* Word Count and Reading Time */}
            <div className="hidden sm:flex">
              <WordCount stats={wordCountStats} />
            </div>
            
                {(isSaving || isAISaving) && (
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isAISaving ? 'Saving AI changes...' : 'Saving...'}</span>
                  </div>
                )}
                {hasUserChanges && !isSaving && !isAISaving && !isInitialLoad && (
                  <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                    <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                    <span>{(isTyping || isTitleTyping) ? 'Typing...' : 'Unsaved changes'}</span>
                  </div>
                )}
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={async () => {
                if (document) {
                  try {
                    // Save rich content structure as JSON
                    const richContent = JSON.stringify(editorValue);
                    await updateDocument.mutateAsync({
                      id: document.id,
                      data: { content: richContent, title },
                    });
                    setLastSavedContent(plainTextContent);
                    setLastSavedTitle(title);
                    setHasUserChanges(false);
                    toast.showSuccess('Document saved', 'Your changes have been saved successfully');
                  } catch (error) {
                    if (isRateLimitError(error)) {
                      toast.showError('Rate limit exceeded', getRateLimitMessage(error));
                    } else {
                      toast.showError('Save failed', 'Failed to save document. Please try again.');
                    }
                  }
                }
              }}
              disabled={updateDocument.isPending}
              className="
                flex items-center gap-2 px-4 py-2 
                bg-gradient-to-r from-blue-600 to-purple-600 
                text-white rounded-xl hover:from-blue-700 hover:to-purple-700
                transition-all duration-300 disabled:opacity-50
                shadow-lg hover:shadow-xl transform hover:-translate-y-0.5
                focus-ring
                cursor-pointer
              "
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            
            <button
              onClick={onClose}
              className="
                p-2 hover:bg-gray-100 dark:hover:bg-slate-800 
                rounded-xl transition-colors duration-200
                focus-ring
                cursor-pointer
              "
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Editor Container */}
        <div className="flex-1 flex overflow-hidden">
          {/* Main Editor Area */}
          <div className={`flex-1 overflow-y-auto bg-gray-50 dark:bg-slate-800 transition-all duration-300 ${isSidebarCollapsed ? 'mr-0' : ''}`}>
            <div className="max-w-4xl mx-auto">
                  <PlateEditor
                    value={editorValue}
                    onChange={debouncedOnChange}
                    placeholder="Start writing..."
                    onAIAssist={handleAIAssist}
                    onSlashCommand={handleSlashCommand}
                  />
              
              </div>
            
            {/* Mobile Word Count Footer */}
            <div className="sm:hidden border-t border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2">
              <WordCount stats={wordCountStats} />
            </div>
          </div>

          {/* AI Suggestions Sidebar */}
          <div className={`${isSidebarCollapsed ? 'w-12' : 'w-96'} border-l border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 transition-all duration-300 flex flex-col`}>
            {/* Sidebar Header with Toggle */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
              {!isSidebarCollapsed && (
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  AI Assistant
                </h3>
              )}
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                title={isSidebarCollapsed ? 'Expand AI sidebar' : 'Collapse AI sidebar'}
              >
                {isSidebarCollapsed ? (
                  <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                )}
              </button>
            </div>

            {/* Sidebar Content */}
            {!isSidebarCollapsed && (
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                {/* Current AI Suggestions */}
                <AISidebar
                  suggestions={aiSuggestion.suggestions}
                  onApply={handleApplySuggestion}
                  onDismiss={aiSuggestion.dismissSuggestion}
                  isLoading={aiSuggestion.isLoading}
                />
                
                {/* Approved Suggestions History */}
                <ApprovedSuggestionsHistory
                  approvedSuggestions={aiSuggestion.approvedSuggestions}
                  onUndo={handleUndoApprovedSuggestion}
                />
              </div>
            )}

            {/* Collapsed State - Show Icon */}
            {isSidebarCollapsed && (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <Sparkles className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                  <p className="text-xs text-gray-500 dark:text-gray-400">AI</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Toast Container */}
      <ToastContainer 
        toasts={toast.toasts} 
        onRemove={toast.removeToast} 
      />
    </div>
  );
}