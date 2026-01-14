import type { Document } from '../../models/index.js';
import type { LLMAdapter } from '../llm/adapter.js';
import type { CoachingQuestion, ImprovementSuggestion } from './types.js';

const AMBIGUOUS_TERMS = [
  { term: 'improve', suggestion: 'Specify what metric improves and by how much' },
  { term: 'optimize', suggestion: 'Define the optimization target and success criteria' },
  { term: 'enhance', suggestion: 'Describe the specific enhancement and measurable outcome' },
  { term: 'user-friendly', suggestion: 'Define specific usability metrics or behaviors' },
  { term: 'seamless', suggestion: 'Describe the specific experience or flow' },
  { term: 'intuitive', suggestion: 'Define what makes it intuitive or how to measure it' },
  { term: 'robust', suggestion: 'Specify reliability requirements (uptime, error rates)' },
  { term: 'scalable', suggestion: 'Define scale targets (users, requests, data volume)' },
  { term: 'efficient', suggestion: 'Quantify efficiency gains (time, cost, resources)' },
  { term: 'fast', suggestion: 'Specify latency requirements in milliseconds' },
  { term: 'simple', suggestion: 'Describe the simplification or complexity reduction' },
  { term: 'easy', suggestion: 'Define ease of use metrics or reduced steps' },
  { term: 'better', suggestion: 'Quantify the improvement compared to current state' },
  { term: 'soon', suggestion: 'Provide specific dates or sprint targets' },
  { term: 'many', suggestion: 'Provide specific numbers or ranges' },
  { term: 'few', suggestion: 'Provide specific numbers or ranges' },
];

const COACHING_QUESTION_TEMPLATES: Record<CoachingQuestion['category'], string[]> = {
  problem_validation: [
    'If this problem disappeared tomorrow, who would notice first?',
    "What's the worst case if we don't solve this for another year?",
    'How do users solve this problem today? What workaround do they use?',
    'Is this a problem for all users or a specific segment?',
  ],
  solution_validation: [
    'What is the simplest version of this that would still solve the problem?',
    'What alternatives did you consider and reject? Why?',
    'If you had half the resources, what would you cut?',
    'What assumption, if wrong, would tank this project?',
  ],
  success_validation: [
    'If we hit these metrics but users still complain, would we consider it successful?',
    'How long after launch until we know if this worked?',
    'What leading indicators would tell us we are on track?',
  ],
  stakeholder_prep: [
    'What is the first objection your engineering lead will raise?',
    "What question will your exec sponsor ask that you can't answer yet?",
    "If design pushes back on scope, what's your non-negotiable?",
  ],
};

export type ClarityAnalysis = {
  ambiguousTerms: Array<{
    term: string;
    occurrences: number;
    suggestion: string;
    locations: string[];
  }>;
  overallClarityScore: number;
  recommendations: string[];
};

export function analyzeClarity(document: Document): ClarityAnalysis {
  const ambiguousTerms: ClarityAnalysis['ambiguousTerms'] = [];

  for (const { term, suggestion } of AMBIGUOUS_TERMS) {
    const locations: string[] = [];
    let totalOccurrences = 0;

    for (const [sectionId, content] of Object.entries(document.sections)) {
      const regex = new RegExp(`\\b${term}\\b`, 'gi');
      const matches = content.match(regex);
      if (matches) {
        totalOccurrences += matches.length;
        locations.push(sectionId);
      }
    }

    if (totalOccurrences > 0) {
      ambiguousTerms.push({
        term,
        occurrences: totalOccurrences,
        suggestion,
        locations: [...new Set(locations)],
      });
    }
  }

  const totalAmbiguous = ambiguousTerms.reduce((sum, t) => sum + t.occurrences, 0);
  const totalWords = Object.values(document.sections).join(' ').split(/\s+/).length;

  const ambiguityRatio = totalWords > 0 ? totalAmbiguous / totalWords : 0;
  const overallClarityScore = Math.max(0, Math.round((1 - ambiguityRatio * 10) * 100));

  const recommendations: string[] = [];

  if (ambiguousTerms.length > 5) {
    recommendations.push(
      'Consider a clarity pass to replace vague terms with specific, measurable language.'
    );
  }

  const topAmbiguous = ambiguousTerms.slice(0, 3);
  for (const { term, suggestion } of topAmbiguous) {
    recommendations.push(`Replace "${term}" — ${suggestion}`);
  }

  return {
    ambiguousTerms,
    overallClarityScore,
    recommendations,
  };
}

export function generateCoachingQuestions(
  document: Document,
  category?: CoachingQuestion['category']
): CoachingQuestion[] {
  const questions: CoachingQuestion[] = [];
  const categories = category
    ? [category]
    : (Object.keys(COACHING_QUESTION_TEMPLATES) as CoachingQuestion['category'][]);

  for (const cat of categories) {
    const templates = COACHING_QUESTION_TEMPLATES[cat];
    const relatedSection = getRelatedSection(cat);

    const sectionContent = relatedSection ? document.sections[relatedSection] : undefined;
    const hasContent = sectionContent && sectionContent.trim().length > 50;

    const questionCount = hasContent ? 1 : 2;
    const selected = templates.slice(0, questionCount);

    for (const question of selected) {
      questions.push({
        question,
        category: cat,
        relatedSection,
      });
    }
  }

  return questions;
}

function getRelatedSection(category: CoachingQuestion['category']): string | undefined {
  switch (category) {
    case 'problem_validation':
      return 'problem';
    case 'solution_validation':
      return 'solution';
    case 'success_validation':
      return 'metrics';
    case 'stakeholder_prep':
      return undefined;
    default:
      return undefined;
  }
}

export async function generateAIImprovements(
  llm: LLMAdapter,
  document: Document,
  sectionId: string
): Promise<ImprovementSuggestion[]> {
  const content = document.sections[sectionId];
  if (!content || content.trim().length < 20) {
    return [];
  }

  const clarityAnalysis = analyzeClarity(document);
  const sectionAmbiguous = clarityAnalysis.ambiguousTerms.filter((t) =>
    t.locations.includes(sectionId)
  );

  if (sectionAmbiguous.length === 0) {
    return [];
  }

  const prompt = buildImprovementPrompt(sectionId, content, sectionAmbiguous);

  const response = await llm.chat([{ role: 'user', content: prompt }]);

  if (!response.success || !response.data) {
    return [];
  }

  return parseImprovementResponse(response.data.content, sectionId, content);
}

function buildImprovementPrompt(
  sectionId: string,
  content: string,
  ambiguousTerms: ClarityAnalysis['ambiguousTerms']
): string {
  const issues = ambiguousTerms.map((t) => `- "${t.term}": ${t.suggestion}`).join('\n');

  return `You are helping improve a PRD section. Rewrite the following to be more specific and measurable.

SECTION: ${sectionId}
CONTENT:
${content}

ISSUES TO ADDRESS:
${issues}

Provide a rewritten version that:
1. Replaces vague terms with specific, measurable language
2. Maintains the original intent
3. Is professional and concise

Format your response as:
REWRITE:
[Your improved version]

CHANGES:
[Brief bullet list of what you changed and why]`;
}

function parseImprovementResponse(
  response: string,
  sectionId: string,
  originalText: string
): ImprovementSuggestion[] {
  const rewriteMatch = response.match(/REWRITE:\s*([\s\S]*?)(?=CHANGES:|$)/i);
  const changesMatch = response.match(/CHANGES:\s*([\s\S]*?)$/i);

  const rewriteGroup = rewriteMatch?.[1];
  if (!rewriteGroup) {
    return [];
  }

  const suggestedText = rewriteGroup.trim();
  const changesGroup = changesMatch?.[1];
  const changesText = changesGroup ? changesGroup.trim() : '';

  const issues = changesText
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter((line) => line.length > 0);

  return [
    {
      sectionId,
      originalText: originalText.slice(0, 500),
      suggestedText: suggestedText.slice(0, 1000),
      reason: 'Improved clarity and specificity',
      issues: issues.slice(0, 5),
    },
  ];
}
