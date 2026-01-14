import { z } from 'zod';

export const TemplateCategorySchema = z.enum(['exploration', 'specification', 'handoff']);

export type TemplateCategory = z.infer<typeof TemplateCategorySchema>;

export const TemplateSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  required: z.boolean(),
  placeholder: z.string().optional(),
  aiPrompt: z.string().optional(),
});

export type TemplateSection = z.infer<typeof TemplateSectionSchema>;

export const InterviewInputTypeSchema = z.enum(['text', 'multiline', 'select', 'multiselect']);

export type InterviewInputType = z.infer<typeof InterviewInputTypeSchema>;

export const InterviewPhaseSchema = z.enum(['context', 'problem', 'solution', 'success']);

export type InterviewPhase = z.infer<typeof InterviewPhaseSchema>;

// Base interview question schema without follow-ups
const BaseInterviewQuestionSchema = z.object({
  id: z.string().min(1),
  phase: InterviewPhaseSchema,
  question: z.string().min(1),
  hint: z.string().optional(),
  inputType: InterviewInputTypeSchema,
  options: z.array(z.string()).optional(),
  required: z.boolean(),
});

// Conditional follow-up with base questions
export const ConditionalFollowUpSchema = z.object({
  condition: z.object({
    field: z.string().min(1),
    equals: z.string(),
  }),
  questions: z.array(BaseInterviewQuestionSchema),
});

export type ConditionalFollowUp = z.infer<typeof ConditionalFollowUpSchema>;

// Full interview question with optional follow-ups
export const InterviewQuestionSchema = BaseInterviewQuestionSchema.extend({
  followUps: z.array(ConditionalFollowUpSchema).optional(),
});

export type InterviewQuestion = z.infer<typeof InterviewQuestionSchema>;

export const TemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  version: z.string().min(1),
  category: TemplateCategorySchema,
  sections: z.array(TemplateSectionSchema),
  interviewQuestions: z.array(InterviewQuestionSchema),
});

export type Template = z.infer<typeof TemplateSchema>;
