import { describe, expect, it, vi } from 'vitest';
import {
  CachedEmbeddingAdapter,
  assignToNearestCluster,
  clusterEmbeddings,
  computeTextHash,
  generateClusterLabel,
  suggestNumClusters,
} from '../../src/core/fleet/index.js';
import type { LLMAdapter, LLMResult } from '../../src/core/llm/adapter.js';
import { cosineSimilarity, findNearestNeighbors } from '../../src/core/llm/embedding.js';
import { MockEmbeddingAdapter } from '../../src/core/llm/voyage-embedding.js';

describe('EmbeddingAdapter', () => {
  describe('MockEmbeddingAdapter', () => {
    it('should generate deterministic embeddings', async () => {
      const adapter = new MockEmbeddingAdapter(128);

      const result1 = await adapter.embed('Hello world');
      const result2 = await adapter.embed('Hello world');

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      if (result1.success && result2.success) {
        expect(result1.data.embedding).toEqual(result2.data.embedding);
        expect(result1.data.embedding.length).toBe(128);
      }
    });

    it('should generate different embeddings for different text', async () => {
      const adapter = new MockEmbeddingAdapter(128);

      const result1 = await adapter.embed('Hello');
      const result2 = await adapter.embed('Goodbye');

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      if (result1.success && result2.success) {
        expect(result1.data.embedding).not.toEqual(result2.data.embedding);
      }
    });

    it('should support batch embedding', async () => {
      const adapter = new MockEmbeddingAdapter(64);

      const result = await adapter.embedBatch(['Text 1', 'Text 2', 'Text 3']);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(3);
        expect(result.data[0]?.embedding.length).toBe(64);
      }
    });

    it('should generate normalized embeddings', async () => {
      const adapter = new MockEmbeddingAdapter(128);
      const result = await adapter.embed('Test text');

      expect(result.success).toBe(true);
      if (result.success) {
        const magnitude = Math.sqrt(result.data.embedding.reduce((sum, v) => sum + v * v, 0));
        expect(magnitude).toBeCloseTo(1.0, 5);
      }
    });
  });

  describe('CachedEmbeddingAdapter', () => {
    it('should cache embeddings', async () => {
      const baseAdapter = new MockEmbeddingAdapter(64);
      const cachedAdapter = new CachedEmbeddingAdapter(baseAdapter);

      // First call - should compute
      const result1 = await cachedAdapter.embed('Test');
      expect(result1.success).toBe(true);
      expect(cachedAdapter.isDirty()).toBe(true);

      // Second call - should use cache
      const result2 = await cachedAdapter.embed('Test');
      expect(result2.success).toBe(true);

      if (result1.success && result2.success) {
        expect(result1.data.embedding).toEqual(result2.data.embedding);
      }
    });

    it('should export and import cache', async () => {
      const baseAdapter = new MockEmbeddingAdapter(64);
      const adapter1 = new CachedEmbeddingAdapter(baseAdapter);

      await adapter1.embed('Text 1');
      await adapter1.embed('Text 2');

      const cache = adapter1.exportCache();
      expect(cache.length).toBe(2);

      // Create new adapter with imported cache
      const adapter2 = new CachedEmbeddingAdapter(baseAdapter, cache);
      expect(adapter2.getStats().size).toBe(2);
    });

    it('should handle batch with partial cache hits', async () => {
      const baseAdapter = new MockEmbeddingAdapter(64);
      const cachedAdapter = new CachedEmbeddingAdapter(baseAdapter);

      // Pre-cache one text
      await cachedAdapter.embed('Cached text');

      // Batch with one cached and one new
      const result = await cachedAdapter.embedBatch(['Cached text', 'New text']);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });
  });
});

describe('Similarity functions', () => {
  describe('cosineSimilarity', () => {
    it('should return 1 for identical vectors', () => {
      const vec = [1, 2, 3, 4, 5];
      expect(cosineSimilarity(vec, vec)).toBeCloseTo(1.0);
    });

    it('should return -1 for opposite vectors', () => {
      const vec1 = [1, 0, 0];
      const vec2 = [-1, 0, 0];
      expect(cosineSimilarity(vec1, vec2)).toBeCloseTo(-1.0);
    });

    it('should return 0 for orthogonal vectors', () => {
      const vec1 = [1, 0, 0];
      const vec2 = [0, 1, 0];
      expect(cosineSimilarity(vec1, vec2)).toBeCloseTo(0.0);
    });

    it('should throw for different dimensions', () => {
      expect(() => cosineSimilarity([1, 2], [1, 2, 3])).toThrow();
    });
  });

  describe('findNearestNeighbors', () => {
    it('should find k nearest neighbors', () => {
      const query = [1, 0, 0];
      const candidates = [
        { id: 'a', embedding: [1, 0, 0] }, // identical
        { id: 'b', embedding: [0.9, 0.1, 0] }, // similar
        { id: 'c', embedding: [0, 1, 0] }, // orthogonal
        { id: 'd', embedding: [-1, 0, 0] }, // opposite
      ];

      const nearest = findNearestNeighbors(query, candidates, 2);

      expect(nearest.length).toBe(2);
      expect(nearest[0]?.id).toBe('a');
      expect(nearest[1]?.id).toBe('b');
    });

    it('should return all if k > candidates.length', () => {
      const query = [1, 0];
      const candidates = [
        { id: 'a', embedding: [1, 0] },
        { id: 'b', embedding: [0, 1] },
      ];

      const nearest = findNearestNeighbors(query, candidates, 5);
      expect(nearest.length).toBe(2);
    });
  });
});

describe('Clustering', () => {
  describe('clusterEmbeddings', () => {
    it('should cluster embeddings into k groups', () => {
      // Create clearly separable clusters
      const embeddings = [
        [1, 0, 0],
        [0.9, 0.1, 0],
        [0.8, 0.2, 0],
        [0, 1, 0],
        [0.1, 0.9, 0],
        [0.2, 0.8, 0],
      ];

      const clusters = clusterEmbeddings(embeddings, { numClusters: 2, seed: 42 });

      expect(clusters.length).toBe(2);
      expect(clusters.reduce((sum, c) => sum + c.memberIndices.length, 0)).toBe(6);
    });

    it('should return single cluster for small input', () => {
      const embeddings = [
        [1, 0],
        [0, 1],
      ];
      const clusters = clusterEmbeddings(embeddings, { numClusters: 1 });

      expect(clusters.length).toBe(1);
      expect(clusters[0]?.memberIndices.length).toBe(2);
    });

    it('should return empty array for empty input', () => {
      const clusters = clusterEmbeddings([]);
      expect(clusters).toEqual([]);
    });
  });

  describe('suggestNumClusters', () => {
    it('should suggest a reasonable k', () => {
      // Create data with clear clusters
      const embeddings: number[][] = [];
      for (let i = 0; i < 30; i++) {
        embeddings.push([i % 3, Math.floor(i / 3) % 3, 0]);
      }

      const { suggested, inertias } = suggestNumClusters(embeddings, 10, 2);

      expect(suggested).toBeGreaterThanOrEqual(2);
      expect(suggested).toBeLessThanOrEqual(10);
      expect(inertias.length).toBe(9); // 2 to 10
    });

    it('should handle small datasets', () => {
      const embeddings = [
        [1, 0],
        [0, 1],
      ];
      const { suggested } = suggestNumClusters(embeddings, 10, 2);
      expect(suggested).toBe(2);
    });
  });

  describe('assignToNearestCluster', () => {
    it('should assign to nearest cluster', () => {
      const clusters = [
        { id: 'cluster-0', centroid: [1, 0, 0], memberIndices: [] },
        { id: 'cluster-1', centroid: [0, 1, 0], memberIndices: [] },
      ];

      const result = assignToNearestCluster([0.9, 0.1, 0], clusters);

      expect(result).not.toBeNull();
      expect(result?.clusterId).toBe('cluster-0');
    });

    it('should return null for empty clusters', () => {
      const result = assignToNearestCluster([1, 0, 0], []);
      expect(result).toBeNull();
    });
  });

  describe('generateClusterLabel', () => {
    it('should generate label using LLM', async () => {
      const mockLLM: LLMAdapter = {
        provider: 'mock',
        model: 'mock',
        isConfigured: () => true,
        chat: vi.fn(),
        complete: vi.fn().mockResolvedValue({
          success: true,
          data: {
            content: 'Mobile Experience',
            model: 'mock',
            usage: { inputTokens: 10, outputTokens: 2 },
          },
        } as LLMResult),
      };

      const label = await generateClusterLabel(
        ['Mobile Checkout', 'Mobile Search', 'Mobile UI'],
        mockLLM
      );

      expect(label).toBe('Mobile Experience');
      expect(mockLLM.complete).toHaveBeenCalled();
    });

    it('should return fallback on LLM failure', async () => {
      const mockLLM: LLMAdapter = {
        provider: 'mock',
        model: 'mock',
        isConfigured: () => true,
        chat: vi.fn(),
        complete: vi.fn().mockResolvedValue({
          success: false,
          error: { code: 'api_error', message: 'Failed', retryable: false },
        } as LLMResult),
      };

      const label = await generateClusterLabel(['Mobile Checkout Redesign'], mockLLM);

      expect(label).toBe('Mobile Checkout Redesign');
    });

    it('should return Uncategorized for empty titles', async () => {
      const mockLLM: LLMAdapter = {
        provider: 'mock',
        model: 'mock',
        isConfigured: () => true,
        chat: vi.fn(),
        complete: vi.fn(),
      };

      const label = await generateClusterLabel([], mockLLM);
      expect(label).toBe('Uncategorized');
    });
  });
});

describe('Utility functions', () => {
  describe('computeTextHash', () => {
    it('should produce consistent hashes', () => {
      const hash1 = computeTextHash('Hello world');
      const hash2 = computeTextHash('Hello world');
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different text', () => {
      const hash1 = computeTextHash('Hello');
      const hash2 = computeTextHash('World');
      expect(hash1).not.toBe(hash2);
    });

    it('should produce hex string', () => {
      const hash = computeTextHash('Test');
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});
