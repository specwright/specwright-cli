import { writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { getTemplateById, loadTemplatesFromDirectory } from '../../core/templates/loader.js';
import { exportToMarkdown } from '../../exporters/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');
const DEFAULT_TEMPLATES_PATH = join(homedir(), '.aiprd', 'templates');

export function registerExportCommand(program: Command): void {
  program
    .command('export <docId>')
    .description('Export a document to different formats')
    .option('-t, --to <format>', 'Export format: markdown', 'markdown')
    .option('-o, --output <file>', 'Output file path')
    .option('--no-metadata', 'Exclude metadata from export')
    .option('--no-status', 'Exclude status from export')
    .option('--toc', 'Include table of contents')
    .action(async (docId: string, options: ExportCommandOptions) => {
      try {
        await runExportCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type ExportCommandOptions = {
  to: string;
  output?: string;
  metadata: boolean;
  status: boolean;
  toc?: boolean;
};

async function runExportCommand(docId: string, options: ExportCommandOptions): Promise<void> {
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

  spinner.text = 'Exporting document...';

  if (options.to !== 'markdown') {
    spinner.fail(`Unsupported format: ${options.to}. Only 'markdown' is supported.`);
    return;
  }

  const markdown = exportToMarkdown(document, template, {
    includeMetadata: options.metadata,
    includeStatus: options.status,
    includeToc: options.toc,
  });

  if (options.output) {
    const outputPath = resolve(options.output);
    await writeFile(outputPath, markdown, 'utf-8');
    spinner.succeed(`Exported to ${outputPath}`);
  } else {
    spinner.stop();
    console.log(markdown);
  }
}
