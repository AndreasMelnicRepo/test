/**
 * Utility functions for handling rich content
 */

/**
 * Extract plain text from Plate.js rich content structure
 * 
 * @param content - Rich content (JSON string or array)
 * @returns Plain text string
 */
export function extractPlainText(content: string | any[]): string {
  try {
    let parsed: any[];
    
    if (typeof content === 'string') {
      // Try to parse JSON string
      parsed = JSON.parse(content);
    } else if (Array.isArray(content)) {
      parsed = content;
    } else {
      return content || '';
    }
    
    if (!Array.isArray(parsed)) {
      return typeof content === 'string' ? content : '';
    }
    
    // Extract text from all nodes
    const extractTextFromNode = (node: any): string => {
      if (node.text) {
        return node.text;
      }
      
      if (node.children && Array.isArray(node.children)) {
        return node.children.map(extractTextFromNode).join('');
      }
      
      return '';
    };
    
    const result = parsed.map(extractTextFromNode).join(' ').trim();
    return result || '';
  } catch (error) {
    // If parsing fails, return the original content as string
    return typeof content === 'string' ? content : '';
  }
}

/**
 * Generate a preview from rich content
 * 
 * @param content - Rich content
 * @param maxLength - Maximum preview length (default: 150)
 * @returns Preview text
 */
export function generatePreview(content: string | any[], maxLength = 150): string {
  const plainText = extractPlainText(content);
  
  if (plainText.length <= maxLength) {
    return plainText;
  }
  
  return plainText.substring(0, maxLength).trim() + '...';
}
