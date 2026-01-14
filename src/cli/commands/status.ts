import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { calculateReadinessScore, formatReadinessScore } from '../../core/generator/index.js';
import { loadTemplatesFromDirectory } from '../../core/templates/loader.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_TEMPLATES_DIR = join(process.cwd(), 'templates');
const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerStatusCommand(program: Command): void {
  program
    .command('status <docId>')
    .description('Show readiness score and status of a PRD document')
    .option('--templates-dir <path>', 'Path to templates directory', DEFAULT_TEMPLATES_DIR)
    .action(async (docId: string, options: StatusCommandOptions) => {
      try {
        await runStatusCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type StatusCommandOptions = {
  templatesDir: string;
};

async function runStatusCommand(docId: string, options: StatusCommandOptions): Promise<void> {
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

  spinner.text = 'Loading template...';
  const templates = await loadTemplatesFromDirectory(options.templatesDir);
  const template = templates.find((t) => t.id === document.templateId);

  if (!template) {
    spinner.fail(`Template not found: ${document.templateId}`);
    return;
  }

  spinner.text = 'Calculating readiness score...';
  const readinessScore = calculateReadinessScore(document, template);

  spinner.succeed('Analysis complete!');

  console.log(chalk.bold.cyan(`\n📊 Status: ${document.title}\n`));

  console.log(chalk.dim('Document Info:'));
  console.log(chalk.dim(`  ID: ${document.id}`));
  console.log(chalk.dim(`  Status: ${document.status}`));
  console.log(chalk.dim(`  Template: ${template.name}`));
  console.log(chalk.dim(`  Version: ${document.version}`));
  console.log(chalk.dim(`  Last Updated: ${new Date(document.updatedAt).toLocaleString()}`));

  if (document.reviewers.length > 0) {
    console.log(chalk.dim(`  Reviewers: ${document.reviewers.join(', ')}`));
  }

  console.log();
  console.log(formatReadinessScore(readinessScore));

  const statusColor = getStatusColor(document.status);
  console.log(`\n${statusColor(`Current Status: ${document.status.toUpperCase()}`)}`);

  const nextStatus = getNextStatus(document.status);
  if (nextStatus) {
    console.log(chalk.dim(`Next status: ${nextStatus}`));
    console.log(chalk.dim(`Run: aiprd advance ${docId}`));
  }
}

function getStatusColor(status: string): (text: string) => string {
  switch (status) {
    case 'draft':
      return chalk.yellow;
    case 'review':
      return chalk.blue;
    case 'approved':
      return chalk.green;
    case 'in_development':
      return chalk.cyan;
    case 'launched':
      return chalk.magenta;
    case 'archived':
      return chalk.gray;
    default:
      return chalk.white;
  }
}

function getNextStatus(status: string): string | undefined {
  const transitions: Record<string, string> = {
    draft: 'review',
    review: 'approved',
    approved: 'in_development',
    in_development: 'launched',
    launched: 'archived',
  };
  return transitions[status];
}
