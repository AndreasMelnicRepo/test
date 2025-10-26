import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { WordCount } from '../editor/WordCount';
import { calculateWordCount } from '../../utils/wordCount';

describe('WordCount', () => {
  it('should render word count and reading time', () => {
    const content = "This is a test document with multiple words for testing purposes.";
    const stats = calculateWordCount(content);
    const { container } = render(<WordCount stats={stats} />);
    
    expect(container.textContent).toContain('11');
    expect(container.textContent).toContain('words');
    expect(container.textContent).toContain('1');
    expect(container.textContent).toContain('min read');
  });

  it('should handle empty content', () => {
    const content = "";
    const stats = calculateWordCount(content);
    const { container } = render(<WordCount stats={stats} />);
    
    expect(container.textContent).toContain('0');
    expect(container.textContent).toContain('words');
    expect(container.textContent).toContain('1');
    expect(container.textContent).toContain('min read'); // Minimum 1 minute read
  });

  it('should handle content with only spaces', () => {
    const content = "   ";
    const stats = calculateWordCount(content);
    const { container } = render(<WordCount stats={stats} />);
    
    expect(container.textContent).toContain('0');
    expect(container.textContent).toContain('words');
    expect(container.textContent).toContain('1');
    expect(container.textContent).toContain('min read'); // Minimum 1 minute read
  });

  it('should handle content with newlines', () => {
    const content = "Line one\nLine two\nLine three";
    const stats = calculateWordCount(content);
    const { container } = render(<WordCount stats={stats} />);
    
    expect(container.textContent).toContain('6');
    expect(container.textContent).toContain('words');
    expect(container.textContent).toContain('1');
    expect(container.textContent).toContain('min read');
  });

  it('should handle long content', () => {
    const longContent = 'word '.repeat(500); // 500 words
    const stats = calculateWordCount(longContent);
    const { container } = render(<WordCount stats={stats} />);
    
    expect(container.textContent).toContain('500');
    expect(container.textContent).toContain('words');
    expect(container.textContent).toContain('3');
    expect(container.textContent).toContain('min read');
  });

  it('should render null when stats is null', () => {
    const { container } = render(<WordCount stats={null} />);
    expect(container.firstChild).toBeNull();
  });
});
