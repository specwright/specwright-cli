import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { getTemplateById, loadTemplatesFromDirectory } from '../../core/templates/loader.js';
import { exportToMarkdown } from '../../exporters/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');
const DEFAULT_TEMPLATES_PATH = join(homedir(), '.aiprd', 'templates');

export function registerEditCommand(program: Command): void {
  program
    .command('edit <docId>')
    .description('Open a document in your default editor')
    .option('-s, --section <section>', 'Edit only a specific section')
    .action(async (docId: string, options: EditCommandOptions) => {
      try {
        await runEditCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type EditCommandOptions = {
  section?: string;
};

async function runEditCommand(docId: string, options: EditCommandOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const spinner = ora('Loading document...').start();

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    spinner.fail(`Document not found: ${docId}`);
    return;
  }
  const document = docResult.data;

  let template: Awaited<ReturnType<typeof loadTemplatesFromDirectory>>[number] | undefined;
  if (document.templateId) {
    try {
      const templatesDir = config.templates?.path ?? DEFAULT_TEMPLATES_PATH;
      const templates = await loadTemplatesFromDirectory(templatesDir);
      template = getTemplateById(templates, document.templateId);
    } catch {
      // Template not found, continue without it
    }
  }

  const editor = process.env.EDITOR ?? process.env.VISUAL ?? 'vi';

  const tempDir = await mkdtemp(join(tmpdir(), 'aiprd-edit-'));
  const tempFile = join(tempDir, `${document.id}.md`);

  try {
    let content: string;

    if (options.section) {
      const sectionContent = document.sections[options.section];
      if (sectionContent === undefined) {
        spinner.fail(`Section not found: ${options.section}`);
        return;
      }
      content = sectionContent;
    } else {
      content = exportToMarkdown(document, template, {
        includeMetadata: false,
        includeStatus: false,
        includeToc: false,
      });
    }

    await writeFile(tempFile, content, 'utf-8');

    spinner.stop();
    console.log(chalk.dim(`Opening ${editor}...`));

    await openEditor(editor, tempFile);

    const updatedContent = await readFile(tempFile, 'utf-8');

    if (updatedContent === content) {
      console.log(chalk.yellow('No changes made.'));
      return;
    }

    spinner.start('Saving changes...');

    if (options.section) {
      document.sections[options.section] = updatedContent;
    } else {
      const parsed = parseMarkdownSections(updatedContent);
      for (const [sectionId, sectionContent] of Object.entries(parsed)) {
        document.sections[sectionId] = sectionContent;
      }
    }

    const updateResult = await storage.updateDocument(document.id, {
      sections: document.sections,
      updatedAt: new Date().toISOString(),
    });

    if (!updateResult.success) {
      spinner.fail(`Failed to save: ${updateResult.error}`);
      return;
    }

    spinner.succeed('Changes saved successfully.');
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

function openEditor(editor: string, filePath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(editor, [filePath], {
      stdio: 'inherit',
      shell: true,
    });

    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Editor exited with code ${code}`));
      }
    });

    child.on('error', reject);
  });
}

function parseMarkdownSections(markdown: string): Record<string, string> {
  const sections: Record<string, string> = {};
  const lines = markdown.split('\n');

  let currentSection = '';
  let currentContent: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);

    if (headingMatch?.[1]) {
      if (currentSection && currentContent.length > 0) {
        sections[currentSection] = currentContent.join('\n').trim();
      }

      currentSection = normalizeToSectionId(headingMatch[1]);
      currentContent = [];
    } else if (currentSection) {
      currentContent.push(line);
    }
  }

  if (currentSection && currentContent.length > 0) {
    sections[currentSection] = currentContent.join('\n').trim();
  }

  return sections;
}

function normalizeToSectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '_');
}
