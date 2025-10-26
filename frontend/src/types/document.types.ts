/**
 * Document-related types
 */

export interface Document {
  id: string;
  title: string;
  content: string;
  preview: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export interface DocumentCreate {
  title: string;
  content?: string;
}

export interface DocumentUpdate {
  title?: string;
  content?: string;
}

export interface DocumentListResponse {
  documents: Document[];
  total: number;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  content: string;
  version: number;
  createdAt: Date;
}

