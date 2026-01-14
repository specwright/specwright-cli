import type { Document, Template } from '../../models/index.js';
import type { LLMAdapter } from '../llm/adapter.js';
import { generateCoachingQuestions } from './clarity.js';
import { analyzeAllGaps, categorizeGapsBySeverity } from './gaps.js';
import type {
  CPODimension,
  CPOReview,
  DimensionScore,
  Gap,
  ImprovementSuggestion,
} from './types.js';

const DIMENSION_CHECKERS: Record<CPODimension, (doc: Document, template: Template) => number> = {
  problem_clarity: checkProblemClarity,
  strategic_fit: checkStrategicFit,
  solution_quality: checkSolutionQuality,
  scope_discipline: checkScopeDiscipline,
  measurability: checkMeasurability,
  risk_awareness: checkRiskAwareness,
  execution_readiness: checkExecutionReadiness,
};

const DIMENSION_LABELS: Record<CPODimension, string> = {
  problem_clarity: 'Problem Clarity',
  strategic_fit: 'Strategic Fit',
  solution_quality: 'Solution Quality',
  scope_discipline: 'Scope Discipline',
  measurability: 'Measurability',
  risk_awareness: 'Risk Awareness',
  execution_readiness: 'Execution Readiness',
};

export async function performCPOReview(
  document: Document,
  template: Template,
  llm?: LLMAdapter
): Promise<CPOReview> {
  const dimensions: DimensionScore[] = [];

  for (const [dimension, checker] of Object.entries(DIMENSION_CHECKERS)) {
    const score = checker(document, template);
    dimensions.push({
      dimension: dimension as CPODimension,
      score,
      maxScore: 10,
      feedback: generateDimensionFeedback(dimension as CPODimension, score, document),
    });
  }

  const gaps = analyzeAllGaps(document, template);
  const { blockers, suggestions, niceToHave } = categorizeGapsBySeverity(gaps);

  const improvements = await generateImprovements(document, blockers, llm);

  const coachingQuestions = generateCoachingQuestions(document);

  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score, 0) * (100 / (dimensions.length * 10))
  );

  const overallAssessment = generateOverallAssessment(overallScore, blockers, dimensions);

  const nextSteps = generateNextSteps(blockers, suggestions, overallScore);

  return {
    overallScore,
    maxScore: 100,
    overallAssessment,
    dimensions,
    blockers,
    suggestions,
    niceToHave,
    improvements,
    coachingQuestions: coachingQuestions.slice(0, 5),
    nextSteps,
  };
}

function checkProblemClarity(document: Document): number {
  const content = document.sections.problem || document.sections['problem-statement'] || '';
  if (!content) return 0;

  let score = 3;

  const wordCount = content.split(/\s+/).length;
  if (wordCount >= 50) score += 2;
  else if (wordCount >= 30) score += 1;

  if (/who|user|customer|audience/i.test(content)) score += 1;
  if (/evidence|research|data|survey|interview/i.test(content)) score += 2;
  if (/impact|cost|revenue|\$|%/i.test(content)) score += 2;

  return Math.min(10, score);
}

function checkStrategicFit(document: Document): number {
  const allContent = Object.values(document.sections).join(' ');
  let score = 3;

  if (/okr|objective|goal|strategy/i.test(allContent)) score += 2;
  if (/competitor|market|alternative/i.test(allContent)) score += 2;
  if (/roi|return|investment|value/i.test(allContent)) score += 2;
  if (/priority|roadmap|timeline/i.test(allContent)) score += 1;

  return Math.min(10, score);
}

function checkSolutionQuality(document: Document): number {
  const content = document.sections.solution || document.sections['proposed-solution'] || '';
  if (!content) return 0;

  let score = 3;

  const wordCount = content.split(/\s+/).length;
  if (wordCount >= 100) score += 2;
  else if (wordCount >= 50) score += 1;

  if (/approach|method|how/i.test(content)) score += 1;
  if (/component|feature|capability/i.test(content)) score += 2;
  if (/alternative|option|considered/i.test(content)) score += 2;

  return Math.min(10, score);
}

function checkScopeDiscipline(document: Document): number {
  let score = 3;

  const hasScope =
    !!document.sections.scope ||
    !!document.sections['in-scope'] ||
    !!document.sections['project-scope'];
  if (hasScope) score += 2;

  const hasNonGoals =
    !!document.sections['non-goals'] ||
    !!document.sections['out-of-scope'] ||
    !!document.sections.exclusions;
  if (hasNonGoals) score += 3;

  const allContent = Object.values(document.sections).join(' ');
  if (/phase|iteration|mvp|v1/i.test(allContent)) score += 2;

  return Math.min(10, score);
}

function checkMeasurability(document: Document): number {
  const content =
    document.sections.metrics ||
    document.sections['success-metrics'] ||
    document.sections.success ||
    '';
  if (!content) return 0;

  let score = 2;

  const hasNumbers = /\d+%|\d+\s*(ms|seconds|minutes|hours|days)|\$\d+|[0-9]+x/i.test(content);
  if (hasNumbers) score += 3;

  if (/baseline|current|from/i.test(content)) score += 2;
  if (/target|goal|to\s+\d/i.test(content)) score += 2;
  if (/measure|track|analytics/i.test(content)) score += 1;

  return Math.min(10, score);
}

function checkRiskAwareness(document: Document): number {
  const allContent = Object.values(document.sections).join(' ');
  let score = 3;

  if (/risk|assumption|constraint/i.test(allContent)) score += 2;
  if (/mitigation|fallback|rollback/i.test(allContent)) score += 2;
  if (/dependency|blocker|prerequisite/i.test(allContent)) score += 2;
  if (/fail|failure|worst case/i.test(allContent)) score += 1;

  return Math.min(10, score);
}

function checkExecutionReadiness(document: Document, template: Template): number {
  let score = 3;

  const requiredSections = template.sections.filter((s) => s.required !== false);
  const presentSections = requiredSections.filter((s) => {
    const content = document.sections[s.id];
    return content && content.trim().length > 20;
  });
  const completionRatio = presentSections.length / requiredSections.length;
  score += Math.round(completionRatio * 3);

  const allContent = Object.values(document.sections).join(' ');
  if (/acceptance|criteria|testable/i.test(allContent)) score += 2;
  if (/engineering|design|review/i.test(allContent)) score += 2;

  return Math.min(10, score);
}

function generateDimensionFeedback(
  dimension: CPODimension,
  score: number,
  _document: Document
): string {
  const label = DIMENSION_LABELS[dimension];

  if (score >= 8) {
    return `${label}: Strong foundation with clear evidence and specificity.`;
  }
  if (score >= 6) {
    return `${label}: Good progress, but could be strengthened with more detail.`;
  }
  if (score >= 4) {
    return `${label}: Needs improvement - add more specificity and supporting evidence.`;
  }
  return `${label}: Significant gaps - this area requires substantial development.`;
}

function generateOverallAssessment(
  score: number,
  blockers: Gap[],
  dimensions: DimensionScore[]
): string {
  const firstDim = dimensions[0];
  if (!firstDim) {
    return `This PRD is ${score}% ready. Unable to determine specific areas.`;
  }

  const weakest = dimensions.reduce((min, d) => (d.score < min.score ? d : min), firstDim);
  const strongest = dimensions.reduce((max, d) => (d.score > max.score ? d : max), firstDim);

  if (score >= 80) {
    return `This PRD is ${score}% ready. Strong overall with ${DIMENSION_LABELS[strongest.dimension]} as a highlight. Ready for stakeholder review.`;
  }
  if (score >= 60) {
    return `This PRD is ${score}% ready. Good foundation in ${DIMENSION_LABELS[strongest.dimension]}. ${DIMENSION_LABELS[weakest.dimension]} needs attention. ${blockers.length} blocker(s) to address.`;
  }
  if (score >= 40) {
    return `This PRD is ${score}% ready. ${DIMENSION_LABELS[weakest.dimension]} is the primary area for improvement. Address ${blockers.length} blocker(s) before proceeding.`;
  }
  return `This PRD is ${score}% ready and needs significant development. Focus on ${DIMENSION_LABELS[weakest.dimension]} first.`;
}

function generateNextSteps(blockers: Gap[], suggestions: Gap[], score: number): string[] {
  const steps: string[] = [];

  if (blockers.length > 0) {
    steps.push(`Fix ${blockers.length} blocker(s) before sharing with stakeholders`);
  }

  if (suggestions.length > 0) {
    steps.push(`Address ${suggestions.length} suggestion(s) to strengthen the document`);
  }

  if (score >= 70) {
    steps.push('Ready for engineering review once blockers are resolved');
  } else if (score >= 50) {
    steps.push('Consider a peer review before stakeholder presentation');
  } else {
    steps.push('Recommend another revision pass before seeking reviews');
  }

  return steps;
}

async function generateImprovements(
  document: Document,
  blockers: Gap[],
  _llm?: LLMAdapter
): Promise<ImprovementSuggestion[]> {
  const improvements: ImprovementSuggestion[] = [];

  for (const blocker of blockers.slice(0, 3)) {
    if (blocker.type === 'structural') {
      const content = document.sections[blocker.sectionId];
      if (content) {
        improvements.push({
          sectionId: blocker.sectionId,
          originalText: content.slice(0, 200),
          suggestedText: generateSuggestedFix(blocker),
          reason: blocker.issue,
          issues: [blocker.details],
        });
      }
    }
  }

  return improvements;
}

function generateSuggestedFix(gap: Gap): string {
  if (gap.type === 'structural') {
    if (gap.issue.includes('not quantified')) {
      return 'Add specific numbers: "Reduce [metric] from [current] to [target] within [timeframe]"';
    }
    if (gap.issue.includes('too brief')) {
      return 'Expand with: who has this problem, what evidence supports it, and what is the impact.';
    }
  }
  return `Address: ${gap.details}`;
}

export function formatCPOReview(review: CPOReview): string {
  const bar = (score: number, max: number) => {
    const filled = Math.round((score / max) * 10);
    return '█'.repeat(filled) + '░'.repeat(10 - filled);
  };

  let output = `
┌─────────────────────────────────────────────────────────────────┐
│ CPO REVIEW                                                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  OVERALL ASSESSMENT                                              │
│  ──────────────────                                              │
│  ${review.overallAssessment.slice(0, 60).padEnd(60)} │
│                                                                  │
│  SCORES                                                          │
│  ──────                                                          │`;

  for (const dim of review.dimensions) {
    const label = DIMENSION_LABELS[dim.dimension].padEnd(20);
    output += `\n│  ${label} ${bar(dim.score, dim.maxScore)} ${dim.score}/${dim.maxScore}  │`;
  }

  output += `\n│                                                                  │
│  ──────────────────────────────────────────────────────────────  │
│  OVERALL: ${review.overallScore}/${review.maxScore}                                                     │
│                                                                  │`;

  if (review.blockers.length > 0) {
    output +=
      '\n│  🛑 BLOCKERS (must fix before sharing)                           │\n│  ───────────────────────────────────────                         │';
    review.blockers.forEach((b, i) => {
      output += `\n│  ${i + 1}. ${b.issue.slice(0, 55).padEnd(55)} │`;
    });
    output += '\n│                                                                  │';
  }

  if (review.suggestions.length > 0) {
    output +=
      '\n│  ⚠️  SUGGESTIONS (would strengthen significantly)                │\n│  ────────────────────────────────────────────                    │';
    review.suggestions.forEach((s, i) => {
      output += `\n│  ${i + 1}. ${s.issue.slice(0, 55).padEnd(55)} │`;
    });
    output += '\n│                                                                  │';
  }

  if (review.nextSteps.length > 0) {
    output +=
      '\n│  NEXT STEPS                                                      │\n│  ──────────                                                      │';
    review.nextSteps.forEach((step, i) => {
      output += `\n│  ${i + 1}. ${step.slice(0, 55).padEnd(55)} │`;
    });
    output += '\n│                                                                  │';
  }

  output += '\n└─────────────────────────────────────────────────────────────────┘';

  return output;
}
