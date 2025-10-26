/**
 * Hook for document operations
 * 
 * Requirement: "React Query for API calls"
 * Uses React Query for server state management with caching
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '../services/api';
import { Document, DocumentCreate, DocumentUpdate } from '../types';
import { isRateLimitError, getRateLimitMessage } from '../utils/rateLimitHandler';

const DOCUMENTS_QUERY_KEY = 'documents';

/**
 * Fetch all documents
 * 
 * @param skip - Pagination skip
 * @param limit - Pagination limit
 */
export const useDocuments = (skip = 0, limit = 100) => {
  return useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, skip, limit],
    queryFn: () => documentsApi.list(skip, limit),
    staleTime: 30000, // Consider fresh for 30 seconds
    retry: (failureCount, error) => {
      // Don't retry rate limit errors
      if (isRateLimitError(error)) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

/**
 * Fetch single document by ID
 * 
 * @param id - Document ID
 */
export const useDocument = (id: string | null) => {
  return useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, id],
    queryFn: () => id ? documentsApi.get(id) : Promise.reject('No ID'),
    enabled: !!id, // Only run if ID provided
    staleTime: 30000,
    retry: (failureCount, error) => {
      // Don't retry rate limit errors
      if (isRateLimitError(error)) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

/**
 * Create document mutation
 */
export const useCreateDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: DocumentCreate) => documentsApi.create(data),
    onSuccess: () => {
      // Invalidate documents list to refetch
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
    },
    retry: (failureCount, error) => {
      // Don't retry rate limit errors
      if (isRateLimitError(error)) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

/**
 * Update document mutation
 * 
 * Uses optimistic updates for better UX
 */
export const useUpdateDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DocumentUpdate }) =>
      documentsApi.update(id, data),
    
    // Optimistic update
    onMutate: async ({ id, data }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: [DOCUMENTS_QUERY_KEY, id] });

      // Snapshot previous value
      const previousDocument = queryClient.getQueryData([DOCUMENTS_QUERY_KEY, id]);

      // Optimistically update
      queryClient.setQueryData([DOCUMENTS_QUERY_KEY, id], (old: Document | undefined) => {
        if (!old) return old;
        return {
          ...old,
          ...data,
          updatedAt: new Date(),
        };
      });

      return { previousDocument };
    },
    
    // Rollback on error
    onError: (_, { id }, context) => {
      if (context?.previousDocument) {
        queryClient.setQueryData([DOCUMENTS_QUERY_KEY, id], context.previousDocument);
      }
    },
    
    // Refetch on success
    onSuccess: (data, { id }) => {
      queryClient.setQueryData([DOCUMENTS_QUERY_KEY, id], data);
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
    },
    
    retry: (failureCount, error) => {
      // Don't retry rate limit errors
      if (isRateLimitError(error)) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

/**
 * Delete document mutation
 */
export const useDeleteDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: () => {
      // Invalidate documents list
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
    },
    retry: (failureCount, error) => {
      // Don't retry rate limit errors
      if (isRateLimitError(error)) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

