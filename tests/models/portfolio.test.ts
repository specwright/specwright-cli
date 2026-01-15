import { describe, expect, it } from 'vitest';
import {
  DependencySourceSchema,
  DependencyTypeSchema,
  DuplicatePairSchema,
  HorizonDistributionSchema,
  OKRSchema,
  PortfolioDependencySchema,
  PortfolioHealthSchema,
  PortfolioSchema,
  PriorityScoreSchema,
  RiskDistributionSchema,
  ScoringFrameworkSchema,
  ThemeClusterSchema,
} from '../../src/models/portfolio.js';

describe('ScoringFrameworkSchema', () => {
  it('should accept valid scoring frameworks', () => {
    expect(ScoringFrameworkSchema.parse('ice')).toBe('ice');
    expect(ScoringFrameworkSchema.parse('rice')).toBe('rice');
    expect(ScoringFrameworkSchema.parse('wsjf')).toBe('wsjf');
    expect(ScoringFrameworkSchema.parse('okr_alignment')).toBe('okr_alignment');
  });

  it('should reject invalid frameworks', () => {
    expect(() => ScoringFrameworkSchema.parse('invalid')).toThrow();
    expect(() => ScoringFrameworkSchema.parse('')).toThrow();
  });
});

describe('DependencyTypeSchema', () => {
  it('should accept valid dependency types', () => {
    expect(DependencyTypeSchema.parse('blocks')).toBe('blocks');
    expect(DependencyTypeSchema.parse('informs')).toBe('informs');
    expect(DependencyTypeSchema.parse('shared_resource')).toBe('shared_resource');
  });

  it('should reject invalid types', () => {
    expect(() => DependencyTypeSchema.parse('invalid')).toThrow();
  });
});

describe('DependencySourceSchema', () => {
  it('should accept valid sources', () => {
    expect(DependencySourceSchema.parse('explicit')).toBe('explicit');
    expect(DependencySourceSchema.parse('ai_detected')).toBe('ai_detected');
  });

  it('should reject invalid sources', () => {
    expect(() => DependencySourceSchema.parse('manual')).toThrow();
  });
});

describe('PriorityScoreSchema', () => {
  const validRiceScore = {
    documentId: 'doc-1',
    framework: 'rice',
    reach: 10000,
    impact: 8,
    confidence: 75,
    effort: 3,
    score: 200,
    scoredAt: '2024-01-15T10:00:00.000Z',
  };

  it('should parse a valid RICE score', () => {
    const result = PriorityScoreSchema.parse(validRiceScore);
    expect(result.documentId).toBe('doc-1');
    expect(result.framework).toBe('rice');
    expect(result.score).toBe(200);
  });

  it('should accept WSJF fields', () => {
    const wsjfScore = {
      documentId: 'doc-2',
      framework: 'wsjf',
      userValue: 8,
      timeCriticality: 6,
      riskReduction: 4,
      jobSize: 3,
      score: 6,
      scoredAt: '2024-01-15T10:00:00.000Z',
    };
    const result = PriorityScoreSchema.parse(wsjfScore);
    expect(result.framework).toBe('wsjf');
    expect(result.userValue).toBe(8);
  });

  it('should reject missing required fields', () => {
    const { documentId: _, ...withoutDocId } = validRiceScore;
    expect(() => PriorityScoreSchema.parse(withoutDocId)).toThrow();
  });

  it('should reject invalid impact range', () => {
    expect(() => PriorityScoreSchema.parse({ ...validRiceScore, impact: 11 })).toThrow();
    expect(() => PriorityScoreSchema.parse({ ...validRiceScore, impact: -1 })).toThrow();
  });

  it('should reject invalid confidence range', () => {
    expect(() => PriorityScoreSchema.parse({ ...validRiceScore, confidence: 101 })).toThrow();
    expect(() => PriorityScoreSchema.parse({ ...validRiceScore, confidence: -1 })).toThrow();
  });
});

describe('PortfolioDependencySchema', () => {
  const validDependency = {
    id: 'dep-1',
    fromPrd: 'doc-1',
    toPrd: 'doc-2',
    type: 'blocks',
    confidence: 95,
    source: 'ai_detected',
    reason: 'API dependency',
    detectedAt: '2024-01-15T10:00:00.000Z',
  };

  it('should parse a valid dependency', () => {
    const result = PortfolioDependencySchema.parse(validDependency);
    expect(result.fromPrd).toBe('doc-1');
    expect(result.type).toBe('blocks');
  });

  it('should accept optional reason', () => {
    const { reason: _, ...withoutReason } = validDependency;
    const result = PortfolioDependencySchema.parse(withoutReason);
    expect(result.reason).toBeUndefined();
  });

  it('should reject invalid confidence range', () => {
    expect(() =>
      PortfolioDependencySchema.parse({ ...validDependency, confidence: 101 })
    ).toThrow();
  });
});

describe('RiskDistributionSchema', () => {
  it('should parse valid distribution', () => {
    const result = RiskDistributionSchema.parse({ low: 40, medium: 50, high: 10 });
    expect(result.low).toBe(40);
  });

  it('should reject negative values', () => {
    expect(() => RiskDistributionSchema.parse({ low: -1, medium: 50, high: 10 })).toThrow();
  });
});

describe('HorizonDistributionSchema', () => {
  it('should parse valid distribution', () => {
    const result = HorizonDistributionSchema.parse({ h1: 45, h2: 40, h3: 15 });
    expect(result.h1).toBe(45);
  });

  it('should reject values over 100', () => {
    expect(() => HorizonDistributionSchema.parse({ h1: 101, h2: 0, h3: 0 })).toThrow();
  });
});

describe('PortfolioHealthSchema', () => {
  const validHealth = {
    totalPrds: 100,
    activePrds: 25,
    approvedPrds: 35,
    draftPrds: 40,
    stalePrds: ['doc-1', 'doc-2'],
    avgReadiness: 67,
    prdsWithBlockers: 8,
    missingMetrics: 15,
    unalignedPrds: ['doc-3'],
    bottleneckTeams: ['Platform'],
    riskDistribution: { low: 42, medium: 58, high: 0 },
    horizonDistribution: { h1: 45, h2: 41, h3: 14 },
    lastAnalyzed: '2024-01-15T10:00:00.000Z',
  };

  it('should parse valid health metrics', () => {
    const result = PortfolioHealthSchema.parse(validHealth);
    expect(result.totalPrds).toBe(100);
    expect(result.stalePrds).toContain('doc-1');
  });

  it('should reject negative counts', () => {
    expect(() => PortfolioHealthSchema.parse({ ...validHealth, totalPrds: -1 })).toThrow();
  });

  it('should reject invalid readiness range', () => {
    expect(() => PortfolioHealthSchema.parse({ ...validHealth, avgReadiness: 101 })).toThrow();
  });
});

describe('ThemeClusterSchema', () => {
  it('should parse valid theme cluster', () => {
    const cluster = {
      id: 'theme-1',
      name: 'Mobile Experience',
      documentIds: ['doc-1', 'doc-2', 'doc-3'],
    };
    const result = ThemeClusterSchema.parse(cluster);
    expect(result.name).toBe('Mobile Experience');
    expect(result.documentIds.length).toBe(3);
  });

  it('should accept optional centroid', () => {
    const cluster = {
      id: 'theme-1',
      name: 'Mobile Experience',
      documentIds: ['doc-1'],
      centroid: [0.1, 0.2, 0.3],
    };
    const result = ThemeClusterSchema.parse(cluster);
    expect(result.centroid).toEqual([0.1, 0.2, 0.3]);
  });
});

describe('OKRSchema', () => {
  it('should parse valid OKR', () => {
    const okr = {
      id: 'okr-1',
      objective: 'Increase customer engagement',
      keyResults: ['Improve NPS by 10 points', 'Increase DAU by 20%'],
    };
    const result = OKRSchema.parse(okr);
    expect(result.objective).toBe('Increase customer engagement');
    expect(result.keyResults.length).toBe(2);
  });
});

describe('PortfolioSchema', () => {
  const validPortfolio = {
    id: 'portfolio-1',
    name: 'Q1 2024 Initiatives',
    description: 'All PRDs for Q1',
    documents: ['doc-1', 'doc-2', 'doc-3'],
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
  };

  it('should parse a valid portfolio', () => {
    const result = PortfolioSchema.parse(validPortfolio);
    expect(result.id).toBe('portfolio-1');
    expect(result.name).toBe('Q1 2024 Initiatives');
    expect(result.documents.length).toBe(3);
  });

  it('should accept optional fields', () => {
    const full = {
      ...validPortfolio,
      scoringFramework: 'rice',
      themes: [{ id: 'theme-1', name: 'Mobile', documentIds: ['doc-1'] }],
      rankedBacklog: ['doc-2', 'doc-1', 'doc-3'],
    };
    const result = PortfolioSchema.parse(full);
    expect(result.scoringFramework).toBe('rice');
    expect(result.themes?.length).toBe(1);
  });

  it('should reject missing required fields', () => {
    const { id: _, ...withoutId } = validPortfolio;
    expect(() => PortfolioSchema.parse(withoutId)).toThrow();
  });

  it('should reject empty name', () => {
    expect(() => PortfolioSchema.parse({ ...validPortfolio, name: '' })).toThrow();
  });
});

describe('DuplicatePairSchema', () => {
  it('should parse valid duplicate pair', () => {
    const pair = {
      prd1: 'doc-1',
      prd2: 'doc-2',
      similarity: 0.94,
      recommendation: 'merge',
    };
    const result = DuplicatePairSchema.parse(pair);
    expect(result.similarity).toBe(0.94);
    expect(result.recommendation).toBe('merge');
  });

  it('should reject invalid similarity range', () => {
    expect(() =>
      DuplicatePairSchema.parse({ prd1: 'a', prd2: 'b', similarity: 1.5, recommendation: 'merge' })
    ).toThrow();
    expect(() =>
      DuplicatePairSchema.parse({ prd1: 'a', prd2: 'b', similarity: -0.1, recommendation: 'merge' })
    ).toThrow();
  });

  it('should reject invalid recommendation', () => {
    expect(() =>
      DuplicatePairSchema.parse({ prd1: 'a', prd2: 'b', similarity: 0.9, recommendation: 'delete' })
    ).toThrow();
  });
});
