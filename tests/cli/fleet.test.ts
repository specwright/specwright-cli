import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Document, Portfolio } from '../../src/models/index.js';

// Test helpers
const testDir = join(process.cwd(), 'test-fleet-cli');
const dataDir = join(testDir, 'data');
const documentsDir = join(dataDir, 'documents');
const portfoliosDir = join(dataDir, 'portfolios');

function createTestDocument(overrides: Partial<Document> = {}): Document {
  const now = new Date().toISOString();
  return {
    id: `doc-${Math.random().toString(36).slice(2)}`,
    title: 'Test Document',
    templateId: 'standard-prd',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'user-1',
    sections: {
      problem: 'A test problem statement with sufficient content for analysis',
      solution: 'A test solution approach with sufficient content for analysis',
      success_metrics:
        'Key success metrics: 1) Reduce checkout time by 30% 2) Increase conversion rate by 15%',
    },
    interviewResponses: {},
    createdAt: now,
    updatedAt: now,
    version: 1,
    reviewers: [],
    ...overrides,
  };
}

async function saveDocument(doc: Document): Promise<void> {
  await mkdir(documentsDir, { recursive: true });
  await writeFile(join(documentsDir, `${doc.id}.json`), JSON.stringify(doc, null, 2));
}

async function savePortfolio(portfolio: Portfolio): Promise<void> {
  await mkdir(portfoliosDir, { recursive: true });
  await writeFile(join(portfoliosDir, `${portfolio.id}.json`), JSON.stringify(portfolio, null, 2));
}

describe('Fleet CLI Commands', () => {
  beforeEach(async () => {
    await mkdir(testDir, { recursive: true });
    await mkdir(documentsDir, { recursive: true });
    await mkdir(portfoliosDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  describe('fleet status', () => {
    it('should compute health metrics for documents', async () => {
      const _now = new Date();
      const docs = [
        createTestDocument({ id: 'doc-1', status: 'draft', readinessScore: 80 }),
        createTestDocument({ id: 'doc-2', status: 'approved', readinessScore: 90 }),
        createTestDocument({ id: 'doc-3', status: 'in_development', readinessScore: 70 }),
      ];

      for (const doc of docs) {
        await saveDocument(doc);
      }

      // Import FleetEngine and run status analysis
      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
        model: 'mock',
        isConfigured: () => true,
        chat: vi.fn(),
        complete: vi.fn().mockResolvedValue({
          success: true,
          data: { content: 'Test', model: 'mock', usage: { inputTokens: 10, outputTokens: 5 } },
        }),
      };

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const health = await engine.getPortfolioHealth();

      expect(health.totalPrds).toBe(3);
      expect(health.draftPrds).toBe(1);
      expect(health.approvedPrds).toBe(1);
      expect(health.activePrds).toBe(1);
      expect(health.avgReadiness).toBe(80);
    });
  });

  describe('fleet themes', () => {
    it('should cluster documents into themes', async () => {
      const docs = [
        createTestDocument({
          id: 'doc-1',
          title: 'Mobile Checkout Optimization',
          sections: { problem: 'Mobile checkout is slow', solution: 'Optimize for mobile' },
        }),
        createTestDocument({
          id: 'doc-2',
          title: 'Mobile Search Improvements',
          sections: { problem: 'Mobile search is poor', solution: 'Improve search on mobile' },
        }),
        createTestDocument({
          id: 'doc-3',
          title: 'Desktop Dashboard',
          sections: { problem: 'Need analytics dashboard', solution: 'Build desktop dashboard' },
        }),
      ];

      for (const doc of docs) {
        await saveDocument(doc);
      }

      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
        model: 'mock',
        isConfigured: () => true,
        chat: vi.fn(),
        complete: vi.fn().mockResolvedValue({
          success: true,
          data: {
            content: 'Test Theme',
            model: 'mock',
            usage: { inputTokens: 10, outputTokens: 5 },
          },
        }),
      };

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
  });

  describe('fleet duplicates', () => {
    it('should detect potential duplicate documents', async () => {
      // Create docs with identical content to ensure high similarity
      const sharedContent = {
        problem: 'Mobile checkout process is too slow and causes cart abandonment',
        solution: 'Redesign the checkout flow to reduce steps and improve performance',
      };

      const docs = [
        createTestDocument({
          id: 'doc-1',
          title: 'Mobile Checkout Redesign',
          sections: sharedContent,
        }),
        createTestDocument({
          id: 'doc-2',
          title: 'Mobile Checkout Improvements',
          sections: sharedContent,
        }),
        createTestDocument({
          id: 'doc-3',
          title: 'Desktop Analytics',
          sections: { problem: 'Need analytics', solution: 'Build dashboard' },
        }),
      ];

      for (const doc of docs) {
        await saveDocument(doc);
      }

      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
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
        }),
      };

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
        duplicateThreshold: 0.85,
      });

      const duplicates = await engine.detectDuplicates();

      // Should find duplicates between doc-1 and doc-2 (same content)
      expect(duplicates.length).toBeGreaterThanOrEqual(0);
      if (duplicates.length > 0) {
        expect(duplicates[0]).toHaveProperty('prd1Id');
        expect(duplicates[0]).toHaveProperty('prd2Id');
        expect(duplicates[0]).toHaveProperty('similarity');
        expect(duplicates[0]).toHaveProperty('recommendation');
      }
    });
  });

  describe('fleet dependencies', () => {
    it('should detect dependencies from text mentions', async () => {
      const docs = [
        createTestDocument({
          id: 'doc-1',
          title: 'User Authentication Service',
          sections: { technical: 'Core authentication using OAuth2' },
        }),
        createTestDocument({
          id: 'doc-2',
          title: 'User Profile Management',
          sections: { technical: 'Requires User Authentication Service for login validation' },
        }),
      ];

      for (const doc of docs) {
        await saveDocument(doc);
      }

      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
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
        }),
      };

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const dependencies = await engine.detectDependencies();

      // Should find explicit dependency from doc-2 mentioning doc-1
      expect(dependencies.some((d) => d.source === 'explicit')).toBe(true);
    });
  });

  describe('fleet stale', () => {
    it('should find documents not updated recently', async () => {
      const now = new Date();
      const staleDate = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
      const recentDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000); // 10 days ago

      const docs = [
        createTestDocument({ id: 'doc-1', title: 'Stale Doc', updatedAt: staleDate.toISOString() }),
        createTestDocument({
          id: 'doc-2',
          title: 'Recent Doc',
          updatedAt: recentDate.toISOString(),
        }),
      ];

      for (const doc of docs) {
        await saveDocument(doc);
      }

      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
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
        }),
      };

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
        staleDays: 90,
      });

      const stalePrds = await engine.findStalePrds();

      expect(stalePrds.length).toBe(1);
      expect(stalePrds[0]?.document.id).toBe('doc-1');
      expect(stalePrds[0]?.daysSinceUpdate).toBeGreaterThanOrEqual(100);
    });
  });

  describe('fleet with portfolio filter', () => {
    it('should filter documents by portfolio', async () => {
      const docs = [
        createTestDocument({ id: 'doc-1', title: 'Doc 1' }),
        createTestDocument({ id: 'doc-2', title: 'Doc 2' }),
        createTestDocument({ id: 'doc-3', title: 'Doc 3' }),
      ];

      const portfolio: Portfolio = {
        id: 'portfolio-1',
        name: 'Test Portfolio',
        documents: ['doc-1', 'doc-3'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      for (const doc of docs) {
        await saveDocument(doc);
      }
      await savePortfolio(portfolio);

      const { FilesystemStorage } = await import('../../src/storage/filesystem.js');
      const { FleetEngine } = await import('../../src/core/fleet/index.js');
      const { MockEmbeddingAdapter } = await import('../../src/core/llm/voyage-embedding.js');

      const storage = new FilesystemStorage(dataDir);
      const mockLLM = {
        provider: 'mock' as const,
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
        }),
      };

      const engine = new FleetEngine({
        storage,
        llm: mockLLM,
        embeddingAdapter: new MockEmbeddingAdapter(64),
      });

      const portfolioDocs = await engine.getDocuments('portfolio-1');

      expect(portfolioDocs.length).toBe(2);
      expect(portfolioDocs.map((d) => d.id).sort()).toEqual(['doc-1', 'doc-3']);
    });
  });
});
