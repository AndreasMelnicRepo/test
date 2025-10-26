import React, { useMemo, useCallback, useEffect } from 'react';
import { Plate, usePlateEditor } from 'platejs/react';
import { Editor, EditorContainer } from '@/components/ui/editor';
import { EditorKit } from './editor-kit';


interface PlateEditorProps {
  value?: any[];
  onChange?: (value: any[]) => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  placeholder?: string;
  readOnly?: boolean;
  onAIAssist?: (text: string) => void;
  onSlashCommand?: (command: string) => void;
}

export const PlateEditor = React.memo(function PlateEditor({
  value = [],
  onChange,
  onKeyDown,
  placeholder = "Start writing...",
  readOnly = false,
  onAIAssist,
}: PlateEditorProps) {
  // Memoize editor configuration to prevent unnecessary re-creation
  const editorConfig = useMemo(() => ({
    plugins: EditorKit,
    value,
  }), [value]);

  // Create editor with all required plugins
  const editor = usePlateEditor(editorConfig);

  // Sync editor content when value prop changes
  useEffect(() => {
    if (editor && value) {
      // Force update the editor content
      editor.children = value;
      // Trigger editor update
      (editor as any).onChange?.();
    }
  }, [editor, value]);

  // Memoize keyboard handler to prevent unnecessary re-renders
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    // Call the parent's onKeyDown handler first
    onKeyDown?.(event);
    
    if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
      event.preventDefault();
      onAIAssist?.('');
    }
  }, [onKeyDown, onAIAssist]);

  // Memoize onChange handler to prevent unnecessary re-renders
  const handleChange = useCallback(({ value: newValue }: { value: any[] }) => {
    onChange?.(newValue);
  }, [onChange]);

  return (
    <Plate editor={editor} onChange={handleChange}>
      {/* Editor Container */}
      <EditorContainer className="min-h-[400px] p-4">
        <Editor
          placeholder={placeholder}
          readOnly={readOnly}
          className="min-h-[400px] focus:outline-none"
          onKeyDown={handleKeyDown}
        />
      </EditorContainer>
    </Plate>
  );
});