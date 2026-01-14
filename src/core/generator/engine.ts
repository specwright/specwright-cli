import type { Document, Template, TemplateSection } from '../../models/index.js';
import type { InterviewState } from '../interview/index.js';
import type { LLMAdapter } from '../llm/adapter.js';
import { SYSTEM_PROMPTS } from '../llm/prompts/system.js';
import {
  buildExpansionPrompt,
  buildSectionGenerationPrompt,
  getSectionGuidelines,
} from './prompts.js';
import { type ReadinessScore, calculateReadinessScore } from './readiness.js';

export type GeneratorConfig = {
  llm: LLMAdapter;
  expandBriefInputs: boolean;
  includeReadinessScore: boolean;
};

export type GenerationResult = {
  document: Document;
  readinessScore?: ReadinessScore;
};

export type GenerationProgress = {
  currentSection: string;
  completedSections: number;
  totalSections: number;
};

export type GeneratorEventHandler = {
  onSectionStart?: (sectionName: string) => void;
  onSectionComplete?: (sectionName: string, content: string) => void;
  onProgress?: (progress: GenerationProgress) => void;
  onError?: (error: Error, section: string) => void;
};

function generateDocumentId(): string {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export class GeneratorEngine {
  private readonly config: GeneratorConfig;
  private readonly events: GeneratorEventHandler;

  constructor(config: GeneratorConfig, events: GeneratorEventHandler = {}) {
    this.config = config;
    this.events = events;
  }

  async generate(
    template: Template,
    interviewState: InterviewState,
    authorId: string
  ): Promise<GenerationResult> {
    const sections: Record<string, string> = {};
    const completedSections: string[] = [];

    const sectionsToGenerate = template.sections.filter((s) => s.required !== false);
    const totalSections = sectionsToGenerate.length;

    for (const section of sectionsToGenerate) {
      this.events.onSectionStart?.(section.title);
      this.events.onProgress?.({
        currentSection: section.title,
        completedSections: completedSections.length,
        totalSections,
      });

      try {
        const content = await this.generateSection(section, template, interviewState, sections);

        sections[section.id] = content;
        completedSections.push(section.id);

        this.events.onSectionComplete?.(section.title, content);
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        this.events.onError?.(err, section.title);

        sections[section.id] = `[Error generating section: ${err.message}]`;
      }
    }

    const now = new Date().toISOString();
    const document: Document = {
      id: generateDocumentId(),
      title: this.extractTitle(interviewState, template),
      templateId: template.id,
      templateVersion: template.version,
      status: 'draft',
      authorId,
      sections,
      interviewResponses: this.extractInterviewResponses(interviewState),
      createdAt: now,
      updatedAt: now,
      version: 1,
      reviewers: [],
    };

    const result: GenerationResult = { document };

    if (this.config.includeReadinessScore) {
      result.readinessScore = calculateReadinessScore(document, template);
      document.readinessScore = result.readinessScore.overall;
      document.lastAnalyzed = now;
    }

    return result;
  }

  private async generateSection(
    section: TemplateSection,
    template: Template,
    interviewState: InterviewState,
    previousSections: Record<string, string>
  ): Promise<string> {
    const interviewContext = this.buildInterviewContext(section, template, interviewState);

    if (this.config.expandBriefInputs && interviewContext.length < 200) {
      return this.expandBriefInput(section, interviewContext);
    }

    const prompt = buildSectionGenerationPrompt({
      sectionName: section.title,
      interviewContext,
      sectionRequirements: section.description,
      previousSections: this.formatPreviousSections(previousSections),
      sectionSpecificGuidelines: getSectionGuidelines(section.id),
      outputFormat: this.getSectionOutputFormat(section),
    });

    const response = await this.config.llm.chat([
      { role: 'system', content: SYSTEM_PROMPTS.GENERATION },
      { role: 'user', content: prompt },
    ]);

    if (!response.success) {
      throw new Error(response.error.message);
    }

    return response.data.content;
  }

  private async expandBriefInput(section: TemplateSection, briefInput: string): Promise<string> {
    const prompt = buildExpansionPrompt(briefInput);

    const response = await this.config.llm.chat([
      { role: 'system', content: SYSTEM_PROMPTS.GENERATION },
      {
        role: 'user',
        content: `${prompt}\n\nThis is for the "${section.title}" section.`,
      },
    ]);

    if (!response.success) {
      return briefInput;
    }

    return response.data.content;
  }

  private buildInterviewContext(
    section: TemplateSection,
    template: Template,
    interviewState: InterviewState
  ): string {
    const relevantQuestions = template.interviewQuestions.filter(
      (q) => q.phase === this.sectionToPhase(section.id)
    );

    if (relevantQuestions.length === 0) {
      const allAnswers = interviewState.answers
        .filter((a) => !a.skipped && a.response)
        .map((a) => {
          const question = template.interviewQuestions.find((q) => q.id === a.questionId);
          return `Q: ${question?.question ?? a.questionId}\nA: ${this.formatResponse(a.response)}`;
        });

      return allAnswers.join('\n\n');
    }

    const contextParts: string[] = [];

    for (const question of relevantQuestions) {
      const answer = interviewState.answers.find((a) => a.questionId === question.id);
      if (answer && !answer.skipped && answer.response) {
        contextParts.push(`Q: ${question.question}\nA: ${this.formatResponse(answer.response)}`);
      }
    }

    return contextParts.join('\n\n');
  }

  private sectionToPhase(sectionId: string): string {
    const phaseMap: Record<string, string> = {
      'problem-statement': 'problem',
      problem: 'problem',
      background: 'context',
      context: 'context',
      solution: 'solution',
      'proposed-solution': 'solution',
      requirements: 'solution',
      'success-metrics': 'success',
      metrics: 'success',
      risks: 'success',
    };

    return phaseMap[sectionId.toLowerCase()] ?? 'context';
  }

  private formatPreviousSections(sections: Record<string, string>): string {
    const entries = Object.entries(sections);
    if (entries.length === 0) {
      return 'None yet.';
    }

    return entries
      .slice(-3)
      .map(([id, content]) => `## ${id}\n${content.slice(0, 500)}...`)
      .join('\n\n');
  }

  private getSectionOutputFormat(section: TemplateSection): string {
    const formats: Record<string, string> = {
      'problem-statement': 'A clear, concise problem statement in 2-3 paragraphs.',
      'success-metrics':
        'A markdown table with columns: Metric, Current, Target, Method, Timeframe',
      requirements:
        'A markdown table with columns: ID, Requirement, Acceptance Criteria, Priority, Dependencies',
      'user-stories':
        'A list of user stories in "As a [user], I want [feature] so that [benefit]" format',
      risks: 'A markdown table with columns: Risk, Likelihood, Impact, Mitigation',
      timeline: 'A markdown table with columns: Phase, Description, Duration, Dependencies, Owner',
    };

    return formats[section.id] ?? `Structured markdown content for the ${section.title} section.`;
  }

  private formatResponse(response: unknown): string {
    if (typeof response === 'string') {
      return response;
    }
    if (Array.isArray(response)) {
      return response.join(', ');
    }
    if (typeof response === 'object' && response !== null) {
      return JSON.stringify(response, null, 2);
    }
    return String(response);
  }

  private extractTitle(interviewState: InterviewState, template: Template): string {
    const titleQuestion = template.interviewQuestions.find(
      (q) =>
        q.id.includes('title') ||
        q.id.includes('name') ||
        q.question.toLowerCase().includes('what is the title') ||
        q.question.toLowerCase().includes('project name')
    );

    if (titleQuestion) {
      const answer = interviewState.answers.find((a) => a.questionId === titleQuestion.id);
      if (answer && !answer.skipped && typeof answer.response === 'string') {
        return answer.response;
      }
    }

    const firstAnswer = interviewState.answers.find(
      (a) => !a.skipped && typeof a.response === 'string' && a.response.length > 0
    );

    if (firstAnswer && typeof firstAnswer.response === 'string') {
      const words = firstAnswer.response.split(' ').slice(0, 5).join(' ');
      return words.length < firstAnswer.response.length ? `${words}...` : words;
    }

    return `${template.name} - ${new Date().toLocaleDateString()}`;
  }

  private extractInterviewResponses(interviewState: InterviewState): Record<string, unknown> {
    const responses: Record<string, unknown> = {};

    for (const answer of interviewState.answers) {
      if (!answer.skipped) {
        responses[answer.questionId] = answer.response;
      }
    }

    return responses;
  }
}

export async function generateDocument(
  llm: LLMAdapter,
  template: Template,
  interviewState: InterviewState,
  authorId: string,
  events?: GeneratorEventHandler
): Promise<GenerationResult> {
  const engine = new GeneratorEngine(
    {
      llm,
      expandBriefInputs: true,
      includeReadinessScore: true,
    },
    events
  );

  return engine.generate(template, interviewState, authorId);
}
