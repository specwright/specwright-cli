export { InterviewEngine, type InterviewEvent } from './engine.js';

export type {
  InterviewAnswer,
  InterviewPhase,
  InterviewQuestion,
  InterviewResponse,
  InterviewState,
  PhaseGate,
} from './types.js';

export {
  InterviewAnswerSchema,
  InterviewResponseSchema,
  InterviewStateSchema,
  PHASE_GATES,
  PHASE_ORDER,
  canEnterPhase,
  getPhaseIndex,
  isPhaseCompleted,
} from './types.js';

export { validateResponse, type ValidationResult } from './validation.js';

export {
  createInterviewPersistence,
  listIncompleteInterviews,
  loadInterviewState,
  saveInterviewState,
  type InterviewPersistence,
  type InterviewStateSummary,
} from './persistence.js';

export {
  runInteractiveInterview,
  showInterviewSummary,
  type InterviewUIOptions,
} from './ui.js';
