export type {
  LLMAdapter,
  LLMConfig,
  LLMError,
  LLMMessage,
  LLMResponse,
  LLMResult,
  LLMRole,
} from './adapter.js';

export { ClaudeAdapter } from './claude.js';

export {
  cosineSimilarity,
  findNearestNeighbors,
  type BatchEmbeddingResponse,
  type EmbeddingAdapter,
  type EmbeddingConfig,
  type EmbeddingError,
  type EmbeddingResponse,
  type EmbeddingResult,
} from './embedding.js';

export {
  createEmbeddingAdapter,
  MockEmbeddingAdapter,
  VoyageEmbeddingAdapter,
} from './voyage-embedding.js';

export {
  COLLABORATION_SYSTEM_PROMPT,
  CORE_SYSTEM_PROMPT,
  GENERATION_SYSTEM_PROMPT,
  INTERVIEW_SYSTEM_PROMPT,
  REVIEW_SYSTEM_PROMPT,
} from './prompts/index.js';
