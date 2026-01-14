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
  COLLABORATION_SYSTEM_PROMPT,
  CORE_SYSTEM_PROMPT,
  GENERATION_SYSTEM_PROMPT,
  INTERVIEW_SYSTEM_PROMPT,
  REVIEW_SYSTEM_PROMPT,
} from './prompts/index.js';
