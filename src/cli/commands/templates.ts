import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';
import type { Command } from 'commander';
import {
  TemplateLoadError,
  getTemplateById,
  loadTemplatesFromDirectory,
} from '../../core/templates/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, '../../../templates');

export function registerTemplatesCommand(program: Command): void {
  const templatesCmd = program
    .command('templates')
    .description('List and inspect available document templates');

  templatesCmd
    .command('list', { isDefault: true })
    .description('List all available templates')
    .action(async () => {
      try {
        const templates = await loadTemplatesFromDirectory(TEMPLATES_DIR);

        if (templates.length === 0) {
          console.log(chalk.yellow('No templates found.'));
          return;
        }

        console.log(chalk.bold('\nAvailable Templates\n'));

        const categoryOrder = ['exploration', 'specification', 'handoff'] as const;
        const grouped = new Map<string, typeof templates>();

        for (const template of templates) {
          const category = template.category;
          if (!grouped.has(category)) {
            grouped.set(category, []);
          }
          grouped.get(category)?.push(template);
        }

        for (const category of categoryOrder) {
          const categoryTemplates = grouped.get(category);
          if (categoryTemplates && categoryTemplates.length > 0) {
            console.log(chalk.cyan.bold(`  ${formatCategory(category)}`));
            for (const template of categoryTemplates) {
              console.log(`    ${chalk.green(template.id.padEnd(20))} ${template.name}`);
              console.log(`    ${' '.repeat(20)} ${chalk.dim(truncate(template.description, 60))}`);
            }
            console.log();
          }
        }

        console.log(chalk.dim(`Use ${chalk.cyan('aiprd templates show <id>')} for details.`));
      } catch (error) {
        handleError(error);
      }
    });

  templatesCmd
    .command('show <id>')
    .description('Show details of a specific template')
    .action(async (id: string) => {
      try {
        const templates = await loadTemplatesFromDirectory(TEMPLATES_DIR);
        const template = getTemplateById(templates, id);

        if (!template) {
          console.error(chalk.red(`Template not found: ${id}`));
          console.log(chalk.dim('\nAvailable templates:'));
          for (const t of templates) {
            console.log(chalk.dim(`  - ${t.id}`));
          }
          process.exit(1);
        }

        console.log();
        console.log(chalk.bold.cyan(template.name));
        console.log(chalk.dim(`ID: ${template.id} | Version: ${template.version}`));
        console.log();
        console.log(template.description);
        console.log();

        console.log(chalk.bold('Sections:'));
        for (const section of template.sections) {
          const requiredBadge = section.required ? chalk.red('*') : ' ';
          console.log(`  ${requiredBadge} ${chalk.green(section.title)}`);
          console.log(`    ${chalk.dim(truncate(section.description, 70))}`);
        }
        console.log();

        console.log(chalk.bold('Interview Questions:'));
        const phases = ['context', 'problem', 'solution', 'success'] as const;
        const questionsByPhase = new Map<string, typeof template.interviewQuestions>();

        for (const q of template.interviewQuestions) {
          if (!questionsByPhase.has(q.phase)) {
            questionsByPhase.set(q.phase, []);
          }
          questionsByPhase.get(q.phase)?.push(q);
        }

        for (const phase of phases) {
          const questions = questionsByPhase.get(phase);
          if (questions && questions.length > 0) {
            console.log(`  ${chalk.cyan(formatPhase(phase))}`);
            for (const q of questions) {
              const requiredBadge = q.required ? chalk.red('*') : ' ';
              console.log(`    ${requiredBadge} ${q.question}`);
            }
          }
        }

        console.log();
        console.log(chalk.dim(`${chalk.red('*')} Required`));
      } catch (error) {
        handleError(error);
      }
    });
}

function formatCategory(category: string): string {
  const labels: Record<string, string> = {
    exploration: 'Exploration',
    specification: 'Specification',
    handoff: 'Handoff',
  };
  return labels[category] ?? category;
}

function formatPhase(phase: string): string {
  const labels: Record<string, string> = {
    context: 'Context & Scope',
    problem: 'Problem Definition',
    solution: 'Solution Design',
    success: 'Success & Risks',
  };
  return labels[phase] ?? phase;
}

function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen - 3)}...`;
}

function handleError(error: unknown): void {
  if (error instanceof TemplateLoadError) {
    console.error(chalk.red(`Error: ${error.message}`));
  } else if (error instanceof Error) {
    console.error(chalk.red(`Error: ${error.message}`));
  } else {
    console.error(chalk.red('An unknown error occurred'));
  }
  process.exit(1);
}
