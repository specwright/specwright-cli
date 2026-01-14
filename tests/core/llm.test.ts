import { describe, expect, it } from 'vitest';
import type { LLMAdapter, LLMMessage, LLMResult } from '../../src/core/llm/index.js';
import {
  CORE_SYSTEM_PROMPT,
  GENERATION_SYSTEM_PROMPT,
  INTERVIEW_SYSTEM_PROMPT,
  REVIEW_SYSTEM_PROMPT,
} from '../../src/core/llm/index.js';

class MockLLMAdapter implements LLMAdapter {
  readonly provider = 'mock';
  readonly model = 'mock-model';

  private mockResponses: string[] = [];
  private mockError: LLMResult | null = null;
  private callCount = 0;

  setMockResponse(response: string): void {
    this.mockResponses = [response];
  }

  setMockResponses(responses: string[]): void {
    this.mockResponses = responses;
  }

  setMockError(error: LLMResult): void {
    this.mockError = error;
  }

  getCallCount(): number {
    return this.callCount;
  }

  isConfigured(): boolean {
    return true;
  }

  async chat(_messages: LLMMessage[]): Promise<LLMResult> {
    this.callCount++;

    if (this.mockError) {
      return this.mockError;
    }

    const response =
      this.mockResponses[this.callCount - 1] ?? this.mockResponses[0] ?? 'Mock response';

    return {
      success: true,
      data: {
        content: response,
        model: this.model,
        usage: {
          inputTokens: 100,
          outputTokens: 50,
        },
      },
    };
  }

  async complete(prompt: string, systemPrompt?: string): Promise<LLMResult> {
    const messages: LLMMessage[] = [];

    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    return this.chat(messages);
  }
}

describe('LLM Adapter', () => {
  describe('MockLLMAdapter', () => {
    it('should return mock response', async () => {
      const adapter = new MockLLMAdapter();
      adapter.setMockResponse('Hello, world!');

      const result = await adapter.complete('Test prompt');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.content).toBe('Hello, world!');
        expect(result.data.model).toBe('mock-model');
      }
    });

    it('should return mock error', async () => {
      const adapter = new MockLLMAdapter();
      adapter.setMockError({
        success: false,
        error: {
          code: 'rate_limit',
          message: 'Rate limit exceeded',
          retryable: true,
        },
      });

      const result = await adapter.complete('Test prompt');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('rate_limit');
        expect(result.error.retryable).toBe(true);
      }
    });

    it('should track call count', async () => {
      const adapter = new MockLLMAdapter();
      adapter.setMockResponse('Response');

      expect(adapter.getCallCount()).toBe(0);

      await adapter.complete('First');
      expect(adapter.getCallCount()).toBe(1);

      await adapter.complete('Second');
      expect(adapter.getCallCount()).toBe(2);
    });

    it('should support multiple responses in sequence', async () => {
      const adapter = new MockLLMAdapter();
      adapter.setMockResponses(['First response', 'Second response', 'Third response']);

      const result1 = await adapter.complete('Prompt 1');
      const result2 = await adapter.complete('Prompt 2');
      const result3 = await adapter.complete('Prompt 3');

      expect(result1.success && result1.data.content).toBe('First response');
      expect(result2.success && result2.data.content).toBe('Second response');
      expect(result3.success && result3.data.content).toBe('Third response');
    });

    it('should return usage statistics', async () => {
      const adapter = new MockLLMAdapter();
      adapter.setMockResponse('Response');

      const result = await adapter.complete('Test');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.usage.inputTokens).toBe(100);
        expect(result.data.usage.outputTokens).toBe(50);
      }
    });
  });

  describe('System Prompts', () => {
    it('should have CORE_SYSTEM_PROMPT defined', () => {
      expect(CORE_SYSTEM_PROMPT).toBeDefined();
      expect(CORE_SYSTEM_PROMPT.length).toBeGreaterThan(0);
      expect(CORE_SYSTEM_PROMPT).toContain('Product Manager');
    });

    it('should have INTERVIEW_SYSTEM_PROMPT include core prompt', () => {
      expect(INTERVIEW_SYSTEM_PROMPT).toContain(CORE_SYSTEM_PROMPT);
      expect(INTERVIEW_SYSTEM_PROMPT).toContain('interview');
    });

    it('should have REVIEW_SYSTEM_PROMPT include core prompt', () => {
      expect(REVIEW_SYSTEM_PROMPT).toContain(CORE_SYSTEM_PROMPT);
      expect(REVIEW_SYSTEM_PROMPT).toContain('Chief Product Officer');
    });

    it('should have GENERATION_SYSTEM_PROMPT include core prompt', () => {
      expect(GENERATION_SYSTEM_PROMPT).toContain(CORE_SYSTEM_PROMPT);
      expect(GENERATION_SYSTEM_PROMPT).toContain('generating');
    });
  });
});
