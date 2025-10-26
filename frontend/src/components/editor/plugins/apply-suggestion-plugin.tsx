'use client';

import { createPlatePlugin } from 'platejs/react';

/**
 * Apply Suggestion Plugin
 * 
 * Handles applying AI suggestions to replace selected text in the editor
 */
export const ApplySuggestionPlugin = createPlatePlugin({
  key: 'applySuggestion',
  handlers: {
    onKeyDown: ({ event }) => {
      // Handle apply suggestion events
      if (event.type === 'apply-suggestion') {
        const { suggestionText } = (event as any).detail;
        
        if (suggestionText) {
          console.log('Apply suggestion in plugin:', suggestionText);
          // The actual text replacement is handled by the global event listener
        }
      }
    },
  },
  options: {
    // Plugin options
  },
});

// Global event listener for apply suggestion events
if (typeof window !== 'undefined') {
  window.addEventListener('apply-suggestion', (event: Event) => {
    const customEvent = event as CustomEvent;
    const { suggestionText } = customEvent.detail;
    
    console.log('Apply suggestion event received:', { suggestionText });
    
    // Find the Plate.js editor instance and apply the suggestion
    const editorElement = document.querySelector('[data-slate-editor="true"]');
    if (editorElement) {
      // Get the current selection
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        
        // Delete the selected content
        range.deleteContents();
        
        // Insert the suggestion text
        const textNode = document.createTextNode(suggestionText);
        range.insertNode(textNode);
        
        // Move cursor to end of inserted text
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
        
        console.log('Applied suggestion to editor:', suggestionText);
      }
    }
  });
}
