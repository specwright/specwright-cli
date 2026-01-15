// Embedding adapter interface for text-to-vector transformations

export type EmbeddingConfig = {
  provider: 'anthropic' | 'voyage' | 'openai';
  model: string;
  apiKey: string;
  dimensions?: number;
};

export type EmbeddingResult = {
  embedding: number[];
  model: string;
  usage?: {
    totalTokens: number;
  };
};

export type EmbeddingError = {
  code: 'rate_limit' | 'auth_error' | 'invalid_request' | 'api_error' | 'timeout';
  message: string;
  retryable: boolean;
};

export type EmbeddingResponse =
  | { success: true; data: EmbeddingResult }
  | { success: false; error: EmbeddingError };

export type BatchEmbeddingResponse =
  | { success: true; data: EmbeddingResult[] }
  | { success: false; error: EmbeddingError };

export interface EmbeddingAdapter {
  readonly provider: string;
  readonly model: string;
  readonly dimensions: number;

  /**
   * Generate embedding vector for a single text
   */
  embed(text: string): Promise<EmbeddingResponse>;

  /**
   * Generate embedding vectors for multiple texts (batch)
   */
  embedBatch(texts: string[]): Promise<BatchEmbeddingResponse>;

  /**
   * Check if adapter is properly configured
   */
  isConfigured(): boolean;
}

/**
 * Calculate cosine similarity between two embedding vectors
 * @returns similarity score between -1 and 1 (1 = identical)
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    const aVal = a[i] ?? 0;
    const bVal = b[i] ?? 0;
    dotProduct += aVal * bVal;
    normA += aVal * aVal;
    normB += bVal * bVal;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Find k nearest neighbors by cosine similarity
 */
export function findNearestNeighbors(
  query: number[],
  candidates: { id: string; embedding: number[] }[],
  k: number
): { id: string; similarity: number }[] {
  const similarities = candidates.map((c) => ({
    id: c.id,
    similarity: cosineSimilarity(query, c.embedding),
  }));

  similarities.sort((a, b) => b.similarity - a.similarity);

  return similarities.slice(0, k);
}
