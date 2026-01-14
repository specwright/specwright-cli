import { describe, expect, it, vi } from 'vitest';
import {
  AnalysisEngine,
  analyzeAllGaps,
  analyzeClarity,
  analyzeLogicalGaps,
  analyzeStrategicGaps,
  analyzeStructuralGaps,
  formatReviewResult,
  generateCoachingQuestions,
  performCPOReview,
} from '../../src/core/analysis/index.js';
import type { Document, Template } from '../../src/models/index.js';

const createTestDocument = (overrides?: Partial<Document>): Document => ({
  id: 'doc-1',
  title: 'Test PRD',
  templateId: 'test-template',
  templateVersion: '1.0.0',
  status: 'draft',
  authorId: 'author-1',
  sections: {
    problem:
      'Users struggle to find content quickly. Based on user research with 50 participants, 80% report difficulty locating items. This impacts revenue significantly.',
    solution:
      'Implement AI-powered search with natural language queries. The approach uses semantic search to match user intent with relevant content.',
    metrics:
      'Reduce search time from 30s to under 10s within 90 days. Increase user satisfaction from 65% to 85%.',
  },
  interviewResponses: {},
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
  reviewers: [],
  ...overrides,
});

const createTestTemplate = (): Template => ({
  id: 'test-template',
  name: 'Test Template',
  description: 'Test template',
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
    { id: 'metrics', title: 'Success Metrics', description: 'Define success', required: true },
    { id: 'non-goals', title: 'Non-Goals', description: 'What we wont do', required: false },
  ],
  interviewQuestions: [],
});

describe('Structural Gap Analysis', () => {
  it('should detect missing required sections', () => {
    const doc = createTestDocument({
      sections: { problem: 'Some problem' },
    });
    const template = createTestTemplate();
    const gaps = analyzeStructuralGaps(doc, template);

    const missingSolution = gaps.find(
      (g) => g.type === 'structural' && g.sectionId === 'solution' && g.issue.includes('Missing')
    );
    expect(missingSolution).toBeDefined();
    expect(missingSolution?.severity).toBe('blocker');
  });

  it('should detect sections that are too brief', () => {
    const doc = createTestDocument({
      sections: { problem: 'Short', solution: 'Also short', metrics: 'Brief' },
    });
    const template = createTestTemplate();
    const gaps = analyzeStructuralGaps(doc, template);

    const briefGaps = gaps.filter((g) => g.issue.includes('too brief'));
    expect(briefGaps.length).toBeGreaterThan(0);
    expect(briefGaps[0]?.severity).toBe('suggestion');
  });

  it('should detect unquantified metrics', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users have trouble finding content.',
        solution: 'We will improve search.',
        metrics: 'Users will find search easier and better.',
      },
    });
    const template = createTestTemplate();
    const gaps = analyzeStructuralGaps(doc, template);

    const metricsGap = gaps.find((g) => g.issue.includes('not quantified'));
    expect(metricsGap).toBeDefined();
    expect(metricsGap?.severity).toBe('blocker');
  });

  it('should pass when metrics are quantified', () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const gaps = analyzeStructuralGaps(doc, template);

    const metricsGap = gaps.find((g) => g.issue.includes('not quantified'));
    expect(metricsGap).toBeUndefined();
  });
});

describe('Logical Gap Analysis', () => {
  it('should detect missing evidence claims', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users want this feature. We believe it will help.',
        solution: 'Build the feature.',
        metrics: 'Reduce time by 50%.',
      },
    });
    const gaps = analyzeLogicalGaps(doc);

    const evidenceGap = gaps.find((g) => g.gapType === 'missing_evidence');
    expect(evidenceGap).toBeDefined();
  });

  it('should detect circular reasoning in metrics', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users have a problem.',
        solution: 'We will build a solution.',
        metrics: 'Success will be measured by launching the feature and shipping to users.',
      },
    });
    const gaps = analyzeLogicalGaps(doc);

    const circularGap = gaps.find((g) => g.gapType === 'circular_reasoning');
    expect(circularGap).toBeDefined();
    expect(circularGap?.severity).toBe('blocker');
  });

  it('should detect assumed context', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users cant use the dashboard effectively.',
        solution: 'Improve the system to make it better.',
        metrics: 'Reduce time by 30%.',
      },
    });
    const gaps = analyzeLogicalGaps(doc);

    const contextGap = gaps.find((g) => g.gapType === 'assumed_context');
    expect(contextGap).toBeDefined();
  });
});

describe('Strategic Gap Analysis', () => {
  it('should detect missing business case', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users have difficulty.',
        solution: 'Build a feature.',
        metrics: 'Improve by 50%.',
      },
    });
    const gaps = analyzeStrategicGaps(doc);

    const businessGap = gaps.find(
      (g) => g.gapType === 'business_case' && g.issue.includes('business case')
    );
    expect(businessGap).toBeDefined();
  });

  it('should detect missing competitive context', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users have issues finding things.',
        solution: 'Add search functionality.',
        metrics: 'Improve time by 50%.',
      },
    });
    const gaps = analyzeStrategicGaps(doc);

    const marketGap = gaps.find((g) => g.gapType === 'market_context');
    expect(marketGap).toBeDefined();
  });

  it('should not flag when strategic elements are present', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users struggle. Competitor Acme has this feature.',
        solution: 'Build with better ROI than alternatives.',
        metrics: 'Reduce risk and improve by 50%.',
      },
    });
    const gaps = analyzeStrategicGaps(doc);

    expect(gaps.filter((g) => g.gapType === 'market_context').length).toBe(0);
    expect(gaps.filter((g) => g.gapType === 'risk_awareness').length).toBe(0);
  });
});

describe('Clarity Analysis', () => {
  it('should detect ambiguous terms', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'We need to improve the user experience and make it seamless.',
        solution: 'Optimize the flow to be more intuitive and user-friendly.',
        metrics: 'Make it fast and easy.',
      },
    });
    const analysis = analyzeClarity(doc);

    expect(analysis.ambiguousTerms.length).toBeGreaterThan(0);
    const improveMatch = analysis.ambiguousTerms.find((t) => t.term === 'improve');
    expect(improveMatch).toBeDefined();
  });

  it('should calculate clarity score', () => {
    const doc = createTestDocument();
    const analysis = analyzeClarity(doc);

    expect(analysis.overallClarityScore).toBeGreaterThanOrEqual(0);
    expect(analysis.overallClarityScore).toBeLessThanOrEqual(100);
  });

  it('should provide recommendations', () => {
    const doc = createTestDocument({
      sections: {
        problem:
          'Improve optimize enhance make better seamless intuitive easy simple fast efficient robust scalable',
        solution: 'Do the thing.',
        metrics: 'Success.',
      },
    });
    const analysis = analyzeClarity(doc);

    expect(analysis.recommendations.length).toBeGreaterThan(0);
  });
});

describe('Coaching Questions', () => {
  it('should generate coaching questions', () => {
    const doc = createTestDocument();
    const questions = generateCoachingQuestions(doc);

    expect(questions.length).toBeGreaterThan(0);
    expect(questions.some((q) => q.category === 'problem_validation')).toBe(true);
    expect(questions.some((q) => q.category === 'solution_validation')).toBe(true);
  });

  it('should filter by category', () => {
    const doc = createTestDocument();
    const questions = generateCoachingQuestions(doc, 'problem_validation');

    expect(questions.every((q) => q.category === 'problem_validation')).toBe(true);
  });
});

describe('CPO Review', () => {
  it('should produce dimension scores', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const review = await performCPOReview(doc, template);

    expect(review.dimensions.length).toBe(7);
    expect(review.dimensions.every((d) => d.score >= 0 && d.score <= 10)).toBe(true);
  });

  it('should calculate overall score', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const review = await performCPOReview(doc, template);

    expect(review.overallScore).toBeGreaterThanOrEqual(0);
    expect(review.overallScore).toBeLessThanOrEqual(100);
  });

  it('should categorize gaps by severity', async () => {
    const doc = createTestDocument({
      sections: { problem: 'Short' },
    });
    const template = createTestTemplate();
    const review = await performCPOReview(doc, template);

    expect(review.blockers.length).toBeLessThanOrEqual(3);
    expect(review.suggestions.length).toBeLessThanOrEqual(3);
  });

  it('should generate next steps', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const review = await performCPOReview(doc, template);

    expect(review.nextSteps.length).toBeGreaterThan(0);
  });
});

describe('AnalysisEngine', () => {
  it('should perform quick check', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, { mode: 'quick' });

    expect(result.mode).toBe('quick');
    if (result.mode === 'quick') {
      expect(result.readinessPercent).toBeGreaterThanOrEqual(0);
      expect(result.summary).toBeDefined();
    }
  });

  it('should perform deep review', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, { mode: 'deep' });

    expect(result.mode).toBe('deep');
    if (result.mode === 'deep') {
      expect(result.cpoReview).toBeDefined();
      expect(result.cpoReview.dimensions.length).toBe(7);
    }
  });

  it('should perform targeted review', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, {
      mode: 'targeted',
      targetSection: 'problem',
    });

    expect(result.mode).toBe('targeted');
    if (result.mode === 'targeted') {
      expect(result.targetSection).toBe('problem');
    }
  });

  it('should call event handlers', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const onPhaseStart = vi.fn();
    const onPhaseComplete = vi.fn();

    const engine = new AnalysisEngine({}, { onPhaseStart, onPhaseComplete });
    await engine.analyze(doc, template, { mode: 'quick' });

    expect(onPhaseStart).toHaveBeenCalled();
    expect(onPhaseComplete).toHaveBeenCalled();
  });
});

describe('Format Review Result', () => {
  it('should format quick check result', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, { mode: 'quick' });
    const formatted = formatReviewResult(result);

    expect(formatted).toContain('QUICK CHECK');
  });

  it('should format deep review result', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, { mode: 'deep' });
    const formatted = formatReviewResult(result);

    expect(formatted).toContain('CPO REVIEW');
    expect(formatted).toContain('OVERALL');
  });

  it('should format targeted review result', async () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const engine = new AnalysisEngine({});

    const result = await engine.analyze(doc, template, {
      mode: 'targeted',
      targetSection: 'problem',
    });
    const formatted = formatReviewResult(result);

    expect(formatted).toContain('TARGETED REVIEW');
    expect(formatted).toContain('PROBLEM');
  });
});

describe('All Gaps Combined', () => {
  it('should return all gap types', () => {
    const doc = createTestDocument({
      sections: {
        problem: 'Users want this.',
        solution: 'Build it.',
        metrics: 'Launch it.',
      },
    });
    const template = createTestTemplate();
    const gaps = analyzeAllGaps(doc, template);

    const types = new Set(gaps.map((g) => g.type));
    expect(types.size).toBeGreaterThan(0);
  });
});
