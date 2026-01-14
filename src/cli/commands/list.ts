import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import type { Document, DocumentStatus } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerListCommand(program: Command): void {
  program
    .command('list')
    .description('List all documents')
    .option('-s, --status <status>', 'Filter by status')
    .option('--sort <field>', 'Sort by: created, updated, title', 'updated')
    .option('--limit <n>', 'Limit number of results', '20')
    .action(async (options: ListCommandOptions) => {
      try {
        await runListCommand(options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type ListCommandOptions = {
  status?: string;
  sort: string;
  limit: string;
};

const STATUS_ICONS: Record<DocumentStatus, string> = {
  draft: '\u2712',
  problem_review: '\u{1F50D}',
  solution_review: '\u{1F9EA}',
  approved: '\u2705',
  in_development: '\u{1F6A7}',
  launched: '\u{1F680}',
  archived: '\u{1F4E6}',
};

const STATUS_COLORS: Record<DocumentStatus, (s: string) => string> = {
  draft: chalk.gray,
  problem_review: chalk.yellow,
  solution_review: chalk.cyan,
  approved: chalk.green,
  in_development: chalk.blue,
  launched: chalk.magenta,
  archived: chalk.dim,
};

async function runListCommand(options: ListCommandOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const spinner = ora('Loading documents...').start();

  const result = await storage.listDocuments();
  if (!result.success) {
    spinner.fail(`Failed to list documents: ${result.error}`);
    return;
  }

  let documents = result.data;

  if (options.status) {
    const statusFilter = options.status as DocumentStatus;
    documents = documents.filter((d) => d.status === statusFilter);
  }

  documents = sortDocuments(documents, options.sort);

  const limit = Number.parseInt(options.limit, 10);
  if (!Number.isNaN(limit) && limit > 0) {
    documents = documents.slice(0, limit);
  }

  spinner.stop();

  if (documents.length === 0) {
    console.log(chalk.yellow('\nNo documents found.'));
    console.log(chalk.dim('Create a new document with: aiprd new'));
    return;
  }

  console.log(chalk.bold.cyan(`\nDocuments (${documents.length}):\n`));

  for (const doc of documents) {
    printDocument(doc);
  }

  console.log(chalk.dim(`\nShowing ${documents.length} document(s).`));
}

function sortDocuments(documents: Document[], sortField: string): Document[] {
  const sorted = [...documents];

  switch (sortField) {
    case 'created':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'updated':
      sorted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      break;
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    default:
      sorted.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  return sorted;
}

function printDocument(doc: Document): void {
  const icon = STATUS_ICONS[doc.status] ?? '\u2022';
  const colorFn = STATUS_COLORS[doc.status] ?? chalk.white;
  const statusLabel = doc.status.replace(/_/g, ' ');

  const updatedDate = new Date(doc.updatedAt).toLocaleDateString();
  const shortId = doc.id.substring(0, 8);

  console.log(`${icon} ${chalk.bold(doc.title)}`);
  console.log(`   ${chalk.dim('ID:')} ${shortId}`);
  console.log(`   ${chalk.dim('Status:')} ${colorFn(statusLabel)}`);
  console.log(`   ${chalk.dim('Updated:')} ${updatedDate}`);
  console.log();
}

export function formatDocumentList(documents: Document[]): string {
  if (documents.length === 0) {
    return 'No documents found.';
  }

  let output = `Found ${documents.length} document(s):\n\n`;

  for (const doc of documents) {
    const icon = STATUS_ICONS[doc.status] ?? '\u2022';
    const statusLabel = doc.status.replace(/_/g, ' ');
    const shortId = doc.id.substring(0, 8);
    const updatedDate = new Date(doc.updatedAt).toLocaleDateString();

    output += `${icon} ${doc.title}\n`;
    output += `   ID: ${shortId} | Status: ${statusLabel} | Updated: ${updatedDate}\n\n`;
  }

  return output;
}
