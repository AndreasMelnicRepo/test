// Mock API responses for testing
export const mockDocuments = [
  {
    id: '1',
    title: 'Test Document',
    content: 'This is a test document.',
    preview: 'This is a test document.',
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    version: 1,
  },
];

export const mockAISuggestion = {
  suggestion: 'This is an improved version of the text.',
  originalText: 'This is a test.',
  action: 'improve_writing',
  tokenCount: 10,
  metadata: {
    prompt_tokens: 50,
    completion_tokens: 10,
    estimated_cost: 0.001,
    model: 'gpt-4',
    context_used: true,
  },
};

