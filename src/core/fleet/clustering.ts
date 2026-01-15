// K-means clustering for PRD theme grouping

import { kmeans } from 'ml-kmeans';
import type { LLMAdapter } from '../llm/adapter.js';
import { cosineSimilarity } from '../llm/embedding.js';

export type ClusterResult = {
  id: string;
  centroid: number[];
  memberIndices: number[];
};

export type ClusteringOptions = {
  numClusters?: number;
  maxIterations?: number;
  tolerance?: number;
  seed?: number;
};

/**
 * Perform K-means clustering on embedding vectors
 *
 * @param embeddings Array of embedding vectors
 * @param options Clustering options
 * @returns Array of cluster results with centroids and member indices
 */
export function clusterEmbeddings(
  embeddings: number[][],
  options: ClusteringOptions = {}
): ClusterResult[] {
  const { numClusters = 10, maxIterations = 100, tolerance = 1e-6, seed } = options;

  if (embeddings.length === 0) {
    return [];
  }

  // Adjust numClusters if we have fewer embeddings
  const k = Math.min(numClusters, embeddings.length);

  if (k <= 1) {
    // Single cluster containing all items
    const centroid = computeCentroid(embeddings);
    return [
      {
        id: 'cluster-0',
        centroid,
        memberIndices: embeddings.map((_, i) => i),
      },
    ];
  }

  // Run K-means
  const kmeansOptions: { maxIterations: number; tolerance: number; seed?: number } = {
    maxIterations,
    tolerance,
  };
  if (seed !== undefined) {
    kmeansOptions.seed = seed;
  }
  const result = kmeans(embeddings, k, kmeansOptions);

  // Group indices by cluster
  const clusterMembers: Map<number, number[]> = new Map();
  for (let i = 0; i < result.clusters.length; i++) {
    const clusterId = result.clusters[i];
    if (clusterId === undefined) continue;

    if (!clusterMembers.has(clusterId)) {
      clusterMembers.set(clusterId, []);
    }
    clusterMembers.get(clusterId)?.push(i);
  }

  // Build result array
  const clusters: ClusterResult[] = [];
  for (const [clusterId, members] of clusterMembers.entries()) {
    const centroid = result.centroids[clusterId];
    if (!centroid) continue;

    clusters.push({
      id: `cluster-${clusterId}`,
      centroid,
      memberIndices: members,
    });
  }

  return clusters;
}

/**
 * Compute the centroid (mean) of a set of vectors
 */
function computeCentroid(vectors: number[][]): number[] {
  if (vectors.length === 0) return [];

  const first = vectors[0];
  if (!first) return [];

  const dim = first.length;
  const sum = new Array(dim).fill(0) as number[];

  for (const vec of vectors) {
    for (let i = 0; i < dim; i++) {
      const val = vec[i];
      if (val !== undefined) {
        sum[i] = (sum[i] ?? 0) + val;
      }
    }
  }

  return sum.map((s) => s / vectors.length);
}

/**
 * Find the optimal number of clusters using the elbow method
 * Returns suggested k based on diminishing returns in inertia reduction
 */
export function suggestNumClusters(
  embeddings: number[][],
  maxK = 15,
  minK = 2
): { suggested: number; inertias: number[] } {
  if (embeddings.length <= minK) {
    return { suggested: embeddings.length, inertias: [] };
  }

  const actualMaxK = Math.min(maxK, embeddings.length);
  const inertias: number[] = [];

  for (let k = minK; k <= actualMaxK; k++) {
    const result = kmeans(embeddings, k, { maxIterations: 50 });

    // Compute inertia (sum of squared distances to centroids)
    let inertia = 0;
    for (let i = 0; i < embeddings.length; i++) {
      const clusterId = result.clusters[i];
      if (clusterId === undefined) continue;

      const centroid = result.centroids[clusterId];
      const point = embeddings[i];
      if (!centroid || !point) continue;

      // Squared Euclidean distance
      let dist = 0;
      for (let j = 0; j < point.length; j++) {
        const diff = (point[j] ?? 0) - (centroid[j] ?? 0);
        dist += diff * diff;
      }
      inertia += dist;
    }
    inertias.push(inertia);
  }

  // Find elbow point (maximum curvature)
  // Simple approach: find where rate of decrease drops significantly
  let suggested = minK;
  let maxDrop = 0;

  for (let i = 1; i < inertias.length - 1; i++) {
    const prev = inertias[i - 1] ?? 0;
    const curr = inertias[i] ?? 0;
    const next = inertias[i + 1] ?? 0;

    const dropBefore = prev - curr;
    const dropAfter = curr - next;

    // Look for where the drop rate decreases significantly
    if (dropBefore > 0 && dropAfter > 0) {
      const ratio = dropAfter / dropBefore;
      if (ratio < 0.5 && dropBefore > maxDrop) {
        maxDrop = dropBefore;
        suggested = minK + i;
      }
    }
  }

  return { suggested, inertias };
}

/**
 * Assign a document to the nearest existing cluster
 */
export function assignToNearestCluster(
  embedding: number[],
  clusters: ClusterResult[]
): { clusterId: string; similarity: number } | null {
  if (clusters.length === 0) return null;

  let bestCluster = clusters[0];
  let bestSimilarity = Number.NEGATIVE_INFINITY;

  for (const cluster of clusters) {
    const similarity = cosineSimilarity(embedding, cluster.centroid);
    if (similarity > bestSimilarity) {
      bestSimilarity = similarity;
      bestCluster = cluster;
    }
  }

  if (!bestCluster) return null;

  return {
    clusterId: bestCluster.id,
    similarity: bestSimilarity,
  };
}

/**
 * Generate a theme label for a cluster using an LLM
 */
export async function generateClusterLabel(titles: string[], llm: LLMAdapter): Promise<string> {
  if (titles.length === 0) return 'Uncategorized';

  const titlesList = titles
    .slice(0, 10)
    .map((t) => `- ${t}`)
    .join('\n');

  const prompt = `Given these product initiative titles, provide a concise 2-3 word theme that unifies them. Return ONLY the theme label, nothing else.

Titles:
${titlesList}

Theme label:`;

  const result = await llm.complete(prompt);

  if (!result.success) {
    // Fallback: use first few words of first title
    const firstTitle = titles[0] ?? '';
    return firstTitle.split(' ').slice(0, 3).join(' ') || 'Uncategorized';
  }

  // Clean up the response
  const label = result.data.content.trim().replace(/^["']|["']$/g, '');
  return label || 'Uncategorized';
}
