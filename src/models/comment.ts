import { z } from 'zod';

export const CommentTypeSchema = z.enum(['blocker', 'question', 'suggestion', 'note', 'approval']);

export type CommentType = z.infer<typeof CommentTypeSchema>;

export const CommentStatusSchema = z.enum(['open', 'resolved', 'wont_fix']);

export type CommentStatus = z.infer<typeof CommentStatusSchema>;

export const CommentTargetTypeSchema = z.enum(['document', 'section', 'line']);

export type CommentTargetType = z.infer<typeof CommentTargetTypeSchema>;

export const CommentSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  type: CommentTypeSchema,
  status: CommentStatusSchema,

  // Location
  targetType: CommentTargetTypeSchema,
  targetId: z.string().optional(),

  // Content
  content: z.string().min(1),
  authorId: z.string().min(1),

  // Threading
  parentId: z.string().optional(),

  // Resolution
  resolvedBy: z.string().optional(),
  resolvedAt: z.string().datetime().optional(),
  resolutionNote: z.string().optional(),

  // Mentions
  mentions: z.array(z.string()),

  // Timestamps
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Comment = z.infer<typeof CommentSchema>;
