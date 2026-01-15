#!/usr/bin/env node

import { Command } from 'commander';
import {
  registerAdvanceCommand,
  registerApprovalsCommand,
  registerApproveCommand,
  registerCommentCommand,
  registerCommentsCommand,
  registerConfigCommand,
  registerEditCommand,
  registerExportCommand,
  registerFleetCommands,
  registerListCommand,
  registerNewCommand,
  registerPortfolioCommands,
  registerRequestReviewCommand,
  registerResolveCommand,
  registerReviewCommand,
  registerStatusCommand,
  registerTemplatesCommand,
} from './commands/index.js';

const program = new Command();

program.name('aiprd').description('AI-powered PRD generation tool').version('0.1.0');

registerNewCommand(program);
registerListCommand(program);
registerEditCommand(program);
registerExportCommand(program);
registerReviewCommand(program);
registerStatusCommand(program);
registerCommentCommand(program);
registerCommentsCommand(program);
registerResolveCommand(program);
registerApproveCommand(program);
registerApprovalsCommand(program);
registerRequestReviewCommand(program);
registerAdvanceCommand(program);
registerTemplatesCommand(program);
registerConfigCommand(program);
registerFleetCommands(program);
registerPortfolioCommands(program);

program.parse();
