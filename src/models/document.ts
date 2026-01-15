import { z } from 'zod';

export const DocumentStatusSchema = z.enum([
  'draft',
  'problem_review',
  'solution_review',
  'approved',
  'in_development',
  'launched',
  'archived',
]);

export type DocumentStatus = z.infer<typeof DocumentStatusSchema>;

export const DocumentSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  templateId: z.string().min(1),
  templateVersion: z.string().min(1),
  status: DocumentStatusSchema,
  authorId: z.string().min(1),

  // Content
  sections: z.record(z.string(), z.string()),
  interviewResponses: z.record(z.string(), z.unknown()),

  // Metadata
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.number().int().positive(),

  // Collaboration
  reviewers: z.array(z.string()),
  reviewDeadline: z.string().datetime().optional(),

  // Analysis
  readinessScore: z.number().min(0).max(100).optional(),
  lastAnalyzed: z.string().datetime().optional(),

  // Portfolio
  portfolioId: z.string().min(1).optional(),
});

export type Document = z.infer<typeof DocumentSchema>;
