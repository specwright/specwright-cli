import type { Document, Template } from '../../models/index.js';
import type { Gap, GapSeverity, LogicalGap, StrategicGap, StructuralGap } from './types.js';

const QUALITY_THRESHOLDS: Record<string, number> = {
  problem_statement: 50,
  problem: 50,
  solution: 30,
  metrics: 20,
  requirements: 30,
};

const REQUIRED_CONCEPTS = {
  problem: ['user', 'pain', 'evidence', 'impact'],
  metrics: ['baseline', 'target', 'timeframe'],
  requirements: ['acceptance', 'criteria', 'must'],
};

const LOGICAL_GAP_PATTERNS: Array<{
  type: LogicalGap['gapType'];
  patterns: RegExp[];
  issue: string;
  severity: GapSeverity;
}> = [
  {
    type: 'missing_evidence',
    patterns: [
      /users want|users need|customers expect/i,
      /we believe|we think|we assume/i,
      /obviously|clearly|everyone knows/i,
    ],
    issue: 'Claims made without supporting evidence',
    severity: 'suggestion',
  },
  {
    type: 'circular_reasoning',
    patterns: [/success.*launch|success.*ship|success.*deliver/i, /metric.*complete|metric.*done/i],
    issue: 'Success defined as completing the work rather than measuring outcomes',
    severity: 'blocker',
  },
  {
    type: 'assumed_context',
    patterns: [/the dashboard|the system|the platform|the api/i, /our current|existing|legacy/i],
    issue: 'References to undefined systems or context',
    severity: 'suggestion',
  },
];

const STRATEGIC_CHECKLIST = [
  {
    gapType: 'business_case' as const,
    keywords: ['roi', 'revenue', 'cost', 'savings', 'okr', 'objective'],
    issue: 'Missing business case or ROI justification',
    question: 'What is the expected return on investment for this initiative?',
  },
  {
    gapType: 'market_context' as const,
    keywords: ['competitor', 'market', 'differentiator', 'alternative'],
    issue: 'Missing competitive or market context',
    question: 'How do competitors handle this? What makes our approach different?',
  },
  {
    gapType: 'risk_awareness' as const,
    keywords: ['risk', 'assumption', 'rollback', 'failure', 'fallback'],
    issue: 'Missing risk assessment or mitigation strategy',
    question: 'What could go wrong and how would we handle it?',
  },
];

export function analyzeStructuralGaps(document: Document, template: Template): StructuralGap[] {
  const gaps: StructuralGap[] = [];

  const requiredSections = template.sections.filter((s) => s.required !== false);

  for (const section of requiredSections) {
    const content = document.sections[section.id];

    if (!content || content.trim().length === 0) {
      gaps.push({
        type: 'structural',
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Missing required section: ${section.title}`,
        details: `The ${section.title} section is required but not present in the document.`,
        severity: 'blocker',
      });
      continue;
    }

    const wordCount = content.trim().split(/\s+/).length;

    const sectionKey = section.id.toLowerCase().replace(/-/g, '_');
    const threshold = QUALITY_THRESHOLDS[sectionKey] ?? 20;

    if (wordCount < threshold) {
      gaps.push({
        type: 'structural',
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Section too brief: ${section.title}`,
        details: `The ${section.title} section has only ${wordCount} words. Consider expanding to at least ${threshold} words.`,
        severity: 'suggestion',
      });
    }

    const requiredConcepts = REQUIRED_CONCEPTS[sectionKey as keyof typeof REQUIRED_CONCEPTS];
    if (requiredConcepts) {
      const contentLower = content.toLowerCase();
      const missingConcepts = requiredConcepts.filter(
        (concept) => !contentLower.includes(concept.toLowerCase())
      );

      if (missingConcepts.length > 0) {
        gaps.push({
          type: 'structural',
          sectionId: section.id,
          sectionTitle: section.title,
          issue: `Missing key concepts in ${section.title}`,
          details: `Consider addressing: ${missingConcepts.join(', ')}`,
          severity: 'nice_to_have',
        });
      }
    }
  }

  const metricsSection =
    document.sections.metrics || document.sections['success-metrics'] || document.sections.success;

  if (metricsSection) {
    const metricPatterns = [/\d+%/, /\d+\s*(ms|seconds|minutes|hours|days)/, /\$\d+/, /[0-9]+x/];
    const hasQuantifiedMetrics = metricPatterns.some((p) => p.test(metricsSection));

    if (!hasQuantifiedMetrics) {
      gaps.push({
        type: 'structural',
        sectionId: 'metrics',
        sectionTitle: 'Success Metrics',
        issue: 'Success metrics are not quantified',
        details:
          'Metrics should include specific numbers, percentages, or measurable targets. Example: "Reduce load time from 3s to under 1s"',
        severity: 'blocker',
      });
    }
  }

  return gaps;
}

export function analyzeLogicalGaps(document: Document): LogicalGap[] {
  const gaps: LogicalGap[] = [];
  const allContent = Object.values(document.sections).join('\n');

  for (const pattern of LOGICAL_GAP_PATTERNS) {
    const matches = pattern.patterns.filter((p) => p.test(allContent));
    if (matches.length > 0) {
      const affectedSections = Object.entries(document.sections)
        .filter(([, content]) => pattern.patterns.some((p) => p.test(content)))
        .map(([id]) => id);

      gaps.push({
        type: 'logical',
        gapType: pattern.type,
        issue: pattern.issue,
        details: `Found ${matches.length} instance(s) in the document that may indicate ${pattern.type.replace(/_/g, ' ')}.`,
        affectedSections,
        severity: pattern.severity,
      });
    }
  }

  const problemContent = document.sections.problem || document.sections['problem-statement'] || '';
  const solutionContent =
    document.sections.solution || document.sections['proposed-solution'] || '';

  if (problemContent && solutionContent) {
    const problemKeywords = extractKeywords(problemContent);
    const solutionKeywords = extractKeywords(solutionContent);

    const overlap = problemKeywords.filter((k) => solutionKeywords.includes(k));
    const overlapRatio = problemKeywords.length > 0 ? overlap.length / problemKeywords.length : 0;

    if (overlapRatio < 0.2 && problemKeywords.length > 3) {
      gaps.push({
        type: 'logical',
        gapType: 'problem_solution_mismatch',
        issue: 'Problem and solution may not be aligned',
        details:
          'The solution section does not reference key concepts from the problem statement. Ensure the solution directly addresses the stated problem.',
        affectedSections: ['problem', 'solution'],
        severity: 'suggestion',
      });
    }
  }

  const requirementsContent = document.sections.requirements || document.sections.scope || '';
  if (problemContent && requirementsContent) {
    const reqKeywords = extractKeywords(requirementsContent);
    const problemKeywords = extractKeywords(problemContent);

    const novelReqs = reqKeywords.filter(
      (k) => !problemKeywords.includes(k) && k.length > 5 && !isCommonWord(k)
    );

    if (novelReqs.length > reqKeywords.length * 0.5) {
      gaps.push({
        type: 'logical',
        gapType: 'scope_creep',
        issue: 'Requirements may exceed problem scope',
        details:
          'Many requirements reference concepts not mentioned in the problem statement. Verify all requirements are necessary to solve the stated problem.',
        affectedSections: ['problem', 'requirements'],
        severity: 'suggestion',
      });
    }
  }

  return gaps;
}

export function analyzeStrategicGaps(document: Document): StrategicGap[] {
  const gaps: StrategicGap[] = [];
  const allContent = Object.values(document.sections).join('\n').toLowerCase();

  for (const check of STRATEGIC_CHECKLIST) {
    const hasKeyword = check.keywords.some((k) => allContent.includes(k));

    if (!hasKeyword) {
      gaps.push({
        type: 'strategic',
        gapType: check.gapType,
        issue: check.issue,
        details: 'Consider addressing this to strengthen the strategic case for this initiative.',
        coachingQuestion: check.question,
        severity: 'suggestion',
      });
    }
  }

  const hasTimeline = /q[1-4]|quarter|month|week|sprint|roadmap/i.test(allContent);
  if (!hasTimeline) {
    gaps.push({
      type: 'strategic',
      gapType: 'business_case',
      issue: 'No timeline or urgency indicated',
      details:
        "Consider explaining why this needs to happen now versus later. What's the cost of delay?",
      coachingQuestion: "What happens if we don't do this for another 6 months?",
      severity: 'nice_to_have',
    });
  }

  return gaps;
}

export function analyzeAllGaps(document: Document, template: Template): Gap[] {
  const structural = analyzeStructuralGaps(document, template);
  const logical = analyzeLogicalGaps(document);
  const strategic = analyzeStrategicGaps(document);

  return [...structural, ...logical, ...strategic];
}

export function categorizeGapsBySeverity(gaps: Gap[]): {
  blockers: Gap[];
  suggestions: Gap[];
  niceToHave: Gap[];
} {
  return {
    blockers: gaps.filter((g) => g.severity === 'blocker').slice(0, 3),
    suggestions: gaps.filter((g) => g.severity === 'suggestion').slice(0, 3),
    niceToHave: gaps.filter((g) => g.severity === 'nice_to_have').slice(0, 3),
  };
}

function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);

  return [...new Set(words)].filter((w) => !isCommonWord(w));
}

function isCommonWord(word: string): boolean {
  const commonWords = new Set([
    'that',
    'this',
    'with',
    'from',
    'have',
    'will',
    'would',
    'could',
    'should',
    'been',
    'were',
    'they',
    'their',
    'there',
    'what',
    'when',
    'where',
    'which',
    'about',
    'into',
    'more',
    'some',
    'these',
    'than',
    'other',
    'such',
    'only',
    'also',
    'most',
    'need',
    'make',
    'like',
    'just',
    'over',
    'your',
    'very',
  ]);
  return commonWords.has(word);
}
