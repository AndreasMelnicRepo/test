/**
 * Document API service
 * 
 * Connects to backend document endpoints
 */

import { apiClient } from './client';
import { 
  Document, 
  DocumentCreate, 
  DocumentUpdate, 
  DocumentListResponse 
} from '../../types';

/**
 * Transform date strings to Date objects
 */
function transformDocument(doc: any): Document {
  return {
    ...doc,
    createdAt: new Date(doc.created_at),
    updatedAt: new Date(doc.updated_at),
  };
}

export const documentsApi = {
  /**
   * Get all documents
   * 
   * @param skip - Number of documents to skip
   * @param limit - Maximum number to return
   * @returns List of documents with total count
   */
  async list(skip = 0, limit = 100): Promise<DocumentListResponse> {
    const response = await apiClient.get('/api/documents', {
      params: { skip, limit },
    });
    
    return {
      documents: response.data.documents.map(transformDocument),
      total: response.data.total,
    };
  },

  /**
   * Get document by ID
   * 
   * @param id - Document ID
   * @returns Document
   * @throws Error if document not found (404)
   */
  async get(id: string): Promise<Document> {
    const response = await apiClient.get(`/api/documents/${id}`);
    return transformDocument(response.data);
  },

  /**
   * Create new document
   * 
   * @param data - Document creation data
   * @returns Created document
   */
  async create(data: DocumentCreate): Promise<Document> {
    const response = await apiClient.post('/api/documents', data);
    return transformDocument(response.data);
  },

  /**
   * Update document
   * 
   * @param id - Document ID
   * @param data - Update data
   * @returns Updated document
   * @throws Error if document not found (404)
   */
  async update(id: string, data: DocumentUpdate): Promise<Document> {
    const response = await apiClient.put(`/api/documents/${id}`, data);
    return transformDocument(response.data);
  },

  /**
   * Delete document
   * 
   * @param id - Document ID
   * @throws Error if document not found (404)
   */
  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/documents/${id}`);
  },
};

