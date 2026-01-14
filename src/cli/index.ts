#!/usr/bin/env node

import { Command } from 'commander';

const program = new Command();

program.name('aiprd').description('AI-powered PRD generation tool').version('0.1.0');

program.parse();
