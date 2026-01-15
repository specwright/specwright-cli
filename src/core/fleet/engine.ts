// FleetEngine - orchestrator for portfolio-scale fleet operations

import type { Document, PortfolioHealth } from '../../models/index.js';
import type { Storage } from '../../storage/interface.js';
import type { LLMAdapter } from '../llm/adapter.js';
import type { EmbeddingAdapter } from '../llm/embedding.js';
import { cosineSimilarity } from '../llm/embedding.js';
import { clusterEmbeddings, generateClusterLabel } from './clustering.js';
import type { CachedEmbedding } from './embedding-cache.js';
import { CachedEmbeddingAdapter } from './embedding-cache.js';

export type FleetEngineConfig = {
  storage: Storage;
  llm: LLMAdapter;
  embeddingAdapter: EmbeddingAdapter;
  staleDays?: number; // Days before a PRD is considered stale (default: 90)
  duplicateThreshold?: number; // Cosine similarity threshold for duplicates (default: 0.85)
};

export type DuplicateCandidate = {
  prd1Id: string;
  prd1Title: string;
  prd2Id: string;
  prd2Title: string;
  similarity: number;
  recommendation: 'merge' | 'review' | 'ignore';
};

export type ThemeResult = {
  id: string;
  name: string;
  documents: Array<{ id: string; title: string }>;
  centroid?: number[];
};

export type DependencyResult = {
  id: string;
  fromPrd: { id: string; title: string };
  toPrd: { id: string; title: string };
  type: 'blocks' | 'informs' | 'shared_resource';
  confidence: number;
  source: 'explicit' | 'ai_detected';
  reason?: string;
};

export type BottleneckResult = {
  resource: string;
  type: 'team' | 'dependency' | 'blocker';
  affectedPrds: Array<{ id: string; title: string }>;
  severity: 'low' | 'medium' | 'high';
};

/**
 * FleetEngine orchestrates portfolio-scale PRD operations
 * including clustering, duplicate detection, dependency mapping, and health analysis
 */
export class FleetEngine {
  private readonly storage: Storage;
  private readonly llm: LLMAdapter;
  private readonly embeddingAdapter: CachedEmbeddingAdapter;
  private readonly staleDays: number;
  private readonly duplicateThreshold: number;

  constructor(config: FleetEngineConfig) {
    this.storage = config.storage;
    this.llm = config.llm;
    this.staleDays = config.staleDays ?? 90;
    this.duplicateThreshold = config.duplicateThreshold ?? 0.85;

    // Wrap embedding adapter with caching
    if (config.embeddingAdapter instanceof CachedEmbeddingAdapter) {
      this.embeddingAdapter = config.embeddingAdapter;
    } else {
      this.embeddingAdapter = new CachedEmbeddingAdapter(config.embeddingAdapter);
    }
  }

  /**
   * Get all documents in a portfolio (or all documents if no portfolio specified)
   */
  async getDocuments(portfolioId?: string): Promise<Document[]> {
    if (portfolioId) {
      const portfolioResult = await this.storage.getPortfolio(portfolioId);
      if (!portfolioResult.success) {
        return [];
      }

      const documents: Document[] = [];
      for (const docId of portfolioResult.data.documents) {
        const docResult = await this.storage.getDocument(docId);
        if (docResult.success) {
          documents.push(docResult.data);
        }
      }
      return documents;
    }

    const result = await this.storage.listDocuments();
    return result.success ? result.data : [];
  }

  /**
   * Compute portfolio health metrics
   */
  async getPortfolioHealth(portfolioId?: string): Promise<PortfolioHealth> {
    const documents = await this.getDocuments(portfolioId);
    const now = new Date();
    const staleDate = new Date(now.getTime() - this.staleDays * 24 * 60 * 60 * 1000);

    // Count by status
    let activePrds = 0;
    let approvedPrds = 0;
    let draftPrds = 0;
    const stalePrds: string[] = [];
    let totalReadiness = 0;
    let readinessCount = 0;
    let prdsWithBlockers = 0;
    let missingMetrics = 0;

    for (const doc of documents) {
      // Status counts
      if (doc.status === 'in_development') activePrds++;
      if (doc.status === 'approved') approvedPrds++;
      if (doc.status === 'draft') draftPrds++;

      // Stale detection
      const updatedAt = new Date(doc.updatedAt);
      if (updatedAt < staleDate) {
        stalePrds.push(doc.id);
      }

      // Readiness
      if (doc.readinessScore !== undefined) {
        totalReadiness += doc.readinessScore;
        readinessCount++;
      }

      // Check for blockers (via comments)
      const commentsResult = await this.storage.listComments(doc.id);
      if (commentsResult.success) {
        const hasBlocker = commentsResult.data.some(
          (c) => c.type === 'blocker' && c.status === 'open'
        );
        if (hasBlocker) prdsWithBlockers++;
      }

      // Check for missing metrics (look in sections)
      const metricsSection = doc.sections.success_metrics ?? doc.sections.metrics;
      if (!metricsSection || metricsSection.trim().length < 50) {
        missingMetrics++;
      }
    }

    // TODO: Implement OKR alignment check
    const unalignedPrds: string[] = [];

    // TODO: Implement bottleneck detection
    const bottleneckTeams: string[] = [];

    // TODO: Compute actual risk and horizon distribution from document content
    const riskDistribution = { low: 0, medium: 0, high: 0 };
    const horizonDistribution = { h1: 0, h2: 0, h3: 0 };

    return {
      totalPrds: documents.length,
      activePrds,
      approvedPrds,
      draftPrds,
      stalePrds,
      avgReadiness: readinessCount > 0 ? Math.round(totalReadiness / readinessCount) : 0,
      prdsWithBlockers,
      missingMetrics,
      unalignedPrds,
      bottleneckTeams,
      riskDistribution,
      horizonDistribution,
      lastAnalyzed: now.toISOString(),
    };
  }

  /**
   * Cluster PRDs into themes
   */
  async getThemes(portfolioId?: string, numThemes = 10): Promise<ThemeResult[]> {
    const documents = await this.getDocuments(portfolioId);
    if (documents.length === 0) return [];

    // Generate embeddings for each document
    const texts = documents.map((doc) => this.getDocumentText(doc));
    const embeddingsResult = await this.embeddingAdapter.embedBatch(texts);

    if (!embeddingsResult.success) {
      throw new Error(`Failed to generate embeddings: ${embeddingsResult.error.message}`);
    }

    const embeddings = embeddingsResult.data.map((e) => e.embedding);

    // Cluster
    const clusters = clusterEmbeddings(embeddings, {
      numClusters: Math.min(numThemes, documents.length),
      seed: 42, // Deterministic for testing
    });

    // Generate labels for each cluster
    const themes: ThemeResult[] = [];
    for (const cluster of clusters) {
      const clusterDocs = cluster.memberIndices
        .map((i) => {
          const doc = documents[i];
          return doc ? { id: doc.id, title: doc.title } : null;
        })
        .filter((d): d is { id: string; title: string } => d !== null);

      const titles = clusterDocs.map((d) => d.title);
      const label = await generateClusterLabel(titles, this.llm);

      themes.push({
        id: cluster.id,
        name: label,
        documents: clusterDocs,
        centroid: cluster.centroid,
      });
    }

    return themes;
  }

  /**
   * Find potential duplicate PRDs
   */
  async detectDuplicates(portfolioId?: string): Promise<DuplicateCandidate[]> {
    const documents = await this.getDocuments(portfolioId);
    if (documents.length < 2) return [];

    // Generate embeddings
    const texts = documents.map((doc) => this.getDocumentText(doc));
    const embeddingsResult = await this.embeddingAdapter.embedBatch(texts);

    if (!embeddingsResult.success) {
      throw new Error(`Failed to generate embeddings: ${embeddingsResult.error.message}`);
    }

    const embeddings = embeddingsResult.data.map((e) => e.embedding);

    // Compare all pairs
    const duplicates: DuplicateCandidate[] = [];

    for (let i = 0; i < documents.length; i++) {
      for (let j = i + 1; j < documents.length; j++) {
        const emb1 = embeddings[i];
        const emb2 = embeddings[j];
        const doc1 = documents[i];
        const doc2 = documents[j];

        if (!emb1 || !emb2 || !doc1 || !doc2) continue;

        const similarity = cosineSimilarity(emb1, emb2);

        if (similarity >= this.duplicateThreshold) {
          duplicates.push({
            prd1Id: doc1.id,
            prd1Title: doc1.title,
            prd2Id: doc2.id,
            prd2Title: doc2.title,
            similarity,
            recommendation: this.getDuplicateRecommendation(similarity),
          });
        }
      }
    }

    // Sort by similarity descending
    duplicates.sort((a, b) => b.similarity - a.similarity);

    return duplicates;
  }

  /**
   * Detect dependencies between PRDs using AI
   */
  async detectDependencies(portfolioId?: string): Promise<DependencyResult[]> {
    const documents = await this.getDocuments(portfolioId);
    if (documents.length < 2) return [];

    const dependencies: DependencyResult[] = [];
    let depId = 0;

    for (const doc of documents) {
      const otherDocs = documents.filter((d) => d.id !== doc.id);

      // Check for explicit mentions in technical section
      const technicalSection = doc.sections.technical ?? doc.sections.technical_approach ?? '';

      for (const other of otherDocs) {
        // Simple check: does this doc mention the other doc's title?
        if (technicalSection.toLowerCase().includes(other.title.toLowerCase())) {
          dependencies.push({
            id: `dep-${depId++}`,
            fromPrd: { id: doc.id, title: doc.title },
            toPrd: { id: other.id, title: other.title },
            type: 'informs',
            confidence: 90,
            source: 'explicit',
            reason: 'Direct mention in technical section',
          });
        }
      }

      // AI-assisted detection for implicit dependencies
      const prompt = this.buildDependencyPrompt(doc, otherDocs);
      const result = await this.llm.complete(prompt);

      if (result.success) {
        const aiDeps = this.parseDependencyResponse(result.data.content, doc, otherDocs);
        for (const dep of aiDeps) {
          dependencies.push({
            id: `dep-${depId++}`,
            ...dep,
          });
        }
      }
    }

    // Deduplicate
    const seen = new Set<string>();
    return dependencies.filter((dep) => {
      const key = `${dep.fromPrd.id}-${dep.toPrd.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Find PRDs that haven't been updated recently
   */
  async findStalePrds(
    portfolioId?: string
  ): Promise<Array<{ document: Document; daysSinceUpdate: number }>> {
    const documents = await this.getDocuments(portfolioId);
    const now = new Date();
    const staleDate = new Date(now.getTime() - this.staleDays * 24 * 60 * 60 * 1000);

    const stalePrds: Array<{ document: Document; daysSinceUpdate: number }> = [];

    for (const doc of documents) {
      const updatedAt = new Date(doc.updatedAt);
      if (updatedAt < staleDate) {
        const daysSinceUpdate = Math.floor(
          (now.getTime() - updatedAt.getTime()) / (24 * 60 * 60 * 1000)
        );
        stalePrds.push({ document: doc, daysSinceUpdate });
      }
    }

    // Sort by days since update descending
    stalePrds.sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate);

    return stalePrds;
  }

  /**
   * Find bottleneck teams/resources blocking multiple PRDs
   */
  async getBottlenecks(portfolioId?: string): Promise<BottleneckResult[]> {
    const dependencies = await this.detectDependencies(portfolioId);
    const documents = await this.getDocuments(portfolioId);

    // Count how many PRDs depend on each PRD
    const dependencyCount = new Map<string, string[]>();

    for (const dep of dependencies) {
      if (dep.type === 'blocks') {
        const existing = dependencyCount.get(dep.toPrd.id) ?? [];
        existing.push(dep.fromPrd.id);
        dependencyCount.set(dep.toPrd.id, existing);
      }
    }

    // Find bottlenecks (PRDs with 3+ dependents)
    const bottlenecks: BottleneckResult[] = [];

    for (const [prdId, dependents] of dependencyCount.entries()) {
      if (dependents.length >= 3) {
        const doc = documents.find((d) => d.id === prdId);
        const affectedDocs = dependents
          .map((id) => {
            const d = documents.find((doc) => doc.id === id);
            return d ? { id: d.id, title: d.title } : null;
          })
          .filter((d): d is { id: string; title: string } => d !== null);

        bottlenecks.push({
          resource: doc?.title ?? prdId,
          type: 'dependency',
          affectedPrds: affectedDocs,
          severity: dependents.length >= 5 ? 'high' : dependents.length >= 3 ? 'medium' : 'low',
        });
      }
    }

    return bottlenecks;
  }

  /**
   * Get embedding cache for persistence
   */
  getEmbeddingCache(): CachedEmbedding[] {
    return this.embeddingAdapter.exportCache();
  }

  // Helper methods

  private getDocumentText(doc: Document): string {
    // Combine title, problem, and solution for embedding
    const problem = doc.sections.problem ?? doc.sections.problem_statement ?? '';
    const solution = doc.sections.solution ?? doc.sections.solution_approach ?? '';
    return `${doc.title}\n\n${problem}\n\n${solution}`;
  }

  private getDuplicateRecommendation(similarity: number): 'merge' | 'review' | 'ignore' {
    if (similarity >= 0.92) return 'merge';
    if (similarity >= 0.85) return 'review';
    return 'ignore';
  }

  private buildDependencyPrompt(doc: Document, otherDocs: Document[]): string {
    const otherTitles = otherDocs.map((d) => `- ${d.title}`).join('\n');
    const solution = doc.sections.solution ?? doc.sections.solution_approach ?? '';
    const technical = doc.sections.technical ?? doc.sections.technical_approach ?? '';

    return `Analyze this PRD and identify which other initiatives it depends on.

PRD Title: ${doc.title}
Solution: ${solution.slice(0, 500)}
Technical: ${technical.slice(0, 500)}

Other initiatives in portfolio:
${otherTitles}

List dependencies in format: "DEPENDS_ON: [initiative title] - [reason]"
Only list real dependencies. If none, say "NO_DEPENDENCIES"`;
  }

  private parseDependencyResponse(
    response: string,
    fromDoc: Document,
    otherDocs: Document[]
  ): Array<Omit<DependencyResult, 'id'>> {
    const dependencies: Array<Omit<DependencyResult, 'id'>> = [];

    if (response.includes('NO_DEPENDENCIES')) {
      return dependencies;
    }

    const lines = response.split('\n');
    for (const line of lines) {
      const match = line.match(/DEPENDS_ON:\s*(.+?)\s*-\s*(.+)/);
      if (match) {
        const [, titleMatch, reason] = match;
        if (!titleMatch || !reason) continue;

        const toDoc = otherDocs.find(
          (d) =>
            d.title.toLowerCase().includes(titleMatch.toLowerCase()) ||
            titleMatch.toLowerCase().includes(d.title.toLowerCase())
        );

        if (toDoc) {
          dependencies.push({
            fromPrd: { id: fromDoc.id, title: fromDoc.title },
            toPrd: { id: toDoc.id, title: toDoc.title },
            type: 'blocks',
            confidence: 70,
            source: 'ai_detected',
            reason: reason.trim(),
          });
        }
      }
    }

    return dependencies;
  }
}
