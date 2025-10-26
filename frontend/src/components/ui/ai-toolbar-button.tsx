'use client';

import * as React from 'react';
import { AIActionMenu } from '@/components/editor/AIActionMenu';

interface AIToolbarButtonProps extends React.ComponentProps<'div'> {
  tooltip?: string;
  children?: React.ReactNode;
}

export function AIToolbarButton({ tooltip, children, ...props }: AIToolbarButtonProps) {
      const handleAIAction = React.useCallback((action: string) => {
        // Get selected text from the editor
        const selection = window.getSelection();
        const selectedText = selection?.toString().trim() || '';
        
        // Trigger AI action with selected text
        const event = new CustomEvent('ai-action', {
          detail: { 
            text: '', 
            selectedText: selectedText,
            action
          }
        });
        window.dispatchEvent(event);
      }, []);

  return (
    <div {...props}>
      <AIActionMenu 
        onAction={handleAIAction}
        disabled={false}
      />
    </div>
  );
}
