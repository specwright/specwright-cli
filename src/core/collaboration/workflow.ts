import type { Document, DocumentStatus } from '../../models/index.js';
import type { Storage } from '../../storage/interface.js';
import type { ApprovalRole } from './approvals.js';
import { ApprovalEngine } from './approvals.js';
import { CommentEngine } from './comments.js';

export type TransitionGate = {
  from: DocumentStatus;
  to: DocumentStatus;
  requirements: GateRequirement[];
};

export type GateRequirement = {
  type: 'no_blockers' | 'comments_resolved' | 'approvals' | 'section_complete';
  roles?: ApprovalRole[];
  sectionId?: string;
  description: string;
};

export type GateCheckResult = {
  passed: boolean;
  requirement: GateRequirement;
  details?: string | undefined;
};

export type TransitionCheckResult = {
  allowed: boolean;
  from: DocumentStatus;
  to: DocumentStatus;
  checks: GateCheckResult[];
  blockers: GateCheckResult[];
};

const STATUS_ORDER: DocumentStatus[] = [
  'draft',
  'problem_review',
  'solution_review',
  'approved',
  'in_development',
  'launched',
  'archived',
];

const TRANSITION_GATES: TransitionGate[] = [
  {
    from: 'draft',
    to: 'problem_review',
    requirements: [
      {
        type: 'section_complete',
        sectionId: 'problem',
        description: 'Problem statement must be filled in',
      },
    ],
  },
  {
    from: 'problem_review',
    to: 'solution_review',
    requirements: [
      {
        type: 'no_blockers',
        description: 'All blocker comments must be resolved',
      },
      {
        type: 'approvals',
        roles: ['stakeholder'],
        description: 'At least one stakeholder approval required',
      },
    ],
  },
  {
    from: 'solution_review',
    to: 'approved',
    requirements: [
      {
        type: 'no_blockers',
        description: 'All blocker comments must be resolved',
      },
      {
        type: 'approvals',
        roles: ['engineering_lead'],
        description: 'Engineering lead approval required',
      },
    ],
  },
  {
    from: 'approved',
    to: 'in_development',
    requirements: [],
  },
  {
    from: 'in_development',
    to: 'launched',
    requirements: [],
  },
  {
    from: 'launched',
    to: 'archived',
    requirements: [],
  },
];

export type WorkflowEngineConfig = {
  storage: Storage;
};

export class WorkflowEngine {
  private storage: Storage;
  private commentEngine: CommentEngine;
  private approvalEngine: ApprovalEngine;

  constructor(config: WorkflowEngineConfig) {
    this.storage = config.storage;
    this.commentEngine = new CommentEngine({ storage: config.storage });
    this.approvalEngine = new ApprovalEngine({ storage: config.storage });
  }

  async canAdvance(document: Document): Promise<TransitionCheckResult> {
    const currentIndex = STATUS_ORDER.indexOf(document.status);
    if (currentIndex === -1 || currentIndex >= STATUS_ORDER.length - 1) {
      return {
        allowed: false,
        from: document.status,
        to: document.status,
        checks: [],
        blockers: [
          {
            passed: false,
            requirement: {
              type: 'section_complete',
              description: 'Document cannot be advanced further',
            },
          },
        ],
      };
    }

    const nextStatus = STATUS_ORDER[currentIndex + 1];
    if (!nextStatus) {
      return {
        allowed: false,
        from: document.status,
        to: document.status,
        checks: [],
        blockers: [],
      };
    }

    return this.checkTransition(document, nextStatus);
  }

  async checkTransition(
    document: Document,
    targetStatus: DocumentStatus
  ): Promise<TransitionCheckResult> {
    const gate = TRANSITION_GATES.find((g) => g.from === document.status && g.to === targetStatus);

    if (!gate) {
      return {
        allowed: false,
        from: document.status,
        to: targetStatus,
        checks: [],
        blockers: [
          {
            passed: false,
            requirement: {
              type: 'section_complete',
              description: `No valid transition from ${document.status} to ${targetStatus}`,
            },
          },
        ],
      };
    }

    const checks: GateCheckResult[] = [];

    for (const requirement of gate.requirements) {
      const result = await this.checkRequirement(document, requirement);
      checks.push(result);
    }

    const blockers = checks.filter((c) => !c.passed);

    return {
      allowed: blockers.length === 0,
      from: document.status,
      to: targetStatus,
      checks,
      blockers,
    };
  }

  private async checkRequirement(
    document: Document,
    requirement: GateRequirement
  ): Promise<GateCheckResult> {
    switch (requirement.type) {
      case 'no_blockers': {
        const hasBlockers = await this.commentEngine.hasUnresolvedBlockers(document.id);
        return {
          passed: !hasBlockers,
          requirement,
          details: hasBlockers ? 'Unresolved blocker comments exist' : undefined,
        };
      }

      case 'comments_resolved': {
        const openComments = await this.commentEngine.listOpenComments(document.id);
        const passed = openComments.length === 0;
        return {
          passed,
          requirement,
          details: passed ? undefined : `${openComments.length} open comment(s)`,
        };
      }

      case 'approvals': {
        const roles = requirement.roles ?? [];
        const result = await this.approvalEngine.hasRequiredApprovals(document.id, roles);
        return {
          passed: result.met,
          requirement,
          details: result.met ? undefined : `Missing approvals: ${result.missing.join(', ')}`,
        };
      }

      case 'section_complete': {
        const sectionId = requirement.sectionId;
        if (!sectionId) {
          return { passed: true, requirement };
        }
        const content = document.sections[sectionId];
        const passed = !!content && content.trim().length > 20;
        return {
          passed,
          requirement,
          details: passed ? undefined : `Section "${sectionId}" is empty or too brief`,
        };
      }

      default:
        return { passed: true, requirement };
    }
  }

  async advanceStatus(document: Document): Promise<Document> {
    const check = await this.canAdvance(document);
    if (!check.allowed) {
      const blockerMessages = check.blockers.map((b) => b.details ?? b.requirement.description);
      throw new Error(`Cannot advance: ${blockerMessages.join(', ')}`);
    }

    const result = await this.storage.updateDocument(document.id, {
      status: check.to,
      updatedAt: new Date().toISOString(),
    });

    if (!result.success) {
      throw new Error(`Failed to update document: ${result.error}`);
    }

    return result.data;
  }

  async revertToDraft(document: Document): Promise<Document> {
    if (document.status === 'draft') {
      return document;
    }

    if (document.status === 'launched' || document.status === 'archived') {
      throw new Error('Cannot revert launched or archived documents');
    }

    const result = await this.storage.updateDocument(document.id, {
      status: 'draft',
      updatedAt: new Date().toISOString(),
    });

    if (!result.success) {
      throw new Error(`Failed to update document: ${result.error}`);
    }

    return result.data;
  }

  getNextStatus(currentStatus: DocumentStatus): DocumentStatus | undefined {
    const index = STATUS_ORDER.indexOf(currentStatus);
    if (index === -1 || index >= STATUS_ORDER.length - 1) {
      return undefined;
    }
    return STATUS_ORDER[index + 1];
  }

  getPreviousStatus(currentStatus: DocumentStatus): DocumentStatus | undefined {
    const index = STATUS_ORDER.indexOf(currentStatus);
    if (index <= 0) {
      return undefined;
    }
    return STATUS_ORDER[index - 1];
  }

  getStatusProgress(status: DocumentStatus): { current: number; total: number } {
    const index = STATUS_ORDER.indexOf(status);
    return {
      current: index + 1,
      total: STATUS_ORDER.length,
    };
  }
}

export function formatTransitionCheck(result: TransitionCheckResult): string {
  let output = `Transition: ${result.from} → ${result.to}\n`;
  output += `Status: ${result.allowed ? '✅ ALLOWED' : '❌ BLOCKED'}\n\n`;

  if (result.checks.length > 0) {
    output += 'Gate Checks:\n';
    for (const check of result.checks) {
      const icon = check.passed ? '✓' : '✗';
      output += `  ${icon} ${check.requirement.description}`;
      if (check.details) {
        output += ` (${check.details})`;
      }
      output += '\n';
    }
  }

  if (!result.allowed && result.blockers.length > 0) {
    output += '\nBlockers:\n';
    for (const blocker of result.blockers) {
      output += `  • ${blocker.details ?? blocker.requirement.description}\n`;
    }
  }

  return output;
}
