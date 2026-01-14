import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { type Template, TemplateSchema } from '../../models/index.js';

export class TemplateLoadError extends Error {
  constructor(
    message: string,
    public readonly templatePath?: string
  ) {
    super(message);
    this.name = 'TemplateLoadError';
  }
}

export async function loadTemplate(filePath: string): Promise<Template> {
  try {
    const content = await readFile(filePath, 'utf-8');
    const parsed = parseYaml(content);
    return TemplateSchema.parse(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new TemplateLoadError(`Template file not found: ${filePath}`, filePath);
    }
    if (error instanceof Error) {
      throw new TemplateLoadError(`Failed to load template: ${error.message}`, filePath);
    }
    throw new TemplateLoadError('Unknown error loading template', filePath);
  }
}

export async function loadTemplatesFromDirectory(dirPath: string): Promise<Template[]> {
  try {
    const files = await readdir(dirPath);
    const yamlFiles = files.filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'));

    const templates: Template[] = [];
    const errors: string[] = [];

    for (const file of yamlFiles) {
      try {
        const template = await loadTemplate(join(dirPath, file));
        templates.push(template);
      } catch (error) {
        errors.push(`${file}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    if (errors.length > 0 && templates.length === 0) {
      throw new TemplateLoadError(`Failed to load any templates:\n${errors.join('\n')}`);
    }

    return templates;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new TemplateLoadError(`Templates directory not found: ${dirPath}`);
    }
    if (error instanceof TemplateLoadError) {
      throw error;
    }
    throw new TemplateLoadError(
      `Failed to load templates: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

export function getTemplateById(templates: Template[], id: string): Template | undefined {
  return templates.find((t) => t.id === id);
}

export function getTemplatesByCategory(
  templates: Template[],
  category: Template['category']
): Template[] {
  return templates.filter((t) => t.category === category);
}
