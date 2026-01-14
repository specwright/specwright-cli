import type { Document, Template } from '../../models/index.js';

export type ReadinessScore = {
  overall: number;
  breakdown: {
    completeness: ReadinessCategory;
    clarity: ReadinessCategory;
    validation: ReadinessCategory;
    approval: ReadinessCategory;
  };
  topActions: string[];
};

export type ReadinessCategory = {
  score: number;
  checks: ReadinessCheck[];
};

export type ReadinessCheck = {
  name: string;
  passed: boolean;
  warning?: boolean;
  details?: string;
};

const PLACEHOLDER_PATTERNS = [
  /\[TBD\]/i,
  /\[TODO\]/i,
  /\[PLACEHOLDER\]/i,
  /\[FILL IN\]/i,
  /\[INSERT\]/i,
  /lorem ipsum/i,
];

const AMBIGUOUS_PATTERNS = [
  /\bimprove\b(?!ment)/i,
  /\boptimize\b/i,
  /\benhance\b/i,
  /\buser[- ]friendly\b/i,
  /\bseamless\b/i,
  /\bintuitive\b/i,
  /\brobust\b/i,
  /\bscalable\b/i,
  /\befficient\b/i,
  /\bfast\b(?!er|\s+than)/i,
  /\bsimple\b/i,
  /\beasy\b/i,
];

function createCheck(
  name: string,
  passed: boolean,
  warning: boolean | undefined,
  details: string | undefined
): ReadinessCheck {
  const check: ReadinessCheck = { name, passed };
  if (warning !== undefined) {
    check.warning = warning;
  }
  if (details !== undefined) {
    check.details = details;
  }
  return check;
}

export function calculateReadinessScore(document: Document, template: Template): ReadinessScore {
  const completeness = calculateCompletenessScore(document, template);
  const clarity = calculateClarityScore(document);
  const validation = calculateValidationScore(document);
  const approval = calculateApprovalScore(document);

  const categoryWeights = {
    completeness: 0.35,
    clarity: 0.25,
    validation: 0.25,
    approval: 0.15,
  };

  const overall = Math.round(
    completeness.score * categoryWeights.completeness +
      clarity.score * categoryWeights.clarity +
      validation.score * categoryWeights.validation +
      approval.score * categoryWeights.approval
  );

  const topActions = generateTopActions({ completeness, clarity, validation, approval });

  return {
    overall,
    breakdown: { completeness, clarity, validation, approval },
    topActions,
  };
}

function calculateCompletenessScore(document: Document, template: Template): ReadinessCategory {
  const checks: ReadinessCheck[] = [];

  const requiredSections = template.sections.filter((s) => s.required !== false);
  const presentSections = new Set(Object.keys(document.sections));

  const allSectionsPresent = requiredSections.every((s) => presentSections.has(s.id));
  const missingSections = requiredSections
    .filter((s) => !presentSections.has(s.id))
    .map((s) => s.title)
    .join(', ');
  checks.push(
    createCheck(
      'All required sections present',
      allSectionsPresent,
      undefined,
      allSectionsPresent ? undefined : `Missing: ${missingSections}`
    )
  );

  const sectionsWithContent = Object.entries(document.sections).filter(
    ([, content]) => content.trim().length > 50
  );
  const hasSubstantialContent = sectionsWithContent.length >= requiredSections.length * 0.8;
  checks.push(
    createCheck(
      'Sections have substantial content',
      hasSubstantialContent,
      undefined,
      hasSubstantialContent
        ? undefined
        : `${sectionsWithContent.length}/${requiredSections.length} sections have content`
    )
  );

  const hasPlaceholders = Object.values(document.sections).some((content) =>
    PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(content))
  );
  checks.push(
    createCheck(
      'No placeholder text',
      !hasPlaceholders,
      undefined,
      hasPlaceholders ? 'Found placeholder text in document' : undefined
    )
  );

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, checks };
}

function calculateClarityScore(document: Document): ReadinessCategory {
  const checks: ReadinessCheck[] = [];
  const allContent = Object.values(document.sections).join('\n');

  const ambiguousMatches = AMBIGUOUS_PATTERNS.filter((pattern) => pattern.test(allContent));
  const hasAmbiguousLanguage = ambiguousMatches.length > 3;
  checks.push(
    createCheck(
      'No ambiguous language',
      !hasAmbiguousLanguage,
      ambiguousMatches.length > 0 && ambiguousMatches.length <= 3 ? true : undefined,
      hasAmbiguousLanguage ? `Found vague terms: ${ambiguousMatches.length} instances` : undefined
    )
  );

  const hasMetrics =
    /\d+%|\d+\s*(ms|seconds|minutes|hours|days)|\$\d+|[0-9]+x/i.test(allContent) ||
    /increase|decrease|reduce|grow/.test(allContent);
  checks.push(
    createCheck(
      'Success metrics are quantified',
      hasMetrics,
      undefined,
      hasMetrics ? undefined : 'No quantified metrics found'
    )
  );

  const hasAcceptanceCriteria = /acceptance criteria|given.*when.*then|must be able to/i.test(
    allContent
  );
  checks.push(
    createCheck(
      'Requirements have acceptance criteria',
      hasAcceptanceCriteria,
      !hasAcceptanceCriteria ? true : undefined,
      hasAcceptanceCriteria ? undefined : 'Consider adding acceptance criteria'
    )
  );

  const passedCount = checks.filter((c) => c.passed).length;
  const warningCount = checks.filter((c) => c.warning).length;
  const score = Math.round(((passedCount + warningCount * 0.5) / checks.length) * 100);

  return { score, checks };
}

function calculateValidationScore(document: Document): ReadinessCategory {
  const checks: ReadinessCheck[] = [];
  const allContent = Object.values(document.sections).join('\n');

  const hasEvidence = /research|survey|interview|data|analytics|feedback|user testing/i.test(
    allContent
  );
  checks.push(
    createCheck(
      'Problem validated with evidence',
      hasEvidence,
      !hasEvidence ? true : undefined,
      hasEvidence ? undefined : 'Consider adding validation evidence'
    )
  );

  const hasFeasibility = /technical.*review|engineering.*review|feasibility|tech.*assessment/i.test(
    allContent
  );
  checks.push(
    createCheck(
      'Technical feasibility considered',
      hasFeasibility,
      !hasFeasibility ? true : undefined,
      hasFeasibility ? undefined : 'Technical review pending'
    )
  );

  const hasStakeholders = /stakeholder|sponsor|owner|lead|reviewed by|approved by/i.test(
    allContent
  );
  checks.push(
    createCheck(
      'Stakeholder input captured',
      hasStakeholders,
      !hasStakeholders ? true : undefined,
      hasStakeholders ? undefined : 'Consider documenting stakeholder alignment'
    )
  );

  const passedCount = checks.filter((c) => c.passed).length;
  const warningCount = checks.filter((c) => c.warning && !c.passed).length;
  const score = Math.round(((passedCount + warningCount * 0.5) / checks.length) * 100);

  return { score, checks };
}

function calculateApprovalScore(document: Document): ReadinessCategory {
  const checks: ReadinessCheck[] = [];

  const isApprovedStatus = ['approved', 'in_development', 'launched'].includes(document.status);
  checks.push(
    createCheck(
      'Document approved',
      isApprovedStatus,
      undefined,
      isApprovedStatus ? undefined : `Status: ${document.status}`
    )
  );

  const hasReviewers = document.reviewers.length > 0;
  checks.push(
    createCheck(
      'Reviewers assigned',
      hasReviewers,
      undefined,
      hasReviewers ? `${document.reviewers.length} reviewer(s)` : 'No reviewers assigned'
    )
  );

  const isPastDraft = document.status !== 'draft';
  checks.push(
    createCheck(
      'Past draft stage',
      isPastDraft,
      undefined,
      isPastDraft ? undefined : 'Still in draft'
    )
  );

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, checks };
}

function generateTopActions(breakdown: ReadinessScore['breakdown']): string[] {
  const actions: string[] = [];

  for (const check of breakdown.completeness.checks) {
    if (!check.passed && check.details) {
      actions.push(`Complete: ${check.details}`);
    }
  }

  for (const check of breakdown.clarity.checks) {
    if (!check.passed && check.details) {
      actions.push(`Clarify: ${check.details}`);
    }
  }

  for (const check of breakdown.validation.checks) {
    if (!check.passed && !check.warning && check.details) {
      actions.push(`Validate: ${check.details}`);
    }
  }

  for (const check of breakdown.approval.checks) {
    if (!check.passed && check.details) {
      actions.push(`Approval: ${check.details}`);
    }
  }

  return actions.slice(0, 5);
}

export function formatReadinessScore(score: ReadinessScore): string {
  const bar = (pct: number) => {
    const filled = Math.round(pct / 5);
    return '█'.repeat(filled) + '░'.repeat(20 - filled);
  };

  const checkIcon = (check: ReadinessCheck) => {
    if (check.passed) return '✅';
    if (check.warning) return '⚠️';
    return '❌';
  };

  let output = `
┌─────────────────────────────────────────────────────────────────┐
│                    READINESS SCORE: ${String(score.overall).padStart(2)}/100                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ${bar(score.overall)} ${score.overall}%              │
│                                                                 │
│  BREAKDOWN:                                                     │
│                                                                 │`;

  const categories = [
    { name: 'Completeness', data: score.breakdown.completeness },
    { name: 'Clarity', data: score.breakdown.clarity },
    { name: 'Validation', data: score.breakdown.validation },
    { name: 'Approval Status', data: score.breakdown.approval },
  ];

  for (const cat of categories) {
    output += `\n│  ${cat.name.padEnd(20)} ${bar(cat.data.score)} ${String(cat.data.score).padStart(2)}%             │`;
    for (const check of cat.data.checks) {
      const icon = checkIcon(check);
      const detail = check.details ? ` (${check.details.slice(0, 25)})` : '';
      output += `\n│  ├─ ${(check.name + detail).padEnd(50).slice(0, 50)} ${icon}  │`;
    }
    output += '\n│                                                                 │';
  }

  if (score.topActions.length > 0) {
    output += '\n│  TOP ACTIONS TO IMPROVE:                                        │';
    score.topActions.forEach((action, i) => {
      output += `\n│  ${i + 1}. ${action.padEnd(56).slice(0, 56)} │`;
    });
    output += '\n│                                                                 │';
  }

  output += '\n└─────────────────────────────────────────────────────────────────┘';

  return output;
}
