#!/usr/bin/env node

import { Command } from 'commander';
import {
  registerConfigCommand,
  registerNewCommand,
  registerReviewCommand,
  registerStatusCommand,
  registerTemplatesCommand,
} from './commands/index.js';

const program = new Command();

program.name('aiprd').description('AI-powered PRD generation tool').version('0.1.0');

registerNewCommand(program);
registerReviewCommand(program);
registerStatusCommand(program);
registerTemplatesCommand(program);
registerConfigCommand(program);

program.parse();
