import { z } from 'zod';

// Scoring framework types
export const ScoringFrameworkSchema = z.enum(['ice', 'rice', 'wsjf', 'okr_alignment']);
export type ScoringFramework = z.infer<typeof ScoringFrameworkSchema>;

// Dependency types between PRDs
export const DependencyTypeSchema = z.enum(['blocks', 'informs', 'shared_resource']);
export type DependencyType = z.infer<typeof DependencyTypeSchema>;

// Source of dependency detection
export const DependencySourceSchema = z.enum(['explicit', 'ai_detected']);
export type DependencySource = z.infer<typeof DependencySourceSchema>;

// Priority score for a single PRD
export const PriorityScoreSchema = z.object({
  documentId: z.string().min(1),
  framework: ScoringFrameworkSchema,

  // RICE/ICE components
  reach: z.number().min(0).optional(),
  impact: z.number().min(0).max(10).optional(),
  confidence: z.number().min(0).max(100).optional(),
  effort: z.number().min(0).optional(),
  ease: z.number().min(0).max(10).optional(),

  // WSJF components
  userValue: z.number().min(1).max(10).optional(),
  timeCriticality: z.number().min(1).max(10).optional(),
  riskReduction: z.number().min(1).max(10).optional(),
  jobSize: z.number().min(1).max(10).optional(),

  // Computed score
  score: z.number(),

  // AI confidence in the score
  aiConfidence: z.number().min(0).max(100).optional(),

  // When scored
  scoredAt: z.string().datetime(),
});

export type PriorityScore = z.infer<typeof PriorityScoreSchema>;

// Dependency between two PRDs
export const PortfolioDependencySchema = z.object({
  id: z.string().min(1),
  fromPrd: z.string().min(1),
  toPrd: z.string().min(1),
  type: DependencyTypeSchema,
  confidence: z.number().min(0).max(100),
  source: DependencySourceSchema,
  reason: z.string().optional(),
  detectedAt: z.string().datetime(),
});

export type PortfolioDependency = z.infer<typeof PortfolioDependencySchema>;

// Risk distribution across portfolio
export const RiskDistributionSchema = z.object({
  low: z.number().int().min(0),
  medium: z.number().int().min(0),
  high: z.number().int().min(0),
});

export type RiskDistribution = z.infer<typeof RiskDistributionSchema>;

// Horizon distribution (H1/H2/H3)
export const HorizonDistributionSchema = z.object({
  h1: z.number().min(0).max(100), // Now (percentage)
  h2: z.number().min(0).max(100), // Next (percentage)
  h3: z.number().min(0).max(100), // Future (percentage)
});

export type HorizonDistribution = z.infer<typeof HorizonDistributionSchema>;

// Portfolio health metrics
export const PortfolioHealthSchema = z.object({
  totalPrds: z.number().int().min(0),
  activePrds: z.number().int().min(0),
  approvedPrds: z.number().int().min(0),
  draftPrds: z.number().int().min(0),
  stalePrds: z.array(z.string()), // PRD IDs not updated in 90+ days
  avgReadiness: z.number().min(0).max(100),
  prdsWithBlockers: z.number().int().min(0),
  missingMetrics: z.number().int().min(0), // PRDs without success metrics
  unalignedPrds: z.array(z.string()), // PRDs not aligned to any OKR
  bottleneckTeams: z.array(z.string()), // Teams blocking multiple PRDs
  riskDistribution: RiskDistributionSchema,
  horizonDistribution: HorizonDistributionSchema,
  lastAnalyzed: z.string().datetime(),
});

export type PortfolioHealth = z.infer<typeof PortfolioHealthSchema>;

// Theme cluster
export const ThemeClusterSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1), // 2-3 word theme name
  documentIds: z.array(z.string()),
  centroid: z.array(z.number()).optional(), // Embedding centroid
});

export type ThemeCluster = z.infer<typeof ThemeClusterSchema>;

// OKR for alignment scoring
export const OKRSchema = z.object({
  id: z.string().min(1),
  objective: z.string().min(1),
  keyResults: z.array(z.string()),
});

export type OKR = z.infer<typeof OKRSchema>;

// Portfolio schema
export const PortfolioSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),

  // Documents in portfolio
  documents: z.array(z.string()), // Document IDs

  // Clustering
  themes: z.array(ThemeClusterSchema).optional(),
  themeEmbeddingsUpdatedAt: z.string().datetime().optional(),

  // Prioritization
  scoringFramework: ScoringFrameworkSchema.optional(),
  scores: z.array(PriorityScoreSchema).optional(),
  rankedBacklog: z.array(z.string()).optional(), // Ordered PRD IDs

  // Dependencies
  dependencies: z.array(PortfolioDependencySchema).optional(),

  // Strategic alignment
  okrs: z.array(OKRSchema).optional(),
  alignmentScores: z.record(z.string(), z.record(z.string(), z.number())).optional(), // PRD ID -> OKR ID -> score

  // Health
  health: PortfolioHealthSchema.optional(),

  // Metadata
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Portfolio = z.infer<typeof PortfolioSchema>;

// Duplicate detection result
export const DuplicatePairSchema = z.object({
  prd1: z.string().min(1),
  prd2: z.string().min(1),
  similarity: z.number().min(0).max(1),
  recommendation: z.enum(['merge', 'review', 'ignore']),
});

export type DuplicatePair = z.infer<typeof DuplicatePairSchema>;
