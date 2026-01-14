import { randomUUID } from 'node:crypto';
import type { ApprovalDecision, ApprovalRequest } from '../../models/index.js';
import type { Storage } from '../../storage/interface.js';

export type ApprovalRole =
  | 'pm_lead'
  | 'engineering_lead'
  | 'design_lead'
  | 'stakeholder'
  | 'qa_lead'
  | 'executive';

export type CreateApprovalInput = {
  documentId: string;
  documentStatus:
    | 'draft'
    | 'problem_review'
    | 'solution_review'
    | 'approved'
    | 'in_development'
    | 'launched'
    | 'archived';
  reviewerId: string;
  role: ApprovalRole;
  message?: string | undefined;
};

export type RespondApprovalInput = {
  approvalId: string;
  decision: 'approved' | 'changes_requested';
  comment?: string | undefined;
};

export type ApprovalEngineConfig = {
  storage: Storage;
};

export class ApprovalEngine {
  private storage: Storage;

  constructor(config: ApprovalEngineConfig) {
    this.storage = config.storage;
  }

  async requestApproval(input: CreateApprovalInput): Promise<ApprovalRequest> {
    const now = new Date().toISOString();
    const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const approval: ApprovalRequest = {
      id: randomUUID(),
      documentId: input.documentId,
      documentStatus: input.documentStatus,
      reviewerId: input.reviewerId,
      reviewerRole: input.role,
      approvalType: 'required',
      decision: 'pending',
      comment: input.message,
      requestedAt: now,
      deadline,
    };

    const result = await this.storage.createApproval(approval);
    if (!result.success) {
      throw new Error(`Failed to create approval request: ${result.error}`);
    }

    return result.data;
  }

  async getApproval(id: string): Promise<ApprovalRequest | undefined> {
    const result = await this.storage.getApproval(id);
    if (!result.success) {
      return undefined;
    }
    return result.data;
  }

  async listApprovals(documentId: string): Promise<ApprovalRequest[]> {
    const result = await this.storage.listApprovals(documentId);
    if (!result.success) {
      return [];
    }
    return result.data;
  }

  async respondToApproval(input: RespondApprovalInput): Promise<ApprovalRequest> {
    const approval = await this.getApproval(input.approvalId);
    if (!approval) {
      throw new Error(`Approval not found: ${input.approvalId}`);
    }

    if (approval.decision !== 'pending') {
      throw new Error(`Approval already has decision: ${approval.decision}`);
    }

    const now = new Date().toISOString();
    const decision: ApprovalDecision = input.decision;

    const result = await this.storage.updateApproval(input.approvalId, {
      decision,
      respondedAt: now,
      comment: input.comment,
    });

    if (!result.success) {
      throw new Error(`Failed to update approval: ${result.error}`);
    }

    return result.data;
  }

  async approve(approvalId: string, comment?: string): Promise<ApprovalRequest> {
    return this.respondToApproval({
      approvalId,
      decision: 'approved',
      comment,
    });
  }

  async requestChanges(approvalId: string, comment: string): Promise<ApprovalRequest> {
    return this.respondToApproval({
      approvalId,
      decision: 'changes_requested',
      comment,
    });
  }

  async getPendingApprovals(documentId: string): Promise<ApprovalRequest[]> {
    const approvals = await this.listApprovals(documentId);
    return approvals.filter((a) => a.decision === 'pending');
  }

  async getApprovalsByRole(documentId: string, role: ApprovalRole): Promise<ApprovalRequest[]> {
    const approvals = await this.listApprovals(documentId);
    return approvals.filter((a) => a.reviewerRole === role);
  }

  async hasRequiredApprovals(
    documentId: string,
    requiredRoles: ApprovalRole[]
  ): Promise<{ met: boolean; missing: ApprovalRole[] }> {
    const approvals = await this.listApprovals(documentId);
    const approvedRoles = new Set(
      approvals.filter((a) => a.decision === 'approved').map((a) => a.reviewerRole)
    );

    const missing = requiredRoles.filter((role) => !approvedRoles.has(role));

    return {
      met: missing.length === 0,
      missing,
    };
  }

  async getApprovalStats(documentId: string): Promise<{
    total: number;
    pending: number;
    approved: number;
    changesRequested: number;
    byRole: Record<ApprovalRole, { pending: number; approved: number }>;
  }> {
    const approvals = await this.listApprovals(documentId);

    const byRole: Record<ApprovalRole, { pending: number; approved: number }> = {
      pm_lead: { pending: 0, approved: 0 },
      engineering_lead: { pending: 0, approved: 0 },
      design_lead: { pending: 0, approved: 0 },
      stakeholder: { pending: 0, approved: 0 },
      qa_lead: { pending: 0, approved: 0 },
      executive: { pending: 0, approved: 0 },
    };

    for (const approval of approvals) {
      const role = approval.reviewerRole as ApprovalRole;
      if (byRole[role]) {
        if (approval.decision === 'pending') {
          byRole[role].pending++;
        } else if (approval.decision === 'approved') {
          byRole[role].approved++;
        }
      }
    }

    return {
      total: approvals.length,
      pending: approvals.filter((a) => a.decision === 'pending').length,
      approved: approvals.filter((a) => a.decision === 'approved').length,
      changesRequested: approvals.filter((a) => a.decision === 'changes_requested').length,
      byRole,
    };
  }
}

export function formatApproval(approval: ApprovalRequest): string {
  const statusIcons: Record<ApprovalDecision, string> = {
    pending: '⏳',
    approved: '✅',
    changes_requested: '🔄',
    declined: '❌',
  };

  const icon = statusIcons[approval.decision];
  const date = new Date(approval.requestedAt).toLocaleDateString();

  let output = `${icon} ${approval.reviewerRole.replace('_', ' ').toUpperCase()}\n`;
  output += `   Reviewer: ${approval.reviewerId}\n`;
  output += `   Decision: ${approval.decision}\n`;
  output += `   Requested: ${date}\n`;

  if (approval.comment) {
    output += `   Comment: ${approval.comment}\n`;
  }

  if (approval.respondedAt) {
    const respondedDate = new Date(approval.respondedAt).toLocaleDateString();
    output += `   Responded: ${respondedDate}\n`;
  }

  return output;
}

export function formatApprovalList(approvals: ApprovalRequest[]): string {
  if (approvals.length === 0) {
    return 'No approval requests found.';
  }

  let output = `Found ${approvals.length} approval request(s):\n\n`;
  for (const approval of approvals) {
    output += formatApproval(approval);
    output += '\n';
  }

  return output;
}
