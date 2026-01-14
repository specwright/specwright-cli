import { describe, expect, it, vi } from 'vitest';
import {
  GeneratorEngine,
  PROBLEM_STATEMENT_GUIDELINES,
  buildExpansionPrompt,
  buildSectionGenerationPrompt,
  calculateReadinessScore,
  formatReadinessScore,
  getSectionGuidelines,
} from '../../src/core/generator/index.js';
import type { InterviewState } from '../../src/core/interview/index.js';
import type { LLMAdapter, LLMResult } from '../../src/core/llm/adapter.js';
import type { Document, Template } from '../../src/models/index.js';

const createMockLLM = (response: string): LLMAdapter => ({
  provider: 'anthropic',
  model: 'test-model',
  chat: vi.fn().mockResolvedValue({
    success: true,
    data: { content: response, model: 'test-model', usage: { inputTokens: 10, outputTokens: 20 } },
  } as LLMResult),
  complete: vi.fn().mockResolvedValue({
    success: true,
    data: { content: response, model: 'test-model', usage: { inputTokens: 10, outputTokens: 20 } },
  } as LLMResult),
  isConfigured: () => true,
});

const createTestTemplate = (): Template => ({
  id: 'test-template',
  name: 'Test Template',
  description: 'Test template for testing',
  version: '1.0.0',
  category: 'exploration',
  sections: [
    {
      id: 'problem',
      title: 'Problem Statement',
      description: 'Describe the problem',
      required: true,
    },
    {
      id: 'solution',
      title: 'Proposed Solution',
      description: 'Describe the solution',
      required: true,
    },
    {
      id: 'metrics',
      title: 'Success Metrics',
      description: 'Define success',
      required: false,
    },
  ],
  interviewQuestions: [
    {
      id: 'q1',
      phase: 'problem',
      question: 'What problem are you solving?',
      inputType: 'text',
      required: true,
    },
    {
      id: 'q2',
      phase: 'solution',
      question: 'What is your proposed solution?',
      inputType: 'text',
      required: true,
    },
  ],
});

const createTestInterviewState = (): InterviewState => ({
  templateId: 'test-template',
  currentPhase: 'success',
  currentQuestionIndex: 0,
  answers: [
    {
      questionId: 'q1',
      response: 'Users struggle to find relevant content quickly',
      answeredAt: new Date().toISOString(),
      skipped: false,
    },
    {
      questionId: 'q2',
      response: 'AI-powered search with natural language queries',
      answeredAt: new Date().toISOString(),
      skipped: false,
    },
  ],
  startedAt: new Date().toISOString(),
  lastActivityAt: new Date().toISOString(),
  completed: true,
  phaseCompletions: {},
});

describe('Generator Prompts', () => {
  describe('buildSectionGenerationPrompt', () => {
    it('should build a prompt with all required fields', () => {
      const prompt = buildSectionGenerationPrompt({
        sectionName: 'Problem Statement',
        interviewContext: 'Q: What problem?\nA: Users cant find content.',
        sectionRequirements: 'Clear problem description',
        previousSections: 'None yet.',
        sectionSpecificGuidelines: PROBLEM_STATEMENT_GUIDELINES,
        outputFormat: 'Markdown paragraphs',
      });

      expect(prompt).toContain('Problem Statement');
      expect(prompt).toContain('Users cant find content');
      expect(prompt).toContain('Clear problem description');
      expect(prompt).toContain('State WHO has the problem');
    });
  });

  describe('getSectionGuidelines', () => {
    it('should return guidelines for known sections', () => {
      expect(getSectionGuidelines('problem')).toContain('WHO has the problem');
      expect(getSectionGuidelines('problem-statement')).toContain('WHO has the problem');
      expect(getSectionGuidelines('success-metrics')).toContain('SMART criteria');
      expect(getSectionGuidelines('requirements')).toContain('independently testable');
    });

    it('should return empty string for unknown sections', () => {
      expect(getSectionGuidelines('unknown-section')).toBe('');
    });

    it('should normalize section IDs', () => {
      expect(getSectionGuidelines('PROBLEM')).toContain('WHO has the problem');
      expect(getSectionGuidelines('problem_statement')).toContain('WHO has the problem');
    });
  });

  describe('buildExpansionPrompt', () => {
    it('should include the input in the prompt', () => {
      const prompt = buildExpansionPrompt('Users need better search');
      expect(prompt).toContain('Users need better search');
      expect(prompt).toContain('expand');
    });
  });
});

describe('Readiness Score', () => {
  const createTestDocument = (overrides?: Partial<Document>): Document => ({
    id: 'doc-1',
    title: 'Test PRD',
    templateId: 'test-template',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'author-1',
    sections: {
      problem:
        'Users struggle to find content. Based on user research, 80% of users report difficulty.',
      solution: 'Implement AI-powered search that reduces search time by 50%.',
    },
    interviewResponses: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
    reviewers: [],
    ...overrides,
  });

  describe('calculateReadinessScore', () => {
    it('should return a score between 0 and 100', () => {
      const doc = createTestDocument();
      const template = createTestTemplate();
      const score = calculateReadinessScore(doc, template);

      expect(score.overall).toBeGreaterThanOrEqual(0);
      expect(score.overall).toBeLessThanOrEqual(100);
    });

    it('should include all categories in breakdown', () => {
      const doc = createTestDocument();
      const template = createTestTemplate();
      const score = calculateReadinessScore(doc, template);

      expect(score.breakdown).toHaveProperty('completeness');
      expect(score.breakdown).toHaveProperty('clarity');
      expect(score.breakdown).toHaveProperty('validation');
      expect(score.breakdown).toHaveProperty('approval');
    });

    it('should detect placeholder text', () => {
      const doc = createTestDocument({
        sections: { problem: '[TBD] - need to fill this in' },
      });
      const template = createTestTemplate();
      const score = calculateReadinessScore(doc, template);

      const placeholderCheck = score.breakdown.completeness.checks.find(
        (c) => c.name === 'No placeholder text'
      );
      expect(placeholderCheck?.passed).toBe(false);
    });

    it('should check for quantified metrics', () => {
      const docWithMetrics = createTestDocument({
        sections: { metrics: 'Reduce search time by 50% within 3 months' },
      });
      const docWithoutMetrics = createTestDocument({
        sections: { problem: 'Make search better and more user-friendly' },
      });
      const template = createTestTemplate();

      const scoreWith = calculateReadinessScore(docWithMetrics, template);
      const scoreWithout = calculateReadinessScore(docWithoutMetrics, template);

      const metricsCheckWith = scoreWith.breakdown.clarity.checks.find(
        (c) => c.name === 'Success metrics are quantified'
      );
      const metricsCheckWithout = scoreWithout.breakdown.clarity.checks.find(
        (c) => c.name === 'Success metrics are quantified'
      );

      expect(metricsCheckWith?.passed).toBe(true);
      expect(metricsCheckWithout?.passed).toBe(false);
    });

    it('should generate top actions for failed checks', () => {
      const doc = createTestDocument({ status: 'draft', reviewers: [] });
      const template = createTestTemplate();
      const score = calculateReadinessScore(doc, template);

      expect(score.topActions.length).toBeGreaterThan(0);
    });
  });

  describe('formatReadinessScore', () => {
    it('should produce formatted output', () => {
      const doc = createTestDocument();
      const template = createTestTemplate();
      const score = calculateReadinessScore(doc, template);
      const formatted = formatReadinessScore(score);

      expect(formatted).toContain('READINESS SCORE');
      expect(formatted).toContain('BREAKDOWN');
      expect(formatted).toContain('Completeness');
      expect(formatted).toContain('Clarity');
    });
  });
});

describe('GeneratorEngine', () => {
  it('should generate a document from interview state', async () => {
    const mockLLM = createMockLLM('Generated content for the section.');
    const template = createTestTemplate();
    const interviewState = createTestInterviewState();

    const engine = new GeneratorEngine({
      llm: mockLLM,
      expandBriefInputs: true,
      includeReadinessScore: true,
    });

    const result = await engine.generate(template, interviewState, 'test-author');

    expect(result.document).toBeDefined();
    expect(result.document.templateId).toBe('test-template');
    expect(result.document.authorId).toBe('test-author');
    expect(result.document.status).toBe('draft');
  });

  it('should include readiness score when configured', async () => {
    const mockLLM = createMockLLM('Generated content.');
    const template = createTestTemplate();
    const interviewState = createTestInterviewState();

    const engine = new GeneratorEngine({
      llm: mockLLM,
      expandBriefInputs: true,
      includeReadinessScore: true,
    });

    const result = await engine.generate(template, interviewState, 'test-author');

    expect(result.readinessScore).toBeDefined();
    expect(result.document.readinessScore).toBeDefined();
    expect(result.document.lastAnalyzed).toBeDefined();
  });

  it('should call event handlers', async () => {
    const mockLLM = createMockLLM('Generated content.');
    const template = createTestTemplate();
    const interviewState = createTestInterviewState();

    const onSectionStart = vi.fn();
    const onSectionComplete = vi.fn();
    const onProgress = vi.fn();

    const engine = new GeneratorEngine(
      {
        llm: mockLLM,
        expandBriefInputs: false,
        includeReadinessScore: false,
      },
      { onSectionStart, onSectionComplete, onProgress }
    );

    await engine.generate(template, interviewState, 'test-author');

    expect(onSectionStart).toHaveBeenCalled();
    expect(onSectionComplete).toHaveBeenCalled();
    expect(onProgress).toHaveBeenCalled();
  });

  it('should handle LLM errors gracefully', async () => {
    const errorLLM: LLMAdapter = {
      provider: 'anthropic',
      model: 'test-model',
      chat: vi.fn().mockResolvedValue({
        success: false,
        error: { code: 'api_error', message: 'API Error', retryable: false },
      }),
      complete: vi.fn(),
      isConfigured: () => true,
    };

    const template = createTestTemplate();
    const interviewState = createTestInterviewState();

    const onError = vi.fn();

    const engine = new GeneratorEngine(
      {
        llm: errorLLM,
        expandBriefInputs: false,
        includeReadinessScore: false,
      },
      { onError }
    );

    const result = await engine.generate(template, interviewState, 'test-author');

    expect(onError).toHaveBeenCalled();
    expect(result.document.sections.problem).toContain('Error generating section');
  });

  it('should extract title from interview responses', async () => {
    const mockLLM = createMockLLM('Generated content.');
    const template: Template = {
      ...createTestTemplate(),
      interviewQuestions: [
        {
          id: 'project-title',
          phase: 'context',
          question: 'What is the title of this project?',
          inputType: 'text',
          required: true,
        },
      ],
    };

    const interviewState: InterviewState = {
      ...createTestInterviewState(),
      answers: [
        {
          questionId: 'project-title',
          response: 'AI Search Feature',
          answeredAt: new Date().toISOString(),
          skipped: false,
        },
      ],
    };

    const engine = new GeneratorEngine({
      llm: mockLLM,
      expandBriefInputs: false,
      includeReadinessScore: false,
    });

    const result = await engine.generate(template, interviewState, 'test-author');

    expect(result.document.title).toBe('AI Search Feature');
  });
});
