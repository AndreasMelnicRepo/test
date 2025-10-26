'use client';

import { createPlatePlugin } from 'platejs/react';

/**
 * Slash Commands Plugin
 * 
 * Implements /ai command that opens an AI action menu with options:
 * - Improve writing
 * - Make shorter  
 * - Make longer
 * - Change tone (professional/casual/friendly)
 * - Fix grammar
 * 
 * Following EXERCISE.md requirements strictly.
 */
export const SlashCommandsPlugin = createPlatePlugin({
  key: 'slashCommands',
  handlers: {
    onKeyDown: ({ event }) => {
      // Handle slash command detection
      if (event.key === '/' && !event.shiftKey) {
        // Simple slash command detection
        const event_custom = new CustomEvent('slash-command', {
          detail: { command: '/' }
        });
        window.dispatchEvent(event_custom);
      }
      
      // Handle escape to close menu
      if (event.key === 'Escape') {
        const event_custom = new CustomEvent('close-slash-menu');
        window.dispatchEvent(event_custom);
      }
    },
  },
  options: {
    showAIMenu: false,
  },
});

// Simplified slash commands plugin - complex components moved to separate files
