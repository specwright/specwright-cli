import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  TemplateLoadError,
  getTemplateById,
  getTemplatesByCategory,
  loadTemplate,
  loadTemplatesFromDirectory,
} from '../../src/core/templates/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REAL_TEMPLATES_DIR = join(__dirname, '../../templates');

describe('Template Loader', () => {
  describe('loadTemplatesFromDirectory (real templates)', () => {
    it('should load all real templates', async () => {
      const templates = await loadTemplatesFromDirectory(REAL_TEMPLATES_DIR);
      expect(templates.length).toBe(3);
    });

    it('should load standard-prd template correctly', async () => {
      const templates = await loadTemplatesFromDirectory(REAL_TEMPLATES_DIR);
      const standardPrd = getTemplateById(templates, 'standard-prd');

      expect(standardPrd).toBeDefined();
      expect(standardPrd?.name).toBe('Standard PRD');
      expect(standardPrd?.category).toBe('specification');
      expect(standardPrd?.sections.length).toBeGreaterThan(0);
      expect(standardPrd?.interviewQuestions.length).toBeGreaterThan(0);
    });

    it('should load one-pager template correctly', async () => {
      const templates = await loadTemplatesFromDirectory(REAL_TEMPLATES_DIR);
      const onePager = getTemplateById(templates, 'one-pager');

      expect(onePager).toBeDefined();
      expect(onePager?.name).toBe('One-Pager');
      expect(onePager?.category).toBe('exploration');
    });

    it('should load technical-spec template correctly', async () => {
      const templates = await loadTemplatesFromDirectory(REAL_TEMPLATES_DIR);
      const techSpec = getTemplateById(templates, 'technical-spec');

      expect(techSpec).toBeDefined();
      expect(techSpec?.name).toBe('Technical Spec');
      expect(techSpec?.category).toBe('handoff');
    });
  });

  describe('getTemplatesByCategory', () => {
    it('should filter templates by category', async () => {
      const templates = await loadTemplatesFromDirectory(REAL_TEMPLATES_DIR);

      const exploration = getTemplatesByCategory(templates, 'exploration');
      expect(exploration.length).toBe(1);
      expect(exploration[0]?.id).toBe('one-pager');

      const specification = getTemplatesByCategory(templates, 'specification');
      expect(specification.length).toBe(1);
      expect(specification[0]?.id).toBe('standard-prd');

      const handoff = getTemplatesByCategory(templates, 'handoff');
      expect(handoff.length).toBe(1);
      expect(handoff[0]?.id).toBe('technical-spec');
    });
  });

  describe('loadTemplate (individual files)', () => {
    let testDir: string;

    beforeEach(async () => {
      testDir = join(tmpdir(), `aiprd-template-test-${Date.now()}`);
      await mkdir(testDir, { recursive: true });
    });

    afterEach(async () => {
      await rm(testDir, { recursive: true, force: true });
    });

    it('should load a valid template file', async () => {
      const templateContent = `
id: test-template
name: Test Template
description: A test template
version: "1.0.0"
category: exploration
sections:
  - id: section1
    title: Section 1
    description: First section
    required: true
interviewQuestions:
  - id: q1
    phase: context
    question: "What is this?"
    inputType: text
    required: true
`;
      const filePath = join(testDir, 'test.yaml');
      await writeFile(filePath, templateContent);

      const template = await loadTemplate(filePath);
      expect(template.id).toBe('test-template');
      expect(template.name).toBe('Test Template');
      expect(template.sections.length).toBe(1);
      expect(template.interviewQuestions.length).toBe(1);
    });

    it('should throw TemplateLoadError for non-existent file', async () => {
      await expect(loadTemplate(join(testDir, 'nonexistent.yaml'))).rejects.toThrow(
        TemplateLoadError
      );
    });

    it('should throw TemplateLoadError for invalid YAML', async () => {
      const filePath = join(testDir, 'invalid.yaml');
      await writeFile(filePath, 'invalid: yaml: content: [');

      await expect(loadTemplate(filePath)).rejects.toThrow(TemplateLoadError);
    });

    it('should throw TemplateLoadError for invalid schema', async () => {
      const invalidTemplate = `
id: ""
name: Test
`;
      const filePath = join(testDir, 'invalid-schema.yaml');
      await writeFile(filePath, invalidTemplate);

      await expect(loadTemplate(filePath)).rejects.toThrow(TemplateLoadError);
    });
  });

  describe('loadTemplatesFromDirectory (with fixtures)', () => {
    let testDir: string;

    beforeEach(async () => {
      testDir = join(tmpdir(), `aiprd-templates-dir-test-${Date.now()}`);
      await mkdir(testDir, { recursive: true });
    });

    afterEach(async () => {
      await rm(testDir, { recursive: true, force: true });
    });

    const validTemplate = (id: string) => `
id: ${id}
name: Template ${id}
description: Description for ${id}
version: "1.0.0"
category: exploration
sections:
  - id: s1
    title: Section
    description: A section
    required: true
interviewQuestions:
  - id: q1
    phase: context
    question: "Question?"
    inputType: text
    required: true
`;

    it('should load multiple templates from directory', async () => {
      await writeFile(join(testDir, 'template1.yaml'), validTemplate('template1'));
      await writeFile(join(testDir, 'template2.yaml'), validTemplate('template2'));

      const templates = await loadTemplatesFromDirectory(testDir);
      expect(templates.length).toBe(2);
    });

    it('should ignore non-yaml files', async () => {
      await writeFile(join(testDir, 'template1.yaml'), validTemplate('template1'));
      await writeFile(join(testDir, 'readme.txt'), 'Some readme content');
      await writeFile(join(testDir, 'config.json'), '{}');

      const templates = await loadTemplatesFromDirectory(testDir);
      expect(templates.length).toBe(1);
    });

    it('should throw for non-existent directory', async () => {
      await expect(loadTemplatesFromDirectory(join(testDir, 'nonexistent'))).rejects.toThrow(
        TemplateLoadError
      );
    });

    it('should continue loading if some templates fail', async () => {
      await writeFile(join(testDir, 'valid.yaml'), validTemplate('valid'));
      await writeFile(join(testDir, 'invalid.yaml'), 'invalid: yaml: [');

      const templates = await loadTemplatesFromDirectory(testDir);
      expect(templates.length).toBe(1);
      expect(templates[0]?.id).toBe('valid');
    });
  });
});
