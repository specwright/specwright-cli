import type { Document, Template } from '../../models/index.js';
import type { LLMAdapter } from '../llm/adapter.js';
import { analyzeClarity, generateAIImprovements, generateCoachingQuestions } from './clarity.js';
import { formatCPOReview, performCPOReview } from './cpo-review.js';
import { analyzeAllGaps, analyzeStructuralGaps } from './gaps.js';
import type {
  AnalysisConfig,
  AnalysisEventHandler,
  DeepReviewResult,
  Gap,
  ImprovementSuggestion,
  QuickCheckResult,
  ReviewResult,
  TargetedReviewResult,
} from './types.js';

export type AnalysisEngineConfig = {
  llm?: LLMAdapter | undefined;
};

export class AnalysisEngine {
  private llm: LLMAdapter | undefined;
  private events: AnalysisEventHandler | undefined;

  constructor(config: AnalysisEngineConfig, events?: AnalysisEventHandler) {
    this.llm = config.llm;
    this.events = events;
  }

  async analyze(
    document: Document,
    template: Template,
    config: AnalysisConfig
  ): Promise<ReviewResult> {
    switch (config.mode) {
      case 'quick':
        return this.performQuickCheck(document, template);
      case 'deep':
        return this.performDeepReview(document, template);
      case 'targeted':
        return this.performTargetedReview(document, template, config.targetSection);
      default:
        return this.performQuickCheck(document, template);
    }
  }

  private async performQuickCheck(
    document: Document,
    template: Template
  ): Promise<QuickCheckResult> {
    this.events?.onPhaseStart?.('Quick Check');

    const gaps = analyzeAllGaps(document, template);

    const totalChecks = template.sections.filter((s) => s.required !== false).length + 5;
    const passedChecks = totalChecks - gaps.length;
    const readinessPercent = Math.max(0, Math.round((passedChecks / totalChecks) * 100));

    const summary = this.generateQuickSummary(gaps, readinessPercent);

    this.events?.onPhaseComplete?.('Quick Check');

    return {
      mode: 'quick',
      gapsFound: gaps.slice(0, 5),
      readinessPercent,
      summary,
    };
  }

  private async performDeepReview(
    document: Document,
    template: Template
  ): Promise<DeepReviewResult> {
    this.events?.onPhaseStart?.('Structural Analysis');
    this.events?.onProgress?.(1, 4);

    const cpoReview = await performCPOReview(document, template, this.llm);

    this.events?.onPhaseComplete?.('Structural Analysis');
    this.events?.onProgress?.(4, 4);

    return {
      mode: 'deep',
      cpoReview,
    };
  }

  private async performTargetedReview(
    document: Document,
    template: Template,
    targetSection?: string
  ): Promise<TargetedReviewResult> {
    const sectionId = targetSection ?? this.findWeakestSection(document, template);

    this.events?.onPhaseStart?.(`Analyzing ${sectionId}`);

    const sectionContent = document.sections[sectionId];
    if (!sectionContent) {
      return {
        mode: 'targeted',
        targetSection: sectionId,
        gaps: [
          {
            type: 'structural',
            sectionId,
            sectionTitle: sectionId,
            issue: `Section "${sectionId}" not found`,
            details: 'The targeted section does not exist in the document.',
            severity: 'blocker',
          },
        ],
        improvements: [],
        coachingQuestions: [],
      };
    }

    const gaps = analyzeStructuralGaps(
      { ...document, sections: { [sectionId]: sectionContent } },
      {
        ...template,
        sections: template.sections.filter((s) => s.id === sectionId),
      }
    );

    const improvements: ImprovementSuggestion[] = this.llm
      ? await generateAIImprovements(this.llm, document, sectionId)
      : [];

    const coachingQuestions = generateCoachingQuestions(document).filter(
      (q) => q.relatedSection === sectionId || !q.relatedSection
    );

    this.events?.onPhaseComplete?.(`Analyzing ${sectionId}`);

    return {
      mode: 'targeted',
      targetSection: sectionId,
      gaps,
      improvements: improvements.slice(0, 3),
      coachingQuestions: coachingQuestions.slice(0, 3),
    };
  }

  private generateQuickSummary(gaps: Gap[], readinessPercent: number): string {
    const blockerCount = gaps.filter((g) => g.severity === 'blocker').length;
    const suggestionCount = gaps.filter((g) => g.severity === 'suggestion').length;

    if (blockerCount === 0 && suggestionCount === 0) {
      return `✅ Document is ${readinessPercent}% ready. No critical gaps found.`;
    }

    if (blockerCount > 0) {
      return `⚠️ Document is ${readinessPercent}% ready. ${blockerCount} blocker(s) need attention.`;
    }

    return `📝 Document is ${readinessPercent}% ready. ${suggestionCount} suggestion(s) for improvement.`;
  }

  private findWeakestSection(document: Document, template: Template): string {
    const scores: Array<{ id: string; score: number }> = [];

    for (const section of template.sections) {
      const content = document.sections[section.id];
      if (!content) {
        return section.id;
      }

      const wordCount = content.split(/\s+/).length;
      const clarityAnalysis = analyzeClarity({
        ...document,
        sections: { [section.id]: content },
      });

      const score = wordCount * 0.5 + clarityAnalysis.overallClarityScore * 0.5;
      scores.push({ id: section.id, score });
    }

    scores.sort((a, b) => a.score - b.score);
    return scores[0]?.id ?? 'problem';
  }
}

export function formatReviewResult(result: ReviewResult): string {
  switch (result.mode) {
    case 'quick':
      return formatQuickCheck(result);
    case 'deep':
      return formatCPOReview(result.cpoReview);
    case 'targeted':
      return formatTargetedReview(result);
    default:
      return 'Unknown review mode';
  }
}

function formatQuickCheck(result: QuickCheckResult): string {
  let output = `
┌─────────────────────────────────────────────────────────────────┐
│ QUICK CHECK                                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ${result.summary.padEnd(60)} │
│                                                                  │`;

  if (result.gapsFound.length > 0) {
    output += '\n│  GAPS FOUND:                                                     │';
    for (const gap of result.gapsFound) {
      const icon = gap.severity === 'blocker' ? '🛑' : gap.severity === 'suggestion' ? '⚠️' : '💡';
      output += `\n│  ${icon} ${gap.issue.slice(0, 55).padEnd(55)} │`;
    }
  } else {
    output += '\n│  No critical gaps found.                                         │';
  }

  output += `\n│                                                                  │
└─────────────────────────────────────────────────────────────────┘`;

  return output;
}

function formatTargetedReview(result: TargetedReviewResult): string {
  let output = `
┌─────────────────────────────────────────────────────────────────┐
│ TARGETED REVIEW: ${result.targetSection.toUpperCase().padEnd(44)} │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │`;

  if (result.gaps.length > 0) {
    output += '\n│  ISSUES:                                                         │';
    for (const gap of result.gaps) {
      output += `\n│  • ${gap.issue.slice(0, 57).padEnd(57)} │`;
    }
  }

  if (result.improvements.length > 0) {
    output +=
      '\n│                                                                  │\n│  SUGGESTED IMPROVEMENTS:                                         │';
    for (const imp of result.improvements) {
      output += `\n│  • ${imp.reason.slice(0, 57).padEnd(57)} │`;
    }
  }

  if (result.coachingQuestions.length > 0) {
    output +=
      '\n│                                                                  │\n│  COACHING QUESTIONS:                                             │';
    for (const q of result.coachingQuestions) {
      output += `\n│  • ${q.question.slice(0, 57).padEnd(57)} │`;
    }
  }

  output += `\n│                                                                  │
└─────────────────────────────────────────────────────────────────┘`;

  return output;
}
