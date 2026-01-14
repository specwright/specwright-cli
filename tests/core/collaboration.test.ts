import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApprovalEngine } from '../../src/core/collaboration/approvals.js';
import { CommentEngine } from '../../src/core/collaboration/comments.js';
import { WorkflowEngine, formatTransitionCheck } from '../../src/core/collaboration/workflow.js';
import type { Document, Template } from '../../src/models/index.js';
import { FilesystemStorage } from '../../src/storage/filesystem.js';

const createTestDocument = (overrides?: Partial<Document>): Document => ({
  id: randomUUID(),
  title: 'Test PRD',
  templateId: 'test-template',
  templateVersion: '1.0.0',
  status: 'draft',
  authorId: 'author-1',
  sections: {
    problem:
      'Users struggle to find content quickly. Based on user research with 50 participants, 80% report difficulty.',
    solution: 'Implement AI-powered search with natural language queries.',
    metrics: 'Reduce search time from 30s to under 10s.',
  },
  interviewResponses: {},
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
  reviewers: [],
  ...overrides,
});

const createTestTemplate = (): Template => ({
  id: 'test-template',
  name: 'Test Template',
  description: 'Test template',
  version: '1.0.0',
  category: 'exploration',
  sections: [
    {
      id: 'problem',
      title: 'Problem Statement',
      description: 'Describe the problem',
      required: true,
    },
    {
      id: 'solution',
      title: 'Proposed Solution',
      description: 'Describe the solution',
      required: true,
    },
    { id: 'metrics', title: 'Success Metrics', description: 'Define success', required: true },
  ],
  interviewQuestions: [],
});

describe('CommentEngine', () => {
  let storage: FilesystemStorage;
  let engine: CommentEngine;
  let testDir: string;
  let document: Document;

  beforeEach(async () => {
    testDir = join(tmpdir(), `aiprd-test-${randomUUID()}`);
    await mkdir(testDir, { recursive: true });
    await mkdir(join(testDir, 'documents'), { recursive: true });
    await mkdir(join(testDir, 'comments'), { recursive: true });
    await mkdir(join(testDir, 'approvals'), { recursive: true });
    storage = new FilesystemStorage(testDir);
    engine = new CommentEngine({ storage });

    document = createTestDocument();
    await storage.createDocument(document);
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should create a comment', async () => {
    const comment = await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'note',
      content: 'This is a test comment',
    });

    expect(comment.id).toBeDefined();
    expect(comment.content).toBe('This is a test comment');
    expect(comment.status).toBe('open');
    expect(comment.type).toBe('note');
  });

  it('should create a blocker comment', async () => {
    const comment = await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'blocker',
      content: 'This needs to be fixed',
      targetSection: 'problem',
    });

    expect(comment.type).toBe('blocker');
    expect(comment.targetType).toBe('section');
    expect(comment.targetId).toBe('problem');
  });

  it('should list all comments', async () => {
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'note',
      content: 'Comment 1',
    });
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-2',
      type: 'question',
      content: 'Comment 2',
    });

    const comments = await engine.listComments(document.id);
    expect(comments.length).toBe(2);
  });

  it('should list open comments only', async () => {
    const comment1 = await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'note',
      content: 'Comment 1',
    });
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-2',
      type: 'question',
      content: 'Comment 2',
    });

    await engine.resolveComment({
      commentId: comment1.id,
      resolvedBy: 'user-1',
      status: 'resolved',
    });

    const openComments = await engine.listOpenComments(document.id);
    expect(openComments.length).toBe(1);
    expect(openComments[0]?.content).toBe('Comment 2');
  });

  it('should list blockers only', async () => {
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'note',
      content: 'Regular comment',
    });
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-2',
      type: 'blocker',
      content: 'Blocker comment',
    });

    const blockers = await engine.listBlockers(document.id);
    expect(blockers.length).toBe(1);
    expect(blockers[0]?.content).toBe('Blocker comment');
  });

  it('should resolve a comment', async () => {
    const comment = await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'blocker',
      content: 'Fix this',
    });

    const resolved = await engine.resolveComment({
      commentId: comment.id,
      resolvedBy: 'user-2',
      resolutionNote: 'Fixed in latest commit',
      status: 'resolved',
    });

    expect(resolved.status).toBe('resolved');
    expect(resolved.resolvedBy).toBe('user-2');
    expect(resolved.resolutionNote).toBe('Fixed in latest commit');
  });

  it('should throw when resolving non-existent comment', async () => {
    await expect(
      engine.resolveComment({
        commentId: 'non-existent',
        resolvedBy: 'user-1',
        status: 'resolved',
      })
    ).rejects.toThrow('Comment not found');
  });

  it('should reply to a comment', async () => {
    const parent = await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'question',
      content: 'Why this approach?',
    });

    const reply = await engine.replyToComment(parent.id, 'user-2', 'Because it is faster.');

    expect(reply.parentId).toBe(parent.id);
    expect(reply.content).toBe('Because it is faster.');
  });

  it('should check for unresolved blockers', async () => {
    expect(await engine.hasUnresolvedBlockers(document.id)).toBe(false);

    await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'blocker',
      content: 'Must fix',
    });

    expect(await engine.hasUnresolvedBlockers(document.id)).toBe(true);
  });

  it('should get comment statistics', async () => {
    await engine.createComment({
      documentId: document.id,
      authorId: 'user-1',
      type: 'blocker',
      content: 'Blocker',
    });
    const c2 = await engine.createComment({
      documentId: document.id,
      authorId: 'user-2',
      type: 'note',
      content: 'Note',
    });
    await engine.resolveComment({ commentId: c2.id, resolvedBy: 'user-2', status: 'resolved' });

    const stats = await engine.getCommentStats(document.id);

    expect(stats.total).toBe(2);
    expect(stats.open).toBe(1);
    expect(stats.resolved).toBe(1);
    expect(stats.blockers).toBe(1);
  });
});

describe('ApprovalEngine', () => {
  let storage: FilesystemStorage;
  let engine: ApprovalEngine;
  let testDir: string;
  let document: Document;

  beforeEach(async () => {
    testDir = join(tmpdir(), `aiprd-test-${randomUUID()}`);
    await mkdir(testDir, { recursive: true });
    await mkdir(join(testDir, 'documents'), { recursive: true });
    await mkdir(join(testDir, 'comments'), { recursive: true });
    await mkdir(join(testDir, 'approvals'), { recursive: true });
    storage = new FilesystemStorage(testDir);
    engine = new ApprovalEngine({ storage });

    document = createTestDocument();
    await storage.createDocument(document);
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should request an approval', async () => {
    const approval = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
      message: 'Please review',
    });

    expect(approval.id).toBeDefined();
    expect(approval.decision).toBe('pending');
    expect(approval.reviewerRole).toBe('stakeholder');
  });

  it('should approve a request', async () => {
    const approval = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'engineering_lead',
    });

    const approved = await engine.approve(approval.id, 'Looks good!');

    expect(approved.decision).toBe('approved');
    expect(approved.respondedAt).toBeDefined();
  });

  it('should request changes', async () => {
    const approval = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'pm_lead',
    });

    const changed = await engine.requestChanges(approval.id, 'Need more details');

    expect(changed.decision).toBe('changes_requested');
  });

  it('should list all approvals', async () => {
    await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
    });
    await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-2',
      role: 'engineering_lead',
    });

    const approvals = await engine.listApprovals(document.id);
    expect(approvals.length).toBe(2);
  });

  it('should list pending approvals only', async () => {
    const a1 = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
    });
    await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-2',
      role: 'engineering_lead',
    });

    await engine.approve(a1.id);

    const pending = await engine.getPendingApprovals(document.id);
    expect(pending.length).toBe(1);
  });

  it('should check required approvals', async () => {
    const a1 = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
    });
    await engine.approve(a1.id);

    const result1 = await engine.hasRequiredApprovals(document.id, ['stakeholder']);
    expect(result1.met).toBe(true);
    expect(result1.missing).toEqual([]);

    const result2 = await engine.hasRequiredApprovals(document.id, [
      'stakeholder',
      'engineering_lead',
    ]);
    expect(result2.met).toBe(false);
    expect(result2.missing).toContain('engineering_lead');
  });

  it('should get approval statistics', async () => {
    const a1 = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
    });
    const a2 = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-2',
      role: 'engineering_lead',
    });
    await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-3',
      role: 'pm_lead',
    });

    await engine.approve(a1.id);
    await engine.requestChanges(a2.id, 'Needs work');

    const stats = await engine.getApprovalStats(document.id);

    expect(stats.total).toBe(3);
    expect(stats.pending).toBe(1);
    expect(stats.approved).toBe(1);
    expect(stats.changesRequested).toBe(1);
  });

  it('should throw when approving already decided request', async () => {
    const approval = await engine.requestApproval({
      documentId: document.id,
      documentStatus: document.status,
      reviewerId: 'reviewer-1',
      role: 'stakeholder',
    });

    await engine.approve(approval.id);

    await expect(engine.approve(approval.id)).rejects.toThrow('already has decision');
  });
});

describe('WorkflowEngine', () => {
  let storage: FilesystemStorage;
  let workflow: WorkflowEngine;
  let testDir: string;
  let document: Document;
  let template: Template;

  beforeEach(async () => {
    testDir = join(tmpdir(), `aiprd-test-${randomUUID()}`);
    await mkdir(testDir, { recursive: true });
    await mkdir(join(testDir, 'documents'), { recursive: true });
    await mkdir(join(testDir, 'comments'), { recursive: true });
    await mkdir(join(testDir, 'approvals'), { recursive: true });
    await mkdir(join(testDir, 'templates'), { recursive: true });
    storage = new FilesystemStorage(testDir);
    workflow = new WorkflowEngine({ storage });

    template = createTestTemplate();
    await writeFile(join(testDir, 'templates', 'test-template.json'), JSON.stringify(template));

    document = createTestDocument();
    await storage.createDocument(document);
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should check if document can advance from draft', async () => {
    const check = await workflow.canAdvance(document);

    expect(check.from).toBe('draft');
    expect(check.to).toBe('problem_review');
    expect(check.allowed).toBe(true);
  });

  it('should block advance when problem section is missing', async () => {
    const docWithoutProblem = createTestDocument({
      sections: { solution: 'Some solution', metrics: 'Some metrics' },
    });
    await storage.createDocument(docWithoutProblem);

    const check = await workflow.canAdvance(docWithoutProblem);

    expect(check.allowed).toBe(false);
    expect(check.blockers.length).toBeGreaterThan(0);
  });

  it('should advance document status', async () => {
    const advanced = await workflow.advanceStatus(document);

    expect(advanced.status).toBe('problem_review');
  });

  it('should throw when cannot advance', async () => {
    const docWithoutProblem = createTestDocument({
      sections: { solution: 'Some solution' },
    });
    await storage.createDocument(docWithoutProblem);

    await expect(workflow.advanceStatus(docWithoutProblem)).rejects.toThrow('Cannot advance');
  });

  it('should revert to draft', async () => {
    const docInReview = createTestDocument({ status: 'problem_review' });
    await storage.createDocument(docInReview);

    const reverted = await workflow.revertToDraft(docInReview);

    expect(reverted.status).toBe('draft');
  });

  it('should not revert launched documents', async () => {
    const docLaunched = createTestDocument({ status: 'launched' });
    await storage.createDocument(docLaunched);

    await expect(workflow.revertToDraft(docLaunched)).rejects.toThrow('Cannot revert');
  });

  it('should get next status', () => {
    expect(workflow.getNextStatus('draft')).toBe('problem_review');
    expect(workflow.getNextStatus('problem_review')).toBe('solution_review');
    expect(workflow.getNextStatus('archived')).toBeUndefined();
  });

  it('should get previous status', () => {
    expect(workflow.getPreviousStatus('problem_review')).toBe('draft');
    expect(workflow.getPreviousStatus('draft')).toBeUndefined();
  });

  it('should get status progress', () => {
    const progress = workflow.getStatusProgress('solution_review');
    expect(progress.current).toBe(3);
    expect(progress.total).toBe(7);
  });

  it('should require stakeholder approval for problem_review to solution_review', async () => {
    const docInReview = createTestDocument({ status: 'problem_review' });
    await storage.createDocument(docInReview);

    const check = await workflow.checkTransition(docInReview, 'solution_review');

    expect(check.allowed).toBe(false);
    const approvalBlocker = check.blockers.find((b) =>
      b.requirement.description.includes('stakeholder')
    );
    expect(approvalBlocker).toBeDefined();
  });

  it('should allow transition with required approvals', async () => {
    const docInReview = createTestDocument({ status: 'problem_review' });
    await storage.createDocument(docInReview);

    const approvalEngine = new ApprovalEngine({ storage });
    const approval = await approvalEngine.requestApproval({
      documentId: docInReview.id,
      documentStatus: docInReview.status,
      reviewerId: 'stakeholder-1',
      role: 'stakeholder',
    });
    await approvalEngine.approve(approval.id);

    const check = await workflow.checkTransition(docInReview, 'solution_review');
    expect(check.allowed).toBe(true);
  });

  it('should block transition with unresolved blockers', async () => {
    const docInReview = createTestDocument({ status: 'problem_review' });
    await storage.createDocument(docInReview);

    const commentEngine = new CommentEngine({ storage });
    await commentEngine.createComment({
      documentId: docInReview.id,
      authorId: 'user-1',
      type: 'blocker',
      content: 'Critical issue',
    });

    const approvalEngine = new ApprovalEngine({ storage });
    const approval = await approvalEngine.requestApproval({
      documentId: docInReview.id,
      documentStatus: docInReview.status,
      reviewerId: 'stakeholder-1',
      role: 'stakeholder',
    });
    await approvalEngine.approve(approval.id);

    const check = await workflow.checkTransition(docInReview, 'solution_review');
    expect(check.allowed).toBe(false);
    expect(check.blockers.some((b) => b.requirement.description.includes('blocker'))).toBe(true);
  });
});

describe('formatTransitionCheck', () => {
  it('should format allowed transition', () => {
    const result = {
      allowed: true,
      from: 'draft' as const,
      to: 'problem_review' as const,
      checks: [
        {
          passed: true,
          requirement: {
            type: 'section_complete' as const,
            sectionId: 'problem',
            description: 'Problem section complete',
          },
        },
      ],
      blockers: [],
    };

    const formatted = formatTransitionCheck(result);

    expect(formatted).toContain('ALLOWED');
    expect(formatted).toContain('draft');
    expect(formatted).toContain('problem_review');
  });

  it('should format blocked transition', () => {
    const result = {
      allowed: false,
      from: 'problem_review' as const,
      to: 'solution_review' as const,
      checks: [
        {
          passed: false,
          requirement: {
            type: 'approvals' as const,
            roles: ['stakeholder' as const],
            description: 'Stakeholder approval required',
          },
          details: 'Missing approvals: stakeholder',
        },
      ],
      blockers: [
        {
          passed: false,
          requirement: {
            type: 'approvals' as const,
            roles: ['stakeholder' as const],
            description: 'Stakeholder approval required',
          },
          details: 'Missing approvals: stakeholder',
        },
      ],
    };

    const formatted = formatTransitionCheck(result);

    expect(formatted).toContain('BLOCKED');
    expect(formatted).toContain('Blockers');
    expect(formatted).toContain('stakeholder');
  });
});
