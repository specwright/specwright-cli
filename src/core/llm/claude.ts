import Anthropic from '@anthropic-ai/sdk';
import type { LLMAdapter, LLMConfig, LLMMessage, LLMResult } from './adapter.js';

export class ClaudeAdapter implements LLMAdapter {
  private readonly client: Anthropic;
  private readonly config: LLMConfig;

  readonly provider = 'anthropic';

  constructor(config: LLMConfig) {
    this.config = config;
    this.client = new Anthropic({
      apiKey: config.apiKey,
    });
  }

  get model(): string {
    return this.config.model;
  }

  isConfigured(): boolean {
    return Boolean(this.config.apiKey);
  }

  async chat(messages: LLMMessage[]): Promise<LLMResult> {
    try {
      const systemMessage = messages.find((m) => m.role === 'system');
      const conversationMessages = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

      const requestParams: Anthropic.MessageCreateParamsNonStreaming = {
        model: this.config.model,
        max_tokens: this.config.maxTokens ?? 4096,
        messages: conversationMessages,
      };

      if (systemMessage?.content) {
        requestParams.system = systemMessage.content;
      }

      const response = await this.client.messages.create(requestParams);

      const textContent = response.content.find((c) => c.type === 'text');
      const content = textContent?.type === 'text' ? textContent.text : '';

      return {
        success: true,
        data: {
          content,
          model: response.model,
          usage: {
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
          },
        },
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async complete(prompt: string, systemPrompt?: string): Promise<LLMResult> {
    const messages: LLMMessage[] = [];

    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    return this.chat(messages);
  }

  private handleError(error: unknown): LLMResult {
    if (error instanceof Anthropic.APIError) {
      const status = error.status;

      if (status === 429) {
        return {
          success: false,
          error: {
            code: 'rate_limit',
            message: 'Rate limit exceeded. Please try again later.',
            retryable: true,
          },
        };
      }

      if (status === 401) {
        return {
          success: false,
          error: {
            code: 'auth_error',
            message: 'Invalid API key. Please check your ANTHROPIC_API_KEY.',
            retryable: false,
          },
        };
      }

      if (status === 400) {
        return {
          success: false,
          error: {
            code: 'invalid_request',
            message: `Invalid request: ${error.message}`,
            retryable: false,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'api_error',
          message: `API error: ${error.message}`,
          retryable: status !== undefined && status >= 500,
        },
      };
    }

    if (error instanceof Error && error.name === 'AbortError') {
      return {
        success: false,
        error: {
          code: 'timeout',
          message: 'Request timed out',
          retryable: true,
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'api_error',
        message: error instanceof Error ? error.message : 'Unknown error',
        retryable: false,
      },
    };
  }
}
