import { homedir } from 'node:os';
import { join } from 'node:path';
import { select } from '@inquirer/prompts';
import chalk from 'chalk';
import type { Command } from 'commander';
import ora from 'ora';
import { formatReadinessScore, generateDocument } from '../../core/generator/index.js';
import {
  runInteractiveInterview,
  saveInterviewState,
  showInterviewSummary,
} from '../../core/interview/index.js';
import { ClaudeAdapter } from '../../core/llm/claude.js';
import { loadTemplatesFromDirectory } from '../../core/templates/loader.js';
import type { Template } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_TEMPLATES_DIR = join(process.cwd(), 'templates');
const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerNewCommand(program: Command): void {
  program
    .command('new')
    .description('Create a new PRD document through guided interview')
    .option('-t, --template <id>', 'Use specific template')
    .option('--templates-dir <path>', 'Path to templates directory', DEFAULT_TEMPLATES_DIR)
    .option('--skip-interview', 'Skip interview (for testing)')
    .option('--author <id>', 'Author ID', 'cli-user')
    .action(async (options: NewCommandOptions) => {
      try {
        await runNewCommand(options);
      } catch (error) {
        if (error instanceof Error && error.message.includes('User force closed')) {
          console.log(chalk.yellow('\nInterview cancelled.'));
          process.exit(0);
        }
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type NewCommandOptions = {
  template?: string;
  templatesDir: string;
  skipInterview?: boolean;
  author: string;
};

async function runNewCommand(options: NewCommandOptions): Promise<void> {
  console.log(chalk.bold.cyan('\n📝 AI PRD Generator\n'));

  const spinner = ora('Loading templates...').start();
  let templates: Template[];

  try {
    templates = await loadTemplatesFromDirectory(options.templatesDir);
    spinner.succeed(`Loaded ${templates.length} templates`);
  } catch {
    spinner.fail('Failed to load templates');
    console.log(
      chalk.yellow('Make sure templates directory exists and contains valid YAML files.')
    );
    return;
  }

  if (templates.length === 0) {
    console.log(chalk.yellow('No templates found. Create templates in the templates/ directory.'));
    return;
  }

  let selectedTemplate: Template;

  if (options.template) {
    const found = templates.find(
      (t) => t.id === options.template || t.name.toLowerCase() === options.template?.toLowerCase()
    );
    if (!found) {
      console.log(chalk.red(`Template "${options.template}" not found.`));
      console.log(chalk.dim('Available templates:'));
      for (const t of templates) {
        console.log(chalk.dim(`  - ${t.id}: ${t.name}`));
      }
      return;
    }
    selectedTemplate = found;
    console.log(chalk.green(`Using template: ${selectedTemplate.name}`));
  } else {
    const choice = await select({
      message: 'Select a template:',
      choices: templates.map((t) => ({
        name: `${t.name} - ${t.description}`,
        value: t.id,
      })),
    });

    const found = templates.find((t) => t.id === choice);
    if (!found) {
      console.log(chalk.red('Template selection failed.'));
      return;
    }
    selectedTemplate = found;
  }

  if (!selectedTemplate.interviewQuestions || selectedTemplate.interviewQuestions.length === 0) {
    console.log(chalk.yellow('This template has no interview questions defined.'));
    console.log(chalk.dim('A minimal document will be created.'));
  }

  console.log();

  const interviewState = await runInteractiveInterview(selectedTemplate, undefined, {
    onProgress: (current, total) => {
      process.stdout.write(chalk.dim(`\rProgress: ${current}/${total}`));
    },
  });

  await showInterviewSummary(selectedTemplate, interviewState);

  const config = await loadConfig();
  const apiKey = config.anthropic.apiKey ?? process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.log(chalk.yellow('\nNo API key found. Saving interview state for later...'));

    const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
    const interviewId = await saveInterviewState(storagePath, interviewState);

    console.log(chalk.green(`Interview saved: ${interviewId}`));
    console.log(chalk.dim('Set ANTHROPIC_API_KEY environment variable to generate documents.'));
    return;
  }

  const generateSpinner = ora('Generating document...').start();

  try {
    const llm = new ClaudeAdapter({
      provider: 'anthropic',
      apiKey,
      model: config.anthropic.model,
      maxTokens: config.anthropic.maxTokens,
    });

    const result = await generateDocument(llm, selectedTemplate, interviewState, options.author, {
      onSectionStart: (name) => {
        generateSpinner.text = `Generating: ${name}...`;
      },
      onSectionComplete: (name) => {
        generateSpinner.text = `Completed: ${name}`;
      },
      onError: (error, section) => {
        console.log(chalk.yellow(`\nWarning: Error generating ${section}: ${error.message}`));
      },
    });

    generateSpinner.succeed('Document generated!');

    const storage = new FilesystemStorage(config.storage.path ?? DEFAULT_STORAGE_PATH);
    await storage.createDocument(result.document);

    console.log(chalk.green.bold(`\n✓ Document created: ${result.document.id}`));
    console.log(chalk.dim(`  Title: ${result.document.title}`));
    console.log(chalk.dim(`  Template: ${selectedTemplate.name}`));
    console.log(chalk.dim(`  Status: ${result.document.status}`));

    if (result.readinessScore) {
      console.log(`\n${formatReadinessScore(result.readinessScore)}`);
    }

    console.log(chalk.cyan('\nNext steps:'));
    console.log(chalk.dim(`  aiprd review ${result.document.id}    # Get AI review`));
    console.log(chalk.dim(`  aiprd export ${result.document.id}    # Export to markdown`));
  } catch (error) {
    generateSpinner.fail('Failed to generate document');
    throw error;
  }
}
