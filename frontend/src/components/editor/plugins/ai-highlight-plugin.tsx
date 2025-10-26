'use client';

import { createPlatePlugin } from 'platejs/react';

/**
 * AI Highlight Plugin
 * 
 * Creates a custom plugin that allows users to highlight text and see an "AI Assist" button appear nearby.
 * Following EXERCISE.md requirements strictly.
 */
export const AIHighlightPlugin = createPlatePlugin({
  key: 'aiHighlight',
  node: {
    isLeaf: true,
  },
  handlers: {
    onKeyDown: ({ event }) => {
      // Handle AI assist shortcut (Cmd/Ctrl + K)
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        // Trigger AI assist for selected text
        const event_custom = new CustomEvent('ai-assist', {
          detail: { text: '', action: 'improve_writing' }
        });
        window.dispatchEvent(event_custom);
      }
    },
  },
  options: {
    showButton: false,
  },
});

// Simplified AI highlight plugin - complex components moved to separate files
