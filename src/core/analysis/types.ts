import type { Document, Template } from '../../models/index.js';

export type ReviewMode = 'quick' | 'deep' | 'targeted';

export type ReviewAudience = 'general' | 'engineering' | 'design' | 'executive' | 'stakeholder';

export type GapSeverity = 'blocker' | 'suggestion' | 'nice_to_have';

export type GapCategory = 'structural' | 'logical' | 'strategic';

export type StructuralGap = {
  type: 'structural';
  sectionId: string;
  sectionTitle: string;
  issue: string;
  details: string;
  severity: GapSeverity;
};

export type LogicalGap = {
  type: 'logical';
  gapType:
    | 'problem_solution_mismatch'
    | 'missing_evidence'
    | 'assumed_context'
    | 'circular_reasoning'
    | 'scope_creep';
  issue: string;
  details: string;
  affectedSections: string[];
  severity: GapSeverity;
};

export type StrategicGap = {
  type: 'strategic';
  gapType: 'business_case' | 'market_context' | 'risk_awareness';
  issue: string;
  details: string;
  coachingQuestion: string;
  severity: GapSeverity;
};

export type Gap = StructuralGap | LogicalGap | StrategicGap;

export type ImprovementSuggestion = {
  sectionId: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  issues: string[];
};

export type CoachingQuestion = {
  question: string;
  category:
    | 'problem_validation'
    | 'solution_validation'
    | 'success_validation'
    | 'stakeholder_prep';
  relatedSection?: string | undefined;
};

export type CPODimension =
  | 'problem_clarity'
  | 'strategic_fit'
  | 'solution_quality'
  | 'scope_discipline'
  | 'measurability'
  | 'risk_awareness'
  | 'execution_readiness';

export type DimensionScore = {
  dimension: CPODimension;
  score: number;
  maxScore: number;
  feedback: string;
};

export type CPOReview = {
  overallScore: number;
  maxScore: number;
  overallAssessment: string;
  dimensions: DimensionScore[];
  blockers: Gap[];
  suggestions: Gap[];
  niceToHave: Gap[];
  improvements: ImprovementSuggestion[];
  coachingQuestions: CoachingQuestion[];
  nextSteps: string[];
};

export type QuickCheckResult = {
  mode: 'quick';
  gapsFound: Gap[];
  readinessPercent: number;
  summary: string;
};

export type DeepReviewResult = {
  mode: 'deep';
  cpoReview: CPOReview;
};

export type TargetedReviewResult = {
  mode: 'targeted';
  targetSection: string;
  gaps: Gap[];
  improvements: ImprovementSuggestion[];
  coachingQuestions: CoachingQuestion[];
};

export type ReviewResult = QuickCheckResult | DeepReviewResult | TargetedReviewResult;

export type AnalysisConfig = {
  mode: ReviewMode;
  audience?: ReviewAudience | undefined;
  targetSection?: string | undefined;
};

export type AnalysisEventHandler = {
  onPhaseStart?: ((phase: string) => void) | undefined;
  onPhaseComplete?: ((phase: string) => void) | undefined;
  onGapFound?: ((gap: Gap) => void) | undefined;
  onProgress?: ((current: number, total: number) => void) | undefined;
  onError?: ((error: Error, phase: string) => void) | undefined;
};

export type AnalysisInput = {
  document: Document;
  template: Template;
  config: AnalysisConfig;
};
