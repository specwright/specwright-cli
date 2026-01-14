import { confirm, input, select } from '@inquirer/prompts';
import chalk from 'chalk';
import ora from 'ora';
import type { Template } from '../../models/index.js';
import { InterviewEngine, type InterviewEvent } from './engine.js';
import type { InterviewPhase, InterviewQuestion, InterviewState } from './types.js';

export type InterviewUIOptions = {
  onProgress?: (current: number, total: number) => void;
  onPhaseChange?: (phase: InterviewPhase) => void;
};

export async function runInteractiveInterview(
  template: Template,
  existingState?: InterviewState,
  options?: InterviewUIOptions
): Promise<InterviewState> {
  const engine = new InterviewEngine(template, existingState);

  console.log(chalk.bold.cyan(`\n📝 Starting Interview: ${template.name}\n`));
  console.log(chalk.dim(template.description));
  console.log();

  while (!engine.isComplete()) {
    const question = engine.getCurrentQuestion();
    if (!question) break;

    const progress = engine.getProgress();
    options?.onProgress?.(progress.current, progress.total);

    const phaseLabel = formatPhaseName(question.phase);
    console.log(chalk.cyan(`\n[${phaseLabel}] (${progress.current}/${progress.total})`));

    const response = await promptQuestion(question);

    if (response === null) {
      if (!question.required) {
        engine.skipQuestion(question.id);
        console.log(chalk.dim('  Skipped'));
        continue;
      }
      console.log(chalk.yellow('  This question is required'));
      continue;
    }

    const events = engine.submitAnswer(question.id, response);
    processEvents(events, options);
  }

  console.log(chalk.green.bold('\n✓ Interview complete!\n'));

  return engine.getState();
}

async function promptQuestion(question: InterviewQuestion): Promise<string | string[] | null> {
  console.log(chalk.bold(`\n${question.question}`));

  if (question.hint) {
    console.log(chalk.dim(`  ${question.hint}`));
  }

  const requiredNote = question.required ? chalk.red('*') : chalk.dim('(optional)');
  console.log(requiredNote);

  try {
    switch (question.inputType) {
      case 'text':
        return await promptText(question);
      case 'multiline':
        return await promptMultiline(question);
      case 'select':
        return await promptSelect(question);
      case 'multiselect':
        return await promptMultiselect(question);
      default:
        return await promptText(question);
    }
  } catch {
    return null;
  }
}

async function promptText(question: InterviewQuestion): Promise<string | null> {
  const response = await input({
    message: '>',
    validate: (value) => {
      if (question.required && value.trim().length === 0) {
        return 'This field is required';
      }
      return true;
    },
  });

  return response.trim() || null;
}

async function promptMultiline(question: InterviewQuestion): Promise<string | null> {
  console.log(chalk.dim('  (Enter multiple lines, press Enter twice when done)'));

  const lines: string[] = [];
  let emptyLineCount = 0;

  while (emptyLineCount < 1) {
    const line = await input({ message: '>' });

    if (line.trim() === '') {
      emptyLineCount++;
    } else {
      emptyLineCount = 0;
      lines.push(line);
    }
  }

  const response = lines.join('\n').trim();

  if (question.required && response.length === 0) {
    console.log(chalk.yellow('  This field is required'));
    return promptMultiline(question);
  }

  return response || null;
}

async function promptSelect(question: InterviewQuestion): Promise<string | null> {
  if (!question.options || question.options.length === 0) {
    return promptText(question);
  }

  const choices = question.options.map((opt) => ({
    name: opt,
    value: opt,
  }));

  if (!question.required) {
    choices.push({ name: chalk.dim('(Skip)'), value: '__SKIP__' });
  }

  const response = await select({
    message: 'Select one:',
    choices,
  });

  return response === '__SKIP__' ? null : response;
}

async function promptMultiselect(question: InterviewQuestion): Promise<string[] | null> {
  if (!question.options || question.options.length === 0) {
    const text = await promptText(question);
    return text ? [text] : null;
  }

  console.log(chalk.dim('  Select options (y/n for each):'));

  const selected: string[] = [];

  for (const option of question.options) {
    const include = await confirm({
      message: `  ${option}?`,
      default: false,
    });

    if (include) {
      selected.push(option);
    }
  }

  if (question.required && selected.length === 0) {
    console.log(chalk.yellow('  Please select at least one option'));
    return promptMultiselect(question);
  }

  return selected.length > 0 ? selected : null;
}

function processEvents(events: InterviewEvent[], options?: InterviewUIOptions): void {
  for (const event of events) {
    switch (event.type) {
      case 'phase_complete':
        console.log(chalk.green(`\n✓ ${formatPhaseName(event.phase)} complete!`));
        if (event.nextPhase) {
          console.log(chalk.cyan(`  Moving to ${formatPhaseName(event.nextPhase)}...`));
          options?.onPhaseChange?.(event.nextPhase);
        }
        break;

      case 'follow_up':
        console.log(chalk.yellow('\n  Follow-up question(s) triggered'));
        break;

      case 'validation_error':
        console.log(chalk.red(`\n  Error: ${event.error}`));
        break;

      case 'phase_blocked':
        console.log(chalk.yellow(`\n  Cannot proceed: ${event.reason}`));
        break;

      case 'interview_complete':
        break;

      case 'question':
        break;
    }
  }
}

function formatPhaseName(phase: InterviewPhase): string {
  const names: Record<InterviewPhase, string> = {
    context: 'Context & Scope',
    problem: 'Problem Definition',
    solution: 'Solution Design',
    success: 'Success & Risks',
  };

  return names[phase] ?? phase;
}

export async function showInterviewSummary(
  template: Template,
  state: InterviewState
): Promise<void> {
  const spinner = ora('Generating summary...').start();

  await new Promise((resolve) => setTimeout(resolve, 500));

  spinner.succeed('Interview Summary');

  console.log(chalk.bold(`\nTemplate: ${template.name}`));
  console.log(chalk.dim(`Started: ${new Date(state.startedAt).toLocaleString()}`));
  console.log(chalk.dim(`Last Activity: ${new Date(state.lastActivityAt).toLocaleString()}`));
  console.log();

  const answeredCount = state.answers.filter((a) => !a.skipped).length;
  const skippedCount = state.answers.filter((a) => a.skipped).length;

  console.log(chalk.cyan('Progress:'));
  console.log(`  Answered: ${chalk.green(answeredCount)}`);
  console.log(`  Skipped: ${chalk.yellow(skippedCount)}`);
  console.log(
    `  Status: ${state.completed ? chalk.green('Complete') : chalk.yellow('In Progress')}`
  );
  console.log();
}
