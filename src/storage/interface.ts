import type { ApprovalRequest, Comment, Document, Portfolio } from '../models/index.js';

export type StorageResult<T> = { success: true; data: T } | { success: false; error: string };

export type ListOptions = {
  limit?: number;
  offset?: number;
};

export interface Storage {
  // Document operations
  createDocument(document: Document): Promise<StorageResult<Document>>;
  getDocument(id: string): Promise<StorageResult<Document>>;
  updateDocument(id: string, document: Partial<Document>): Promise<StorageResult<Document>>;
  deleteDocument(id: string): Promise<StorageResult<void>>;
  listDocuments(options?: ListOptions): Promise<StorageResult<Document[]>>;

  // Comment operations
  createComment(comment: Comment): Promise<StorageResult<Comment>>;
  getComment(id: string): Promise<StorageResult<Comment>>;
  updateComment(id: string, comment: Partial<Comment>): Promise<StorageResult<Comment>>;
  deleteComment(id: string): Promise<StorageResult<void>>;
  listComments(documentId: string, options?: ListOptions): Promise<StorageResult<Comment[]>>;

  // Approval operations
  createApproval(approval: ApprovalRequest): Promise<StorageResult<ApprovalRequest>>;
  getApproval(id: string): Promise<StorageResult<ApprovalRequest>>;
  updateApproval(
    id: string,
    approval: Partial<ApprovalRequest>
  ): Promise<StorageResult<ApprovalRequest>>;
  deleteApproval(id: string): Promise<StorageResult<void>>;
  listApprovals(
    documentId: string,
    options?: ListOptions
  ): Promise<StorageResult<ApprovalRequest[]>>;

  // Portfolio operations
  createPortfolio(portfolio: Portfolio): Promise<StorageResult<Portfolio>>;
  getPortfolio(id: string): Promise<StorageResult<Portfolio>>;
  updatePortfolio(id: string, portfolio: Partial<Portfolio>): Promise<StorageResult<Portfolio>>;
  deletePortfolio(id: string): Promise<StorageResult<void>>;
  listPortfolios(options?: ListOptions): Promise<StorageResult<Portfolio[]>>;
}
