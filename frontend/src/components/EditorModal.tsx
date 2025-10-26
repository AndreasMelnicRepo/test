/**
 * SIMPLIFIED Editor Modal Component
 * 
 * Only 3 states: isTyping, isSaving, isSidebarCollapsed
 * Clean, simple approach without complex state management
 */

import { useState, useCallback, useEffect, useMemo, useRef, memo } from 'react';
import { Document } from '../types';
import { useUpdateDocument } from '../hooks/useDocument';
import { useAISuggestion } from '../hooks/useAISuggestion';
import { useToast } from '../hooks/useToast';
import { isRateLimitError, getRateLimitMessage } from '../utils/rateLimitHandler';
import { PlateEditor } from './editor/PlateEditor';
import { AISidebar } from './editor/AISidebar';
import { WordCount } from './editor/WordCount';
import { ApprovedSuggestionsHistory } from './ApprovedSuggestionsHistory';
import { ToastContainer } from './ui/toast';
import { X, Save, Loader2, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { calculateWordCount } from '../utils/wordCount';

interface EditorModalProps {
  document: Document | null;
  onClose: () => void;
  onSave: (content: string) => void;
}

export function EditorModal({ document, onClose, onSave }: EditorModalProps) {
  // ONLY 3 STATES - SIMPLE AND CLEAN
  const [title, setTitle] = useState(document?.title || 'Untitled Document');
  const [editorValue, setEditorValue] = useState(() => {
    if (document?.content) {
      try {
        const parsed = JSON.parse(document.content);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        return [{ type: 'p', children: [{ text: document.content }] }];
      }
    }
    return [{ type: 'p', children: [{ text: '' }] }];
  });
  
  const [isTyping, setIsTyping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Hooks
  const updateDocument = useUpdateDocument();
  const aiSuggestion = useAISuggestion(document?.id);
  const toast = useToast();

  // Refs for current values
  const currentEditorValueRef = useRef(editorValue);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update ref when editor value changes
  useEffect(() => {
    currentEditorValueRef.current = editorValue;
  }, [editorValue]);

  // SIMPLE AUTO-SAVE
  const handleAutoSave = useCallback(async () => {
    if (!document) return;
    
    setIsSaving(true);
    try {
      const richContent = JSON.stringify(currentEditorValueRef.current);
      await updateDocument.mutateAsync({
        id: document.id,
        data: { content: richContent, title },
      });
      toast.showSuccess('Auto-saved', 'Document saved automatically');
    } catch (error) {
      if (isRateLimitError(error)) {
        toast.showError('Rate limit exceeded', getRateLimitMessage(error));
      } else {
        toast.showError('Auto-save failed', 'Failed to save document automatically');
      }
    } finally {
      setTimeout(() => setIsSaving(false), 1000);
    }
  }, [document, title, updateDocument, toast]);

  // SIMPLE TYPING DETECTION
  const handleEditorChange = useCallback((newValue: any[]) => {
    setEditorValue(newValue);
  }, []);

  // KEYBOARD INPUT DETECTION
  const handleEditorKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Only trigger on actual typing keys (not arrows, tab, etc.)
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter') {
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set typing state
      setIsTyping(true);
      
      // Clear typing state after 2 seconds of no changes
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 2000);
      
      // Auto-save after 3 seconds of no changes
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      saveTimeoutRef.current = setTimeout(() => {
        handleAutoSave();
      }, 3000);
    }
  }, [handleAutoSave]);

  // SIMPLE TITLE HANDLING
  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
  }, []);

  // TITLE KEYBOARD INPUT
  const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Only trigger on actual typing keys (not arrows, tab, etc.)
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete') {
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set typing state
      setIsTyping(true);
      
      // Clear typing state after 2 seconds of no changes
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 2000);
      
      // Auto-save after 3 seconds of no changes
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      saveTimeoutRef.current = setTimeout(() => {
        handleAutoSave();
      }, 3000);
    }
  }, [handleAutoSave]);

  // MANUAL SAVE
  const handleManualSave = useCallback(async () => {
    if (!document) return;
    
    setIsSaving(true);
    try {
      const richContent = JSON.stringify(editorValue);
      await updateDocument.mutateAsync({
        id: document.id,
        data: { content: richContent, title },
      });
      toast.showSuccess('Document saved', 'Your changes have been saved successfully');
    } catch (error) {
      if (isRateLimitError(error)) {
        toast.showError('Rate limit exceeded', getRateLimitMessage(error));
      } else {
        toast.showError('Save failed', 'Failed to save document. Please try again.');
      }
    } finally {
      setTimeout(() => setIsSaving(false), 1000);
    }
  }, [document, editorValue, title, updateDocument, toast]);

  // AI SUGGESTION HANDLING
  const handleApplySuggestion = useCallback((suggestionId: string) => {
    const suggestion = aiSuggestion.applySuggestion(suggestionId);
    if (suggestion) {
      const currentEditorValue = JSON.parse(JSON.stringify(editorValue));
      const selection = window.getSelection();
      const selectedText = selection?.toString().trim() || '';
      
      let updatedEditorValue: any[];
      
      if (selectedText && currentEditorValue.length > 0) {
        // Handle multi-block selection by replacing entire selection with single new block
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
      
       setEditorValue(updatedEditorValue);
       
       // Force save with the new content immediately
       const richContent = JSON.stringify(updatedEditorValue);
       if (document) {
         setIsSaving(true);
         updateDocument.mutateAsync({
           id: document.id,
           data: { content: richContent, title },
         }).then(() => {
           toast.showSuccess('AI suggestion applied', 'Changes saved automatically');
         }).catch((error) => {
           if (isRateLimitError(error)) {
             toast.showError('Rate limit exceeded', getRateLimitMessage(error));
           } else {
             toast.showError('Save failed', 'Failed to save AI suggestion');
           }
         }).finally(() => {
           setTimeout(() => setIsSaving(false), 1000);
         });
       }
    }
  }, [aiSuggestion, editorValue, handleAutoSave]);

  // UNDO AI SUGGESTION
  const handleUndoApprovedSuggestion = useCallback((suggestionId: string) => {
    const suggestion = aiSuggestion.suggestions.find(s => s.id === suggestionId && s.applied);
    if (!suggestion) return;

    const currentEditorValue = JSON.parse(JSON.stringify(editorValue));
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
    
    setEditorValue(updatedEditorValue);
    aiSuggestion.undoApprovedSuggestion(suggestionId);
    
    // Force save with the updated content immediately
    const richContent = JSON.stringify(updatedEditorValue);
    if (document) {
      setIsSaving(true);
      updateDocument.mutateAsync({
        id: document.id,
        data: { content: richContent, title },
      }).then(() => {
        toast.showSuccess('Undo applied', 'Changes saved automatically');
      }).catch((error) => {
        if (isRateLimitError(error)) {
          toast.showError('Rate limit exceeded', getRateLimitMessage(error));
        } else {
          toast.showError('Save failed', 'Failed to save undo changes');
        }
      }).finally(() => {
        setTimeout(() => setIsSaving(false), 1000);
      });
    }
  }, [aiSuggestion, editorValue, document, title, updateDocument, toast]);

  // AI ACTION HANDLING
  const handleAIAction = useCallback(async (event: CustomEvent) => {
    const { text, action, selectedText } = event.detail;
    const textToProcess = selectedText?.trim() || text?.trim() || '';
    if (!textToProcess) return;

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
        context: '',
        tone: tone,
      });
    } catch (error) {
      if (isRateLimitError(error)) {
        toast.showError('Rate limit exceeded', getRateLimitMessage(error));
      }
    }
  }, [aiSuggestion, toast]);

  // KEYBOARD SHORTCUTS
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === 'k') {
        e.preventDefault();
        setIsSidebarCollapsed(!isSidebarCollapsed);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarCollapsed]);

  // AI ACTION EVENTS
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

  // CLEANUP
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  // COMPUTED VALUES
  const plainTextContent = useMemo(() => {
    return editorValue
      .map((node: any) => {
        if (node.children && Array.isArray(node.children)) {
          return node.children.map((child: any) => child.text || '').join('');
        }
        return '';
      })
      .join('\n')
      .trim();
  }, [editorValue]);

  const wordCountStats = useMemo(() => {
    const stats = calculateWordCount(plainTextContent);
    return {
      ...stats,
      paragraphs: editorValue.filter((node: any) => node.type === 'p').length,
    };
  }, [plainTextContent, editorValue]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-[90vw] xl:max-w-[95vw] h-[92vh] flex flex-col overflow-hidden border border-gray-200/50 dark:border-slate-700/50">
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-gray-200/60 dark:border-slate-700/60 bg-gradient-to-r from-gray-50/50 to-white dark:from-slate-800/50 dark:to-slate-900">
          <div className="flex items-center gap-6 flex-1 min-w-0">
            <div className="relative flex-1 max-w-2xl">
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                onKeyDown={handleTitleKeyDown}
                className="text-2xl font-bold bg-transparent border-none outline-none text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-1 transition-all duration-200 w-full"
                placeholder="Untitled Document"
              />
              <div className="absolute inset-0 bg-blue-500/5 rounded-lg opacity-0 transition-opacity duration-200 pointer-events-none"></div>
            </div>
            {isTyping && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span>Typing...</span>
              </div>
            )}
            {isSaving && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <WordCount stats={wordCountStats} />
            </div>
            <button
              onClick={handleManualSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors duration-200 group"
            >
              {isSidebarCollapsed ? <ChevronLeft className="w-5 h-5 group-hover:scale-110 transition-transform" /> : <ChevronRight className="w-5 h-5 group-hover:scale-110 transition-transform" />}
            </button>
            <button
              onClick={onClose}
              className="p-2.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl transition-colors duration-200 group"
            >
              <X className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Editor */}
          <div className="flex-1 p-8 overflow-auto bg-gradient-to-br from-gray-50/30 to-white dark:from-slate-800/30 dark:to-slate-900">
            <div className="max-w-4xl mx-auto">
              <PlateEditor
                value={editorValue}
                onChange={handleEditorChange}
                onKeyDown={handleEditorKeyDown}
                placeholder="Start writing your masterpiece..."
              />
            </div>
          </div>

          {/* AI Sidebar */}
          {!isSidebarCollapsed && (
            <div className="w-96 xl:w-[28rem] border-l border-gray-200/60 dark:border-slate-700/60 bg-gradient-to-b from-slate-50/50 to-white dark:from-slate-800/50 dark:to-slate-900 p-6 overflow-auto">
              <AISidebar
                suggestions={aiSuggestion.suggestions}
                isLoading={aiSuggestion.isLoading}
                onApply={handleApplySuggestion}
                onDismiss={aiSuggestion.dismissSuggestion}
              />
              
              <ApprovedSuggestionsHistory
                approvedSuggestions={aiSuggestion.approvedSuggestions}
                onUndo={handleUndoApprovedSuggestion}
              />
            </div>
          )}
        </div>
      </div>
      
      <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
    </div>
  );
}
