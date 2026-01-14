import type { z } from 'zod';

export type LLMRole = 'system' | 'user' | 'assistant';

export type LLMMessage = {
  role: LLMRole;
  content: string;
};

export type LLMConfig = {
  provider: 'anthropic';
  model: string;
  apiKey: string;
  maxTokens?: number;
  temperature?: number;
};

export type LLMResponse = {
  content: string;
  model: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
};

export type LLMError = {
  code: 'rate_limit' | 'auth_error' | 'invalid_request' | 'api_error' | 'timeout';
  message: string;
  retryable: boolean;
};

export type LLMResult = { success: true; data: LLMResponse } | { success: false; error: LLMError };

export interface LLMAdapter {
  readonly provider: string;
  readonly model: string;

  chat(messages: LLMMessage[]): Promise<LLMResult>;
  complete(prompt: string, systemPrompt?: string): Promise<LLMResult>;

  isConfigured(): boolean;
}

export const LLMConfigSchema: z.ZodType<LLMConfig> = {
  parse: (val: unknown) => val as LLMConfig,
  safeParse: (val: unknown) => ({ success: true, data: val as LLMConfig }),
} as z.ZodType<LLMConfig>;
