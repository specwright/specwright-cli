export {
  CachedEmbeddingAdapter,
  computeTextHash,
  type CachedEmbedding,
  type EmbeddingCacheEntry,
} from './embedding-cache.js';

export {
  assignToNearestCluster,
  clusterEmbeddings,
  generateClusterLabel,
  suggestNumClusters,
  type ClusteringOptions,
  type ClusterResult,
} from './clustering.js';
