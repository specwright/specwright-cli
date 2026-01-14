import { homedir } from 'node:os';
import { join } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import { CommentEngine, formatComment, formatCommentList } from '../../core/collaboration/index.js';
import type { Comment, CommentType } from '../../models/index.js';
import { FilesystemStorage } from '../../storage/filesystem.js';
import { loadConfig } from '../../utils/config.js';

const DEFAULT_STORAGE_PATH = join(homedir(), '.aiprd', 'data');

export function registerCommentCommand(program: Command): void {
  program
    .command('comment <docId> [text]')
    .description('Add a comment to a document')
    .option('-t, --type <type>', 'Comment type: blocker, question, suggestion, note', 'note')
    .option('-s, --section <section>', 'Target section')
    .option('-r, --reply <commentId>', 'Reply to an existing comment')
    .action(async (docId: string, text: string | undefined, options: CommentCommandOptions) => {
      try {
        await runCommentCommand(docId, text, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

export function registerCommentsCommand(program: Command): void {
  program
    .command('comments <docId>')
    .description('List comments on a document')
    .option('-o, --open', 'Show only open comments')
    .option('-b, --blockers', 'Show only blocker comments')
    .action(async (docId: string, options: CommentsListOptions) => {
      try {
        await runCommentsCommand(docId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

export function registerResolveCommand(program: Command): void {
  program
    .command('resolve <commentId>')
    .description('Resolve a comment')
    .option('-n, --note <note>', 'Resolution note')
    .option('--wont-fix', 'Mark as wont fix instead of resolved')
    .option('--author <id>', 'Your user ID', 'cli-user')
    .action(async (commentId: string, options: ResolveCommandOptions) => {
      try {
        await runResolveCommand(commentId, options);
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
      }
    });
}

type CommentCommandOptions = {
  type: string;
  section?: string;
  reply?: string;
};

type CommentsListOptions = {
  open?: boolean;
  blockers?: boolean;
};

type ResolveCommandOptions = {
  note?: string;
  wontFix?: boolean;
  author: string;
};

async function runCommentCommand(
  docId: string,
  text: string | undefined,
  options: CommentCommandOptions
): Promise<void> {
  if (!text) {
    console.log(chalk.yellow('Comment text is required.'));
    console.log(chalk.dim('Usage: aiprd comment <docId> "Your comment text"'));
    return;
  }

  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const engine = new CommentEngine({ storage });

  const commentType = validateCommentType(options.type);

  if (options.reply) {
    const reply = await engine.replyToComment(options.reply, 'cli-user', text);
    console.log(chalk.green('Reply added:'));
    console.log(formatComment(reply));
    return;
  }

  const comment = await engine.createComment({
    documentId: docId,
    authorId: 'cli-user',
    type: commentType,
    content: text,
    targetSection: options.section,
  });

  console.log(chalk.green('Comment added:'));
  console.log(formatComment(comment));
}

async function runCommentsCommand(docId: string, options: CommentsListOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const docResult = await storage.getDocument(docId);
  if (!docResult.success) {
    console.log(chalk.red(`Document not found: ${docId}`));
    return;
  }

  const engine = new CommentEngine({ storage });

  let comments: Comment[];
  if (options.blockers) {
    comments = await engine.listBlockers(docId);
    console.log(chalk.bold.cyan(`\n🛑 Blockers for ${docResult.data.title}:\n`));
  } else if (options.open) {
    comments = await engine.listOpenComments(docId);
    console.log(chalk.bold.cyan(`\n📋 Open Comments for ${docResult.data.title}:\n`));
  } else {
    comments = await engine.listComments(docId);
    console.log(chalk.bold.cyan(`\n💬 All Comments for ${docResult.data.title}:\n`));
  }

  console.log(formatCommentList(comments));

  const stats = await engine.getCommentStats(docId);
  console.log(
    chalk.dim(`\nStats: ${stats.open} open, ${stats.resolved} resolved, ${stats.blockers} blockers`)
  );
}

async function runResolveCommand(commentId: string, options: ResolveCommandOptions): Promise<void> {
  const config = await loadConfig();
  const storagePath = config.storage.path ?? DEFAULT_STORAGE_PATH;
  const storage = new FilesystemStorage(storagePath);

  const engine = new CommentEngine({ storage });

  const status = options.wontFix ? 'wont_fix' : 'resolved';

  const comment = await engine.resolveComment({
    commentId,
    resolvedBy: options.author,
    resolutionNote: options.note,
    status,
  });

  console.log(chalk.green(`Comment ${status === 'resolved' ? 'resolved' : 'marked as wont fix'}:`));
  console.log(formatComment(comment));
}

function validateCommentType(type: string): CommentType {
  const validTypes: CommentType[] = ['blocker', 'question', 'suggestion', 'note', 'approval'];
  if (validTypes.includes(type as CommentType)) {
    return type as CommentType;
  }
  console.log(chalk.yellow(`Invalid type "${type}", defaulting to "note"`));
  return 'note';
}
