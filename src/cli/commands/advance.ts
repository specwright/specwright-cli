import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import { WorkflowEngine, formatTransitionCheck } from '../../core/collaboration/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerAdvanceCommand(program: Command): void {
  program
    .command('advance <docId>')
    .description('Advance document to next status')
    .option('--check', 'Check if advance is possible without doing it')
    .option('--force', 'Force advance (bypass gate checks)')
    .action(async (docId: string, options: AdvanceCommandOptions) => {
      try {
        await runAdvanceCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type AdvanceCommandOptions = {
  check?: boolean;
  force?: boolean;
};

async function runAdvanceCommand(docId: string, options: AdvanceCommandOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const document = docResult.data;
  const engine = new WorkflowEngine({ storage });

  const check = await engine.canAdvance(document);
  const progress = engine.getStatusProgress(document.status);

  console.log(chalk.bold.cyan(`\n📋 ${document.title}`));
  console.log(
    chalk.dim(`Current Status: ${document.status} (${progress.current}/${progress.total})`)
  );
  console.log();

  console.log(formatTransitionCheck(check));

  if (options.check) {
    return;
  }

  if (!check.allowed && !options.force) {
    console.log(chalk.yellow('\nAdvance blocked. Fix the issues above or use --force to bypass.'));
    return;
  }

  if (!check.allowed && options.force) {
    console.log(chalk.yellow('\n⚠️ Force advancing despite blockers...'));
    const nextStatus = engine.getNextStatus(document.status);
    if (nextStatus) {
      const result = await storage.updateDocument(document.id, {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
      if (result.success) {
        console.log(chalk.green(`✅ Document advanced to: ${nextStatus}`));
      } else {
        console.log(chalk.red(`Failed to advance: ${result.error}`));
      }
    }
    return;
  }

  const updated = await engine.advanceStatus(document);
  console.log(chalk.green(`\n✅ Document advanced to: ${updated.status}`));

  const nextStatus = engine.getNextStatus(updated.status);
  if (nextStatus) {
    console.log(chalk.dim(`Next step: Advance to ${nextStatus}`));
  } else {
    console.log(chalk.dim('This is the final status.'));
  }
}
