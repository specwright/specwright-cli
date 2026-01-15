// Scoring framework implementations for PRD prioritization
// Implements ICE, RICE, WSJF, and OKR alignment scoring

import type { Document, OKR, PriorityScore, ScoringFramework } from '../../models/index.js';
import type { LLMAdapter } from '../llm/adapter.js';

export type ScoringInput = {
  document: Document;
  reach?: number; // RICE: Number of users affected
  impact?: number; // ICE/RICE: Impact score (1-10)
  confidence?: number; // ICE/RICE: Confidence percentage (0-100)
  effort?: number; // RICE: Effort in person-weeks
  ease?: number; // ICE: Ease score (1-10)
  userValue?: number; // WSJF: User/Business value (1-10)
  timeCriticality?: number; // WSJF: Time criticality (1-10)
  riskReduction?: number; // WSJF: Risk reduction/opportunity enablement (1-10)
  jobSize?: number; // WSJF: Job size (1-10, lower is smaller)
};

export type OKRScoringInput = {
  document: Document;
  okrs: OKR[];
};

/**
 * ICE Score = Impact x Confidence x Ease
 * Used for quick prioritization with minimal data
 */
export function scoreICE(input: ScoringInput): PriorityScore {
  const impact = input.impact ?? 5;
  const confidence = input.confidence ?? 50;
  const ease = input.ease ?? 5;

  // Normalize confidence to 0-10 scale for multiplication
  const normalizedConfidence = confidence / 10;

  // ICE score: multiply the three factors
  const score = impact * normalizedConfidence * ease;

  return {
    documentId: input.document.id,
    framework: 'ice',
    impact,
    confidence,
    ease,
    score,
    scoredAt: new Date().toISOString(),
  };
}

/**
 * RICE Score = (Reach x Impact x Confidence) / Effort
 * More comprehensive than ICE, includes reach and effort
 */
export function scoreRICE(input: ScoringInput): PriorityScore {
  const reach = input.reach ?? 100;
  const impact = input.impact ?? 5;
  const confidence = input.confidence ?? 50;
  const effort = input.effort ?? 4;

  // Normalize confidence to 0-1 scale
  const normalizedConfidence = confidence / 100;

  // RICE score: (Reach × Impact × Confidence) / Effort
  const score = (reach * impact * normalizedConfidence) / Math.max(effort, 0.5);

  return {
    documentId: input.document.id,
    framework: 'rice',
    reach,
    impact,
    confidence,
    effort,
    score: Math.round(score * 100) / 100,
    scoredAt: new Date().toISOString(),
  };
}

/**
 * WSJF Score = Cost of Delay / Job Size
 * Cost of Delay = User Value + Time Criticality + Risk Reduction
 * Used for SAFe environments and when time-to-market matters
 */
export function scoreWSJF(input: ScoringInput): PriorityScore {
  const userValue = input.userValue ?? 5;
  const timeCriticality = input.timeCriticality ?? 5;
  const riskReduction = input.riskReduction ?? 5;
  const jobSize = input.jobSize ?? 5;

  // Cost of Delay = sum of three components
  const costOfDelay = userValue + timeCriticality + riskReduction;

  // WSJF score: Cost of Delay / Job Size
  const score = costOfDelay / Math.max(jobSize, 1);

  return {
    documentId: input.document.id,
    framework: 'wsjf',
    userValue,
    timeCriticality,
    riskReduction,
    jobSize,
    score: Math.round(score * 100) / 100,
    scoredAt: new Date().toISOString(),
  };
}

/**
 * OKR Alignment Score
 * Scores how well a PRD aligns with given OKRs using AI analysis
 */
export async function scoreOKRAlignment(
  input: OKRScoringInput,
  llm: LLMAdapter
): Promise<PriorityScore> {
  if (input.okrs.length === 0) {
    return {
      documentId: input.document.id,
      framework: 'okr_alignment',
      score: 0,
      aiConfidence: 0,
      scoredAt: new Date().toISOString(),
    };
  }

  const prompt = buildOKRAlignmentPrompt(input.document, input.okrs);
  const result = await llm.complete(prompt);

  if (!result.success) {
    return {
      documentId: input.document.id,
      framework: 'okr_alignment',
      score: 0,
      aiConfidence: 0,
      scoredAt: new Date().toISOString(),
    };
  }

  const parsed = parseOKRAlignmentResponse(result.data.content);

  return {
    documentId: input.document.id,
    framework: 'okr_alignment',
    score: parsed.score,
    aiConfidence: parsed.confidence,
    scoredAt: new Date().toISOString(),
  };
}

function buildOKRAlignmentPrompt(doc: Document, okrs: OKR[]): string {
  const okrText = okrs
    .map((okr) => {
      const krs = okr.keyResults.map((kr) => `  - ${kr}`).join('\n');
      return `Objective: ${okr.objective}\nKey Results:\n${krs}`;
    })
    .join('\n\n');

  const problem = doc.sections.problem ?? doc.sections.problem_statement ?? '';
  const solution = doc.sections.solution ?? doc.sections.solution_approach ?? '';
  const metrics = doc.sections.success_metrics ?? doc.sections.metrics ?? '';

  return `Analyze how well this PRD aligns with the company OKRs.

PRD: ${doc.title}
Problem: ${problem.slice(0, 500)}
Solution: ${solution.slice(0, 500)}
Metrics: ${metrics.slice(0, 300)}

Company OKRs:
${okrText}

Provide an alignment score (0-100) and confidence level (0-100).
Format your response as:
ALIGNMENT_SCORE: [score]
CONFIDENCE: [confidence]
REASONING: [brief explanation]`;
}

function parseOKRAlignmentResponse(response: string): { score: number; confidence: number } {
  const scoreMatch = response.match(/ALIGNMENT_SCORE:\s*(\d+)/i);
  const confidenceMatch = response.match(/CONFIDENCE:\s*(\d+)/i);

  const score = scoreMatch
    ? Math.min(100, Math.max(0, Number.parseInt(scoreMatch[1] ?? '0', 10)))
    : 0;
  const confidence = confidenceMatch
    ? Math.min(100, Math.max(0, Number.parseInt(confidenceMatch[1] ?? '0', 10)))
    : 0;

  return { score, confidence };
}

/**
 * Score a document with a specific framework
 */
export function scoreDocument(input: ScoringInput, framework: ScoringFramework): PriorityScore {
  switch (framework) {
    case 'ice':
      return scoreICE(input);
    case 'rice':
      return scoreRICE(input);
    case 'wsjf':
      return scoreWSJF(input);
    case 'okr_alignment':
      throw new Error('OKR alignment requires LLM - use scoreOKRAlignment instead');
  }
}

/**
 * AI-assisted prediction of scoring factors
 * Extracts likely values from document content
 */
export async function predictScoringFactors(
  doc: Document,
  llm: LLMAdapter
): Promise<Partial<ScoringInput>> {
  const problem = doc.sections.problem ?? doc.sections.problem_statement ?? '';
  const solution = doc.sections.solution ?? doc.sections.solution_approach ?? '';
  const metrics = doc.sections.success_metrics ?? doc.sections.metrics ?? '';

  const prompt = `Analyze this PRD and estimate scoring factors for prioritization.

PRD: ${doc.title}
Problem: ${problem.slice(0, 500)}
Solution: ${solution.slice(0, 500)}
Metrics: ${metrics.slice(0, 300)}

Estimate these factors:
- REACH: Number of users affected (estimate, e.g., 1000, 10000, 100000)
- IMPACT: Impact on those users (1-10, where 10 is massive impact)
- CONFIDENCE: How confident you are in these estimates (0-100%)
- EFFORT: Engineering effort in person-weeks (1-52)
- USER_VALUE: Business/user value (1-10)
- TIME_CRITICALITY: Urgency of delivery (1-10)
- RISK_REDUCTION: Risk mitigation or opportunity enablement (1-10)
- JOB_SIZE: Relative size of work (1-10, where 10 is very large)

Format each as: FACTOR: value`;

  const result = await llm.complete(prompt);

  if (!result.success) {
    return { document: doc };
  }

  const response = result.data.content;

  const extractNumber = (pattern: RegExp, defaultVal: number): number => {
    const match = response.match(pattern);
    if (!match?.[1]) return defaultVal;
    const num = Number.parseFloat(match[1]);
    return Number.isNaN(num) ? defaultVal : num;
  };

  return {
    document: doc,
    reach: extractNumber(/REACH:\s*(\d+)/i, 100),
    impact: Math.min(10, Math.max(1, extractNumber(/IMPACT:\s*(\d+)/i, 5))),
    confidence: Math.min(100, Math.max(0, extractNumber(/CONFIDENCE:\s*(\d+)/i, 50))),
    effort: Math.max(0.5, extractNumber(/EFFORT:\s*(\d+(?:\.\d+)?)/i, 4)),
    ease: Math.min(10, Math.max(1, 11 - Math.ceil(extractNumber(/EFFORT:\s*(\d+)/i, 5) / 5))), // Derive ease from effort
    userValue: Math.min(10, Math.max(1, extractNumber(/USER_VALUE:\s*(\d+)/i, 5))),
    timeCriticality: Math.min(10, Math.max(1, extractNumber(/TIME_CRITICALITY:\s*(\d+)/i, 5))),
    riskReduction: Math.min(10, Math.max(1, extractNumber(/RISK_REDUCTION:\s*(\d+)/i, 5))),
    jobSize: Math.min(10, Math.max(1, extractNumber(/JOB_SIZE:\s*(\d+)/i, 5))),
  };
}

/**
 * Tiered prioritization: ICE filter -> OKR alignment -> WSJF deep score
 */
export async function tieredPrioritization(
  documents: Document[],
  okrs: OKR[],
  llm: LLMAdapter,
  options: {
    iceThreshold?: number; // Minimum ICE score to proceed (default: 20)
    topN?: number; // Number of top docs to deep score (default: 10)
  } = {}
): Promise<PriorityScore[]> {
  const { iceThreshold = 20, topN = 10 } = options;
  const scores: PriorityScore[] = [];

  // Phase 1: Quick ICE scoring
  const iceScores: Array<{ doc: Document; score: PriorityScore }> = [];
  for (const doc of documents) {
    const factors = await predictScoringFactors(doc, llm);
    const iceScore = scoreICE({ ...factors, document: doc });
    iceScores.push({ doc, score: iceScore });
    scores.push(iceScore);
  }

  // Filter by ICE threshold
  const qualified = iceScores
    .filter((item) => item.score.score >= iceThreshold)
    .sort((a, b) => b.score.score - a.score.score)
    .slice(0, topN);

  // Phase 2: OKR alignment for qualified docs
  if (okrs.length > 0) {
    for (const { doc } of qualified) {
      const okrScore = await scoreOKRAlignment({ document: doc, okrs }, llm);
      scores.push(okrScore);
    }
  }

  // Phase 3: WSJF for top candidates
  for (const { doc } of qualified) {
    const factors = await predictScoringFactors(doc, llm);
    const wsjfScore = scoreWSJF({ ...factors, document: doc });
    scores.push(wsjfScore);
  }

  return scores;
}
