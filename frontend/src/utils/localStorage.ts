/**
 * Utility functions for localStorage operations
 * 
 * Requirement: "Implement debounced auto-save (save to localStorage every 3 seconds)"
 */

const STORAGE_PREFIX = 'ai-editor-';

/**
 * Save data to localStorage with app prefix
 * 
 * Handles serialization and storage errors gracefully
 * 
 * @param key - Storage key (will be prefixed)
 * @param data - Data to store (must be JSON serializable)
 * @returns true if successful, false otherwise
 */
export const saveToStorage = <T>(key: string, data: T): boolean => {
  try {
    const prefixedKey = STORAGE_PREFIX + key;
    const serialized = JSON.stringify(data);
    localStorage.setItem(prefixedKey, serialized);
    return true;
  } catch (error) {
    // Handle quota exceeded, serialization errors, etc.
    console.error('Failed to save to localStorage:', error);
    
    // If quota exceeded, try to clear old items
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      console.warn('localStorage quota exceeded, clearing old data');
      clearOldestItems();
      
      // Try again
      try {
        const prefixedKey = STORAGE_PREFIX + key;
        const serialized = JSON.stringify(data);
        localStorage.setItem(prefixedKey, serialized);
        return true;
      } catch {
        return false;
      }
    }
    
    return false;
  }
};

/**
 * Load data from localStorage
 * 
 * Handles parsing errors gracefully
 * 
 * @param key - Storage key (will be prefixed)
 * @returns Parsed data or null if not found/error
 */
export const loadFromStorage = <T>(key: string): T | null => {
  try {
    const prefixedKey = STORAGE_PREFIX + key;
    const item = localStorage.getItem(prefixedKey);
    
    if (item === null) {
      return null;
    }
    
    return JSON.parse(item) as T;
  } catch (error) {
    console.error('Failed to load from localStorage:', error);
    return null;
  }
};

/**
 * Remove data from localStorage
 * 
 * @param key - Storage key (will be prefixed)
 */
export const removeFromStorage = (key: string): void => {
  try {
    const prefixedKey = STORAGE_PREFIX + key;
    localStorage.removeItem(prefixedKey);
  } catch (error) {
    console.error('Failed to remove from localStorage:', error);
  }
};

/**
 * Clear all app data from localStorage
 * 
 * Removes all keys with the app prefix
 */
export const clearStorage = (): void => {
  try {
    const keysToRemove: string[] = [];
    
    // Find all keys with our prefix
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    
    // Remove them
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log(`Cleared ${keysToRemove.length} items from localStorage`);
  } catch (error) {
    console.error('Failed to clear localStorage:', error);
  }
};

/**
 * Clear oldest items to free up space
 * 
 * Removes the oldest 25% of app items
 */
function clearOldestItems(): void {
  try {
    const items: { key: string; timestamp: number }[] = [];
    
    // Collect all our items with timestamps
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        try {
          const value = localStorage.getItem(key);
          if (value) {
            const parsed = JSON.parse(value);
            const timestamp = parsed.timestamp || 0;
            items.push({ key, timestamp });
          }
        } catch {
          // If parsing fails, add with timestamp 0 to be removed first
          items.push({ key, timestamp: 0 });
        }
      }
    }
    
    // Sort by timestamp (oldest first)
    items.sort((a, b) => a.timestamp - b.timestamp);
    
    // Remove oldest 25%
    const removeCount = Math.ceil(items.length * 0.25);
    for (let i = 0; i < removeCount; i++) {
      localStorage.removeItem(items[i].key);
    }
    
    console.log(`Cleared ${removeCount} oldest items from localStorage`);
  } catch (error) {
    console.error('Failed to clear oldest items:', error);
  }
}

