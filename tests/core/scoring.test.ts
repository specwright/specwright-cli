import { describe, expect, it, vi } from 'vitest';
import type { LLMAdapter, LLMResult } from '../../src/core/llm/adapter.js';
import {
  predictScoringFactors,
  scoreDocument,
  scoreICE,
  scoreOKRAlignment,
  scoreRICE,
  scoreWSJF,
} from '../../src/core/scoring/index.js';
import type { Document, OKR } from '../../src/models/index.js';

function createMockDocument(overrides: Partial<Document> = {}): Document {
  const now = new Date().toISOString();
  return {
    id: `doc-${Math.random().toString(36).slice(2)}`,
    title: 'Test Document',
    templateId: 'standard-prd',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'user-1',
    sections: {
      problem: 'A test problem statement',
      solution: 'A test solution approach',
      success_metrics: 'Key metrics to track success',
    },
    interviewResponses: {},
    createdAt: now,
    updatedAt: now,
    version: 1,
    reviewers: [],
    ...overrides,
  };
}

function createMockLLM(): LLMAdapter {
  return {
    provider: 'mock',
    model: 'mock',
    isConfigured: () => true,
    chat: vi.fn(),
    complete: vi.fn().mockResolvedValue({
      success: true,
      data: {
        content: 'ALIGNMENT_SCORE: 75\nCONFIDENCE: 80\nREASONING: Good alignment',
        model: 'mock',
        usage: { inputTokens: 10, outputTokens: 20 },
      },
    } as LLMResult),
  };
}

describe('ICE Scoring', () => {
  it('should calculate ICE score correctly', () => {
    const doc = createMockDocument({ id: 'doc-1' });
    const score = scoreICE({
      document: doc,
      impact: 8,
      confidence: 70,
      ease: 6,
    });

    // ICE = Impact × (Confidence/10) × Ease = 8 × 7 × 6 = 336
    expect(score.framework).toBe('ice');
    expect(score.documentId).toBe('doc-1');
    expect(score.impact).toBe(8);
    expect(score.confidence).toBe(70);
    expect(score.ease).toBe(6);
    expect(score.score).toBe(336);
  });

  it('should use default values when not provided', () => {
    const doc = createMockDocument();
    const score = scoreICE({ document: doc });

    expect(score.impact).toBe(5);
    expect(score.confidence).toBe(50);
    expect(score.ease).toBe(5);
    // Default: 5 × 5 × 5 = 125
    expect(score.score).toBe(125);
  });

  it('should include timestamp', () => {
    const doc = createMockDocument();
    const score = scoreICE({ document: doc });

    expect(score.scoredAt).toBeDefined();
    expect(() => new Date(score.scoredAt)).not.toThrow();
  });
});

describe('RICE Scoring', () => {
  it('should calculate RICE score correctly', () => {
    const doc = createMockDocument({ id: 'doc-2' });
    const score = scoreRICE({
      document: doc,
      reach: 1000,
      impact: 8,
      confidence: 80,
      effort: 4,
    });

    // RICE = (Reach × Impact × Confidence%) / Effort
    // = (1000 × 8 × 0.8) / 4 = 1600
    expect(score.framework).toBe('rice');
    expect(score.documentId).toBe('doc-2');
    expect(score.reach).toBe(1000);
    expect(score.impact).toBe(8);
    expect(score.confidence).toBe(80);
    expect(score.effort).toBe(4);
    expect(score.score).toBe(1600);
  });

  it('should use default values when not provided', () => {
    const doc = createMockDocument();
    const score = scoreRICE({ document: doc });

    expect(score.reach).toBe(100);
    expect(score.impact).toBe(5);
    expect(score.confidence).toBe(50);
    expect(score.effort).toBe(4);
    // Default: (100 × 5 × 0.5) / 4 = 62.5
    expect(score.score).toBe(62.5);
  });

  it('should handle very low effort without division by zero', () => {
    const doc = createMockDocument();
    const score = scoreRICE({
      document: doc,
      reach: 100,
      impact: 5,
      confidence: 50,
      effort: 0,
    });

    // Should use minimum effort of 0.5
    expect(score.score).toBeGreaterThan(0);
  });
});

describe('WSJF Scoring', () => {
  it('should calculate WSJF score correctly', () => {
    const doc = createMockDocument({ id: 'doc-3' });
    const score = scoreWSJF({
      document: doc,
      userValue: 8,
      timeCriticality: 6,
      riskReduction: 4,
      jobSize: 3,
    });

    // WSJF = Cost of Delay / Job Size
    // Cost of Delay = userValue + timeCriticality + riskReduction = 8 + 6 + 4 = 18
    // WSJF = 18 / 3 = 6
    expect(score.framework).toBe('wsjf');
    expect(score.documentId).toBe('doc-3');
    expect(score.userValue).toBe(8);
    expect(score.timeCriticality).toBe(6);
    expect(score.riskReduction).toBe(4);
    expect(score.jobSize).toBe(3);
    expect(score.score).toBe(6);
  });

  it('should use default values when not provided', () => {
    const doc = createMockDocument();
    const score = scoreWSJF({ document: doc });

    expect(score.userValue).toBe(5);
    expect(score.timeCriticality).toBe(5);
    expect(score.riskReduction).toBe(5);
    expect(score.jobSize).toBe(5);
    // Default: (5 + 5 + 5) / 5 = 3
    expect(score.score).toBe(3);
  });

  it('should handle job size of zero', () => {
    const doc = createMockDocument();
    const score = scoreWSJF({
      document: doc,
      userValue: 10,
      timeCriticality: 10,
      riskReduction: 10,
      jobSize: 0,
    });

    // Should use minimum job size of 1
    expect(score.score).toBe(30);
  });
});

describe('OKR Alignment Scoring', () => {
  it('should calculate alignment score using LLM', async () => {
    const doc = createMockDocument({ id: 'doc-4' });
    const okrs: OKR[] = [
      {
        id: 'okr-1',
        objective: 'Increase user engagement',
        keyResults: ['Increase daily active users by 20%', 'Improve session duration by 15%'],
      },
    ];

    const mockLLM = createMockLLM();
    const score = await scoreOKRAlignment({ document: doc, okrs }, mockLLM);

    expect(score.framework).toBe('okr_alignment');
    expect(score.documentId).toBe('doc-4');
    expect(score.score).toBe(75);
    expect(score.aiConfidence).toBe(80);
  });

  it('should return zero for empty OKRs', async () => {
    const doc = createMockDocument();
    const mockLLM = createMockLLM();

    const score = await scoreOKRAlignment({ document: doc, okrs: [] }, mockLLM);

    expect(score.score).toBe(0);
    expect(score.aiConfidence).toBe(0);
  });

  it('should handle LLM failure gracefully', async () => {
    const doc = createMockDocument();
    const okrs: OKR[] = [{ id: 'okr-1', objective: 'Test', keyResults: ['KR1'] }];

    const mockLLM = createMockLLM();
    mockLLM.complete = vi.fn().mockResolvedValue({
      success: false,
      error: { code: 'api_error', message: 'Failed', retryable: false },
    });

    const score = await scoreOKRAlignment({ document: doc, okrs }, mockLLM);

    expect(score.score).toBe(0);
    expect(score.aiConfidence).toBe(0);
  });
});

describe('scoreDocument', () => {
  it('should route to correct scorer based on framework', () => {
    const doc = createMockDocument();

    const iceScore = scoreDocument({ document: doc, impact: 7, confidence: 60, ease: 8 }, 'ice');
    expect(iceScore.framework).toBe('ice');

    const riceScore = scoreDocument(
      { document: doc, reach: 500, impact: 7, confidence: 60, effort: 2 },
      'rice'
    );
    expect(riceScore.framework).toBe('rice');

    const wsjfScore = scoreDocument(
      { document: doc, userValue: 7, timeCriticality: 5, riskReduction: 3, jobSize: 2 },
      'wsjf'
    );
    expect(wsjfScore.framework).toBe('wsjf');
  });

  it('should throw for OKR alignment framework', () => {
    const doc = createMockDocument();

    expect(() => scoreDocument({ document: doc }, 'okr_alignment')).toThrow(
      'OKR alignment requires LLM'
    );
  });
});

describe('predictScoringFactors', () => {
  it('should extract factors from LLM response', async () => {
    const doc = createMockDocument();
    const mockLLM = createMockLLM();
    mockLLM.complete = vi.fn().mockResolvedValue({
      success: true,
      data: {
        content: `
REACH: 5000
IMPACT: 8
CONFIDENCE: 75
EFFORT: 6
USER_VALUE: 7
TIME_CRITICALITY: 5
RISK_REDUCTION: 4
JOB_SIZE: 6
`,
        model: 'mock',
        usage: { inputTokens: 10, outputTokens: 30 },
      },
    } as LLMResult);

    const factors = await predictScoringFactors(doc, mockLLM);

    expect(factors.reach).toBe(5000);
    expect(factors.impact).toBe(8);
    expect(factors.confidence).toBe(75);
    expect(factors.effort).toBe(6);
    expect(factors.userValue).toBe(7);
    expect(factors.timeCriticality).toBe(5);
    expect(factors.riskReduction).toBe(4);
    expect(factors.jobSize).toBe(6);
  });

  it('should use defaults on LLM failure', async () => {
    const doc = createMockDocument();
    const mockLLM = createMockLLM();
    mockLLM.complete = vi.fn().mockResolvedValue({
      success: false,
      error: { code: 'api_error', message: 'Failed', retryable: false },
    });

    const factors = await predictScoringFactors(doc, mockLLM);

    expect(factors.document).toBe(doc);
    expect(factors.reach).toBeUndefined();
  });

  it('should clamp values to valid ranges', async () => {
    const doc = createMockDocument();
    const mockLLM = createMockLLM();
    mockLLM.complete = vi.fn().mockResolvedValue({
      success: true,
      data: {
        content: `
REACH: 1000000
IMPACT: 15
CONFIDENCE: 150
EFFORT: 0
USER_VALUE: 0
TIME_CRITICALITY: 20
RISK_REDUCTION: -5
JOB_SIZE: 100
`,
        model: 'mock',
        usage: { inputTokens: 10, outputTokens: 30 },
      },
    } as LLMResult);

    const factors = await predictScoringFactors(doc, mockLLM);

    expect(factors.impact).toBe(10); // Clamped to max
    expect(factors.confidence).toBe(100); // Clamped to max
    expect(factors.effort).toBe(0.5); // Minimum effort
    expect(factors.userValue).toBe(1); // Minimum value
    expect(factors.timeCriticality).toBe(10); // Clamped to max
    expect(factors.riskReduction).toBe(5); // Default value (negative not parseable)
    expect(factors.jobSize).toBe(10); // Clamped to max
  });
});
