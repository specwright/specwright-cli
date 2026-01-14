import { describe, expect, it } from 'vitest';
import {
  CommentSchema,
  CommentStatusSchema,
  CommentTargetTypeSchema,
  CommentTypeSchema,
} from '../../src/models/comment.js';

describe('CommentTypeSchema', () => {
  it('should accept valid comment types', () => {
    const validTypes = ['blocker', 'question', 'suggestion', 'note', 'approval'];
    for (const type of validTypes) {
      expect(CommentTypeSchema.parse(type)).toBe(type);
    }
  });

  it('should reject invalid types', () => {
    expect(() => CommentTypeSchema.parse('invalid')).toThrow();
  });
});

describe('CommentStatusSchema', () => {
  it('should accept valid statuses', () => {
    const validStatuses = ['open', 'resolved', 'wont_fix'];
    for (const status of validStatuses) {
      expect(CommentStatusSchema.parse(status)).toBe(status);
    }
  });
});

describe('CommentTargetTypeSchema', () => {
  it('should accept valid target types', () => {
    const validTargets = ['document', 'section', 'line'];
    for (const target of validTargets) {
      expect(CommentTargetTypeSchema.parse(target)).toBe(target);
    }
  });
});

describe('CommentSchema', () => {
  const validComment = {
    id: 'comment-123',
    documentId: 'doc-456',
    type: 'question',
    status: 'open',
    targetType: 'section',
    targetId: 'problem',
    content: 'What about edge case X?',
    authorId: 'user-1',
    mentions: ['user-2'],
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
  };

  it('should parse a valid comment', () => {
    const result = CommentSchema.parse(validComment);
    expect(result.id).toBe('comment-123');
    expect(result.type).toBe('question');
    expect(result.status).toBe('open');
  });

  it('should accept optional fields', () => {
    const commentWithOptionals = {
      ...validComment,
      parentId: 'comment-100',
      resolvedBy: 'user-3',
      resolvedAt: '2024-01-16T10:00:00.000Z',
      resolutionNote: 'Addressed in v2',
    };

    const result = CommentSchema.parse(commentWithOptionals);
    expect(result.parentId).toBe('comment-100');
    expect(result.resolvedBy).toBe('user-3');
  });

  it('should work without targetId for document-level comments', () => {
    const { targetId: _, ...docLevelComment } = validComment;
    const modified = { ...docLevelComment, targetType: 'document' };
    const result = CommentSchema.parse(modified);
    expect(result.targetId).toBeUndefined();
  });

  it('should reject empty content', () => {
    expect(() => CommentSchema.parse({ ...validComment, content: '' })).toThrow();
  });

  it('should reject invalid timestamps', () => {
    expect(() => CommentSchema.parse({ ...validComment, createdAt: 'invalid' })).toThrow();
  });

  it('should accept empty mentions array', () => {
    const result = CommentSchema.parse({ ...validComment, mentions: [] });
    expect(result.mentions).toEqual([]);
  });
});
