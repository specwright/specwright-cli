import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { AnalysisEngine, formatReviewResult } from '../../core/analysis/index.js';
import type { ReviewMode } from '../../core/analysis/index.js';
import { ClaudeAdapter } from '../../core/llm/claude.js';
import { loadTemplatesFromDirectory } from '../../core/templates/loader.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_TEMPLATES_DIR = join(process.cwd(), 'templates');
const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerReviewCommand(program: Command): void {
  program
    .command('review <docId>')
    .description('Review a PRD document with AI coaching')
    .option('-m, --mode <mode>', 'Review mode: quick, deep, or targeted', 'quick')
    .option('-s, --section <section>', 'Target section for targeted review')
    .option('--templates-dir <path>', 'Path to templates directory', DEFAULT_TEMPLATES_DIR)
    .action(async (docId: string, options: ReviewCommandOptions) => {
      try {
        await runReviewCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type ReviewCommandOptions = {
  mode: string;
  section?: string;
  templatesDir: string;
};

async function runReviewCommand(docId: string, options: ReviewCommandOptions): Promise<void> {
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

  const mode = validateMode(options.mode);

  spinner.text = `Running ${mode} review...`;

  const apiKey = config.anthropic.apiKey ?? process.env.ANTHROPIC_API_KEY;
  const llm =
    apiKey && mode === 'deep'
      ? new ClaudeAdapter({
          provider: 'anthropic',
          apiKey,
          model: config.anthropic.model,
          maxTokens: config.anthropic.maxTokens,
        })
      : undefined;

  const engine = new AnalysisEngine(
    { llm },
    {
      onPhaseStart: (phase) => {
        spinner.text = `${phase}...`;
      },
      onPhaseComplete: (phase) => {
        spinner.text = `Completed: ${phase}`;
      },
      onProgress: (current, total) => {
        spinner.text = `Analyzing... (${current}/${total})`;
      },
    }
  );

  const result = await engine.analyze(document, template, {
    mode,
    targetSection: options.section,
  });

  spinner.succeed('Review complete!');

  console.log(chalk.bold.cyan(`\n📋 Review: ${document.title}\n`));
  console.log(formatReviewResult(result));

  if (result.mode === 'quick' && result.gapsFound.length > 0) {
    console.log(chalk.yellow('\nTip: Run with --mode deep for a comprehensive CPO-level review'));
  }

  if (result.mode === 'deep') {
    console.log(
      chalk.cyan('\nTip: Run with --mode targeted --section <section> to focus on specific areas')
    );
  }
}

function validateMode(mode: string): ReviewMode {
  const validModes: ReviewMode[] = ['quick', 'deep', 'targeted'];
  if (validModes.includes(mode as ReviewMode)) {
    return mode as ReviewMode;
  }
  console.log(chalk.yellow(`Invalid mode "${mode}", defaulting to "quick"`));
  return 'quick';
}
