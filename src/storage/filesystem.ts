import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type ApprovalRequest,
  ApprovalRequestSchema,
  type Comment,
  CommentSchema,
  type Document,
  DocumentSchema,
  type Portfolio,
  PortfolioSchema,
} from '../models/index.js';
import type { ListOptions, Storage, StorageResult } from './interface.js';

export class FilesystemStorage implements Storage {
  private readonly documentsPath: string;
  private readonly commentsPath: string;
  private readonly approvalsPath: string;
  private readonly portfoliosPath: string;

  constructor(basePath: string) {
    this.documentsPath = join(basePath, 'documents');
    this.commentsPath = join(basePath, 'comments');
    this.approvalsPath = join(basePath, 'approvals');
    this.portfoliosPath = join(basePath, 'portfolios');
  }

  async initialize(): Promise<void> {
    await mkdir(this.documentsPath, { recursive: true });
    await mkdir(this.commentsPath, { recursive: true });
    await mkdir(this.approvalsPath, { recursive: true });
    await mkdir(this.portfoliosPath, { recursive: true });
  }

  // Document operations
  async createDocument(document: Document): Promise<StorageResult<Document>> {
    try {
      const parsed = DocumentSchema.parse(document);
      const filePath = join(this.documentsPath, `${parsed.id}.json`);
      await writeFile(filePath, JSON.stringify(parsed, null, 2), 'utf-8');
      return { success: true, data: parsed };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async getDocument(id: string): Promise<StorageResult<Document>> {
    try {
      const filePath = join(this.documentsPath, `${id}.json`);
      const content = await readFile(filePath, 'utf-8');
      const parsed = DocumentSchema.parse(JSON.parse(content));
      return { success: true, data: parsed };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Document not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async updateDocument(id: string, updates: Partial<Document>): Promise<StorageResult<Document>> {
    const existingResult = await this.getDocument(id);
    if (!existingResult.success) {
      return existingResult;
    }

    const updated = { ...existingResult.data, ...updates, id };
    return this.createDocument(updated as Document);
  }

  async deleteDocument(id: string): Promise<StorageResult<void>> {
    try {
      const filePath = join(this.documentsPath, `${id}.json`);
      await rm(filePath);
      return { success: true, data: undefined };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Document not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async listDocuments(options?: ListOptions): Promise<StorageResult<Document[]>> {
    try {
      const files = await readdir(this.documentsPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      const documents: Document[] = [];
      for (const file of jsonFiles) {
        const filePath = join(this.documentsPath, file);
        const content = await readFile(filePath, 'utf-8');
        const parsed = DocumentSchema.parse(JSON.parse(content));
        documents.push(parsed);
      }

      // Sort by updatedAt descending
      documents.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? documents.length;
      const sliced = documents.slice(offset, offset + limit);

      return { success: true, data: sliced };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Comment operations
  async createComment(comment: Comment): Promise<StorageResult<Comment>> {
    try {
      const parsed = CommentSchema.parse(comment);
      const filePath = join(this.commentsPath, `${parsed.id}.json`);
      await writeFile(filePath, JSON.stringify(parsed, null, 2), 'utf-8');
      return { success: true, data: parsed };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async getComment(id: string): Promise<StorageResult<Comment>> {
    try {
      const filePath = join(this.commentsPath, `${id}.json`);
      const content = await readFile(filePath, 'utf-8');
      const parsed = CommentSchema.parse(JSON.parse(content));
      return { success: true, data: parsed };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Comment not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async updateComment(id: string, updates: Partial<Comment>): Promise<StorageResult<Comment>> {
    const existingResult = await this.getComment(id);
    if (!existingResult.success) {
      return existingResult;
    }

    const updated = { ...existingResult.data, ...updates, id };
    return this.createComment(updated as Comment);
  }

  async deleteComment(id: string): Promise<StorageResult<void>> {
    try {
      const filePath = join(this.commentsPath, `${id}.json`);
      await rm(filePath);
      return { success: true, data: undefined };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Comment not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async listComments(documentId: string, options?: ListOptions): Promise<StorageResult<Comment[]>> {
    try {
      const files = await readdir(this.commentsPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      const comments: Comment[] = [];
      for (const file of jsonFiles) {
        const filePath = join(this.commentsPath, file);
        const content = await readFile(filePath, 'utf-8');
        const parsed = CommentSchema.parse(JSON.parse(content));
        if (parsed.documentId === documentId) {
          comments.push(parsed);
        }
      }

      // Sort by createdAt ascending
      comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? comments.length;
      const sliced = comments.slice(offset, offset + limit);

      return { success: true, data: sliced };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Approval operations
  async createApproval(approval: ApprovalRequest): Promise<StorageResult<ApprovalRequest>> {
    try {
      const parsed = ApprovalRequestSchema.parse(approval);
      const filePath = join(this.approvalsPath, `${parsed.id}.json`);
      await writeFile(filePath, JSON.stringify(parsed, null, 2), 'utf-8');
      return { success: true, data: parsed };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async getApproval(id: string): Promise<StorageResult<ApprovalRequest>> {
    try {
      const filePath = join(this.approvalsPath, `${id}.json`);
      const content = await readFile(filePath, 'utf-8');
      const parsed = ApprovalRequestSchema.parse(JSON.parse(content));
      return { success: true, data: parsed };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Approval not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async updateApproval(
    id: string,
    updates: Partial<ApprovalRequest>
  ): Promise<StorageResult<ApprovalRequest>> {
    const existingResult = await this.getApproval(id);
    if (!existingResult.success) {
      return existingResult;
    }

    const updated = { ...existingResult.data, ...updates, id };
    return this.createApproval(updated as ApprovalRequest);
  }

  async deleteApproval(id: string): Promise<StorageResult<void>> {
    try {
      const filePath = join(this.approvalsPath, `${id}.json`);
      await rm(filePath);
      return { success: true, data: undefined };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Approval not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async listApprovals(
    documentId: string,
    options?: ListOptions
  ): Promise<StorageResult<ApprovalRequest[]>> {
    try {
      const files = await readdir(this.approvalsPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      const approvals: ApprovalRequest[] = [];
      for (const file of jsonFiles) {
        const filePath = join(this.approvalsPath, file);
        const content = await readFile(filePath, 'utf-8');
        const parsed = ApprovalRequestSchema.parse(JSON.parse(content));
        if (parsed.documentId === documentId) {
          approvals.push(parsed);
        }
      }

      // Sort by requestedAt descending
      approvals.sort(
        (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
      );

      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? approvals.length;
      const sliced = approvals.slice(offset, offset + limit);

      return { success: true, data: sliced };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Portfolio operations
  async createPortfolio(portfolio: Portfolio): Promise<StorageResult<Portfolio>> {
    try {
      const parsed = PortfolioSchema.parse(portfolio);
      const filePath = join(this.portfoliosPath, `${parsed.id}.json`);
      await writeFile(filePath, JSON.stringify(parsed, null, 2), 'utf-8');
      return { success: true, data: parsed };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async getPortfolio(id: string): Promise<StorageResult<Portfolio>> {
    try {
      const filePath = join(this.portfoliosPath, `${id}.json`);
      const content = await readFile(filePath, 'utf-8');
      const parsed = PortfolioSchema.parse(JSON.parse(content));
      return { success: true, data: parsed };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Portfolio not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async updatePortfolio(
    id: string,
    updates: Partial<Portfolio>
  ): Promise<StorageResult<Portfolio>> {
    const existingResult = await this.getPortfolio(id);
    if (!existingResult.success) {
      return existingResult;
    }

    const updated = { ...existingResult.data, ...updates, id };
    return this.createPortfolio(updated as Portfolio);
  }

  async deletePortfolio(id: string): Promise<StorageResult<void>> {
    try {
      const filePath = join(this.portfoliosPath, `${id}.json`);
      await rm(filePath);
      return { success: true, data: undefined };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { success: false, error: `Portfolio not found: ${id}` };
      }
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async listPortfolios(options?: ListOptions): Promise<StorageResult<Portfolio[]>> {
    try {
      const files = await readdir(this.portfoliosPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      const portfolios: Portfolio[] = [];
      for (const file of jsonFiles) {
        const filePath = join(this.portfoliosPath, file);
        const content = await readFile(filePath, 'utf-8');
        const parsed = PortfolioSchema.parse(JSON.parse(content));
        portfolios.push(parsed);
      }

      // Sort by updatedAt descending
      portfolios.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? portfolios.length;
      const sliced = portfolios.slice(offset, offset + limit);

      return { success: true, data: sliced };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}
