'use client';

import { BasicBlocksKit } from './plugins/basic-blocks-kit';
import { BasicMarksKit } from './plugins/basic-marks-kit';
import { CodeBlockKit } from './plugins/code-block-kit';
import { FixedToolbarKit } from '@/components/ui/fixed-toolbar-kit';
import { FloatingToolbarKit } from '@/components/ui/floating-toolbar-kit';
import { ListKit } from './plugins/list-kit';
import { AIPluginsKit } from './plugins/ai-plugins-kit';

export const EditorKit = [
  // Basic functionality
  ...BasicMarksKit,
  ...BasicBlocksKit,
  ...ListKit,
  ...CodeBlockKit,
  
  // AI Plugins (following EXERCISE.md requirements)
  ...AIPluginsKit,
  
  // Toolbars
  ...FixedToolbarKit,
  ...FloatingToolbarKit,
];
