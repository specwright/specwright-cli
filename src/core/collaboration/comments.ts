import { randomUUID } from 'node:crypto';
import type { Comment, CommentType } from '../../models/index.js';
import type { Storage } from '../../storage/interface.js';

export type CommentStatus = 'open' | 'resolved' | 'wont_fix';

export type CreateCommentInput = {
  documentId: string;
  authorId: string;
  type: CommentType;
  content: string;
  targetSection?: string | undefined;
  parentId?: string | undefined;
};

export type ResolveCommentInput = {
  commentId: string;
  resolvedBy: string;
  resolutionNote?: string | undefined;
  status?: 'resolved' | 'wont_fix';
};

export type CommentEngineConfig = {
  storage: Storage;
};

export class CommentEngine {
  private storage: Storage;

  constructor(config: CommentEngineConfig) {
    this.storage = config.storage;
  }

  async createComment(input: CreateCommentInput): Promise<Comment> {
    const now = new Date().toISOString();

    const comment: Comment = {
      id: randomUUID(),
      documentId: input.documentId,
      authorId: input.authorId,
      type: input.type,
      content: input.content,
      targetType: input.targetSection ? 'section' : 'document',
      targetId: input.targetSection ?? input.documentId,
      parentId: input.parentId,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      mentions: extractMentions(input.content),
    };

    const result = await this.storage.createComment(comment);
    if (!result.success) {
      throw new Error(`Failed to create comment: ${result.error}`);
    }

    return result.data;
  }

  async getComment(id: string): Promise<Comment | undefined> {
    const result = await this.storage.getComment(id);
    if (!result.success) {
      return undefined;
    }
    return result.data;
  }

  async listComments(documentId: string): Promise<Comment[]> {
    const result = await this.storage.listComments(documentId);
    if (!result.success) {
      return [];
    }
    return result.data;
  }

  async listOpenComments(documentId: string): Promise<Comment[]> {
    const comments = await this.listComments(documentId);
    return comments.filter((c) => c.status === 'open');
  }

  async listBlockers(documentId: string): Promise<Comment[]> {
    const comments = await this.listComments(documentId);
    return comments.filter((c) => c.type === 'blocker' && c.status === 'open');
  }

  async resolveComment(input: ResolveCommentInput): Promise<Comment> {
    const comment = await this.getComment(input.commentId);
    if (!comment) {
      throw new Error(`Comment not found: ${input.commentId}`);
    }

    if (comment.status !== 'open') {
      throw new Error(`Comment is already ${comment.status}`);
    }

    const status = input.status ?? 'resolved';
    const now = new Date().toISOString();

    const result = await this.storage.updateComment(input.commentId, {
      status,
      resolvedBy: input.resolvedBy,
      resolvedAt: now,
      resolutionNote: input.resolutionNote,
      updatedAt: now,
    });

    if (!result.success) {
      throw new Error(`Failed to resolve comment: ${result.error}`);
    }

    return result.data;
  }

  async replyToComment(parentId: string, authorId: string, content: string): Promise<Comment> {
    const parent = await this.getComment(parentId);
    if (!parent) {
      throw new Error(`Parent comment not found: ${parentId}`);
    }

    return this.createComment({
      documentId: parent.documentId,
      authorId,
      type: 'note',
      content,
      targetSection: parent.targetType === 'section' ? parent.targetId : undefined,
      parentId,
    });
  }

  async getCommentThread(commentId: string): Promise<Comment[]> {
    const comment = await this.getComment(commentId);
    if (!comment) {
      return [];
    }

    const allComments = await this.listComments(comment.documentId);

    let rootId = commentId;
    let current = comment;
    while (current.parentId) {
      rootId = current.parentId;
      const parent = allComments.find((c) => c.id === current.parentId);
      if (!parent) break;
      current = parent;
    }

    const thread: Comment[] = [];
    const queue = [rootId];

    while (queue.length > 0) {
      const id = queue.shift();
      const c = allComments.find((com) => com.id === id);
      if (c) {
        thread.push(c);
        const replies = allComments.filter((com) => com.parentId === c.id);
        queue.push(...replies.map((r) => r.id));
      }
    }

    return thread.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async hasUnresolvedBlockers(documentId: string): Promise<boolean> {
    const blockers = await this.listBlockers(documentId);
    return blockers.length > 0;
  }

  async getCommentStats(documentId: string): Promise<{
    total: number;
    open: number;
    resolved: number;
    blockers: number;
    questions: number;
    suggestions: number;
  }> {
    const comments = await this.listComments(documentId);

    return {
      total: comments.length,
      open: comments.filter((c) => c.status === 'open').length,
      resolved: comments.filter((c) => c.status === 'resolved').length,
      blockers: comments.filter((c) => c.type === 'blocker' && c.status === 'open').length,
      questions: comments.filter((c) => c.type === 'question' && c.status === 'open').length,
      suggestions: comments.filter((c) => c.type === 'suggestion').length,
    };
  }
}

function extractMentions(content: string): string[] {
  const mentionPattern = /@(\w+)/g;
  const matches = content.matchAll(mentionPattern);
  return [...new Set([...matches].map((m) => m[1]).filter((m): m is string => !!m))];
}

export function formatComment(comment: Comment): string {
  const typeIcons: Record<CommentType, string> = {
    blocker: '🛑',
    question: '❓',
    suggestion: '💡',
    note: '📝',
    approval: '✅',
  };

  const statusIcons: Record<string, string> = {
    open: '○',
    resolved: '✓',
    wont_fix: '✗',
  };

  const icon = typeIcons[comment.type];
  const status = statusIcons[comment.status];
  const date = new Date(comment.createdAt).toLocaleDateString();

  let output = `${icon} ${comment.type.toUpperCase()} [${status}] - ${date}\n`;
  output += `   By: ${comment.authorId}\n`;
  if (comment.targetType === 'section') {
    output += `   Section: ${comment.targetId}\n`;
  }
  output += `   ${comment.content}\n`;

  if (comment.status !== 'open' && comment.resolvedBy) {
    output += `   Resolved by: ${comment.resolvedBy}`;
    if (comment.resolutionNote) {
      output += ` - ${comment.resolutionNote}`;
    }
    output += '\n';
  }

  return output;
}

export function formatCommentList(comments: Comment[]): string {
  if (comments.length === 0) {
    return 'No comments found.';
  }

  let output = `Found ${comments.length} comment(s):\n\n`;
  for (const comment of comments) {
    output += formatComment(comment);
    output += '\n';
  }

  return output;
}
