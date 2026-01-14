import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import type { ApprovalRole } from '../../core/collaboration/approvals.js';
import {
  ApprovalEngine,
  formatApproval,
  formatApprovalList,
} from '../../core/collaboration/index.js';
import type { ApprovalRequest } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerApproveCommand(program: Command): void {
  program
    .command('approve <docId>')
    .description('Approve a document')
    .option('-r, --role <role>', 'Your approval role', 'stakeholder')
    .option('-f, --feedback <text>', 'Approval feedback')
    .option('--author <id>', 'Your user ID', 'cli-user')
    .action(async (docId: string, options: ApproveCommandOptions) => {
      try {
        await runApproveCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

export function registerRequestReviewCommand(program: Command): void {
  program
    .command('request-review <docId>')
    .description('Request review from specific reviewers')
    .option('--reviewers <ids>', 'Comma-separated reviewer IDs')
    .option('-r, --role <role>', 'Requested role', 'stakeholder')
    .option('-m, --message <text>', 'Message to reviewers')
    .option('--author <id>', 'Your user ID', 'cli-user')
    .action(async (docId: string, options: RequestReviewOptions) => {
      try {
        await runRequestReviewCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

export function registerApprovalsCommand(program: Command): void {
  program
    .command('approvals <docId>')
    .description('List approval requests for a document')
    .option('-p, --pending', 'Show only pending approvals')
    .action(async (docId: string, options: ApprovalsListOptions) => {
      try {
        await runApprovalsCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type ApproveCommandOptions = {
  role: string;
  feedback?: string;
  author: string;
};

type RequestReviewOptions = {
  reviewers?: string;
  role: string;
  message?: string;
  author: string;
};

type ApprovalsListOptions = {
  pending?: boolean;
};

async function runApproveCommand(docId: string, options: ApproveCommandOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const engine = new ApprovalEngine({ storage });
  const role = validateRole(options.role);

  const approval = await engine.requestApproval({
    documentId: docId,
    documentStatus: docResult.data.status,
    reviewerId: options.author,
    role,
    message: 'Self-approval via CLI',
  });

  const approved = await engine.approve(approval.id, options.feedback);

  console.log(chalk.green('✅ Document approved:'));
  console.log(formatApproval(approved));
}

async function runRequestReviewCommand(
  docId: string,
  options: RequestReviewOptions
): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const engine = new ApprovalEngine({ storage });
  const role = validateRole(options.role);

  const reviewerIds = options.reviewers
    ? options.reviewers.split(',').map((r) => r.trim())
    : ['reviewer'];

  const approvals = [];
  for (const reviewerId of reviewerIds) {
    const approval = await engine.requestApproval({
      documentId: docId,
      documentStatus: docResult.data.status,
      reviewerId,
      role,
      message: options.message,
    });
    approvals.push(approval);
  }

  console.log(chalk.green(`✉️ Review requested from ${approvals.length} reviewer(s):`));
  for (const approval of approvals) {
    console.log(formatApproval(approval));
  }

  console.log(chalk.dim('\nReviewers can approve with: aiprd approve <docId>'));
}

async function runApprovalsCommand(docId: string, options: ApprovalsListOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const engine = new ApprovalEngine({ storage });

  let approvals: ApprovalRequest[];
  if (options.pending) {
    approvals = await engine.getPendingApprovals(docId);
    console.log(chalk.bold.cyan(`\n⏳ Pending Approvals for ${docResult.data.title}:\n`));
  } else {
    approvals = await engine.listApprovals(docId);
    console.log(chalk.bold.cyan(`\n📋 All Approvals for ${docResult.data.title}:\n`));
  }

  console.log(formatApprovalList(approvals));

  const stats = await engine.getApprovalStats(docId);
  console.log(
    chalk.dim(
      `\nStats: ${stats.pending} pending, ${stats.approved} approved, ${stats.changesRequested} changes requested`
    )
  );
}

function validateRole(role: string): ApprovalRole {
  const validRoles: ApprovalRole[] = [
    'pm_lead',
    'engineering_lead',
    'design_lead',
    'stakeholder',
    'qa_lead',
    'executive',
  ];
  if (validRoles.includes(role as ApprovalRole)) {
    return role as ApprovalRole;
  }
  console.log(chalk.yellow(`Invalid role "${role}", defaulting to "stakeholder"`));
  return 'stakeholder';
}
