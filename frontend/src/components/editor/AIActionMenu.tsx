'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { 
  Sparkles, 
  Wand2, 
  FileText, 
  Scissors, 
  Expand, 
  Palette, 
  CheckCircle,
  ChevronDown
} from 'lucide-react';

/**
 * AI Action Menu Component
 * 
 * Renders the AI action menu with all required options from EXERCISE.md:
 * - Improve writing
 * - Make shorter
 * - Make longer  
 * - Change tone (professional/casual/friendly)
 * - Fix grammar
 */
interface AIActionMenuProps {
  onAction: (action: string) => void;
  disabled?: boolean;
}

export function AIActionMenu({ onAction, disabled = false }: AIActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
  }, []);

  const handleAction = useCallback((action: string) => {
    onAction(action);
    setIsOpen(false);
  }, [onAction]);

  const aiActions = [
    {
      id: 'improve_writing',
      label: 'Improve writing',
      description: 'Enhance clarity and flow',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'make_shorter',
      label: 'Make shorter',
      description: 'Condense the text',
      icon: <Scissors className="w-4 h-4" />,
    },
    {
      id: 'make_longer',
      label: 'Make longer',
      description: 'Expand with more detail',
      icon: <Expand className="w-4 h-4" />,
    },
    {
      id: 'change_tone_professional',
      label: 'Professional tone',
      description: 'Make it more formal',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'change_tone_casual',
      label: 'Casual tone',
      description: 'Make it more relaxed',
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'change_tone_friendly',
      label: 'Friendly tone',
      description: 'Make it more warm',
      icon: <CheckCircle className="w-4 h-4" />,
    },
    {
      id: 'fix_grammar',
      label: 'Fix grammar',
      description: 'Correct grammar and spelling',
      icon: <Wand2 className="w-4 h-4" />,
    },
  ];

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => {}}
          className="flex items-center gap-2 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
        >
          <Wand2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Ask AI</span>
          <ChevronDown className="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent 
        className="w-80 p-2 z-[9999] bg-white dark:bg-slate-800"
        align="start"
        sideOffset={4}
        onMouseDown={(e) => {
          // Prevent the floating toolbar from closing when interacting with dropdown content
          e.stopPropagation();
        }}
        onPointerDown={(e) => {
          // Also prevent pointer events from bubbling
          e.stopPropagation();
        }}
      >
        <div className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-600">
          AI Actions
        </div>
        
        {aiActions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
              handleAction(action.id);
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700 rounded-md transition-colors"
          >
            <div className="text-blue-600 dark:text-blue-400">
              {action.icon}
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {action.label}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {action.description}
              </div>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
