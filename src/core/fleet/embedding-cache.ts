// Embedding cache to avoid re-computing embeddings for the same text
// Stores embeddings with a hash of the source text

import { createHash } from 'node:crypto';
import type {
  BatchEmbeddingResponse,
  EmbeddingAdapter,
  EmbeddingResponse,
} from '../llm/embedding.js';

export type CachedEmbedding = {
  id: string;
  textHash: string;
  embedding: number[];
  model: string;
  cachedAt: string;
};

export type EmbeddingCacheEntry = {
  embeddings: CachedEmbedding[];
  updatedAt: string;
};

/**
 * Compute SHA-256 hash of text for cache key
 */
export function computeTextHash(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/**
 * Caching wrapper for embedding adapters
 * Stores embeddings to avoid re-computing for the same text
 */
export class CachedEmbeddingAdapter implements EmbeddingAdapter {
  readonly provider: string;
  readonly model: string;
  readonly dimensions: number;

  private readonly adapter: EmbeddingAdapter;
  private cache: Map<string, CachedEmbedding>;
  private dirty = false;

  constructor(adapter: EmbeddingAdapter, initialCache?: CachedEmbedding[]) {
    this.adapter = adapter;
    this.provider = `cached-${adapter.provider}`;
    this.model = adapter.model;
    this.dimensions = adapter.dimensions;

    this.cache = new Map();
    if (initialCache) {
      for (const entry of initialCache) {
        this.cache.set(entry.textHash, entry);
      }
    }
  }

  isConfigured(): boolean {
    return this.adapter.isConfigured();
  }

  /**
   * Check if there are unsaved changes
   */
  isDirty(): boolean {
    return this.dirty;
  }

  /**
   * Get all cached embeddings for export
   */
  exportCache(): CachedEmbedding[] {
    return Array.from(this.cache.values());
  }

  /**
   * Mark cache as saved
   */
  markClean(): void {
    this.dirty = false;
  }

  /**
   * Get embedding for text, using cache if available
   */
  async embed(text: string): Promise<EmbeddingResponse> {
    const hash = computeTextHash(text);
    const cached = this.cache.get(hash);

    if (cached) {
      return {
        success: true,
        data: {
          embedding: cached.embedding,
          model: cached.model,
        },
      };
    }

    const result = await this.adapter.embed(text);

    if (result.success) {
      const entry: CachedEmbedding = {
        id: `emb-${hash.slice(0, 16)}`,
        textHash: hash,
        embedding: result.data.embedding,
        model: result.data.model,
        cachedAt: new Date().toISOString(),
      };
      this.cache.set(hash, entry);
      this.dirty = true;
    }

    return result;
  }

  /**
   * Get embeddings for multiple texts, using cache where available
   */
  async embedBatch(texts: string[]): Promise<BatchEmbeddingResponse> {
    const results: Array<{ embedding: number[]; model: string }> = [];
    const uncached: Array<{ index: number; text: string }> = [];

    // Check cache first
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      if (!text) continue;

      const hash = computeTextHash(text);
      const cached = this.cache.get(hash);

      if (cached) {
        results[i] = {
          embedding: cached.embedding,
          model: cached.model,
        };
      } else {
        uncached.push({ index: i, text });
      }
    }

    // Fetch uncached embeddings
    if (uncached.length > 0) {
      const batchResult = await this.adapter.embedBatch(uncached.map((u) => u.text));

      if (!batchResult.success) {
        return batchResult;
      }

      // Store results and update cache
      for (let i = 0; i < uncached.length; i++) {
        const item = uncached[i];
        const embedding = batchResult.data[i];
        if (!item || !embedding) continue;

        const hash = computeTextHash(item.text);
        const entry: CachedEmbedding = {
          id: `emb-${hash.slice(0, 16)}`,
          textHash: hash,
          embedding: embedding.embedding,
          model: embedding.model,
          cachedAt: new Date().toISOString(),
        };
        this.cache.set(hash, entry);
        results[item.index] = embedding;
        this.dirty = true;
      }
    }

    // Filter out any undefined entries
    const finalResults = results.filter(
      (r): r is { embedding: number[]; model: string } => r !== undefined
    );

    return { success: true, data: finalResults };
  }

  /**
   * Get cached embedding by text hash if it exists
   */
  getCached(textHash: string): CachedEmbedding | undefined {
    return this.cache.get(textHash);
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; hitRate?: number } {
    return {
      size: this.cache.size,
    };
  }

  /**
   * Clear all cached embeddings
   */
  clear(): void {
    this.cache.clear();
    this.dirty = true;
  }
}
