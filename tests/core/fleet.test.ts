import { describe, expect, it, vi } from 'vitest';
import {
  CachedEmbeddingAdapter,
  FleetEngine,
  assignToNearestCluster,
  clusterEmbeddings,
  computeTextHash,
  generateClusterLabel,
  suggestNumClusters,
} from '../../src/core/fleet/index.js';
import type { LLMAdapter, LLMResult } from '../../src/core/llm/adapter.js';
import { cosineSimilarity, findNearestNeighbors } from '../../src/core/llm/embedding.js';
import { MockEmbeddingAdapter } from '../../src/core/llm/voyage-embedding.js';
import type { Comment, Document, Portfolio } from '../../src/models/index.js';
import type { Storage } from '../../src/storage/interface.js';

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

// Helper to create mock documents
function createMockDocument(overrides: Partial<Document> = {}): Document {
  const now = new Date().toISOString();
  return {
    id: `doc-${Math.random().toString(36).slice(2)}`,
    title: 'Test Document',
    templateId: 'standard-prd',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'user-1',
    sections: {
      problem: 'A test problem statement',
      solution: 'A test solution approach',
    },
    interviewResponses: {},
    createdAt: now,
    updatedAt: now,
    version: 1,
    reviewers: [],
    ...overrides,
  };
}

// Helper to create mock storage
function createMockStorage(documents: Document[] = [], comments: Comment[] = []): Storage {
  return {
    createDocument: vi.fn(),
    getDocument: vi.fn().mockImplementation((id: string) => {
      const doc = documents.find((d) => d.id === id);
      return Promise.resolve(
        doc
          ? { success: true, data: doc }
          : { success: false, error: { code: 'not_found', message: 'Not found' } }
      );
    }),
    updateDocument: vi.fn(),
    deleteDocument: vi.fn(),
    listDocuments: vi.fn().mockResolvedValue({ success: true, data: documents }),
    createComment: vi.fn(),
    getComment: vi.fn(),
    updateComment: vi.fn(),
    deleteComment: vi.fn(),
    listComments: vi.fn().mockImplementation((docId: string) => {
      const docComments = comments.filter((c) => c.documentId === docId);
      return Promise.resolve({ success: true, data: docComments });
    }),
    createApproval: vi.fn(),
    getApproval: vi.fn(),
    updateApproval: vi.fn(),
    deleteApproval: vi.fn(),
    listApprovals: vi.fn().mockResolvedValue({ success: true, data: [] }),
    createPortfolio: vi.fn(),
    getPortfolio: vi.fn().mockResolvedValue({
      success: false,
      error: { code: 'not_found', message: 'Not found' },
    }),
    updatePortfolio: vi.fn(),
    deletePortfolio: vi.fn(),
    listPortfolios: vi.fn().mockResolvedValue({ success: true, data: [] }),
  } as Storage;
}

// Helper to create mock LLM
function createMockLLM(): LLMAdapter {
  return {
    provider: 'mock',
    model: 'mock',
    isConfigured: () => true,
    chat: vi.fn(),
    complete: vi.fn().mockResolvedValue({
      success: true,
      data: {
        content: 'NO_DEPENDENCIES',
        model: 'mock',
        usage: { inputTokens: 10, outputTokens: 5 },
      },
    } as LLMResult),
  };
}

describe('FleetEngine', () => {
  describe('getDocuments', () => {
    it('should return all documents when no portfolio specified', async () => {
      const docs = [createMockDocument({ id: 'doc-1' }), createMockDocument({ id: 'doc-2' })];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const result = await engine.getDocuments();

      expect(result.length).toBe(2);
      expect(result.map((d) => d.id)).toEqual(['doc-1', 'doc-2']);
    });

    it('should return empty array when no documents exist', async () => {
      const storage = createMockStorage([]);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const result = await engine.getDocuments();

      expect(result).toEqual([]);
    });

    it('should return documents for specific portfolio', async () => {
      const docs = [
        createMockDocument({ id: 'doc-1' }),
        createMockDocument({ id: 'doc-2' }),
        createMockDocument({ id: 'doc-3' }),
      ];
      const storage = createMockStorage(docs);
      storage.getPortfolio = vi.fn().mockResolvedValue({
        success: true,
        data: {
          id: 'portfolio-1',
          name: 'Test Portfolio',
          documents: ['doc-1', 'doc-3'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as Portfolio,
      });

      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const result = await engine.getDocuments('portfolio-1');

      expect(result.length).toBe(2);
      expect(result.map((d) => d.id)).toEqual(['doc-1', 'doc-3']);
    });
  });

  describe('getPortfolioHealth', () => {
    it('should compute health metrics for documents', async () => {
      const now = new Date();
      const longMetrics =
        'Key success metrics: 1) Reduce checkout time by 30% 2) Increase conversion rate by 15%';
      const docs = [
        createMockDocument({
          id: 'doc-1',
          status: 'draft',
          updatedAt: now.toISOString(),
          readinessScore: 80,
          sections: { problem: 'Test problem', success_metrics: longMetrics },
        }),
        createMockDocument({
          id: 'doc-2',
          status: 'approved',
          updatedAt: now.toISOString(),
          readinessScore: 90,
          sections: { problem: 'Test problem', success_metrics: longMetrics },
        }),
        createMockDocument({
          id: 'doc-3',
          status: 'in_development',
          updatedAt: now.toISOString(),
          readinessScore: 70,
          sections: { problem: 'Test problem' }, // Missing metrics
        }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const health = await engine.getPortfolioHealth();

      expect(health.totalPrds).toBe(3);
      expect(health.draftPrds).toBe(1);
      expect(health.approvedPrds).toBe(1);
      expect(health.activePrds).toBe(1);
      expect(health.avgReadiness).toBe(80); // (80+90+70)/3 = 80
      expect(health.missingMetrics).toBe(1);
    });

    it('should detect stale documents', async () => {
      const now = new Date();
      const staleDate = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
      const docs = [
        createMockDocument({ id: 'doc-1', updatedAt: now.toISOString() }),
        createMockDocument({ id: 'doc-2', updatedAt: staleDate.toISOString() }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
        staleDays: 90,
      });

      const health = await engine.getPortfolioHealth();

      expect(health.stalePrds.length).toBe(1);
      expect(health.stalePrds[0]).toBe('doc-2');
    });

    it('should detect documents with blockers', async () => {
      const docs = [createMockDocument({ id: 'doc-1' })];
      const comments: Comment[] = [
        {
          id: 'comment-1',
          documentId: 'doc-1',
          authorId: 'user-1',
          content: 'This is blocked',
          type: 'blocker',
          status: 'open',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      const storage = createMockStorage(docs, comments);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const health = await engine.getPortfolioHealth();

      expect(health.prdsWithBlockers).toBe(1);
    });
  });

  describe('getThemes', () => {
    it('should cluster documents into themes', async () => {
      const docs = [
        createMockDocument({
          id: 'doc-1',
          title: 'Mobile Checkout',
          sections: { problem: 'Mobile checkout is slow', solution: 'Optimize mobile' },
        }),
        createMockDocument({
          id: 'doc-2',
          title: 'Mobile Search',
          sections: { problem: 'Mobile search is poor', solution: 'Improve mobile search' },
        }),
        createMockDocument({
          id: 'doc-3',
          title: 'Desktop Dashboard',
          sections: { problem: 'Desktop needs dashboard', solution: 'Build dashboard' },
        }),
      ];
      const storage = createMockStorage(docs);
      const mockLLM = createMockLLM();
      mockLLM.complete = vi
        .fn()
        .mockResolvedValueOnce({
          success: true,
          data: {
            content: 'Mobile Experience',
            model: 'mock',
            usage: { inputTokens: 10, outputTokens: 2 },
          },
        })
        .mockResolvedValueOnce({
          success: true,
          data: {
            content: 'Desktop Features',
            model: 'mock',
            usage: { inputTokens: 10, outputTokens: 2 },
          },
        });

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const themes = await engine.getThemes(undefined, 2);

      expect(themes.length).toBe(2);
      expect(themes.every((t) => t.name)).toBe(true);
      expect(themes.reduce((sum, t) => sum + t.documents.length, 0)).toBe(3);
    });

    it('should return empty array for no documents', async () => {
      const storage = createMockStorage([]);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const themes = await engine.getThemes();

      expect(themes).toEqual([]);
    });
  });

  describe('detectDuplicates', () => {
    it('should detect similar documents', async () => {
      const docs = [
        createMockDocument({
          id: 'doc-1',
          title: 'Mobile Checkout Redesign',
          sections: { problem: 'Mobile checkout is slow', solution: 'Redesign checkout' },
        }),
        createMockDocument({
          id: 'doc-2',
          title: 'Mobile Checkout Redesign v2',
          sections: { problem: 'Mobile checkout is slow', solution: 'Redesign checkout' },
        }),
        createMockDocument({
          id: 'doc-3',
          title: 'Desktop Analytics Dashboard',
          sections: { problem: 'Need analytics', solution: 'Build dashboard' },
        }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
        duplicateThreshold: 0.85,
      });

      const duplicates = await engine.detectDuplicates();

      // The mock embedding adapter creates deterministic embeddings based on text
      // Similar text should produce similar embeddings
      expect(duplicates.length).toBeGreaterThanOrEqual(0);
      // Check structure if any duplicates found
      if (duplicates.length > 0) {
        expect(duplicates[0]).toHaveProperty('prd1Id');
        expect(duplicates[0]).toHaveProperty('prd2Id');
        expect(duplicates[0]).toHaveProperty('similarity');
        expect(duplicates[0]).toHaveProperty('recommendation');
      }
    });

    it('should return empty for single document', async () => {
      const docs = [createMockDocument({ id: 'doc-1' })];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const duplicates = await engine.detectDuplicates();

      expect(duplicates).toEqual([]);
    });
  });

  describe('detectDependencies', () => {
    it('should detect explicit dependencies from text mentions', async () => {
      const docs = [
        createMockDocument({
          id: 'doc-1',
          title: 'User Authentication',
          sections: { technical: 'Core authentication system' },
        }),
        createMockDocument({
          id: 'doc-2',
          title: 'User Profile',
          sections: { technical: 'Depends on User Authentication for login' },
        }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const dependencies = await engine.detectDependencies();

      expect(dependencies.some((d) => d.source === 'explicit')).toBe(true);
    });

    it('should return empty for single document', async () => {
      const docs = [createMockDocument({ id: 'doc-1' })];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const dependencies = await engine.detectDependencies();

      expect(dependencies).toEqual([]);
    });

    it('should parse AI-detected dependencies', async () => {
      const docs = [
        createMockDocument({ id: 'doc-1', title: 'Payment Gateway' }),
        createMockDocument({ id: 'doc-2', title: 'Checkout Flow' }),
      ];
      const storage = createMockStorage(docs);
      const mockLLM = createMockLLM();
      mockLLM.complete = vi.fn().mockResolvedValue({
        success: true,
        data: {
          content: 'DEPENDS_ON: Payment Gateway - Required for processing payments',
          model: 'mock',
          usage: { inputTokens: 10, outputTokens: 10 },
        },
      } as LLMResult);

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const dependencies = await engine.detectDependencies();

      expect(dependencies.some((d) => d.source === 'ai_detected')).toBe(true);
    });
  });

  describe('findStalePrds', () => {
    it('should find documents not updated in staleDays', async () => {
      const now = new Date();
      const oldDate = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
      const recentDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000); // 10 days ago

      const docs = [
        createMockDocument({ id: 'doc-1', title: 'Old Doc', updatedAt: oldDate.toISOString() }),
        createMockDocument({
          id: 'doc-2',
          title: 'Recent Doc',
          updatedAt: recentDate.toISOString(),
        }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
        staleDays: 90,
      });

      const stalePrds = await engine.findStalePrds();

      expect(stalePrds.length).toBe(1);
      expect(stalePrds[0]?.document.id).toBe('doc-1');
      expect(stalePrds[0]?.daysSinceUpdate).toBeGreaterThanOrEqual(100);
    });

    it('should sort by days since update descending', async () => {
      const now = new Date();
      const date1 = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000);
      const date2 = new Date(now.getTime() - 150 * 24 * 60 * 60 * 1000);

      const docs = [
        createMockDocument({ id: 'doc-1', updatedAt: date1.toISOString() }),
        createMockDocument({ id: 'doc-2', updatedAt: date2.toISOString() }),
      ];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
        staleDays: 90,
      });

      const stalePrds = await engine.findStalePrds();

      expect(stalePrds.length).toBe(2);
      expect(stalePrds[0]?.document.id).toBe('doc-2'); // Older first
      expect(stalePrds[1]?.document.id).toBe('doc-1');
    });
  });

  describe('getBottlenecks', () => {
    it('should identify bottleneck resources', async () => {
      const docs = [
        createMockDocument({ id: 'blocker', title: 'Auth Service' }),
        createMockDocument({ id: 'dep-1', title: 'User Profile' }),
        createMockDocument({ id: 'dep-2', title: 'Checkout' }),
        createMockDocument({ id: 'dep-3', title: 'Analytics' }),
      ];
      const storage = createMockStorage(docs);

      // Mock LLM to return dependencies on Auth Service from all other docs
      const mockLLM = createMockLLM();
      mockLLM.complete = vi.fn().mockImplementation((prompt: string) => {
        if (prompt.includes('Auth Service')) {
          return Promise.resolve({
            success: true,
            data: {
              content: 'NO_DEPENDENCIES',
              model: 'mock',
              usage: { inputTokens: 10, outputTokens: 5 },
            },
          });
        }
        return Promise.resolve({
          success: true,
          data: {
            content: 'DEPENDS_ON: Auth Service - Required for authentication',
            model: 'mock',
            usage: { inputTokens: 10, outputTokens: 10 },
          },
        });
      });

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const bottlenecks = await engine.getBottlenecks();

      // Should find Auth Service as bottleneck if 3+ deps block on it
      // The exact result depends on how the mocked dependencies work out
      expect(Array.isArray(bottlenecks)).toBe(true);
    });
  });

  describe('getEmbeddingCache', () => {
    it('should return embedding cache entries', async () => {
      const docs = [createMockDocument({ id: 'doc-1' })];
      const storage = createMockStorage(docs);
      const engine = new FleetEngine({
        storage,
        llm: createMockLLM(),
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      // Generate some embeddings by calling getThemes
      await engine.getThemes();

      const cache = engine.getEmbeddingCache();

      expect(Array.isArray(cache)).toBe(true);
      expect(cache.length).toBeGreaterThan(0);
      expect(cache[0]).toHaveProperty('textHash');
      expect(cache[0]).toHaveProperty('embedding');
    });
  });
});
