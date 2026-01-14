import type { Template } from '../../models/index.js';
import type {
  InterviewAnswer,
  InterviewPhase,
  InterviewQuestion,
  InterviewResponse,
  InterviewState,
} from './types.js';
import { PHASE_ORDER, canEnterPhase, getPhaseIndex, isPhaseCompleted } from './types.js';
import { validateResponse } from './validation.js';

export type InterviewEvent =
  | { type: 'question'; question: InterviewQuestion; phase: InterviewPhase }
  | { type: 'phase_complete'; phase: InterviewPhase; nextPhase: InterviewPhase | undefined }
  | { type: 'interview_complete'; answers: InterviewAnswer[] }
  | { type: 'follow_up'; questions: InterviewQuestion[]; triggeredBy: string }
  | { type: 'validation_error'; error: string; question: InterviewQuestion }
  | { type: 'phase_blocked'; targetPhase: InterviewPhase; reason: string };

export class InterviewEngine {
  private state: InterviewState;
  private template: Template;
  private pendingFollowUps: InterviewQuestion[] = [];

  constructor(template: Template, existingState?: InterviewState) {
    this.template = template;

    if (existingState) {
      this.state = existingState;
    } else {
      const now = new Date().toISOString();
      this.state = {
        templateId: template.id,
        currentPhase: 'context',
        currentQuestionIndex: 0,
        answers: [],
        startedAt: now,
        lastActivityAt: now,
        completed: false,
        phaseCompletions: {},
      };
    }
  }

  getState(): InterviewState {
    return { ...this.state };
  }

  getCurrentQuestion(): InterviewQuestion | null {
    if (this.state.completed) {
      return null;
    }

    if (this.pendingFollowUps.length > 0) {
      return this.pendingFollowUps[0] ?? null;
    }

    const phaseQuestions = this.getQuestionsForPhase(this.state.currentPhase);
    return phaseQuestions[this.state.currentQuestionIndex] ?? null;
  }

  getQuestionsForPhase(phase: InterviewPhase): InterviewQuestion[] {
    return this.template.interviewQuestions.filter((q) => q.phase === phase);
  }

  getAllQuestions(): InterviewQuestion[] {
    return this.template.interviewQuestions;
  }

  getAnswers(): InterviewAnswer[] {
    return [...this.state.answers];
  }

  getAnswer(questionId: string): InterviewAnswer | undefined {
    return this.state.answers.find((a) => a.questionId === questionId);
  }

  submitAnswer(questionId: string, response: InterviewResponse): InterviewEvent[] {
    const events: InterviewEvent[] = [];
    const question = this.findQuestion(questionId);

    if (!question) {
      events.push({
        type: 'validation_error',
        error: `Question not found: ${questionId}`,
        question: { id: questionId } as InterviewQuestion,
      });
      return events;
    }

    const validation = validateResponse(question, response);

    if (!validation.valid) {
      events.push({
        type: 'validation_error',
        error: validation.error,
        question,
      });
      return events;
    }

    const answer: InterviewAnswer = {
      questionId,
      response,
      answeredAt: new Date().toISOString(),
      skipped: false,
    };

    this.state.answers = this.state.answers.filter((a) => a.questionId !== questionId);
    this.state.answers.push(answer);
    this.state.lastActivityAt = new Date().toISOString();

    if (this.pendingFollowUps.length > 0 && this.pendingFollowUps[0]?.id === questionId) {
      this.pendingFollowUps.shift();
    }

    const followUps = this.checkFollowUps(question, response);
    if (followUps.length > 0) {
      this.pendingFollowUps.push(...followUps);
      events.push({
        type: 'follow_up',
        questions: followUps,
        triggeredBy: questionId,
      });
    }

    events.push(...this.advanceToNextQuestion());

    return events;
  }

  skipQuestion(questionId: string): InterviewEvent[] {
    const events: InterviewEvent[] = [];
    const question = this.findQuestion(questionId);

    if (!question) {
      return events;
    }

    if (question.required) {
      events.push({
        type: 'validation_error',
        error: 'This question is required and cannot be skipped.',
        question,
      });
      return events;
    }

    const answer: InterviewAnswer = {
      questionId,
      response: '',
      answeredAt: new Date().toISOString(),
      skipped: true,
    };

    this.state.answers = this.state.answers.filter((a) => a.questionId !== questionId);
    this.state.answers.push(answer);
    this.state.lastActivityAt = new Date().toISOString();

    if (this.pendingFollowUps.length > 0 && this.pendingFollowUps[0]?.id === questionId) {
      this.pendingFollowUps.shift();
    }

    events.push(...this.advanceToNextQuestion());

    return events;
  }

  goToPhase(targetPhase: InterviewPhase): InterviewEvent[] {
    const events: InterviewEvent[] = [];

    const canEnter = canEnterPhase(targetPhase, this.getAllQuestions(), this.state.answers);

    if (!canEnter.allowed) {
      events.push({
        type: 'phase_blocked',
        targetPhase,
        reason: canEnter.reason ?? 'Cannot enter this phase',
      });
      return events;
    }

    this.state.currentPhase = targetPhase;
    this.state.currentQuestionIndex = 0;
    this.pendingFollowUps = [];

    const currentQuestion = this.getCurrentQuestion();
    if (currentQuestion) {
      events.push({
        type: 'question',
        question: currentQuestion,
        phase: targetPhase,
      });
    }

    return events;
  }

  isComplete(): boolean {
    return this.state.completed;
  }

  getProgress(): { current: number; total: number; percentage: number } {
    const allQuestions = this.getAllQuestions();
    const requiredQuestions = allQuestions.filter((q) => q.required);
    const answeredRequired = this.state.answers.filter((a) => {
      const q = this.findQuestion(a.questionId);
      return q?.required && !a.skipped;
    });

    return {
      current: answeredRequired.length,
      total: requiredQuestions.length,
      percentage:
        requiredQuestions.length > 0
          ? Math.round((answeredRequired.length / requiredQuestions.length) * 100)
          : 100,
    };
  }

  private findQuestion(questionId: string): InterviewQuestion | undefined {
    const inTemplate = this.template.interviewQuestions.find((q) => q.id === questionId);
    if (inTemplate) return inTemplate;

    return this.pendingFollowUps.find((q) => q.id === questionId);
  }

  private checkFollowUps(
    question: InterviewQuestion,
    response: InterviewResponse
  ): InterviewQuestion[] {
    if (!question.followUps || question.followUps.length === 0) {
      return [];
    }

    const triggeredFollowUps: InterviewQuestion[] = [];

    for (const followUp of question.followUps) {
      const { condition, questions } = followUp;
      const responseValue = typeof response === 'string' ? response : '';

      if (Array.isArray(response) && response.includes(condition.equals)) {
        triggeredFollowUps.push(...questions);
      } else if (responseValue === condition.equals) {
        triggeredFollowUps.push(...questions);
      }
    }

    return triggeredFollowUps;
  }

  private advanceToNextQuestion(): InterviewEvent[] {
    const events: InterviewEvent[] = [];

    if (this.pendingFollowUps.length > 0) {
      const nextFollowUp = this.pendingFollowUps[0];
      if (nextFollowUp) {
        events.push({
          type: 'question',
          question: nextFollowUp,
          phase: this.state.currentPhase,
        });
      }
      return events;
    }

    const phaseQuestions = this.getQuestionsForPhase(this.state.currentPhase);
    const nextIndex = this.state.currentQuestionIndex + 1;

    if (nextIndex < phaseQuestions.length) {
      this.state.currentQuestionIndex = nextIndex;
      const nextQuestion = phaseQuestions[nextIndex];
      if (nextQuestion) {
        events.push({
          type: 'question',
          question: nextQuestion,
          phase: this.state.currentPhase,
        });
      }
      return events;
    }

    if (isPhaseCompleted(this.state.currentPhase, this.getAllQuestions(), this.state.answers)) {
      this.state.phaseCompletions[this.state.currentPhase] = true;
    }

    const currentPhaseIndex = getPhaseIndex(this.state.currentPhase);
    const nextPhase = PHASE_ORDER[currentPhaseIndex + 1];

    if (nextPhase) {
      const canEnter = canEnterPhase(nextPhase, this.getAllQuestions(), this.state.answers);

      events.push({
        type: 'phase_complete',
        phase: this.state.currentPhase,
        nextPhase: canEnter.allowed ? nextPhase : undefined,
      });

      if (canEnter.allowed) {
        this.state.currentPhase = nextPhase;
        this.state.currentQuestionIndex = 0;

        const nextQuestion = this.getCurrentQuestion();
        if (nextQuestion) {
          events.push({
            type: 'question',
            question: nextQuestion,
            phase: nextPhase,
          });
        }
      }
    } else {
      this.state.completed = true;
      events.push({
        type: 'interview_complete',
        answers: this.state.answers,
      });
    }

    return events;
  }
}
