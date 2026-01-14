import { describe, expect, it } from 'vitest';
import { DocumentSchema, DocumentStatusSchema } from '../../src/models/document.js';

describe('DocumentStatusSchema', () => {
  it('should accept valid status values', () => {
    const validStatuses = [
      'draft',
      'problem_review',
      'solution_review',
      'approved',
      'in_development',
      'launched',
      'archived',
    ];

    for (const status of validStatuses) {
      expect(DocumentStatusSchema.parse(status)).toBe(status);
    }
  });

  it('should reject invalid status values', () => {
    expect(() => DocumentStatusSchema.parse('invalid')).toThrow();
    expect(() => DocumentStatusSchema.parse('')).toThrow();
    expect(() => DocumentStatusSchema.parse(123)).toThrow();
  });
});

describe('DocumentSchema', () => {
  const validDocument = {
    id: 'doc-123',
    title: 'Test PRD',
    templateId: 'standard-prd',
    templateVersion: '1.0.0',
    status: 'draft',
    authorId: 'user-1',
    sections: {
      problem: '# Problem\nThis is the problem.',
      solution: '# Solution\nThis is the solution.',
    },
    interviewResponses: {
      q1: 'Answer 1',
      q2: ['Option A', 'Option B'],
    },
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T12:00:00.000Z',
    version: 1,
    reviewers: ['user-2', 'user-3'],
  };

  it('should parse a valid document', () => {
    const result = DocumentSchema.parse(validDocument);
    expect(result.id).toBe('doc-123');
    expect(result.title).toBe('Test PRD');
    expect(result.status).toBe('draft');
  });

  it('should accept optional fields', () => {
    const docWithOptionals = {
      ...validDocument,
      reviewDeadline: '2024-01-20T10:00:00.000Z',
      readinessScore: 75,
      lastAnalyzed: '2024-01-15T11:00:00.000Z',
    };

    const result = DocumentSchema.parse(docWithOptionals);
    expect(result.reviewDeadline).toBe('2024-01-20T10:00:00.000Z');
    expect(result.readinessScore).toBe(75);
    expect(result.lastAnalyzed).toBe('2024-01-15T11:00:00.000Z');
  });

  it('should reject documents with missing required fields', () => {
    const { id: _, ...withoutId } = validDocument;
    expect(() => DocumentSchema.parse(withoutId)).toThrow();

    const { title: __, ...withoutTitle } = validDocument;
    expect(() => DocumentSchema.parse(withoutTitle)).toThrow();
  });

  it('should reject invalid status', () => {
    const invalid = { ...validDocument, status: 'invalid_status' };
    expect(() => DocumentSchema.parse(invalid)).toThrow();
  });

  it('should reject empty id or title', () => {
    expect(() => DocumentSchema.parse({ ...validDocument, id: '' })).toThrow();
    expect(() => DocumentSchema.parse({ ...validDocument, title: '' })).toThrow();
  });

  it('should reject invalid timestamps', () => {
    expect(() => DocumentSchema.parse({ ...validDocument, createdAt: 'not-a-date' })).toThrow();
    expect(() => DocumentSchema.parse({ ...validDocument, updatedAt: 'invalid' })).toThrow();
  });

  it('should reject invalid readinessScore range', () => {
    expect(() => DocumentSchema.parse({ ...validDocument, readinessScore: -1 })).toThrow();
    expect(() => DocumentSchema.parse({ ...validDocument, readinessScore: 101 })).toThrow();
  });

  it('should accept readinessScore at boundaries', () => {
    expect(DocumentSchema.parse({ ...validDocument, readinessScore: 0 }).readinessScore).toBe(0);
    expect(DocumentSchema.parse({ ...validDocument, readinessScore: 100 }).readinessScore).toBe(
      100
    );
  });

  it('should reject non-positive version', () => {
    expect(() => DocumentSchema.parse({ ...validDocument, version: 0 })).toThrow();
    expect(() => DocumentSchema.parse({ ...validDocument, version: -1 })).toThrow();
  });
});
