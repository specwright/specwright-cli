#!/usr/bin/env node

import { Command } from 'commander';
import { registerTemplatesCommand } from './commands/templates.js';

const program = new Command();

program.name('aiprd').description('AI-powered PRD generation tool').version('0.1.0');

registerTemplatesCommand(program);

program.parse();
