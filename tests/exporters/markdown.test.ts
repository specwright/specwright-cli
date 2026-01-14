import { describe, expect, it } from 'vitest';
import { MarkdownExporter, exportToMarkdown } from '../../src/exporters/markdown.js';
import type { Document, Template } from '../../src/models/index.js';

const createTestDocument = (overrides?: Partial<Document>): Document => ({
  id: 'doc-1',
  title: 'Test PRD',
  templateId: 'test-template',
  templateVersion: '1.0.0',
  status: 'draft',
  authorId: 'author-1',
  sections: {
    problem: 'Users struggle to find content quickly.',
    solution: 'Implement AI-powered search.',
    metrics: 'Reduce search time by 50%.',
  },
  interviewResponses: {},
  createdAt: '2026-01-14T12:00:00.000Z',
  updatedAt: '2026-01-14T14:00:00.000Z',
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
    { id: 'non-goals', title: 'Non-Goals', description: 'What we wont do', required: false },
  ],
  interviewQuestions: [],
});

describe('MarkdownExporter', () => {
  it('should export document with title', () => {
    const doc = createTestDocument();
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc);

    expect(result).toContain('# Test PRD');
  });

  it('should include metadata when enabled', () => {
    const doc = createTestDocument();
    const exporter = new MarkdownExporter({ includeMetadata: true });
    const result = exporter.export(doc);

    expect(result).toContain('**Author:** author-1');
    expect(result).toContain('**Version:** 1');
  });

  it('should exclude metadata when disabled', () => {
    const doc = createTestDocument();
    const exporter = new MarkdownExporter({ includeMetadata: false });
    const result = exporter.export(doc);

    expect(result).not.toContain('**Author:**');
    expect(result).not.toContain('**Version:**');
  });

  it('should include status when enabled', () => {
    const doc = createTestDocument({ status: 'approved' });
    const exporter = new MarkdownExporter({ includeStatus: true });
    const result = exporter.export(doc);

    expect(result).toContain('**Status:** Approved');
  });

  it('should exclude status when disabled', () => {
    const doc = createTestDocument();
    const exporter = new MarkdownExporter({ includeStatus: false });
    const result = exporter.export(doc);

    expect(result).not.toContain('**Status:**');
  });

  it('should render sections from template', () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc, template);

    expect(result).toContain('## Problem Statement');
    expect(result).toContain('## Proposed Solution');
    expect(result).toContain('## Success Metrics');
    expect(result).toContain('Users struggle to find content quickly.');
  });

  it('should show placeholder for missing required sections', () => {
    const doc = createTestDocument({ sections: { problem: 'Some problem' } });
    const template = createTestTemplate();
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc, template);

    expect(result).toContain('*This section is required but has not been filled in yet.*');
  });

  it('should show placeholder for missing optional sections', () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc, template);

    expect(result).toContain('## Non-Goals');
    expect(result).toContain('*No content provided.*');
  });

  it('should include table of contents when enabled', () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const exporter = new MarkdownExporter({ includeToc: true });
    const result = exporter.export(doc, template);

    expect(result).toContain('## Table of Contents');
    expect(result).toContain('[Problem Statement]');
    expect(result).toContain('[Non-Goals]');
    expect(result).toContain('*(empty)*');
  });

  it('should render sections without template', () => {
    const doc = createTestDocument();
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc);

    expect(result).toContain('## Problem');
    expect(result).toContain('## Solution');
    expect(result).toContain('## Metrics');
  });

  it('should format section titles correctly', () => {
    const doc = createTestDocument({
      sections: {
        'user-stories': 'As a user...',
        success_metrics: 'KPI data...',
      },
    });
    const exporter = new MarkdownExporter();
    const result = exporter.export(doc);

    expect(result).toContain('## User Stories');
    expect(result).toContain('## Success Metrics');
  });
});

describe('exportToMarkdown', () => {
  it('should export document with default options', () => {
    const doc = createTestDocument();
    const result = exportToMarkdown(doc);

    expect(result).toContain('# Test PRD');
    expect(result).toContain('**Author:**');
    expect(result).toContain('**Status:**');
  });

  it('should accept custom options', () => {
    const doc = createTestDocument();
    const result = exportToMarkdown(doc, undefined, {
      includeMetadata: false,
      includeStatus: false,
    });

    expect(result).not.toContain('**Author:**');
    expect(result).not.toContain('**Status:**');
  });

  it('should accept template', () => {
    const doc = createTestDocument();
    const template = createTestTemplate();
    const result = exportToMarkdown(doc, template);

    expect(result).toContain('## Problem Statement');
    expect(result).toContain('## Proposed Solution');
  });
});
