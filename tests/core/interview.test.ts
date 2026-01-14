import { describe, expect, it } from 'vitest';
import {
  InterviewEngine,
  PHASE_ORDER,
  canEnterPhase,
  isPhaseCompleted,
  validateResponse,
} from '../../src/core/interview/index.js';
import type {
  InterviewAnswer,
  InterviewPhase,
  InterviewQuestion,
} from '../../src/core/interview/index.js';
import type { Template } from '../../src/models/index.js';

const createTestTemplate = (questions: InterviewQuestion[]): Template => ({
  id: 'test-template',
  name: 'Test Template',
  description: 'Test',
  version: '1.0.0',
  category: 'exploration',
  sections: [],
  interviewQuestions: questions,
});

const createQuestion = (
  id: string,
  phase: InterviewPhase,
  options?: Partial<InterviewQuestion>
): InterviewQuestion => ({
  id,
  phase,
  question: `Question ${id}?`,
  inputType: 'text',
  required: true,
  ...options,
});

describe('Interview Validation', () => {
  describe('validateResponse', () => {
    it('should validate required text responses', () => {
      const question = createQuestion('q1', 'context');

      expect(validateResponse(question, 'Valid answer').valid).toBe(true);
      expect(validateResponse(question, '').valid).toBe(false);
      expect(validateResponse(question, '   ').valid).toBe(false);
    });

    it('should validate select responses against options', () => {
      const question = createQuestion('q1', 'context', {
        inputType: 'select',
        options: ['Option A', 'Option B', 'Option C'],
      });

      expect(validateResponse(question, 'Option A').valid).toBe(true);
      expect(validateResponse(question, 'Option B').valid).toBe(true);
      expect(validateResponse(question, 'Invalid').valid).toBe(false);
    });

    it('should validate multiselect responses', () => {
      const question = createQuestion('q1', 'context', {
        inputType: 'multiselect',
        options: ['A', 'B', 'C'],
      });

      expect(validateResponse(question, ['A', 'B']).valid).toBe(true);
      expect(validateResponse(question, ['A']).valid).toBe(true);
      expect(validateResponse(question, ['A', 'Invalid']).valid).toBe(false);
    });

    it('should allow empty response for non-required questions', () => {
      const question = createQuestion('q1', 'context', { required: false });

      expect(validateResponse(question, '').valid).toBe(true);
    });
  });
});

describe('Phase Gating', () => {
  const questions: InterviewQuestion[] = [
    createQuestion('context-1', 'context'),
    createQuestion('problem-1', 'problem'),
    createQuestion('solution-1', 'solution'),
    createQuestion('success-1', 'success'),
  ];

  describe('isPhaseCompleted', () => {
    it('should return true when all required questions are answered', () => {
      const answers: InterviewAnswer[] = [
        {
          questionId: 'context-1',
          response: 'Answer',
          answeredAt: new Date().toISOString(),
          skipped: false,
        },
      ];

      expect(isPhaseCompleted('context', questions, answers)).toBe(true);
    });

    it('should return false when required questions are not answered', () => {
      expect(isPhaseCompleted('context', questions, [])).toBe(false);
    });

    it('should not count skipped answers', () => {
      const answers: InterviewAnswer[] = [
        {
          questionId: 'context-1',
          response: '',
          answeredAt: new Date().toISOString(),
          skipped: true,
        },
      ];

      expect(isPhaseCompleted('context', questions, answers)).toBe(false);
    });
  });

  describe('canEnterPhase', () => {
    it('should allow entering context phase without prerequisites', () => {
      expect(canEnterPhase('context', questions, []).allowed).toBe(true);
    });

    it('should block solution phase if problem is not completed', () => {
      const result = canEnterPhase('solution', questions, []);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('problem');
    });

    it('should allow solution phase if problem is completed', () => {
      const answers: InterviewAnswer[] = [
        {
          questionId: 'problem-1',
          response: 'Answer',
          answeredAt: new Date().toISOString(),
          skipped: false,
        },
      ];

      expect(canEnterPhase('solution', questions, answers).allowed).toBe(true);
    });
  });
});

describe('InterviewEngine', () => {
  const questions: InterviewQuestion[] = [
    createQuestion('c1', 'context'),
    createQuestion('c2', 'context', { required: false }),
    createQuestion('p1', 'problem'),
    createQuestion('s1', 'solution'),
    createQuestion('success1', 'success'),
  ];

  const template = createTestTemplate(questions);

  describe('initialization', () => {
    it('should start with context phase', () => {
      const engine = new InterviewEngine(template);
      const state = engine.getState();

      expect(state.currentPhase).toBe('context');
      expect(state.currentQuestionIndex).toBe(0);
      expect(state.completed).toBe(false);
    });

    it('should restore from existing state', () => {
      const existingState = {
        templateId: template.id,
        currentPhase: 'problem' as const,
        currentQuestionIndex: 0,
        answers: [
          {
            questionId: 'c1',
            response: 'Answer',
            answeredAt: '2024-01-01T00:00:00.000Z',
            skipped: false,
          },
        ],
        startedAt: '2024-01-01T00:00:00.000Z',
        lastActivityAt: '2024-01-01T00:00:00.000Z',
        completed: false,
        phaseCompletions: {},
      };

      const engine = new InterviewEngine(template, existingState);
      const state = engine.getState();

      expect(state.currentPhase).toBe('problem');
      expect(state.answers.length).toBe(1);
    });
  });

  describe('getCurrentQuestion', () => {
    it('should return the first question of current phase', () => {
      const engine = new InterviewEngine(template);
      const question = engine.getCurrentQuestion();

      expect(question?.id).toBe('c1');
      expect(question?.phase).toBe('context');
    });

    it('should return null when interview is complete', () => {
      const existingState = {
        templateId: template.id,
        currentPhase: 'success' as const,
        currentQuestionIndex: 0,
        answers: [],
        startedAt: '2024-01-01T00:00:00.000Z',
        lastActivityAt: '2024-01-01T00:00:00.000Z',
        completed: true,
        phaseCompletions: {},
      };

      const engine = new InterviewEngine(template, existingState);
      expect(engine.getCurrentQuestion()).toBeNull();
    });
  });

  describe('submitAnswer', () => {
    it('should record answer and advance to next question', () => {
      const engine = new InterviewEngine(template);
      const events = engine.submitAnswer('c1', 'My answer');

      expect(events.some((e) => e.type === 'question')).toBe(true);
      expect(engine.getAnswer('c1')?.response).toBe('My answer');
    });

    it('should return validation error for invalid response', () => {
      const engine = new InterviewEngine(template);
      const events = engine.submitAnswer('c1', '');

      expect(events.some((e) => e.type === 'validation_error')).toBe(true);
    });

    it('should emit phase_complete when moving to next phase', () => {
      const engine = new InterviewEngine(template);

      engine.submitAnswer('c1', 'Answer 1');
      const events = engine.submitAnswer('c2', 'Answer 2');

      expect(events.some((e) => e.type === 'phase_complete')).toBe(true);
    });
  });

  describe('skipQuestion', () => {
    it('should skip non-required questions', () => {
      const engine = new InterviewEngine(template);
      engine.submitAnswer('c1', 'Required answer');

      const events = engine.skipQuestion('c2');

      expect(events.some((e) => e.type === 'validation_error')).toBe(false);
      expect(engine.getAnswer('c2')?.skipped).toBe(true);
    });

    it('should not skip required questions', () => {
      const engine = new InterviewEngine(template);
      const events = engine.skipQuestion('c1');

      expect(events.some((e) => e.type === 'validation_error')).toBe(true);
    });
  });

  describe('goToPhase', () => {
    it('should allow jumping to context phase', () => {
      const engine = new InterviewEngine(template);
      const events = engine.goToPhase('context');

      expect(events.some((e) => e.type === 'question')).toBe(true);
    });

    it('should block jumping to solution without completing problem', () => {
      const engine = new InterviewEngine(template);
      const events = engine.goToPhase('solution');

      expect(events.some((e) => e.type === 'phase_blocked')).toBe(true);
    });
  });

  describe('progress tracking', () => {
    it('should track progress correctly', () => {
      const engine = new InterviewEngine(template);

      const initial = engine.getProgress();
      expect(initial.current).toBe(0);
      expect(initial.total).toBe(4);

      engine.submitAnswer('c1', 'Answer');
      const after = engine.getProgress();
      expect(after.current).toBe(1);
      expect(after.percentage).toBe(25);
    });
  });

  describe('PHASE_ORDER', () => {
    it('should have correct phase order', () => {
      expect(PHASE_ORDER).toEqual(['context', 'problem', 'solution', 'success']);
    });
  });
});
