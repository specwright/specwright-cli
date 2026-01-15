// Voyage AI Embedding Adapter
// Voyage AI provides embeddings (owned by Anthropic)
// API docs: https://docs.voyageai.com/reference/embeddings-api

import type {
  BatchEmbeddingResponse,
  EmbeddingAdapter,
  EmbeddingConfig,
  EmbeddingResponse,
} from './embedding.js';

const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';

type VoyageAPIResponse = {
  object: 'list';
  data: Array<{
    object: 'embedding';
    embedding: number[];
    index: number;
  }>;
  model: string;
  usage: {
    total_tokens: number;
  };
};

type VoyageAPIError = {
  error: {
    message: string;
    type: string;
    code: string;
  };
};

export class VoyageEmbeddingAdapter implements EmbeddingAdapter {
  readonly provider = 'voyage';
  readonly model: string;
  readonly dimensions: number;

  private readonly apiKey: string;

  constructor(config: EmbeddingConfig) {
    if (config.provider !== 'voyage') {
      throw new Error('VoyageEmbeddingAdapter requires provider: voyage');
    }
    this.apiKey = config.apiKey;
    this.model = config.model || 'voyage-3';
    // voyage-3 produces 1024-dimensional embeddings by default
    this.dimensions = config.dimensions ?? 1024;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async embed(text: string): Promise<EmbeddingResponse> {
    const result = await this.embedBatch([text]);
    if (!result.success) {
      return result;
    }
    const first = result.data[0];
    if (!first) {
      return {
        success: false,
        error: {
          code: 'api_error',
          message: 'No embedding returned',
          retryable: false,
        },
      };
    }
    return { success: true, data: first };
  }

  async embedBatch(texts: string[]): Promise<BatchEmbeddingResponse> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: {
          code: 'auth_error',
          message: 'Voyage API key not configured',
          retryable: false,
        },
      };
    }

    try {
      const response = await fetch(VOYAGE_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          input: texts,
          model: this.model,
        }),
      });

      if (!response.ok) {
        const errorBody = (await response.json()) as VoyageAPIError;
        const errorCode = response.status;

        if (errorCode === 429) {
          return {
            success: false,
            error: {
              code: 'rate_limit',
              message: errorBody.error?.message || 'Rate limit exceeded',
              retryable: true,
            },
          };
        }

        if (errorCode === 401 || errorCode === 403) {
          return {
            success: false,
            error: {
              code: 'auth_error',
              message: errorBody.error?.message || 'Authentication failed',
              retryable: false,
            },
          };
        }

        return {
          success: false,
          error: {
            code: 'api_error',
            message: errorBody.error?.message || `HTTP ${errorCode}`,
            retryable: errorCode >= 500,
          },
        };
      }

      const data = (await response.json()) as VoyageAPIResponse;

      const embeddings = data.data
        .sort((a, b) => a.index - b.index)
        .map((item) => ({
          embedding: item.embedding,
          model: data.model,
          usage: { totalTokens: data.usage.total_tokens },
        }));

      return { success: true, data: embeddings };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: {
            code: 'timeout',
            message: 'Request timed out',
            retryable: true,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'api_error',
          message: error instanceof Error ? error.message : 'Unknown error',
          retryable: true,
        },
      };
    }
  }
}

/**
 * Mock embedding adapter for testing and development
 * Generates deterministic pseudo-embeddings from text using simple hashing
 */
export class MockEmbeddingAdapter implements EmbeddingAdapter {
  readonly provider = 'mock';
  readonly model = 'mock-embedding-v1';
  readonly dimensions: number;

  constructor(dimensions = 128) {
    this.dimensions = dimensions;
  }

  isConfigured(): boolean {
    return true;
  }

  async embed(text: string): Promise<EmbeddingResponse> {
    const embedding = this.generateDeterministicEmbedding(text);
    return {
      success: true,
      data: {
        embedding,
        model: this.model,
        usage: { totalTokens: text.split(/\s+/).length },
      },
    };
  }

  async embedBatch(texts: string[]): Promise<BatchEmbeddingResponse> {
    const embeddings = texts.map((text) => ({
      embedding: this.generateDeterministicEmbedding(text),
      model: this.model,
      usage: { totalTokens: text.split(/\s+/).length },
    }));
    return { success: true, data: embeddings };
  }

  /**
   * Generate a deterministic pseudo-embedding from text
   * Uses simple hashing - similar texts will NOT have similar embeddings
   * This is for testing only
   */
  private generateDeterministicEmbedding(text: string): number[] {
    const embedding: number[] = [];
    const normalized = text.toLowerCase().trim();

    // Simple hash-based pseudo-random number generator
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      const char = normalized.charCodeAt(i);
      hash = ((hash << 5) - hash + char) | 0;
    }

    // Generate deterministic values from hash
    for (let i = 0; i < this.dimensions; i++) {
      hash = ((hash * 1103515245 + 12345) | 0) >>> 0;
      // Normalize to [-1, 1]
      const value = (hash / 2147483647) * 2 - 1;
      embedding.push(value);
    }

    // Normalize to unit vector
    const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    return embedding.map((v) => v / magnitude);
  }
}

/**
 * Create an embedding adapter based on configuration
 */
export function createEmbeddingAdapter(config?: Partial<EmbeddingConfig>): EmbeddingAdapter {
  if (!config?.apiKey || !config.provider) {
    // Return mock adapter if no API key configured
    return new MockEmbeddingAdapter();
  }

  if (config.provider === 'voyage') {
    return new VoyageEmbeddingAdapter(config as EmbeddingConfig);
  }

  // Default to mock for unsupported providers
  return new MockEmbeddingAdapter();
}
