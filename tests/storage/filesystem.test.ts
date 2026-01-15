import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ApprovalRequest, Comment, Document, Portfolio } from '../../src/models/index.js';
import { FilesystemStorage } from '../../src/storage/filesystem.js';

describe('FilesystemStorage', () => {
  let storage: FilesystemStorage;
  let testDir: string;

  beforeEach(async () => {
    testDir = join(tmpdir(), `aiprd-test-${Date.now()}`);
    storage = new FilesystemStorage(testDir);
    await storage.initialize();
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  const createTestDocument = (id: string): Document => ({
    id,
    title: `Test Document ${id}`,
    templateId: 'standard-prd',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'user-1',
    sections: { problem: 'Problem content' },
    interviewResponses: { q1: 'Answer 1' },
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
    version: 1,
    reviewers: [],
  });

  const createTestComment = (id: string, documentId: string): Comment => ({
    id,
    documentId,
    type: 'question',
    status: 'open',
    targetType: 'document',
    content: 'Test comment',
    authorId: 'user-1',
    mentions: [],
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
  });

  const createTestApproval = (id: string, documentId: string): ApprovalRequest => ({
    id,
    documentId,
    documentStatus: 'problem_review',
    reviewerId: 'user-2',
    reviewerRole: 'Engineering Lead',
    approvalType: 'required',
    decision: 'pending',
    requestedAt: '2024-01-15T10:00:00.000Z',
    deadline: '2024-01-20T10:00:00.000Z',
  });

  const createTestPortfolio = (id: string): Portfolio => ({
    id,
    name: `Test Portfolio ${id}`,
    description: 'A test portfolio',
    documents: ['doc-1', 'doc-2'],
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
  });

  describe('Document operations', () => {
    it('should create and retrieve a document', async () => {
      const doc = createTestDocument('doc-1');
      const createResult = await storage.createDocument(doc);
      expect(createResult.success).toBe(true);

      const getResult = await storage.getDocument('doc-1');
      expect(getResult.success).toBe(true);
      if (getResult.success) {
        expect(getResult.data.title).toBe('Test Document doc-1');
      }
    });

    it('should return error for non-existent document', async () => {
      const result = await storage.getDocument('non-existent');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('not found');
      }
    });

    it('should update a document', async () => {
      const doc = createTestDocument('doc-2');
      await storage.createDocument(doc);

      const updateResult = await storage.updateDocument('doc-2', {
        title: 'Updated Title',
        status: 'problem_review',
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.title).toBe('Updated Title');
        expect(updateResult.data.status).toBe('problem_review');
      }
    });

    it('should delete a document', async () => {
      const doc = createTestDocument('doc-3');
      await storage.createDocument(doc);

      const deleteResult = await storage.deleteDocument('doc-3');
      expect(deleteResult.success).toBe(true);

      const getResult = await storage.getDocument('doc-3');
      expect(getResult.success).toBe(false);
    });

    it('should list documents', async () => {
      await storage.createDocument(createTestDocument('doc-a'));
      await storage.createDocument(createTestDocument('doc-b'));
      await storage.createDocument(createTestDocument('doc-c'));

      const result = await storage.listDocuments();
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(3);
      }
    });

    it('should support pagination in listDocuments', async () => {
      await storage.createDocument(createTestDocument('doc-1'));
      await storage.createDocument(createTestDocument('doc-2'));
      await storage.createDocument(createTestDocument('doc-3'));

      const result = await storage.listDocuments({ limit: 2, offset: 0 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });
  });

  describe('Comment operations', () => {
    it('should create and retrieve a comment', async () => {
      const comment = createTestComment('comment-1', 'doc-1');
      const createResult = await storage.createComment(comment);
      expect(createResult.success).toBe(true);

      const getResult = await storage.getComment('comment-1');
      expect(getResult.success).toBe(true);
      if (getResult.success) {
        expect(getResult.data.content).toBe('Test comment');
      }
    });

    it('should list comments for a document', async () => {
      await storage.createComment(createTestComment('c1', 'doc-1'));
      await storage.createComment(createTestComment('c2', 'doc-1'));
      await storage.createComment(createTestComment('c3', 'doc-2'));

      const result = await storage.listComments('doc-1');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });

    it('should update a comment', async () => {
      await storage.createComment(createTestComment('c1', 'doc-1'));

      const result = await storage.updateComment('c1', {
        status: 'resolved',
        resolvedBy: 'user-2',
        resolvedAt: '2024-01-16T10:00:00.000Z',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('resolved');
        expect(result.data.resolvedBy).toBe('user-2');
      }
    });

    it('should delete a comment', async () => {
      await storage.createComment(createTestComment('c1', 'doc-1'));
      const deleteResult = await storage.deleteComment('c1');
      expect(deleteResult.success).toBe(true);

      const getResult = await storage.getComment('c1');
      expect(getResult.success).toBe(false);
    });
  });

  describe('Approval operations', () => {
    it('should create and retrieve an approval', async () => {
      const approval = createTestApproval('approval-1', 'doc-1');
      const createResult = await storage.createApproval(approval);
      expect(createResult.success).toBe(true);

      const getResult = await storage.getApproval('approval-1');
      expect(getResult.success).toBe(true);
      if (getResult.success) {
        expect(getResult.data.reviewerRole).toBe('Engineering Lead');
      }
    });

    it('should list approvals for a document', async () => {
      await storage.createApproval(createTestApproval('a1', 'doc-1'));
      await storage.createApproval(createTestApproval('a2', 'doc-1'));
      await storage.createApproval(createTestApproval('a3', 'doc-2'));

      const result = await storage.listApprovals('doc-1');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });

    it('should update an approval', async () => {
      await storage.createApproval(createTestApproval('a1', 'doc-1'));

      const result = await storage.updateApproval('a1', {
        decision: 'approved',
        comment: 'Looks great!',
        respondedAt: '2024-01-18T10:00:00.000Z',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.decision).toBe('approved');
        expect(result.data.comment).toBe('Looks great!');
      }
    });

    it('should delete an approval', async () => {
      await storage.createApproval(createTestApproval('a1', 'doc-1'));
      const deleteResult = await storage.deleteApproval('a1');
      expect(deleteResult.success).toBe(true);

      const getResult = await storage.getApproval('a1');
      expect(getResult.success).toBe(false);
    });
  });

  describe('Portfolio operations', () => {
    it('should create and retrieve a portfolio', async () => {
      const portfolio = createTestPortfolio('portfolio-1');
      const createResult = await storage.createPortfolio(portfolio);
      expect(createResult.success).toBe(true);

      const getResult = await storage.getPortfolio('portfolio-1');
      expect(getResult.success).toBe(true);
      if (getResult.success) {
        expect(getResult.data.name).toBe('Test Portfolio portfolio-1');
        expect(getResult.data.documents.length).toBe(2);
      }
    });

    it('should return error for non-existent portfolio', async () => {
      const result = await storage.getPortfolio('non-existent');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('not found');
      }
    });

    it('should update a portfolio', async () => {
      await storage.createPortfolio(createTestPortfolio('portfolio-2'));

      const updateResult = await storage.updatePortfolio('portfolio-2', {
        name: 'Updated Portfolio',
        documents: ['doc-1', 'doc-2', 'doc-3'],
      });

      expect(updateResult.success).toBe(true);
      if (updateResult.success) {
        expect(updateResult.data.name).toBe('Updated Portfolio');
        expect(updateResult.data.documents.length).toBe(3);
      }
    });

    it('should delete a portfolio', async () => {
      await storage.createPortfolio(createTestPortfolio('portfolio-3'));

      const deleteResult = await storage.deletePortfolio('portfolio-3');
      expect(deleteResult.success).toBe(true);

      const getResult = await storage.getPortfolio('portfolio-3');
      expect(getResult.success).toBe(false);
    });

    it('should list portfolios', async () => {
      await storage.createPortfolio(createTestPortfolio('portfolio-a'));
      await storage.createPortfolio(createTestPortfolio('portfolio-b'));
      await storage.createPortfolio(createTestPortfolio('portfolio-c'));

      const result = await storage.listPortfolios();
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(3);
      }
    });

    it('should support pagination in listPortfolios', async () => {
      await storage.createPortfolio(createTestPortfolio('portfolio-1'));
      await storage.createPortfolio(createTestPortfolio('portfolio-2'));
      await storage.createPortfolio(createTestPortfolio('portfolio-3'));

      const result = await storage.listPortfolios({ limit: 2, offset: 0 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.length).toBe(2);
      }
    });
  });
});
