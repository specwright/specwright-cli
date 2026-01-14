import { z } from 'zod';
import { InterviewPhaseSchema, type InterviewQuestionSchema } from '../../models/index.js';

export type InterviewPhase = z.infer<typeof InterviewPhaseSchema>;
export type InterviewQuestion = z.infer<typeof InterviewQuestionSchema>;

export const InterviewResponseSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.record(z.string(), z.unknown()),
]);

export type InterviewResponse = z.infer<typeof InterviewResponseSchema>;

export const InterviewAnswerSchema = z.object({
  questionId: z.string().min(1),
  response: InterviewResponseSchema,
  answeredAt: z.string().datetime(),
  skipped: z.boolean().default(false),
});

export type InterviewAnswer = z.infer<typeof InterviewAnswerSchema>;

export const InterviewStateSchema = z.object({
  templateId: z.string().min(1),
  currentPhase: InterviewPhaseSchema,
  currentQuestionIndex: z.number().int().min(0),
  answers: z.array(InterviewAnswerSchema),
  startedAt: z.string().datetime(),
  lastActivityAt: z.string().datetime(),
  completed: z.boolean().default(false),
  phaseCompletions: z.record(InterviewPhaseSchema, z.boolean()).default({}),
});

export type InterviewState = z.infer<typeof InterviewStateSchema>;

export type PhaseGate = {
  phase: InterviewPhase;
  requires?: InterviewPhase[];
  isGate: boolean;
};

export const PHASE_ORDER: readonly InterviewPhase[] = ['context', 'problem', 'solution', 'success'];

export const PHASE_GATES: PhaseGate[] = [
  { phase: 'context', isGate: false },
  { phase: 'problem', isGate: true },
  { phase: 'solution', requires: ['problem'], isGate: false },
  { phase: 'success', isGate: false },
];

export function getPhaseIndex(phase: InterviewPhase): number {
  return PHASE_ORDER.indexOf(phase);
}

export function isPhaseCompleted(
  phase: InterviewPhase,
  questions: InterviewQuestion[],
  answers: InterviewAnswer[]
): boolean {
  const phaseQuestions = questions.filter((q) => q.phase === phase && q.required);
  const answeredIds = new Set(answers.filter((a) => !a.skipped).map((a) => a.questionId));

  return phaseQuestions.every((q) => answeredIds.has(q.id));
}

export function canEnterPhase(
  targetPhase: InterviewPhase,
  questions: InterviewQuestion[],
  answers: InterviewAnswer[]
): { allowed: boolean; reason?: string } {
  const gate = PHASE_GATES.find((g) => g.phase === targetPhase);

  if (!gate?.requires) {
    return { allowed: true };
  }

  for (const requiredPhase of gate.requires) {
    if (!isPhaseCompleted(requiredPhase, questions, answers)) {
      return {
        allowed: false,
        reason: `Must complete ${requiredPhase} phase before ${targetPhase}`,
      };
    }
  }

  return { allowed: true };
}
