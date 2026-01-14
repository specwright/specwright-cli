import { describe, expect, it } from 'vitest';
import {
  ApprovalDecisionSchema,
  ApprovalRequestSchema,
  ApprovalTypeSchema,
} from '../../src/models/approval.js';

describe('ApprovalTypeSchema', () => {
  it('should accept valid approval types', () => {
    const validTypes = ['required', 'optional', 'informed'];
    for (const type of validTypes) {
      expect(ApprovalTypeSchema.parse(type)).toBe(type);
    }
  });

  it('should reject invalid types', () => {
    expect(() => ApprovalTypeSchema.parse('mandatory')).toThrow();
  });
});

describe('ApprovalDecisionSchema', () => {
  it('should accept valid decisions', () => {
    const validDecisions = ['approved', 'changes_requested', 'declined', 'pending'];
    for (const decision of validDecisions) {
      expect(ApprovalDecisionSchema.parse(decision)).toBe(decision);
    }
  });
});

describe('ApprovalRequestSchema', () => {
  const validApproval = {
    id: 'approval-123',
    documentId: 'doc-456',
    documentStatus: 'problem_review',
    reviewerId: 'user-2',
    reviewerRole: 'Engineering Lead',
    approvalType: 'required',
    decision: 'pending',
    requestedAt: '2024-01-15T10:00:00.000Z',
    deadline: '2024-01-20T10:00:00.000Z',
  };

  it('should parse a valid approval request', () => {
    const result = ApprovalRequestSchema.parse(validApproval);
    expect(result.id).toBe('approval-123');
    expect(result.decision).toBe('pending');
    expect(result.approvalType).toBe('required');
  });

  it('should accept optional comment', () => {
    const withComment = {
      ...validApproval,
      comment: 'Looks good, minor suggestions included.',
    };
    const result = ApprovalRequestSchema.parse(withComment);
    expect(result.comment).toBe('Looks good, minor suggestions included.');
  });

  it('should accept optional respondedAt', () => {
    const withResponse = {
      ...validApproval,
      decision: 'approved',
      respondedAt: '2024-01-18T14:00:00.000Z',
    };
    const result = ApprovalRequestSchema.parse(withResponse);
    expect(result.respondedAt).toBe('2024-01-18T14:00:00.000Z');
  });

  it('should reject invalid documentStatus', () => {
    expect(() =>
      ApprovalRequestSchema.parse({ ...validApproval, documentStatus: 'invalid' })
    ).toThrow();
  });

  it('should reject missing required fields', () => {
    const { reviewerId: _, ...withoutReviewer } = validApproval;
    expect(() => ApprovalRequestSchema.parse(withoutReviewer)).toThrow();
  });

  it('should reject empty reviewerRole', () => {
    expect(() => ApprovalRequestSchema.parse({ ...validApproval, reviewerRole: '' })).toThrow();
  });

  it('should accept all valid document statuses', () => {
    const statuses = [
      'draft',
      'problem_review',
      'solution_review',
      'approved',
      'in_development',
      'launched',
      'archived',
    ];

    for (const status of statuses) {
      const result = ApprovalRequestSchema.parse({ ...validApproval, documentStatus: status });
      expect(result.documentStatus).toBe(status);
    }
  });
});
