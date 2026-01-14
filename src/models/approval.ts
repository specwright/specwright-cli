import { z } from 'zod';
import { DocumentStatusSchema } from './document.js';

export const ApprovalTypeSchema = z.enum(['required', 'optional', 'informed']);

export type ApprovalType = z.infer<typeof ApprovalTypeSchema>;

export const ApprovalDecisionSchema = z.enum([
  'approved',
  'changes_requested',
  'declined',
  'pending',
]);

export type ApprovalDecision = z.infer<typeof ApprovalDecisionSchema>;

export const ApprovalRequestSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  documentStatus: DocumentStatusSchema,

  reviewerId: z.string().min(1),
  reviewerRole: z.string().min(1),
  approvalType: ApprovalTypeSchema,

  decision: ApprovalDecisionSchema,
  comment: z.string().optional(),

  requestedAt: z.string().datetime(),
  deadline: z.string().datetime(),
  respondedAt: z.string().datetime().optional(),
});

export type ApprovalRequest = z.infer<typeof ApprovalRequestSchema>;
